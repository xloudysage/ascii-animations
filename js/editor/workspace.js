import {$,toggle,toast,el} from './ui.js'
import {draw,dimensions} from '../rendering/draw.js'
import {session} from '../state.js'
import {clamp} from '../config.js'

export function workspace(){
  const stage=$('stage'),frame=$('frame'),split=$('split')
  const mobile=matchMedia('(max-width: 760px)')
  let scale=1,panX=0,panY=0,fit=true,view='art',position=50,scheduled=false
  let cachedKey='',cachedGrid
  function status(){
    const {grid,image,elapsed,method}=session
    const zoom=Math.round(scale*100)+'%'
    $('zoom').textContent=zoom
    const labels=[image.width+' × '+image.height+' px',grid.cols+' × '+grid.rows+' grid',(grid.cols*grid.rows).toLocaleString()+' chars',elapsed.toFixed(1)+' ms',zoom,method]
    $('stats').replaceChildren(...labels.map(v=>el('span',{},v)))
  }
  function paint(){
    scheduled=false
    if(!session.loaded || !session.grid || !stage.clientWidth) return
    const {grid,image}=session
    const [gw,gh]=dimensions(grid)
    const sw=stage.clientWidth,sh=stage.clientHeight
    if(fit) scale=Math.min((sw-24)/gw,(sh-24)/gh)
    scale=Math.max(.0001,scale)
    const w=gw*scale,h=gh*scale
    const padding=24
    panX=clamp(panX,-(sw+w)/2+padding,(sw+w)/2-padding)
    panY=clamp(panY,-(sh+h)/2+padding,(sh+h)/2-padding)
    const x=(sw-w)/2+panX,y=(sh-h)/2+panY
    Object.assign(frame.style,{width:w+'px',height:h+'px',left:x+'px',top:y+'px'})
    const ratio=Math.min(3,devicePixelRatio)
    const ox=Math.max(0,-x),oy=Math.max(0,-y)
    const width=Math.min(w-ox,sw-Math.max(x,0)),height=Math.min(h-oy,sh-Math.max(y,0))
    const pw=Math.max(1,Math.round(width*ratio)),ph=Math.max(1,Math.round(height*ratio))
    const key=[ox,oy,pw,ph,w,h,ratio,view].join('/')
    if(cachedGrid!==grid||cachedKey!==key){
      for(const canvas of [$('artwork'),$('original')]){
        Object.assign(canvas.style,{left:ox+'px',top:oy+'px',width:width+'px',height:height+'px'})
      }
      if(view!=='before') draw($('artwork'),grid,pw,ph,{left:ox*ratio,top:oy*ratio,fullWidth:Math.round(w*ratio),fullHeight:Math.round(h*ratio)})
      if(view!=='art'){
        const original=$('original')
        original.width=pw
        original.height=ph
        original.getContext('2d').drawImage(image,-ox*ratio,-oy*ratio,w*ratio,h*ratio)
      }
      cachedGrid=grid
      cachedKey=key
    }
    $('artwork').hidden=view==='before'
    $('original').hidden=view==='art'
    split.hidden=view!=='compare'
    const divide=clamp((sw*position/100-x-ox)/width,0,1)
    $('original').style.clipPath=view==='compare'?'inset(0 '+(100-divide*100)+'% 0 0)':''
    split.style.left=(sw*position/100-x)+'px'
    split.style.top=oy+height/2+'px'
    split.setAttribute('aria-valuenow',String(Math.round(position)))
    $('artwork').style.clipPath=view==='compare'?'inset(0 0 0 '+divide*100+'%)':''
    status()
  }
  function redraw(){
    if(!scheduled){scheduled=true;requestAnimationFrame(paint)}
  }
  function reset(){fit=true;panX=panY=0;redraw()}
  function zoom(next,x=0,y=0){
    const target=clamp(next,Math.min(.01,scale),Math.max(24,scale))
    fit=false
    panX=x-(x-panX)*target/scale
    panY=y-(y-panY)*target/scale
    scale=target
    redraw()
  }
  function mode(next){
    view=next
    for(const id of ['art','before','compare']) toggle(id,next===id)
    redraw()
  }
  function panel(side,force){
    if(mobile.matches){
      const active=document.body.dataset.sheet
      document.body.dataset.sheet=active===side||force===false?'':side
    } else document.body.classList.toggle(side+'Closed',force===undefined?!document.body.classList.contains(side+'Closed'):!force)
    redraw()
  }
  for(const side of ['left','right']){
    $(side+'Toggle').onclick=()=>panel(side)
    const handle=$(side).querySelector('.resize')
    handle.onpointerdown=e=>{
      handle.setPointerCapture(e.pointerId)
      handle.onpointermove=event=>{
        const width=side==='left'?event.clientX:innerWidth-event.clientX
        document.documentElement.style.setProperty('--'+side,clamp(width,210,Math.min(innerWidth*.33,470))+'px')
      }
      handle.onlostpointercapture=()=>handle.onpointermove=null
    }
  }
  document.querySelectorAll('[data-panel]').forEach(b=>b.onclick=()=>panel(b.dataset.panel))
  $('plus').onclick=()=>zoom(scale*1.25)
  $('minus').onclick=()=>zoom(scale/1.25)
  $('fit').onclick=reset
  $('zoom').onclick=()=>{panX=panY=0;zoom(1)}
  $('checker').onclick=()=>toggle('checker',frame.classList.toggle('checker'))
  $('fullscreen').onclick=async()=>{
    try {
      if(document.fullscreenElement) await document.exitFullscreen()
      else await $('workspace').requestFullscreen()
    }catch{toast('Fullscreen unavailable in this browser.')}
  }
  for(const id of ['art','before','compare']) $(id).onclick=()=>mode(id)
  stage.onwheel=e=>{
    e.preventDefault()
    const r=stage.getBoundingClientRect()
    zoom(scale*Math.exp(-e.deltaY*.0015),e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)
  }
  split.onpointerdown=e=>{
    e.stopPropagation()
    split.setPointerCapture(e.pointerId)
    split.onpointermove=event=>{
      const r=stage.getBoundingClientRect()
      position=clamp((event.clientX-r.left)/r.width*100,1,99)
      redraw()
    }
    split.onlostpointercapture=()=>split.onpointermove=null
  }
  split.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key)) return
    e.preventDefault()
    position=clamp(position+(e.key==='ArrowLeft'?-1:1),1,99)
    redraw()
  }
  const points=new Map()
  const distance=()=>{
    const [a,b]=points.values()
    return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)
  }
  stage.onpointerdown=e=>{
    if(document.body.dataset.sheet){document.body.dataset.sheet='';return}
    $('workspace').focus({preventScroll:true})
    stage.setPointerCapture(e.pointerId)
    points.set(e.pointerId,e)
  }
  stage.onpointermove=e=>{
    if(!points.has(e.pointerId)) return
    const prev=points.get(e.pointerId)
    const d=points.size===2?distance():0
    points.set(e.pointerId,e)
    fit=false
    if(d){
      const [a,b]=points.values(),r=stage.getBoundingClientRect()
      zoom(scale*distance()/d,(a.clientX+b.clientX-r.width)/2-r.left,(a.clientY+b.clientY-r.height)/2-r.top)
    }
    panX+=(e.clientX-prev.clientX)/points.size
    panY+=(e.clientY-prev.clientY)/points.size
    redraw()
  }
  stage.onlostpointercapture=e=>points.delete(e.pointerId)
  new ResizeObserver(redraw).observe(stage)
  mode('art')
  return {redraw,reset,mode,clear(){cachedGrid=null;points.clear();position=50;mode('art');reset()},
    compare:()=>mode(view==='compare'?'art':'compare'),
    panels:()=>{
      if(mobile.matches){document.body.dataset.sheet='';return}
      const show=document.body.classList.contains('leftClosed')
      panel('left',show)
      panel('right',show)
    }}
}
