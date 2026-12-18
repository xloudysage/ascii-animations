import {session} from '../state.js'
import {dimensions} from '../rendering/draw.js'
import {plainText} from '../core/asciiEngine.js'
import {encode} from './artwork.js'
import {$,field,show,check,button,select,el,toast,close,download} from '../editor/ui.js'

export function exportDialog(){
  const {grid,image,filename}=session
  if(!grid) return
  const [gw,gh]=dimensions(grid)
  const name=el('input',{type:'text',id:'outputName',value:filename.replace(/\.[^.]+$/,'')+'-charcoal'})
  const format=select(['PNG','JPEG','WEBP','TXT','HTML','SVG'],'PNG',refresh)
  format.id='format'
  const resolution=select(['Artwork','Original','Custom'],'Artwork',resize)
  const number=(value,max=32767)=>el('input',{type:'number',value,min:1,max,required:true})
  const width=number(gw),height=number(gh)
  const scale=select(['0.5×','1×','2×','3×','4×'],'1×',refresh)
  const quality=number(94,100)
  const locked=check('Lock aspect ratio',true,v=>{if(v) height.value=Math.max(1,Math.round(width.value/ratio))})
  let ratio=gw/gh
  function resize(){
    if(resolution.value!=='Custom'){
      const original=resolution.value==='Original'
      width.value=original?image.width:gw
      height.value=original?image.height:gh
      ratio=width.value/height.value
    }
    refresh()
  }
  width.oninput=()=>{
    resolution.value='Custom'
    if(locked.firstChild.checked) height.value=Math.max(1,Math.round(width.value/ratio))
    refresh()
  }
  height.oninput=()=>{
    resolution.value='Custom'
    if(locked.firstChild.checked) width.value=Math.max(1,Math.round(height.value*ratio))
    refresh()
  }
  const background=check('Include background',grid.backgroundAlpha!==0,refresh)
  const preserve=check('Preserve colours',true,refresh)
  const qualityRow=field('Quality (%)',quality)
  const info=el('p')
  const sizeControls=el('div',{className:'fields'},field('Resolution',resolution),
    el('div',{className:'row'},field('Width',width),field('Height',height),field('Scale',scale)),locked,qualityRow,background,preserve)
  const size=()=>[width,height].map(input=>Math.round(+input.value*parseFloat(scale.value)))
  function refresh(){
    const type=format.value
    sizeControls.hidden=type==='TXT'
    qualityRow.hidden=!['JPEG','WEBP'].includes(type)
    background.hidden=type==='JPEG'||grid.backgroundAlpha===0
    const detail=type==='JPEG'?' · Flattened background':type==='SVG'?' · Uses viewer fonts':!background.firstChild.checked?' · Transparent':''
    info.textContent=type==='TXT'?grid.cols+' × '+grid.rows+' characters':size().join(' × ')+' px'+detail
  }
  const copy=button('Copy text',async()=>{
    try {await navigator.clipboard.writeText(plainText(grid));toast('Text copied')}
    catch{
      const box=el('textarea',{value:plainText(grid),readOnly:true,rows:10})
      show('Select and copy text',box)
      box.select()
    }
  },'copy')
  const save=button('Download',async()=>{
    if(format.value!=='TXT'&&(!width.reportValidity()||!height.reportValidity()||(!qualityRow.hidden&&!quality.reportValidity()))) return
    const [w,h]=size()
    const type=format.value
    if(type!=='TXT'&&(!w||!h)) return toast('Select a positive output size.')
    save.disabled=true
    try {
      const blob=await encode(grid,{format:type,width:w,height:h,quality:+quality.value,
        background:background.firstChild.checked||type==='JPEG',colours:preserve.firstChild.checked})
      download(blob,(name.value.trim().replace(/[<>:"/\\|?*]/g,'_')||'charcoal')+'.'+type.toLowerCase())
      close()
      toast('Export ready')
    }catch(error){toast(error.message)}
    finally{save.disabled=false}
  },'download','primary')
  refresh()
  show('Export artwork',field('Filename',name),field('Format',format),sizeControls,info,el('div',{className:'row'},copy,save))
}
