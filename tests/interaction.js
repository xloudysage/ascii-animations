// Appended to the offline edition only in a disposable browser profile.
;void (async function verify(){
  const pulse=setInterval(()=>{document.documentElement.getBoundingClientRect()},4)
  const result={passed:[],errors:window.problems,done:false}
  const report=document.createElement('output')
  report.id='qa'
  document.body.append(report)
  const update=()=>report.textContent=encodeURIComponent(JSON.stringify(result))
  const check=(v,name)=>{if(!v) throw Error(name);result.passed.push(name);update()}
  const frame=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
  const wait=ms=>new Promise(r=>setTimeout(r,ms))
  const until=async(fn,message)=>{
    for(let i=0;i<800;i++){if(fn()) return;await wait(20)}
    throw Error(message)
  }
  const get=id=>document.getElementById(id)
  const click=id=>get(id).click()
  const set=(id,v,event='change')=>{
    get(id).value=v
    get(id).dispatchEvent(new Event(event,{bubbles:true}))
  }
  const idle=async()=>{
    await until(()=>!get('export').disabled && get('workspace').getAttribute('aria-busy')==='false','Render stalled: '+get('toast').textContent)
    await frame()
  }
  update()
  try{
    const {session,history}=modules['js/state.js']
    const {styles,numberSpecs,defaults,sets,colours}=modules['js/config.js']
    const {encode}=modules['js/export/artwork.js']
    const {plainText}=modules['js/core/asciiEngine.js']
    const {decode}=modules['js/editor/importer.js']
    const {draw}=modules['js/rendering/draw.js']
    const {measure}=modules['js/core/glyphs.js']
    await document.fonts.ready
    check(document.fonts.check('16px JetBrains'),'bundled font ready')
    check(measure(defaults,100,100).sorted[0].char===' ','density calibration')
    const canvas=document.createElement('canvas')
    canvas.width=240
    canvas.height=160
    const ctx=canvas.getContext('2d')
    const gradient=ctx.createLinearGradient(0,0,240,160)
    gradient.addColorStop(0,'black')
    gradient.addColorStop(1,'white')
    ctx.fillStyle=gradient
    ctx.fillRect(0,0,240,160)
    ctx.fillStyle='red'
    ctx.fillRect(40,40,70,70)
    const input=async(type)=>new File([await new Promise(r=>canvas.toBlob(r,type))],'test.'+type.split('/')[1],{type})
    for(const mime of ['image/png','image/jpeg','image/webp']){
      const img=await decode(await input(mime))
      check(img.width===240&&img.height===160,'decode '+mime)
    }
    const avif=Uint8Array.from(atob('AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAAD5bWV0YQAAAAAAAAAvaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAFBpY3R1cmVIYW5kbGVyAAAAAA5waXRtAAAAAAABAAAAHmlsb2MAAAAARAAAAQABAAAAAQAAASEAAAAWAAAAKGlpbmYAAAAAAAEAAAAaaW5mZQIAAAAAAQAAYXYwMUNvbG9yAAAAAGppcHJwAAAAS2lwY28AAAAUaXNwZQAAAAAAAAAQAAAAEAAAABBwaXhpAAAAAAMICAgAAAAMYXYxQ4EADAAAAAATY29scm5jbHgAAgACAAIAAAAAF2lwbWEAAAAAAAAAAQABBAECgwQAAAAebWRhdAoGGAz/2gCAMgwYAAAAUAAAAKmMvqw='),c=>c.charCodeAt(0))
    check((await decode(new File([avif],'white.avif',{type:'image/avif'}))).width===16,'AVIF decode')
    const gif=Uint8Array.from(atob('R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=='),c=>c.charCodeAt(0))
    check((await decode(new File([gif],'tiny.gif',{type:'image/gif'}))).width===1,'GIF first frame')
    const bmp=new Uint8Array(58)
    bmp.set([66,77,58,0,0,0,0,0,0,0,54,0,0,0,40,0,0,0,1,0,0,0,1,0,0,0,1,0,24])
    bmp[54]=255
    check((await decode(new File([bmp],'tiny.bmp',{type:'image/bmp'}))).height===1,'BMP decode')
    for(const invalid of ['test','GIF89aBad data']){
      let rejected=false
      try{await decode(new File([invalid],'wrong.png'))}catch{rejected=true}
      check(rejected,'reject '+invalid)
    }
    const files=new DataTransfer()
    files.items.add(await input('image/png'))
    get('picker').files=files.files
    get('picker').dispatchEvent(new Event('change'))
    await until(()=>session.loaded,'upload')
    await idle()
    result.processor=session.method
    check(session.grid.cols===140&&get('artwork').width>10,'file input to canvas')
    set('brightness',10,'input')
    set('brightness',20,'input')
    set('brightness',30,'input')
    set('brightness',30)
    click('undo')
    check(history.value.brightness===0,'single undo for continuous slider')
    click('redo')
    check(history.value.brightness===30,'redo slider')
    click('reset')
    for(const style of styles){
      set('style',style)
      await idle()
      check(session.grid.settings.style===style&&session.grid.letters.some(v=>v!==' '),'render '+style)
    }
    for(const id of Object.keys(numberSpecs)){
      if(!get(id)) {
        const parent=Object.entries(modules['js/config.js'].special).find(([,keys])=>keys.includes(id))
        set('style',parent[0])
      }
      const [,min,max,,initial]=numberSpecs[id]
      set(id+'Value',max+50)
      if(history.value[id]!==max) throw Error('Max validation '+id)
      set(id+'Value',min-50)
      if(history.value[id]!==min) throw Error('Min validation '+id)
      get(id).dispatchEvent(new MouseEvent('dblclick',{bubbles:true}))
      if(history.value[id]!==initial) throw Error('Reset '+id)
    }
    check(true,'bounds and reset for all numeric sliders')
    click('reset')
    for(const colour of colours) {
      set('colour',colour)
      if(history.value.colour!==colour) throw Error(colour)
    }
    for (const key of Object.keys(sets)){
      set('set',key)
      if(history.value.set!==key) throw Error(key)
    }
    check(true,'all colour modes and character sets selectable')
    click('reset')
    set('preset','Poetry')
    set('text','i love u <&> ','input')
    get('text').dispatchEvent(new Event('blur'))
    await idle()
    const grid=session.grid
    const txt=plainText(grid)
    check(txt.startsWith('i love u <&> i love u <&> '),'custom phrase order')
    click('plus')
    click('compare')
    await frame()
    check(session.grid===grid&&!get('split').hidden,'zoom and compare preserve grid')
    click('art')
    click('fit')
    await frame()
    const w=get('artwork').width,h=get('artwork').height
    const options={width:w,height:h,background:true,colours:true,quality:92}
    for(const format of ['PNG','JPEG','WEBP','SVG','HTML','TXT']){
      const blob=await encode(grid,{...options,format})
      if(format==='HTML'||format==='SVG'){
        const text=await blob.text()
        if(!text.includes('&lt;')||text.includes('<script')) throw Error(format+' escaping')
      } else if(format==='TXT'){
        if(await blob.text()!==txt) throw Error('TXT mismatch')
      } else {
        const img=await decode(blob)
        if(img.width!==w||img.height!==h) throw Error('Dimensions '+format)
        if(format==='PNG'){
          const bytes=c=>c.getContext('2d').getImageData(0,0,w,h).data
          const rendered=bytes(img)
          const expected=bytes(draw(document.createElement('canvas'),grid,w,h))
          check(rendered.every((v,i)=>v===expected[i]),'lossless PNG round-trip')
          const preview=bytes(get('artwork'))
          let error=0
          for(let i=0;i<preview.length;i++) error+=Math.abs(preview[i]-rendered[i])
          result.previewMeanError=error/preview.length
          check(result.previewMeanError<4,'preview matches export at display size')
        }
      }
      check(blob.size>100,'encode '+format)
    }
    const transparent=await decode(await encode(grid,{...options,format:'PNG',background:false}))
    const rgba=transparent.getContext('2d').getImageData(0,0,w,h).data
    check(rgba.some((value,i)=>i%4===3&&value===0),'PNG transparency')
    click('leftToggle')
    check(get('left').clientWidth===0,'collapse artwork panel')
    click('leftToggle')
    click('rightToggle')
    check(get('right').clientWidth===0,'collapse adjustments panel')
    click('rightToggle')
    document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'b',bubbles:true}))
    await frame()
    check(!get('split').hidden,'comparison shortcut')
    get('split').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}))
    await frame()
    check(get('split').getAttribute('aria-valuenow')==='51','move divider with keyboard')
    click('art')
    click('export')
    set('format','TXT')
    check(get('dialog').open,'export UI')
    click('close')
    document.querySelector('.presetTools button').click()
    get('body').querySelector('input').value='Saved words'
    get('body').querySelector('button').click()
    check(JSON.parse(localStorage.getItem('charcoal.presets'))[0][1].text===history.value.text,'custom preset written')
    click('reset')
    set('preset','Saved words')
    check(history.value.text==='i love u <&> ','custom preset applied')
    const json=new DataTransfer()
    json.items.add(new File([JSON.stringify({settings:{...defaults,brightness:26},name:'Sunlight'})],'contrast.json',{type:'application/json'}))
    get('presetFile').files=json.files
    get('presetFile').dispatchEvent(new Event('change'))
    await until(()=>get('dialog').open,'open preset import')
    get('body').querySelector('button').click()
    check(history.value.brightness===26&&get('preset').value==='Sunlight','import JSON preset')
    const fontBytes=atob(document.querySelector('style').textContent.match(/base64,([A-Za-z0-9+/=]+)/)[1])
    const fontInput=new DataTransfer()
    fontInput.items.add(new File([Uint8Array.from(fontBytes,c=>c.charCodeAt(0))],'test.ttf'))
    get('fontFile').files=fontInput.files
    get('fontFile').dispatchEvent(new Event('change'))
    await until(()=>history.value.font==='Local test.ttf','font upload')
    await idle()
    check(session.grid.font.includes('Local test.ttf'),'custom font rendered')
    const settings=()=>JSON.stringify(history.value)
    const before=settings()
    click('random')
    click('undo')
    check(settings()===before,'randomisation undo')
    click('home')
    check(!session.loaded&&!session.image&&!session.grid,'close image')
    const incoming=new DataTransfer()
    incoming.items.add(await input('image/png'))
    const drop=new DragEvent('drop',{dataTransfer:incoming})
    document.dispatchEvent(drop)
    await until(()=>session.loaded,'drop image: '+get('toast').textContent)
    await idle()
    check(session.filename==='test.png','drop image')
    click('home')
    const paste=new ClipboardEvent('paste',{clipboardData:incoming,bubbles:true})
    document.body.dispatchEvent(paste)
    await until(()=>session.loaded,'paste image')
    await idle()
    check(session.filename==='test.png','paste image')
    click('home')
    click('sample')
    await idle()
    check(session.image.width===1440,'generated sample')
    check(!performance.getEntriesByType('resource').some(item=>/^https?:/.test(item.name)),'no HTTP requests during workflow')
    result.count=result.passed.length
    result.done=true
  } catch(e){result.errors.push(String(e),e.stack)}
  clearInterval(pulse)
  update()
})()
