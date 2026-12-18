import {groups,numberSpecs,clamp} from '../config.js'
import {randomSettings as options,history} from '../state.js'
import {el,button,field,show,close,check,section,select,$} from './ui.js'

export function randomOptions(run){
  const strength=el('input',{type:'range',min:0,max:100,value:options.strength})
  const number=el('input',{type:'number',min:0,max:100,value:options.strength})
  const sync=n=>{options.strength=clamp(Math.round(n),0,100);number.value=strength.value=options.strength;strength.style.setProperty('--fill',options.strength+'%')}
  sync(options.strength)
  strength.oninput=()=>sync(+strength.value)
  number.onchange=()=>sync(+number.value)
  number.setAttribute('aria-label','Randomness value')
  strength.setAttribute('aria-label','Randomness')
  strength.ondblclick=number.ondblclick=()=>sync(72)
  const seed=el('input',{type:'number',min:0,max:4294967295,value:options.seed??'',placeholder:'New seed each time'})
  seed.onchange=()=>{
    options.seed=seed.value===''?null:clamp(Math.round(+seed.value),0,4294967295)
    seed.value=options.seed??''
  }
  const category=select(['Everything',...Object.keys(groups)],options.category,v=>options.category=v)
  const lock=(set,key,label)=>check(label,set.has(key),v=>v?set.add(key):set.delete(key))
  const sections=Object.entries(groups).map(([group,keys])=>section(group,false,lock(options.lockedGroups,group,'Lock category'),
    ...keys.map(key=>lock(options.locks,key,numberSpecs[key]?.[0]??({fg:'Foreground',bg:'Background',set:'Character set',mode:'Placement'}[key]||key)))))
  show('Randomisation',field('Randomise',category),field('Strength',el('div',{className:'row'},strength,number)),
    field('Seed',seed),el('p',{},'Current seed '+history.value.seed+' · Reuse with the same starting settings.'),
    button('Randomise',()=>{close();run()},'shuffle','primary'),el('h3',{},'Lock settings'),...sections)
}
export function shortcuts(){
  const mod=/Mac|iPhone|iPad/.test(navigator.platform)?'⌘':'Ctrl'
  const keys=[
    ['Open image',mod+' O'],['Paste image',mod+' V'],['Export',mod+' E'],['Undo',mod+' Z'],
    ['Redo',mod+' Shift Z / '+mod+' Y'],['Randomise','R'],['Toggle comparison','B'],
    ['Fullscreen','F'],['Toggle panels from preview','Tab'],['Zoom in / out','+ / −'],['Fit to screen','0'],
    ['Close active mode','Esc'],['Keyboard shortcuts','?']
  ]
  show('Keyboard shortcuts',...keys.map(([text,key])=>el('div',{className:'shortcut'},text,el('kbd',{},key))))
}
export function settings(manage,shuffle){
  show('Workspace',check('Show transparency grid',$('frame').classList.contains('checker'),()=>$('checker').click()),
    check('Show performance details',!document.body.classList.contains('compact'),value=>document.body.classList.toggle('compact',!value)),
    button('Preset manager',manage,'grid'),button('Randomisation & locks',()=>randomOptions(shuffle),'shuffle'),button('Keyboard shortcuts',shortcuts,'keyboard'),
    el('p',{},'Images and custom fonts stay in this tab. Saved presets include text and settings in this browser.'),
    el('p',{},'charcoal · v0.1.0'))
}
