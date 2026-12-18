import {convert} from '../core/asciiEngine.js'
import {measure} from '../core/glyphs.js'

let worker, previous, cached, key
function sample(source,w,h) {
  if(previous===source && key===w+'x'+h) return cached.slice()
  const canvas=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):document.createElement('canvas')
  canvas.width=w
  canvas.height=h
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  ctx.imageSmoothingEnabled=true
  ctx.imageSmoothingQuality='high'
  ctx.drawImage(source,0,0,w,h)
  const data=ctx.getImageData(0,0,w,h).data
  previous=source
  key=w+'x'+h
  cached=data
  return data.slice()
}
export function releaseSource(){
  previous=cached=key=null
}
export async function render(source,settings) {
  const grid=measure(settings,source.width,source.height)
  const dots=settings.style==='Braille'
  const w=grid.cols*(dots?2:1),h=grid.rows*(dots?4:1)
  if(h>32767||w*h>10000000) throw Error('Too many cells for this aspect ratio. Lower density.')
  const pixels=sample(source,w,h)
  if (worker!==false && typeof Worker==='function') {
    try {
      worker??=new Worker(new URL('../core/imageWorker.js',import.meta.url),{type:'module'})
      const result=await new Promise((resolve,reject)=>{
        worker.onmessage=e=>e.data.error?reject(Error(e.data.error)):resolve(e.data.result)
        worker.onerror=e=>{e.preventDefault();reject(Error('Worker unavailable'))}
        worker.postMessage({pixels,settings,grid},[pixels.buffer])
      })
      return {grid:result,method:'Worker · Canvas 2D'}
    } catch {
      worker?.terminate()
      worker=false
    }
  }
  return {grid:convert(sample(source,w,h),settings,grid),method:'CPU · Canvas 2D'}
}
