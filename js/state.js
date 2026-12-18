import {defaults} from './config.js'

export class History {
  constructor(initial=defaults) { this.clear(initial) }
  clear(initial=defaults) {
    this.past=[]
    this.future=[]
    this.value={...initial}
    this.start=null
  }
  update(patch,continuous=false) {
    const next={...this.value,...patch}
    this.start??=this.value
    this.value=next
    if (!continuous) this.finish()
  }
  finish() {
    if (this.start && Object.keys(this.start).some(k=>this.value[k]!==this.start[k])) {
      this.past.push(this.start)
      if (this.past.length>150) this.past.shift()
      this.future=[]
    }
    this.start=null
  }
  move(back) {
    this.finish()
    const [from,to]=back?[this.past,this.future]:[this.future,this.past]
    if (!from.length) return
    to.push(this.value)
    this.value=from.pop()
  }
}
export const history=new History()
export const session={image:null,filename:'',grid:null,elapsed:0,method:'Canvas 2D',loaded:false}
export const randomSettings={category:'Everything',strength:72,seed:null,locks:new Set(),lockedGroups:new Set()}
