import {numberSpecs,normalise,defaults,choices,special,fonts} from '../config.js'
import {history} from '../state.js'
import {el,$,field,check,button,section,select,fileButton,toast} from './ui.js'
import {decorate} from './icons.js'
import {clearMetrics} from '../core/glyphs.js'
import {paletteFor} from '../core/colour.js'

export const uploaded=new Map()
export function controls(change,finish,presetTools) {
  const syncs={}
  const remember=(key,fn)=>{syncs[key]=fn}
  function slider(key){
    const [label,min,max,step]=numberSpecs[key]
    const range=el('input',{id:key,type:'range',min,max,step,title:'Double-click to reset'})
    const value=el('input',{id:key+'Value',type:'number',min,max,step})
    range.setAttribute('aria-label',label)
    value.setAttribute('aria-label',label+' value')
    const sync=v=>{
      if(document.activeElement!==value) value.value=v
      range.value=v
      range.style.setProperty('--fill',(v-min)/(max-min)*100+'%')
    }
    remember(key,sync)
    const update=v=>{sync(v);change({[key]:v},true)}
    range.oninput=()=>update(+range.value)
    value.oninput=()=>{ if(value.validity.valid&&value.value!=='') update(normalise(key,+value.value)) }
    value.onchange=value.onblur=()=>{
      const v=value.value===''?history.value[key]:normalise(key,+value.value)
      value.value=v
      if(history.value[key]!==v) update(v)
      finish()
    }
    value.onkeydown=e=>{if(e.key==='Enter') value.blur()}
    range.onchange=finish
    const row=el('div',{className:'slider',ondblclick:()=>{
      value.value=defaults[key]
      change({[key]:defaults[key]})
    }},el('label',{htmlFor:key},label),value,range)
    return row
  }
  function dropdown(key,label){
    const control=select(choices[key],defaults[key],v=>{
      const patch={[key]:v}
      if(key==='style'&&v==='Poetry portrait') Object.assign(patch,{mode:'Hybrid',set:'Custom text'})
      if(key==='set'&&v==='Custom text'&&history.value.mode==='Luminance') patch.mode='Hybrid'
      if(key==='colour'){
        const {fg,bg}=paletteFor({...history.value,colour:v})
        Object.assign(patch,{fg,bg})
        if(v==='Original RGB'||v==='Grayscale') patch.bg='#000000'
        if(v==='Transparent') patch.fg='#ffffff'
      }
      change(patch)
    })
    if(key==='font') control.options[0].text='JetBrains Mono'
    control.id=key
    remember(key,v=>{control.value=v})
    return field(label,control)
  }
  function colour(key,name){
    const picker=el('input',{type:'color',id:key})
    const input=el('input',{type:'text',maxLength:7,id:key+'Hex',spellcheck:false})
    picker.setAttribute('aria-label',name)
    input.setAttribute('aria-label',name+' hex')
    const sync=v=>{picker.value=v;input.value=v}
    remember(key,sync)
    const update=(v,drag)=>{
      const s=history.value
      const patch={[key]:v}
      if(!['Custom monochrome','Custom duotone','Transparent'].includes(s.colour) && (key==='fg'||!['Custom palette','Grayscale','Original RGB'].includes(s.colour))) patch.colour='Custom monochrome'
      if(s.colour==='Transparent'&&key==='bg') patch.colour='Custom monochrome'
      sync(v)
      change(patch,drag)
      $('colour').value=history.value.colour
    }
    picker.oninput=()=>update(picker.value,true)
    picker.onchange=finish
    input.onchange=()=>{
      if(/^#?[0-9a-f]{6}$/i.test(input.value)) update('#'+input.value.replace('#',''),false)
      else {toast('Enter a six-digit hex colour.');sync(history.value[key])}
    }
    return el('div',{className:'swatch'},el('span',{},name),picker,input)
  }
  const text=el('textarea',{id:'text',rows:3,placeholder:'Enter a phrase or symbols',spellcheck:false})
  text.oninput=()=>change({text:text.value},true)
  text.onblur=()=>{finish();if(!text.value.trim()) toast('Using Classic ASCII until you enter text.')}
  remember('text',v=>{if(text.value!==v) text.value=v})
  const custom=field('Custom text',text)
  const palette=el('textarea',{id:'palette',rows:2,spellcheck:false})
  palette.onchange=()=>{
    const value=palette.value.trim().replace(/[,\s]+/g,' ')
    if(/^#[0-9a-f]{6}( #[0-9a-f]{6}){1,11}$/i.test(value)) change({palette:value,paletteSize:value.split(' ').length})
    else {palette.value=history.value.palette;toast('Enter 2–12 hex colours separated by spaces.')}
  }
  remember('palette',v=>{palette.value=v})
  const paletteOptions=el('div',{className:'fields'},field('Palette · #rrggbb',palette),slider('paletteSize'))
  const invert=check('Invert luminance',false,invert=>change({invert}))
  remember('invert',v=>{invert.firstChild.checked=v})
  const sliders=keys=>keys.map(slider)
  const styleOptions=el('div',{className:'fields'})
  const specific=new Map([...new Set(Object.values(special).flat())].map(k=>[k,slider(k)]))
  const title=(label,side)=>{
    const close=button('',()=>$(side+'Toggle').click(),'close','sheetClose')
    close.title='Close panel'
    return el('div',{className:'panelHead'},label,close)
  }
  $('left').append(title('Artwork','left'),presetTools.node,
    section('Rendering',true,dropdown('style','Style'),styleOptions,slider('columns')),
    section('Characters',true,dropdown('set','Character set'),custom,dropdown('mode','Placement')),
    section('Typography',true,dropdown('font','Font'),button('Load local font',()=>$('fontFile').click(),'upload'),...sliders(['size','spacing','leading','aspect','rotation'])))
  $('right').append(title('Adjustments','right'),
    section('Colour',true,dropdown('colour','Mode'),colour('fg','Foreground'),colour('bg','Background'),paletteOptions,invert),
    section('Tone',true,...sliders(['brightness','contrast','saturation','gamma','exposure'])),
    section('Detail',false,...sliders(['sharpness','blur','threshold','highlights','shadows','noise'])),
    section('Opacity & colour',false,...sliders(['opacity','backAlpha','intensity','levels'])),
    section('Dithering',false,dropdown('dither','Algorithm'),slider('ditherAmount')),
    section('Edges',false,dropdown('edges','Sobel'),slider('edgeStrength'),slider('edgeThreshold')))
  for(const side of ['left','right']) {
    $(side).append(el('div',{className:'resize',title:'Drag to resize'}))
    decorate($(side))
  }
  fileButton('fontFile',async file=>{
    if(!/\.(ttf|otf|woff2?)$/i.test(file.name)) throw Error('Choose a TTF, OTF, WOFF or WOFF2 font.')
    const name='Local '+file.name.replace(/[^\w.-]/g,'_')
    const face=new FontFace('"'+name+'"',await file.arrayBuffer())
    try {await face.load()} catch{throw Error('This font is damaged or unsupported.')}
    if(uploaded.has(name)) document.fonts.delete(uploaded.get(name))
    document.fonts.add(face)
    uploaded.set(name,face)
    if(!fonts.includes(name)){
      fonts.push(name)
      $('font').add(new Option(name,name))
    }
    clearMetrics()
    change({font:name})
    toast('Loaded for this session')
  })
  return function sync(){
    const s=history.value
    for(const [key,fn] of Object.entries(syncs)) fn(s[key])
    const fixed=['Braille','Binary','Unicode blocks','Newspaper','Stippling','Edge outlines'].includes(s.style)
    $('set').disabled=fixed||s.style==='Poetry portrait'
    $('mode').disabled=(fixed&&!['Binary','Unicode blocks'].includes(s.style))||s.style==='Poetry portrait'
    custom.hidden=s.style!=='Poetry portrait'&&(s.set!=='Custom text'||fixed)
    paletteOptions.hidden=s.colour!=='Custom palette'
    const keys=special[s.style]||[]
    styleOptions.hidden=!keys.length
    if(styleOptions.dataset.style!==s.style){
      styleOptions.replaceChildren(...keys.map(k=>specific.get(k)))
      styleOptions.dataset.style=s.style
    }
    if(s.style==='Edge outlines'||s.style==='Hand-drawn sketch') $('edges').closest('details').open=true
    presetTools.sync()
  }
}
