export function dimensions(grid) {
  return [Math.max(1,Math.round(grid.cellWidth*grid.cols)),Math.max(1,Math.round(grid.cellHeight*grid.rows))]
}

export function draw(canvas,grid,width,height,options={}) {
  const {left=0,top=0,fullWidth=width,fullHeight=height,background=true,colours=true}=options
  canvas.width=width
  canvas.height=height
  const ctx=canvas.getContext('2d')
  if(!ctx) throw Error('Canvas unavailable. Try a smaller output.')
  const {cols,rows,settings:s,cellWidth:cw,cellHeight:ch}=grid
  const sx=fullWidth/(cw*cols),sy=fullHeight/(ch*rows)
  if(background){
    ctx.fillStyle=colours?grid.background:'#000'
    ctx.globalAlpha=grid.backgroundAlpha
    ctx.fillRect(0,0,width,height)
  }
  ctx.setTransform(sx,0,0,sy,-left,-top)
  ctx.font=s.size+'px '+grid.font
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  const pad=Math.ceil(s.displace+4)
  const startX=Math.max(0,Math.floor(left/(cw*sx))-pad)
  const endX=Math.min(cols,Math.ceil((left+width)/(cw*sx))+pad)
  const startY=Math.max(0,Math.floor(top/(ch*sy))-2)
  const endY=Math.min(rows,Math.ceil((top+height)/(ch*sy))+2)
  for(let y=startY;y<endY;y++) for(let x=startX;x<endX;x++){
    const i=y*cols+x
    const letter=grid.letters[i]
    if(!grid.alpha[i]||letter===' '||letter==='⠀') continue
    let px=(x+.5+grid.dx[i])*cw,py=(y+.5+grid.dy[i])*ch
    const ink=colours?grid.inks[i]:'#fff'
    ctx.globalAlpha=grid.alpha[i]
    if(grid.radius[i]>0){
      ctx.fillStyle=ink
      ctx.beginPath()
      ctx.arc(px,py,grid.radius[i]*Math.min(cw,ch),0,Math.PI*2)
      ctx.fill()
      continue
    }
    if(s.rotation){
      ctx.save()
      ctx.translate(px,py)
      ctx.rotate(s.rotation*Math.PI/180)
      px=py=0
    }
    if(s.style==='Glitch' && colours && s.separation){
      const offset=cw*s.separation/140
      ctx.globalAlpha*=.55
      ctx.fillStyle='#00dfea'
      ctx.fillText(letter,px-offset,py,cw)
      ctx.fillStyle='#f60457'
      ctx.fillText(letter,px+offset,py,cw)
      ctx.globalAlpha=grid.alpha[i]
    }
    ctx.fillStyle=ink
    ctx.fillText(letter,px,py,cw)
    if(s.style==='Typewriter'){
      ctx.globalAlpha*=.35
      ctx.fillText(letter,px+cw*.075,py+ch*.04,cw)
    }
    if(s.rotation) ctx.restore()
  }
  return canvas
}
