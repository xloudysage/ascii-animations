import {convert} from './asciiEngine.js'
self.onmessage=({data:{pixels,settings,grid}})=>{
  try {
    const result=convert(pixels,settings,grid)
    self.postMessage({result},[result.dx.buffer,result.dy.buffer,result.alpha.buffer,result.radius.buffer])
  } catch(error){ self.postMessage({error:error.message}) }
}
