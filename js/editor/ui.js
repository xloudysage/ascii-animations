import {decorate} from './icons.js'
export const $=id=>document.getElementById(id)
export function el(tag,props={},...children){
  const node=document.createElement(tag)
  Object.assign(node,props)
  node.append(...children)
  return node
}
export function button(label,action,icon,style='outline'){
  const node=el('button',{type:'button',className:style,onclick:action},label)
  if(icon) node.dataset.icon=icon
  return node
}
export function select(values,value,handler){
  const node=el('select',{onchange:()=>handler(node.value)})
  for(const item of values) node.add(new Option(item,item,false,item===value))
  return node
}
export function field(name,input) {
  return el('label',{className:'field'},el('span',{},name),input)
}
export function check(name,value,onchange){
  const node=el('input',{type:'checkbox',checked:value,onchange:()=>onchange(node.checked)})
  return el('label',{className:'check'},node,name)
}
export function section(label,open,...children) {
  return el('details',{open},el('summary',{},label),el('div',{className:'fields'},...children))
}
export function show(title,...children){
  $('dialogTitle').textContent=title
  $('body').replaceChildren(...children)
  decorate($('dialog'))
  if(!$('dialog').open) $('dialog').showModal()
  $('body').scrollTop=0
}
export function close(){ $('dialog').close() }
let timer
export function toast(message,delay=3500){
  const node=$('toast')
  const parent=$('dialog').open?$('dialog'):document.body
  if(node.parentNode!==parent) parent.append(node)
  node.textContent=message
  node.hidden=false
  clearTimeout(timer)
  timer=setTimeout(()=>node.hidden=true,delay)
}
export function fileButton(id,callback){
  $(id).onchange=async e=>{
    const file=e.target.files[0]
    e.target.value=''
    if(file) try{await callback(file)}catch(error){toast(error.message)}
  }
}
export function download(blob,name){
  if(!blob?.size) throw Error('The browser could not create this file.')
  const url=URL.createObjectURL(blob)
  const link=el('a',{href:url,download:name})
  link.click()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
}
export function toggle(id,state) {
  $(id).classList.toggle('active',state)
  $(id).setAttribute('aria-pressed',String(state))
}
