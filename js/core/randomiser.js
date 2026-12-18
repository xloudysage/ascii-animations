import {groups,choices,numberSpecs,normalise} from '../config.js'

export function hash(seed,index) {
  let n=seed^Math.imul(index+1,0x9e3779b1)
  n=Math.imul(n^(n>>>16),0x21f0aaad)
  n=Math.imul(n^(n>>>15),0x735a2d97)
  return ((n^(n>>>15))>>>0)/4294967296
}
const ranges={
  brightness:[-18,18],contrast:[-12,35],gamma:[.9,1.6],saturation:[-30,60],exposure:[-.35,.35],
  sharpness:[0,45],blur:[0,.5],threshold:[0,0],highlights:[-15,18],shadows:[-12,18],noise:[0,28],
  columns:[64,195],size:[10,24],spacing:[-.5,2],leading:[1,1.4],aspect:[.85,1.2],rotation:[-12,12],
  opacity:[78,100],backAlpha:[85,100],intensity:[80,130],levels:[8,256],edgeStrength:[15,75],
  edgeThreshold:[10,80],displace:[2,14],corruption:[4,20],cutoff:[78,175],dotSize:[66,110]
}
export function randomise(s,{seed,strength,category,locks,lockedGroups}) {
  let i=0
  const rand=()=>hash(seed,i++)
  const pick=values=>values[Math.floor(rand()*values.length)]
  const out={...s}
  if(!strength) return out
  out.seed=seed
  for(const [group,keys] of Object.entries(groups)) {
    if(lockedGroups.has(group) || (category!=='Everything' && group!==category)) continue
    for (const key of keys) {
      if(locks.has(key)) continue
      if(numberSpecs[key]){
        const [lo,hi]=ranges[key]||numberSpecs[key].slice(1,3)
        out[key]=normalise(key,s[key]+(lo+rand()*(hi-lo)-s[key])*strength/100)
      } else if(category===group || rand()<strength/100) {
        if(key==='fg') out[key]=pick(['#ffebb7','#ecfeff','#b1f4cb','#d3d0ff'])
        else if(key==='bg') out[key]=pick(['#0a0b10','#230f09','#102019'])
        else if(key==='invert') out[key]=rand()>.7
        else if(key==='palette') out[key]=pick(['#101519 #6c8996 #e0eee9','#130e16 #ca6060 #fff4c2'])
        else if(key==='edges') out[key]=pick(['Off','Combined'])
        else if(choices[key]) out[key]=pick(choices[key].filter(v=>v!==s[key]&& (v!=='Custom text'||s.text.trim())))
      }
    }
  }
  return out
}
