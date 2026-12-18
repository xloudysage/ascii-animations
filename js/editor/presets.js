import {defaults,fonts,presets,readPreset} from '../config.js'
import {history} from '../state.js'
import {$,el,button,field,show,close,toast,download,fileButton} from './ui.js'

const storageKey='charcoal.presets'
const builtIn=new Map(Object.entries(presets).map(([name,preset])=>[name,{...defaults,...preset}]))
export function presetManager(change){
  let custom=new Map()
  try{
    for(const [name,value] of JSON.parse(localStorage.getItem(storageKey)||'[]')){
      if(typeof name==='string'&&!builtIn.has(name)) custom.set(name,readPreset(value))
    }
  }catch{toast('Preset storage unavailable. Changes may only last this session.')}
  let selected=''
  const selector=el('select',{id:'preset',onchange:()=>apply(selector.value)})
  selector.setAttribute('aria-label','Preset')
  const all=()=>new Map([...builtIn,...custom])
  function sync(){
    const current=JSON.stringify(history.value)
    const matches=(name,value)=>JSON.stringify(builtIn.has(name)?{...value,text:history.value.text}:value)===current
    if(!matches(selected,all().get(selected))){
      selected=Array.from(all()).find(([name,value])=>matches(name,value))?.[0]||''
    }
    selector.replaceChildren(new Option('Custom',''))
    selector.firstChild.disabled=true
    for(const name of all().keys()) selector.add(new Option(name,name))
    selector.value=selected
  }
  function save(){
    try{localStorage.setItem(storageKey,JSON.stringify([...custom]))}
    catch{toast('Could not persist presets. Browser storage is full or unavailable.')}
    sync()
  }
  function apply(name){
    const value=all().get(name)
    if(!value) return
    selected=name
    const patch={...value}
    if(!fonts.includes(value.font)){
      toast('Missing font. Load '+value.font+' locally and reselect the preset.',6000)
      patch.font=defaults.font
    }
    if(builtIn.has(name)) patch.text=history.value.text
    change(patch)
  }
  function nameDialog(value,oldName='',suggestion=''){
    const input=el('input',{type:'text',value:suggestion||oldName,maxLength:80,placeholder:'Preset name'})
    const submit=()=>{
      const name=input.value.trim()
      if(!name|| (name!==oldName&&all().has(name))) return toast('Choose a unique, non-empty name.')
      if(oldName) custom.delete(oldName)
      custom.set(name,{...value})
      save()
      close()
      apply(name)
    }
    input.onkeydown=e=>{if(e.key==='Enter') submit()}
    show(oldName?'Rename preset':'Save preset',field('Name',input),button('Save',submit,'save','primary'))
    input.focus()
    input.select()
  }
  function manage(){
    const list=el('div',{className:'presetList'})
    for(const [name,value] of all()){
      const row=el('div',{className:'presetRow'},button(name,()=>{close();apply(name)},null,'pick'))
      const actions=el('select')
      actions.setAttribute('aria-label','Actions for '+name)
      const names=['Actions','Duplicate','Export JSON']
      if(custom.has(name)) names.push('Rename','Delete')
      for(const action of names) actions.add(new Option(action,action))
      actions.onchange=()=>{
        const op=actions.value
        actions.selectedIndex=0
        if(op==='Duplicate') nameDialog(value,'',name+' copy')
        if(op==='Rename') nameDialog(value,name)
        if(op==='Export JSON') download(new Blob([JSON.stringify({name,settings:value},null,2)],{type:'application/json'}),name+'.json')
        if(op==='Delete'&&confirm('Delete “'+name+'”?')) {custom.delete(name);save();manage()}
      }
      row.append(actions)
      list.append(row)
    }
    show('Presets',el('div',{className:'row'},button('Import JSON',()=>$('presetFile').click(),'upload'),
      button('Restore defaults',()=>{close();change({...defaults})},'reset')),list)
  }
  fileButton('presetFile',async file=>{
    try{
      const {name,settings}=JSON.parse(await file.text())
      nameDialog(readPreset(settings),'',typeof name==='string'?name:'Imported')
    }catch{throw Error('This file is not a valid charcoal preset.')}
  })
  const add=button('',()=>nameDialog(history.value),'plus')
  add.title='Save as preset'
  const more=button('',manage,'dots')
  more.title='Manage presets'
  const node=el('div',{className:'presetTools'},el('label',{htmlFor:'preset'},'Preset'),el('div',{className:'row'},selector,add,more))
  return {node,sync,manage}
}
