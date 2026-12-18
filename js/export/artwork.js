import {plainText} from '../core/asciiEngine.js'
import {draw} from '../rendering/draw.js'

export function escapeText(value) {
  return value.replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[ch]))
}
const round=v=>+v.toFixed(3)
export function svg(grid,{width,height,background,colours}) {
  const {settings:s,cols,rows,cellWidth:cw,cellHeight:ch}=grid
  const output=['<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'" viewBox="0 0 '+cw*cols+' '+ch*rows+'" preserveAspectRatio="none">']
  if(background) output.push('<rect width="100%" height="100%" fill="'+(colours?grid.background:'#000')+'" opacity="'+grid.backgroundAlpha+'"/>')
  const fontName=s.font==='JetBrains'?'JetBrains Mono':s.font.replace(/^Local /,'').replace(/\.[a-z0-9]+$/i,'')
  output.push('<g font-family="'+escapeText(fontName)+', monospace" font-size="'+s.size+'" text-anchor="middle" dominant-baseline="central">')
  for(let i=0;i<grid.letters.length;i++){
    if(!grid.alpha[i]||grid.letters[i]===' '||grid.letters[i]==='⠀') continue
    const x=round((i%cols+.5+grid.dx[i])*cw),y=round((Math.floor(i/cols)+.5+grid.dy[i])*ch)
    const props=' fill="'+(colours?grid.inks[i]:'#fff')+'" opacity="'+round(grid.alpha[i])+'"'
    if(grid.radius[i]){
      output.push('<circle cx="'+x+'" cy="'+y+'" r="'+round(grid.radius[i]*Math.min(cw,ch))+'"'+props+'/>')
      continue
    }
    const letter=escapeText(grid.letters[i])
    const transform='translate('+x+' '+y+')'+(s.rotation?' rotate('+s.rotation+')':'')
    output.push('<g transform="'+transform+'"'+props+'>')
    if(s.style==='Glitch'&&colours&&s.separation){
      const shift=round(cw*s.separation/140)
      output.push('<text opacity=".55" x="-'+shift+'" fill="#00dfea">'+letter+'</text><text opacity=".55" x="'+shift+'" fill="#f60457">'+letter+'</text>')
    }
    output.push('<text>'+letter+'</text>')
    if(s.style==='Typewriter') output.push('<text x="'+cw*.075+'" y="'+ch*.04+'" opacity=".35">'+letter+'</text>')
    output.push('</g>')
  }
  output.push('</g></svg>')
  return new Blob(output,{type:'image/svg+xml'})
}
export async function encode(grid,options) {
  const {width,height,format,quality}=options
  if(format==='TXT') return new Blob([plainText(grid)],{type:'text/plain;charset=utf-8'})
  if(format==='SVG') return svg(grid,options)
  if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||width>32767||height>32767||width*height>100000000)
    throw Error('Canvas exceeds safe memory bounds. Select a smaller size or export SVG.')
  const canvas=draw(document.createElement('canvas'),grid,width,height,options)
  const ctx=canvas.getContext('2d')
  if(ctx.isContextLost?.()) throw Error('Insufficient canvas memory. Choose a smaller resolution.')
  if(format==='HTML'){
    const image=canvas.toDataURL()
    if(image==='data:,') throw Error('Image exceeds browser limits.')
    const text=escapeText(plainText(grid))
    return new Blob(['<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ASCII artwork</title><style>body{margin:0;background:#181818;color:white;font:14px monospace}img{display:block;margin:auto;max-width:100%;height:auto}details{padding:1em}summary{cursor:pointer}pre{overflow:auto}</style><img alt="ASCII artwork" src="',image,'"><details><summary>Plain text</summary><pre>',text,'</pre></details></html>'],{type:'text/html'})
  }
  if(format==='JPEG'){
    ctx.globalCompositeOperation='destination-over'
    ctx.fillStyle=options.colours?grid.background:'#000'
    ctx.fillRect(0,0,width,height)
  }
  const mime='image/'+format.toLowerCase()
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,mime,quality/100))
  if(!blob||blob.type!==mime) throw Error(format+' encoding is unavailable in this browser.')
  return blob
}
