import {$,fileButton,toast} from './ui.js'
import {sampleImage} from './landscape.js'

export async function decode(file) {
  const bytes=new Uint8Array(await file.slice(0,48).arrayBuffer())
  const magic=String.fromCharCode(...bytes)
  const accepted=magic.startsWith('\x89PNG\r\n\x1a\n') || magic.startsWith('\xff\xd8\xff') ||
    /^GIF8[79]a|^BM/.test(magic) || magic.startsWith('RIFF')&&magic.slice(8,12)==='WEBP' ||
    magic.slice(4,8)==='ftyp' && /avi[fs]/.test(magic)
  if(!accepted) throw Error('Choose a valid PNG, JPEG, WebP, BMP, GIF or AVIF image.')
  if(/^GIF8/.test(magic)){
    const w=bytes[6]+bytes[7]*256,h=bytes[8]+bytes[9]*256
    if(file.size<26 || !w || !h || w*h>100000000) throw Error('Invalid GIF dimensions or missing frame.')
    if(typeof createImageBitmap==='function'){
      let frame
      try {
        frame=await createImageBitmap(file)
        const canvas=document.createElement('canvas')
        canvas.width=frame.width
        canvas.height=frame.height
        canvas.getContext('2d').drawImage(frame,0,0)
        return canvas
      } catch {throw Error('Unable to decode the first GIF frame.')}
      finally{frame?.close()}
    }
  }
  const img=new Image()
  const url=URL.createObjectURL(file)
  try{
    img.src=url
    await img.decode()
    if(img.naturalWidth*img.naturalHeight>100000000) throw Error()
    const canvas=document.createElement('canvas')
    canvas.width=img.naturalWidth
    canvas.height=img.naturalHeight
    const ctx=canvas.getContext('2d')
    ctx.drawImage(img,0,0)
    if(!canvas.width||!canvas.height||ctx.isContextLost?.()) throw Error()
    return canvas
  }catch{throw Error('Image is corrupt, too large or unsupported by this browser.')}
  finally{URL.revokeObjectURL(url)}
}
export function importer(load) {
  let ticket=0
  async function open(file){
    const id=++ticket
    try{
      if(!file) throw Error('Drop an image file from your device.')
      toast('Reading image…',10000)
      const source=await decode(file)
      if(ticket===id){$('toast').hidden=true;load(source,file.name)}
    }catch(error){if(ticket===id) toast(error.message)}
  }
  fileButton('picker',open)
  fileButton('camera',open)
  $('open').onclick=$('choose').onclick=()=>$('picker').click()
  $('capture').onclick=()=>$('camera').click()
  $('sample').onclick=()=>{ticket++;load(sampleImage(),'moonrise.png')}
  $('drop').onclick=e=>{if(!e.target.closest('button')) $('picker').click()}
  if(/Mac|iPad|iPhone/.test(navigator.platform)) $('pasteKey').textContent='⌘ V'
  document.addEventListener('paste',e=>{
    if($('dialog').open||e.target.closest('input,textarea,[contenteditable]')) return
    const file=e.clipboardData.files[0]
    if(file){e.preventDefault();open(file)}
  })
  document.ondragover=e=>{
    e.preventDefault()
    if(!$('dialog').open&&e.dataTransfer.types.includes('Files')) document.body.classList.add('dragging')
  }
  document.ondragleave=e=>{if(!e.relatedTarget) document.body.classList.remove('dragging')}
  document.ondrop=e=>{
    e.preventDefault()
    document.body.classList.remove('dragging')
    if(!$('dialog').open) open(e.dataTransfer.files[0])
  }
}
