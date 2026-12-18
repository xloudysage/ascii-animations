export const sets = {
  'Classic ASCII':' .:-=+*#%@',
  'Detailed ASCII':" .'\"^,:;Il!i~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$",
  'Minimal ASCII':' .o#','Binary':'01','Numbers':'0123456789',
  'Alphabet':'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ',
  'Lowercase':'abcdefghijklmnopqrstuvwxyz','Uppercase':'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  'Punctuation':' .,:;!?@#$%&*()[]{}', 'Mathematical':' .·±×÷=≠≈√∑∏∞∫∆∂',
  'Unicode blocks':' ░▒▓█','Braille':' ⠁⠃⡇⣇⣧⣷⣿','Geometric':' .○◐●□▣■△▲◆',
  'Hearts':' ♡♥❤','Custom text':''
}
export const styles = ['Classic ASCII','Typewriter','Newspaper','Braille','Silhouette','Poetry portrait','Hand-drawn sketch','Binary','Unicode blocks','Edge outlines','Stippling','Glitch']
export const modes = ['Luminance','Sequential','Random','Hybrid']
export const colours = ['White on black','Black on white','Original RGB','Grayscale','Custom monochrome','Custom duotone','Custom palette','Matrix green','Amber terminal','Sepia','Inverted colours','Transparent']
export const dithers = ['None','Floyd-Steinberg','Ordered Bayer','Atkinson','Threshold']
export const fonts = ['JetBrains','Consolas','Courier New','monospace','serif','sans-serif']
export const numberSpecs = {
  columns:['Density',12,600,1,140],size:['Font size',6,64,1,16],spacing:['Letter spacing',-2,20,.25,0],
  leading:['Line height',.75,2.5,.05,1.15],aspect:['Cell aspect',.5,2,.05,1],rotation:['Rotation',-180,180,1,0],
  opacity:['Character opacity',0,100,1,100],backAlpha:['Background opacity',0,100,1,100],
  intensity:['Colour intensity',0,200,1,100],levels:['Colour levels',2,256,1,256],paletteSize:['Palette size',2,12,1,5],
  brightness:['Brightness',-100,100,1,0],contrast:['Contrast',-100,100,1,0],saturation:['Saturation',-100,200,1,0],
  gamma:['Gamma',.2,3,.05,1],exposure:['Exposure',-4,4,.1,0],sharpness:['Sharpness',0,200,1,0],
  blur:['Blur',0,8,.25,0],threshold:['Threshold',0,255,1,0],highlights:['Highlights',-100,100,1,0],
  shadows:['Shadows',-100,100,1,0],noise:['Noise reduction',0,100,1,0],
  edgeStrength:['Edge strength',0,300,1,100],edgeThreshold:['Edge threshold',0,255,1,30],
  ditherAmount:['Dither amount',0,100,1,75],ink:['Ink variation',0,100,1,36],
  offset:['Impression shift',0,100,1,22],dotSize:['Dot size',10,160,1,96],cutoff:['Cutoff',1,254,1,118],
  texture:['Texture',0,100,1,30],corruption:['Corruption',0,100,1,12],displace:['Displacement',0,80,1,8],
  separation:['RGB separation',0,100,1,30]
}
export const special = {
  Typewriter:['ink','offset'],Newspaper:['dotSize'],Braille:['cutoff'],Silhouette:['cutoff'],
  'Hand-drawn sketch':['texture'],Stippling:['dotSize'],Glitch:['corruption','displace','separation']
}
export const defaults = {
  style:styles[0], set:Object.keys(sets)[0], text:'i love u ', mode:modes[0], font:fonts[0],
  colour:colours[0], fg:'#ffffff',bg:'#000000', palette:'#14161c #354465 #8194a5 #d0c4b0 #fff6df',
  invert:false, edges:'Off',dither:'None',seed:42,
  ...Object.fromEntries(Object.entries(numberSpecs).map(([key,spec])=>[key,spec[4]]))
}
export const choices={style:styles,set:Object.keys(sets),mode:modes,font:fonts,colour:colours,edges:['Off','Combined','Edges only'],dither:dithers}
export const groups = {
  Characters:['set','mode'],Colours:['colour','fg','bg','palette','intensity','levels','paletteSize','opacity','backAlpha'],
  Typography:['columns','size','spacing','leading','aspect','rotation','font'],
  Adjustments:['brightness','contrast','saturation','gamma','exposure','sharpness','blur','threshold','highlights','shadows','noise','invert'],
  Style:['style'],Effects:['edges','edgeStrength','edgeThreshold','dither','ditherAmount',...new Set(Object.values(special).flat())]
}
export const presets = {
  'Classic terminal':{},'High detail':{columns:240,set:'Detailed ASCII',edges:'Combined',edgeStrength:30,sharpness:45},
  Minimal:{columns:78,set:'Minimal ASCII',contrast:24},
  Typewriter:{style:'Typewriter',colour:'Black on white',font:'Courier New',columns:110},
  Newspaper:{style:'Newspaper',colour:'Black on white',columns:96},
  'Monochrome portrait':{set:'Detailed ASCII',contrast:15,gamma:1.2,columns:172,edges:'Combined',edgeStrength:22},
  'Colour portrait':{colour:'Original RGB',set:'Detailed ASCII',saturation:25,columns:168,gamma:1.3},
  Braille:{style:'Braille',columns:96},Midnight:{colour:'Custom duotone',fg:'#c0d9ff',bg:'#0b101e',contrast:12},
  Sketch:{style:'Hand-drawn sketch',colour:'Black on white',columns:112},
  Poetry:{style:'Poetry portrait',set:'Custom text',mode:'Hybrid',columns:103},
  Binary:{style:'Binary',mode:'Random',columns:154},Silhouette:{style:'Silhouette',columns:105}
}
export function clamp(value,min,max) { return Math.max(min,Math.min(max,value)) }
export function normalise(key,value) {
  const [,min,max,step,fallback]=numberSpecs[key]
  if (!Number.isFinite(value)) return fallback
  return +clamp(min+Math.round((value-min)/step)*step,min,max).toFixed(4)
}
export function readPreset(raw) {
  const result={...defaults}
  if(!raw || typeof raw!=='object' || Array.isArray(raw) || !Object.hasOwn(raw,'style')) throw Error('Invalid charcoal preset.')
  for(const key of Object.keys(defaults)){
    if(!Object.hasOwn(raw,key)) continue
    const value=raw[key]
    if(typeof value!==typeof defaults[key] ||
      (Object.hasOwn(choices,key) && !choices[key].includes(value) && key!=='font') ||
      (['fg','bg'].includes(key) && !/^#[0-9a-f]{6}$/i.test(value)) ||
      (key==='palette' && !/^#[0-9a-f]{6}(\s+#[0-9a-f]{6}){1,11}$/i.test(value)) ||
      (key==='seed' && (!Number.isSafeInteger(value)||value<0||value>4294967295))) throw Error('Invalid preset field — '+key)
    result[key]=numberSpecs[key]?normalise(key,value):value
  }
  return result
}
