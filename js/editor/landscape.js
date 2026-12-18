// A moving height field, sampled on a fixed lattice of type.
export function landscape(canvas) {
  const ctx = canvas.getContext('2d')
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const ramp = '   .·:;~=-+*x%#@'
  let width, height, size, last = 0, pending = 0
  const {sin, cos, exp, floor, abs, min, max} = Math
  function draw(t) {
    ctx.clearRect(0,0,width,height)
    ctx.font = size+'px JetBrains, monospace'
    ctx.fillStyle = '#fff'
    const cell = size * .62
    for (let col = 0; col < width / cell; col++) {
      const x = col * cell / width
      const edge = abs(x-.5)*2
      const ridge = .55 + .055*sin(x*13+t) + .095*cos(x*6.6-3.2) - .09*edge
      const noise = .02*sin(35*x+t) + .012*cos(56*x-t) + .007*sin(91*x)
      for (let row = 0; row < height/size; row++) {
        const y = row*size / height
        const v = y-ridge-noise
        const rand = (Math.imul((row*569+col*31)^9268,134775813)>>>0) / 4294967296
        const wave = .5+.5*sin(61*x+v*23+sin(19*x-v*13)*3+t)
        const crest = .5+.5*sin(15*x-6*v+cos(v*14+x*14+t)*2+3*t)
        const back = v+.1+.052*sin(x*14+1.1-t)+.03*cos(x*22)
        const front = v-.18+.073*cos(x*15-t)-.024*sin(x*35+2*t)
        let value = 0
        if (back>0) value = (.16+.31*wave)*exp(-8*back)
        if (v>0) value = (.15+.64*crest+.2*wave)*exp(-5*v)+.1*sin(v*45+12*x)
        if (front>0) value = (.19+.45*wave+.38*(1-crest))*exp(-9*front)
        value = max(0,value)*(.62+rand*.63) + (back>-.07 ? .055*rand : 0)
        const fade = min(1,edge*1.85+.07)*min(1,(1-y)*6)
        if (value < .06) continue
        ctx.globalAlpha = min(.8, (.16+value*.62)*fade)
        ctx.fillText(ramp[min(ramp.length-1,floor(2+value*15))],col*cell,row*size)
      }
    }
    ctx.globalAlpha = 1
  }
  function tick(now) {
    if (!canvas.clientWidth || document.hidden || motion.matches) { pending=0; return }
    if (now-last>115) { draw(now*.00013); last=now }
    pending=requestAnimationFrame(tick)
  }
  function resize() {
    width=canvas.clientWidth
    height=canvas.clientHeight
    if (!width || !height) return
    const scale=min(devicePixelRatio,2)
    canvas.width=width*scale
    canvas.height=height*scale
    ctx.setTransform(scale,0,0,scale,0,0)
    size=max(9,Math.round(width/155))
    draw(0)
    if (!pending) pending=requestAnimationFrame(tick)
  }
  new ResizeObserver(resize).observe(canvas)
  motion.addEventListener('change',resize)
  document.addEventListener('visibilitychange',resize)
  document.fonts.ready.then(resize)
}

// Generate an original moonlit landscape for instant experimentation.
export function sampleImage() {
  const canvas = document.createElement('canvas')
  canvas.width=1440
  canvas.height=1080
  const ctx=canvas.getContext('2d')
  const sky=ctx.createLinearGradient(0,0,0,1000)
  sky.addColorStop(0,'#090919')
  sky.addColorStop(.62,'#e4afa0')
  sky.addColorStop(1,'#0e171d')
  ctx.fillStyle=sky
  ctx.fillRect(0,0,1440,1080)
  let seed=271
  const random=()=> (seed=Math.imul(seed,16807)>>>0)/4294967296
  const glow=ctx.createRadialGradient(828,380,203,828,380,695)
  glow.addColorStop(0,'#f9c7a26b')
  glow.addColorStop(1,'#30203a00')
  ctx.fillStyle=glow
  ctx.fillRect(0,0,1440,1080)
  ctx.fillStyle='#fff4da'
  for(let i=0;i<315;i++){
    const size=1+random()**5*12
    ctx.fillRect(random()*1440,random()*465,size,size)
  }
  ctx.beginPath()
  ctx.arc(827,378,255,0,Math.PI*2)
  ctx.fill()
  ctx.save()
  ctx.clip()
  for(let i=0;i<115;i++){
    ctx.fillStyle=i%2?'#9a77662b':'#fff4daaa'
    ctx.beginPath()
    ctx.arc(567+random()*520,120+random()*520,4+random()**3*84,0,Math.PI*2)
    ctx.fill()
  }
  ctx.restore()
  for(let i=0;i<5;i++){
    const colours=['#927887','#705f76','#4c4964','#263044','#090b10']
    const shade=ctx.createLinearGradient(0,380+i*100,0,720+i*84)
    shade.addColorStop(0,colours[i])
    shade.addColorStop(1,['#cea398','#ac8891','#766783','#4c475e','#171927'][i])
    ctx.fillStyle=shade
    let rough=0
    for(let x=0;x<1440;x++){
      rough=.96*rough+random()*9-4.5
      const z=x/1440
      const y=455+108*i+rough-320*Math.abs(z-.52)+95*Math.sin(z*9+i*4)+26*Math.cos(z*33+i)
      ctx.fillRect(x,y,1,1080-y)
      if(i>1 && random()<.13){
        const h=(6+random()**4*95)*(i-1)/3
        for(let j=0;j<4;j++){
          ctx.beginPath()
          ctx.moveTo(x,y-h+j*h*.21)
          ctx.lineTo(x-h*.06*(j+1),y-h*.55+j*h*.21)
          ctx.lineTo(x+h*.06*(j+1),y-h*.55+j*h*.21)
          ctx.fill()
        }
      }
    }
  }
  const water=ctx.createLinearGradient(0,884,0,1080)
  water.addColorStop(0,'#b48e87')
  water.addColorStop(1,'#171c34')
  ctx.fillStyle=water
  ctx.fillRect(0,884,1440,196)
  for(let i=0;i<1300;i++){
    const y=random()
    const x=random()*1440
    ctx.fillStyle=Math.abs(x-827)<60+y*163?'#ffdfa97a':'#0c102a85'
    ctx.fillRect(x,884+y*196,random()*80,random()*8)
  }
  for(const side of [-1,1]){
    const start=side===1?0:1440
    const limit=side===1?540:375
    ctx.fillStyle='#121122'
    for(let i=0;i<limit;i++){
      const y=760+280*Math.sqrt(i/limit)+random()*6
      ctx.fillRect(start+i*side,y,1,1080-y)
      if(random()<.055){
        const h=(40+random()*440)*(1-i/limit)
        for(let j=0;j<7;j++){
          const x=start+i*side
          ctx.beginPath()
          ctx.moveTo(x,y-h+j*h*.13)
          ctx.lineTo(x-h*(.045+j*.021),y-h*.68+j*h*.13)
          ctx.lineTo(x+h*(.045+j*.021),y-h*.68+j*h*.13)
          ctx.fill()
        }
      }
    }
  }
  ctx.globalAlpha=.1
  for(let i=0;i<22000;i++){
    ctx.fillStyle=random()<.5?'white':'black'
    ctx.fillRect(random()*1440,random()*1080,random()*14,random()*11)
  }
  ctx.globalAlpha=1
  return canvas
}
