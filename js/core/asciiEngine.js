import {adjust,byte,luminance,smooth,sobel,dither} from './processor.js'
import {hash} from './randomiser.js'
import {paletteFor} from './colour.js'

const dots=[1,8,2,16,4,32,64,128]
export function braille(values,cutoff) {
  let bits=0
  for(let i=0;i<8;i++) if(values[i]>=cutoff) bits|=dots[i]
  return String.fromCodePoint(0x2800+bits)
}
export function place(mode,index,t,chars,sorted,seed) {
  if(mode==='Random') return chars[Math.floor(hash(seed,index)*chars.length)]
  if(mode!=='Luminance') return chars[index%chars.length]
  return sorted[Math.round(t*(sorted.length-1))].char
}
function prepare(pixels,s,grid,palette) {
  const {cols,rows}=grid
  const isBraille=s.style==='Braille'
  const w=cols*(isBraille?2:1),h=rows*(isBraille?4:1)
  const data=smooth(adjust(pixels,s),w,h,s)
  const luma=new Float32Array(w*h)
  const reverse=(palette.light && s.colour!=='Inverted colours')!==s.invert
  for(let i=0;i<luma.length;i++){
    let value=luminance(data[4*i],data[4*i+1],data[4*i+2])
    if(s.threshold) value=value>=s.threshold?255:0
    luma[i]=reverse?255-value:value
  }
  const values=dither(luma,w,h,s.dither,s.ditherAmount)
  if(!isBraille) return {data,values}
  const glyphs=[],pixelsOut=new Uint8ClampedArray(rows*cols*4)
  const tones=new Float32Array(rows*cols)
  const dotValues=new Float32Array(8)
  for(let y=0;y<rows;y++) for(let x=0;x<cols;x++){
    const i=y*cols+x
    let r=0,g=0,b=0,a=0
    for(let j=0;j<8;j++){
      const pos=(4*y+(j>>1))*w+2*x+(j%2)
      dotValues[j]=data[pos*4+3]?values[pos]:0
      tones[i]+=values[pos]/8
      r+=data[pos*4]
      g+=data[pos*4+1]
      b+=data[pos*4+2]
      a+=data[pos*4+3]
    }
    pixelsOut.set([r/8,g/8,b/8,a/8],i*4)
    glyphs.push(braille(dotValues,s.cutoff))
  }
  return {data:pixelsOut,values:tones,glyphs}
}

export function convert(pixels,s,grid) {
  const {cols,rows,chars,sorted}=grid
  const n=cols*rows
  const palette=paletteFor(s)
  const {data,values,glyphs}=prepare(pixels,s,grid,palette)
  const sketch=s.style==='Hand-drawn sketch'
  const outlines=s.style==='Edge outlines'||s.edges==='Edges only'
  const edges=outlines||sketch||s.edges!=='Off'?sobel(values,cols,rows):null
  const mode=s.style==='Poetry portrait'?'Hybrid':s.mode
  const letters=new Array(n),inks=new Array(n)
  const alpha=new Float32Array(n),dx=new Float32Array(n),dy=new Float32Array(n),radius=new Float32Array(n)
  const hasBlank=sorted[0].coverage===0
  const texture=['.',',','/','\\',';',':']
  for(let i=0;i<n;i++){
    const noise=hash(s.seed+1,i)
    const edge=edges&&edges.strength[i]>=s.edgeThreshold?byte(edges.strength[i]*s.edgeStrength/100)/255:0
    const t=outlines?edge:Math.min(1,values[i]/255+(s.edges==='Combined'?edge:0))
    let letter=place(mode,i,t,chars,sorted,s.seed)
    let opacity=mode==='Hybrid'?t:mode==='Luminance'&&hasBlank?.52+.48*t:Math.sqrt(t)
    if(mode==='Luminance'&&sorted.length===1) opacity=t
    switch(s.style){
      case 'Braille': letter=glyphs[i]; opacity=1; break
      case 'Typewriter':
        dx[i]=(noise-.5)*s.offset/100
        dy[i]=(hash(s.seed+3,i)-.5)*s.offset/100
        opacity*=1-noise*s.ink/100
        break
      case 'Newspaper':
        radius[i]=Math.sqrt(t)*s.dotSize/190
        letter=t>.75?'●':t>.35?'•':t>.08?'·':' '
        opacity=1
        break
      case 'Stippling':
        letter=noise<t?'·':' '
        radius[i]=noise<t?(.16+.25*t)*s.dotSize/100:0
        dx[i]=(hash(s.seed+5,i)-.5)*.8
        dy[i]=(hash(s.seed+7,i)-.5)*.8
        opacity=1
        break
      case 'Silhouette':
        letter=t*255>=s.cutoff?(mode==='Luminance'?sorted.at(-1).char:letter):' '
        opacity=1
        break
      case 'Hand-drawn sketch':
        opacity=Math.max(edge,t*(.25+noise*s.texture/100))
        letter=texture[Math.floor(noise*texture.length)]
        break
      case 'Glitch':
        if(noise<s.corruption/100) letter=chars[Math.floor(hash(s.seed+2,i)*chars.length)]
        if(hash(s.seed,Math.floor(i/cols))<.21) dx[i]=(hash(s.seed+4,Math.floor(i/cols))-.5)*s.displace
        break
    }
    if(edges && edge>0 && (sketch||outlines||edge>.55)) {
      letter=['|','/','—','\\'][edges.direction[i]]
      opacity=Math.max(opacity,edge)
    }
    if(outlines&&!edge){ letter=' '; opacity=0; radius[i]=0 }
    const k=4*i
    letters[i]=data[k+3]?letter:' '
    alpha[i]=opacity*s.opacity/100*data[k+3]/255
    inks[i]=palette.lookup(data[k],data[k+1],data[k+2],t)
  }
  return {...grid,letters,inks,alpha,dx,dy,radius,background:palette.bg,
    backgroundAlpha:s.colour==='Transparent'?0:s.backAlpha/100,settings:s}
}
export function plainText(grid) {
  const lines=[]
  for(let y=0;y<grid.rows;y++) lines.push(grid.letters.slice(y*grid.cols,(y+1)*grid.cols).join(''))
  return lines.join('\n')
}
