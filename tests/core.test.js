import test from 'node:test'
import assert from 'node:assert/strict'
import {numberSpecs,normalise,defaults,styles,modes,presets,readPreset,dithers,colours,sets} from '../js/config.js'
import {History} from '../js/state.js'
import {segment,sortCoverage,gridRows,sequence} from '../js/core/glyphs.js'
import {luminance,adjust,dither,sobel,smooth} from '../js/core/processor.js'
import {convert,place,braille,plainText} from '../js/core/asciiEngine.js'
import {randomise} from '../js/core/randomiser.js'
import {encode,escapeText} from '../js/export/artwork.js'

const chars=segment('i love u ')
const sorted=sortCoverage([{char:'X',coverage:100},{char:' ',coverage:0},{char:'.',coverage:10}])
const grid={cols:9,rows:4,cellWidth:9,cellHeight:16,chars,sorted}
const bytes=count=>Uint8ClampedArray.from({length:count*4},(_,i)=>i%4===3?255:i*21%256)
test('Rec. 709 luminance and aspect correction', () => {
  assert.equal(luminance(100,0,0),21.26)
  assert.equal(luminance(0,100,0),71.52)
  assert.ok(Math.abs(luminance(255,255,255)-255)<1e-5)
  assert.equal(gridRows(1920,1080,160,9,18),45)
  assert.equal(gridRows(10,1,12,1,64),1)
})
test('glyph coverage, segmentation and blank fallback', () => {
  assert.deepEqual(sorted.map(s=>s.char),[' ','.','X'])
  assert.deepEqual(segment('a\u0301👩‍💻 🏞️'),['a\u0301','👩‍💻',' ','🏞️'])
  assert.deepEqual(sequence({...defaults,set:'Custom text',text:'   '}),segment(sets['Classic ASCII']))
})
test('all placements preserve their intended order across repeated renders', () => {
  for (const mode of modes) {
    const run = () => Array.from({length:18},(_,i)=>place(mode,i,i/17,chars,sorted,42)).join('')
    assert.equal(run(),run())
    if (mode === 'Hybrid'||mode === 'Sequential') assert.equal(run(),'i love u i love u ')
    if (mode === 'Luminance') assert.equal(run().at(-1),'X')
  }
})
test('hybrid TXT preserves phrases, line breaks and trailing spaces', async () => {
  const output=convert(bytes(36),{...defaults,mode:'Hybrid'},grid)
  assert.equal(plainText(output),Array(4).fill('i love u ').join('\n'))
  assert.equal(await (await encode(output,{format:'TXT'})).text(),plainText(output))
})
test('eight Braille dot locations follow Unicode bit order', () => {
  for (const [i,v] of [1,8,2,16,4,32,64,128].entries()) {
    const data = new Array(8).fill(0)
    data[i] = 255
    assert.equal(braille(data,128).codePointAt(0),10240+v)
  }
})
test('image adjustment is non-destructive and keeps alpha', () => {
  const data = bytes(36), copy = data.slice()
  assert.deepEqual(adjust(data,defaults),copy)
  assert.notDeepEqual(adjust(data,{...defaults,brightness:20}),copy)
  for (const key of ['blur','sharpness','noise']) {
    const result = smooth(data,9,4,{...defaults,[key]:key === 'blur' ? 1 : 100})
    assert.notDeepEqual(result,data)
    assert.equal(result[3],data[3])
  }
  assert.deepEqual(data,copy)
})
test('four distinct dithering algorithms without input mutation', () => {
  const pixels = Float32Array.from({length:64},(_,i)=>i*39%256)
  const copy = pixels.slice()
  const results = dithers.map(method=>dither(pixels,8,8,method,100))
  assert.equal(new Set(results.map(a=>a.join())).size,5)
  for (const result of results.slice(1)) assert.ok(result.every(v=>v===0||v===255))
  assert.deepEqual(pixels,copy)
})
test('Sobel detects vertical boundaries without wraparound', () => {
  const {strength,direction}=sobel([0,0,255,0,0,255,0,0,255],3,3)
  assert.equal(strength[3],0)
  assert.equal(strength[4],255)
  assert.equal(direction[4],0)
})
test('each style produces a unique, reproducible render', () => {
  const signatures = new Set()
  for (const style of styles) {
    const data = bytes(style === 'Braille' ? 36*8 : 36), s = {...defaults,style}
    const g = {...grid,chars:sequence(s)}
    g.sorted = [...new Set(g.chars)].map((char,coverage)=>({char,coverage}))
    const a = convert(data,s,g)
    assert.deepEqual(a,convert(data,s,g))
    assert.equal(a.letters.length,36)
    assert.ok(a.alpha.every(v=>v>=0&&v<=1))
    signatures.add([a.letters,a.alpha,a.dx,a.radius].join('|'))
  }
  assert.equal(signatures.size,12)
})
test('every colour mode and numeric bound', () => {
  for (const colour of colours) {
    const gridOut = convert(bytes(36),{...defaults,colour},grid)
    assert.ok(gridOut.inks.every(ink=>/^#[0-9a-f]{6}$/i.test(ink)))
    assert.equal(gridOut.backgroundAlpha,colour === 'Transparent' ? 0 : 1)
  }
  for (const [key,[,min,max,,fallback]] of Object.entries(numberSpecs)) {
    assert.equal(normalise(key,max+1000),max)
    assert.equal(normalise(key,min-1000),min)
    assert.equal(normalise(key,NaN),fallback)
  }
})
test('presets round trip and reject mismatched types and invalid palette', () => {
  for (const preset of Object.values(presets)) {
    const value = {...defaults,...preset}
    assert.deepEqual(readPreset(JSON.parse(JSON.stringify(value))),value)
  }
  for (const raw of [null,{},[],{style:'<img>'},{...defaults,gamma:'hi'},{...defaults,palette:'red'}]) assert.throws(()=>readPreset(raw))
})
test('same seed, locks and zero strength', () => {
  const options = {category:'Everything',seed:100,locks:new Set(['style']),lockedGroups:new Set(['Typography']),strength:88}
  const one = randomise(defaults,options)
  assert.deepEqual(one,randomise(defaults,options))
  assert.notDeepEqual(one,randomise(defaults,{...options,seed:110}))
  assert.equal(one.style,defaults.style)
  assert.equal(one.columns,defaults.columns)
  assert.deepEqual(defaults,randomise(defaults,{...options,strength:0}))
  for (let seed = 0; seed < 100; seed++) readPreset(randomise(defaults,{...options,seed}))
})
test('history groups drags and branches correctly', () => {
  const h = new History()
  for (let i = 0; i < 40; i++) h.update({brightness:i},true)
  h.finish()
  assert.equal(h.past.length,1)
  h.move(true)
  assert.equal(h.value.brightness,0)
  h.move(false)
  assert.equal(h.value.brightness,39)
  h.move(true)
  h.update({gamma:2})
  assert.equal(h.future.length,0)
})
test('SVG escapes markup and invalid raster sizes fail', async () => {
  const result = convert(bytes(36),{...defaults,mode:'Hybrid'},{...grid,chars:['<','&','>']})
  const data = await (await encode(result,{width:500,height:300,format:'SVG',background:true,colours:true})).text()
  assert.match(data,/&lt;/)
  assert.equal(escapeText('</script>'),'&lt;/script&gt;')
  await assert.rejects(encode(result,{format:'PNG',width:80000,height:80}))
})
