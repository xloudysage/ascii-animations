import {defaults} from './config.js'
import {history,session,randomSettings} from './state.js'
import {render,releaseSource} from './rendering/pipeline.js'
import {randomise} from './core/randomiser.js'
import {landscape} from './editor/landscape.js'
import {decorate} from './editor/icons.js'
import {$,toast,close} from './editor/ui.js'
import {importer} from './editor/importer.js'
import {workspace} from './editor/workspace.js'
import {controls} from './editor/controls.js'
import {presetManager} from './editor/presets.js'
import {randomOptions,settings,shortcuts} from './editor/dialogs.js'
import {exportDialog} from './export/dialog.js'

decorate()
landscape($('landscape'))
const presets=presetManager(change)
const sync=controls(change,finish,presets)
const preview=workspace()
let busy=false,dirty=false,revision=0,queued=false
let keyboardNavigation=false
document.addEventListener('pointerdown',()=>keyboardNavigation=false)

function buttons(){
  $('undo').disabled=!history.past.length
  $('redo').disabled=!history.future.length
}
function finish(){
  history.finish()
  buttons()
}
function change(patch,drag=false){
  history.update(patch,drag)
  refresh(!drag)
}
function refresh(update=true){
  if(update) sync()
  buttons()
  dirty=true
  revision++
  $('export').disabled=true
  $('workspace').setAttribute('aria-busy','true')
  if(!queued && !busy) {
    queued=true
    requestAnimationFrame(processGrid)
  }
}
async function processGrid(){
  queued=false
  if(!session.loaded) return
  busy=true
  while(dirty && session.loaded){
    dirty=false
    const id=revision
    const start=performance.now()
    try {
      await document.fonts.ready
      const result=await render(session.image,history.value)
      if(id!==revision) continue
      Object.assign(session,result,{elapsed:performance.now()-start})
      $('frame').hidden=false
      preview.redraw()
      $('export').disabled=false
    }catch(error){
      if(id===revision) toast(error.message,6000)
    }
  }
  busy=false
  $('workspace').setAttribute('aria-busy','false')
}
function load(image,filename){
  history.clear()
  Object.assign(session,{image,filename,loaded:true,grid:null})
  $('frame').hidden=true
  $('artwork').width=$('original').width=1
  $('filename').textContent=filename
  document.body.classList.add('loaded')
  document.body.dataset.sheet=''
  preview.clear()
  refresh()
  $('workspace').focus({preventScroll:true})
}
function random(){
  const seed=randomSettings.seed??crypto.getRandomValues(new Uint32Array(1))[0]
  change(randomise(history.value,{...randomSettings,seed}))
}
importer(load)
$('home').onclick=()=>{
  if(!session.loaded) return
  revision++
  session.loaded=false
  session.image=session.grid=null
  history.clear()
  releaseSource()
  preview.clear()
  $('frame').hidden=true
  $('artwork').width=$('original').width=1
  $('filename').textContent=''
  document.body.classList.remove('loaded')
  document.body.dataset.sheet=''
  sync()
}
$('undo').onclick=()=>{history.move(true);refresh()}
$('redo').onclick=()=>{history.move(false);refresh()}
$('reset').onclick=()=>{change({...defaults});preview.reset();preview.mode('art')}
$('random').onclick=$('mobileRandom').onclick=random
$('options').onclick=()=>randomOptions(random)
$('settings').onclick=$('more').onclick=()=>settings(presets.manage,random)
$('export').onclick=exportDialog
$('help').onclick=shortcuts
$('close').onclick=close
$('dialog').onclick=e=>{if(e.target!==$('dialog')) return
  const r=$('dialog').getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) close()}

document.addEventListener('keydown',event=>{
  const navigate=keyboardNavigation
  if(event.key==='Tab') keyboardNavigation=true
  if($('dialog').open || event.altKey || event.target.closest('input,textarea,select,[contenteditable]')) return
  const key=event.key.toLowerCase()
  const mod=event.ctrlKey||event.metaKey
  const click=id=>()=>$(id).click()
  const actions=mod?{o:click('open')}:{'?':shortcuts}
  if(session.loaded){
    if(mod) Object.assign(actions,{z:click(event.shiftKey?'redo':'undo'),y:click('redo'),e:click('export')})
    else Object.assign(actions,{
      f:click('fullscreen'),b:preview.compare,r:random,'+':click('plus'),'=':click('plus'),'-':click('minus'),'0':preview.reset,
      escape:()=>{document.body.dataset.sheet='';preview.mode('art')},
      ...((event.target===$('workspace')||event.target===document.body)&&!event.shiftKey&&!navigate?{tab:()=>{preview.panels();keyboardNavigation=false}}:{})
    })
  }
  if(Object.hasOwn(actions,key)){event.preventDefault();actions[key]()}
})
sync()
buttons()
