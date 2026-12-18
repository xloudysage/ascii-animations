import {byte,luminance} from './processor.js'

const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))
const hex=v=>Math.round(byte(v)).toString(16).padStart(2,'0')
const schemes={
  'White on black':['#ffffff','#000000'],'Black on white':['#000000','#ffffff'],
  'Matrix green':['#66ff88','#031107'],'Amber terminal':['#ffbd52','#190d01'],
  Sepia:['#422817','#ffedd0'],'Inverted colours':['#000000','#ffffff']
}
export function paletteFor(s) {
  const [fg,bg]=schemes[s.colour]||[s.fg,s.bg]
  const a=rgb(bg),b=rgb(fg)
  const channel=v=>hex(Math.round(byte(v)*(s.levels-1)/255)*255/(s.levels-1))
  const colours=s.palette.split(/\s+/).slice(0,s.paletteSize)
  function lookup(r,g,blue,t) {
    const mix=(x,y,f)=>x+(y-x)*f
    const amount=s.intensity/100
    switch(s.colour){
      case 'Original RGB':{
        const grey=luminance(r,g,blue)
        return '#'+channel(mix(grey,r,amount))+channel(mix(grey,g,amount))+channel(mix(grey,blue,amount))
      }
      case 'Grayscale':return '#'+channel(t*255*amount).repeat(3)
      case 'Inverted colours':return '#'+channel(255-r)+channel(255-g)+channel(255-blue)
      case 'Custom duotone':return '#'+b.map((v,i)=>channel(mix(a[i],v,t*amount))).join('')
      case 'Custom palette':return colours[Math.min(colours.length-1,Math.floor(t*amount*colours.length))]
      default:return fg
    }
  }
  return {fg,bg,light:luminance(...a)>luminance(...b),lookup}
}
