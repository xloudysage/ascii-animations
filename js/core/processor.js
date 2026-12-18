import {clamp} from '../config.js'

export const luminance=(r,g,b)=>.2126*r+.7152*g+.0722*b
export const byte=v=>clamp(v,0,255)

export function adjust(data,s) {
  const exposure=2**s.exposure
  const contrast=(100+s.contrast)/(100.1-s.contrast)*1.001
  const lut=new Float32Array(256)
  for(let i=0;i<256;i++) {
    let v=byte((i*exposure-127.5)*contrast+127.5+2.55*s.brightness)/255
    v=v**(1/s.gamma)
    lut[i]=byte(255*v+1.6*(s.highlights*v*v+s.shadows*(1-v)**2))
  }
  const result=new Uint8ClampedArray(data.length)
  for(let i=0;i<data.length;i+=4) {
    const lum=luminance(data[i],data[i+1],data[i+2])
    for(let channel=0;channel<3;channel++) {
      const c=data[i+channel]
      result[i+channel]=lut[Math.round(byte(c+(c-lum)*s.saturation/100))]
    }
    result[i+3]=data[i+3]
  }
  return result
}

export function smooth(data,w,h,s) {
  if(!s.blur&&!s.sharpness&&!s.noise) return data
  const out=new Uint8ClampedArray(data.length)
  const radius=Math.max(1,Math.ceil(s.blur))
  const temp=new Float32Array(data.length)
  for(let pass=0;pass<2;pass++) {
    const src=pass?temp:data
    const dst=pass?out:temp
    for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
      const idx=(y*w+x)*4
      let r=0,g=0,b=0,count=0
      for(let d=-radius;d<=radius;d++) {
        const j=pass?(clamp(y+d,0,h-1)*w+x)*4:(y*w+clamp(x+d,0,w-1))*4
        const weight=1-Math.max(0,Math.abs(d)-Math.max(1,s.blur))
        r+=src[j]*weight
        g+=src[j+1]*weight
        b+=src[j+2]*weight
        count+=weight
      }
      dst[idx]=r/count
      dst[idx+1]=g/count
      dst[idx+2]=b/count
      dst[idx+3]=data[idx+3]
    }
  }
  for(let i=0;i<out.length;i+=4) {
    const diff=Math.abs(out[i]-data[i])+Math.abs(out[i+1]-data[i+1])+Math.abs(out[i+2]-data[i+2])
    const weight=Math.max(Math.min(1,s.blur),s.noise/100*Math.exp(-diff/85))-s.sharpness/75
    for(let c=0;c<3;c++) out[i+c]=data[i+c]+(out[i+c]-data[i+c])*weight
  }
  return out
}

const bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5]
export function dither(pixels,w,h,method,strength) {
  if(method==='None' || !strength) return pixels
  const input=Float32Array.from(pixels)
  const out=new Float32Array(input.length)
  const spread=(x,y,error)=>{
    if(x>=0&&x<w&&y<h) input[y*w+x]+=error
  }
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
    const i=y*w+x
    const cut=method==='Ordered Bayer'?(bayer[(y%4)*4+x%4]+.5)*16:127.5
    const value=input[i]>=cut?255:0
    out[i]=pixels[i]+(value-pixels[i])*strength/100
    const e=input[i]-value
    if(method==='Floyd-Steinberg'){
      spread(x+1,y,e*7/16)
      spread(x-1,y+1,e*3/16)
      spread(x,y+1,e*5/16)
      spread(x+1,y+1,e/16)
    } else if(method==='Atkinson'){
      spread(x+1,y,e/8)
      spread(x+2,y,e/8)
      for(let j=-1;j<=1;j++) spread(x+j,y+1,e/8)
      spread(x,y+2,e/8)
    }
  }
  return out
}

export function sobel(values,w,h) {
  const strength=new Float32Array(values.length)
  const direction=new Uint8Array(values.length)
  const at=(x,y)=>values[clamp(y,0,h-1)*w+clamp(x,0,w-1)]
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){
    const a=at(x-1,y-1),b=at(x,y-1),c=at(x+1,y-1)
    const d=at(x-1,y),f=at(x+1,y)
    const g=at(x-1,y+1),j=at(x,y+1),k=at(x+1,y+1)
    const dx=c+2*f+k-a-2*d-g
    const dy=g+2*j+k-a-2*b-c
    const i=y*w+x
    strength[i]=byte(Math.hypot(dx,dy)/2)
    direction[i]=(Math.round(Math.atan2(dy,dx)*4/Math.PI)+4)%4
  }
  return {strength,direction}
}
