import {sets} from '../config.js'

const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter(undefined,{granularity:'grapheme'}):null
export function segment(value) {
  value=value.replace(/\r\n?|\n|\t/g,' ')
  if(segmenter) return Array.from(segmenter.segment(value),part=>part.segment)
  return value.match(/(?:\P{M}\p{M}*)(?:\u200d\P{M}\p{M}*)*|\p{M}+/gu) || []
}
export function sequence(s) {
  if(s.style==='Binary') return ['0','1']
  if(s.style==='Unicode blocks') return segment(sets['Unicode blocks'])
  const text=s.style==='Poetry portrait'||s.set==='Custom text'?s.text:sets[s.set]
  return segment(text.trim()?text:sets['Classic ASCII'])
}
export function gridRows(width,height,cols,cw,ch) {
  return Math.max(1,Math.round(height/width*cols*cw/ch))
}
export function sortCoverage(items) {
  return items.slice().sort((a,b)=>a.coverage-b.coverage)
}
export function fontStack(font) {
  const family=['monospace','serif','sans-serif'].includes(font)?font:JSON.stringify(font)
  return family+', "Segoe UI Symbol", "Apple Color Emoji", monospace'
}
const cache=new Map()
export function measure(s,width,height) {
  const font=fontStack(s.font)
  const chars=sequence(s)
  const key=JSON.stringify([font,s.size,[...new Set(chars)]])
  let metrics=cache.get(key)
  if(!metrics){
    const canvas=document.createElement('canvas')
    const size=Math.max(24,s.size*2)
    canvas.width=size*2
    canvas.height=Math.ceil(size*1.6)
    const ctx=canvas.getContext('2d',{willReadFrequently:true})
    ctx.font=s.size+'px '+font
    const width=ctx.measureText('M').width
    ctx.font=size+'px '+font
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    const items=[]
    for(const char of new Set(chars)){
      ctx.clearRect(0,0,canvas.width,canvas.height)
      ctx.fillText(char,size,canvas.height/2,size)
      const {data}=ctx.getImageData(0,0,canvas.width,canvas.height)
      let coverage=0
      for(let j=3;j<data.length;j+=4) coverage+=data[j]
      items.push({char,coverage})
    }
    metrics={width,sorted:sortCoverage(items)}
    if(cache.size>=48) cache.delete(cache.keys().next().value)
    cache.set(key,metrics)
  }
  const cellWidth=Math.max(1,(metrics.width+s.spacing)*s.aspect)
  const cellHeight=s.size*s.leading
  const rows=gridRows(width,height,s.columns,cellWidth,cellHeight)
  if(rows*s.columns>2400000 || rows>16000) throw Error('Grid exceeds browser memory limits. Lower density or cell aspect.')
  return {chars,sorted:metrics.sorted,font,cellWidth,cellHeight,cols:s.columns,rows}
}
export function clearMetrics(){ cache.clear() }
