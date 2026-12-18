// Optional single-file edition. Each source module keeps its own scope.
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {resolve,dirname,relative} from 'node:path'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../',import.meta.url))
const read=(name)=>readFile(resolve(root,name),'utf8')
async function bundle(entry){
  const modules=new Map()
  const key=file=>JSON.stringify(relative(root,file).replaceAll('\\','/'))
  async function visit(file){
    if(modules.has(file)) return
    let code=await read(file)
    for(const [line,symbols,path] of code.matchAll(/^import (\{[^}]+\}) from '([^']+)'$/gm)){
      const dependency=resolve(dirname(file),path)
      await visit(dependency)
      code=code.replace(line,()=> 'const '+symbols.replaceAll(' as ',':')+'=modules['+key(dependency)+']')
    }
    const exports=Array.from(code.matchAll(/^export (?:async )?(?:class|function|const) ([\w$]+)/gm),match=>match[1])
    code=code.replace(/^export /gm,'')
    modules.set(file,'modules['+key(file)+']=(()=>{\n'+code+'\nreturn {'+exports.join(',')+'}\n})()')
  }
  await visit(resolve(root,entry))
  return 'const modules={}\n'+[...modules.values()].join('\n')
}
const worker=await bundle('js/core/imageWorker.js')
const main=(await bundle('js/main.js')).replace("{type:'module'}","{type:'classic'}").replace("new URL('../core/imageWorker.js',import.meta.url)",
  ()=> 'URL.createObjectURL(new Blob(['+JSON.stringify(worker)+'],{type:"text/javascript"}))')
const data=async (file,mime)=>'data:'+mime+';base64,'+(await readFile(resolve(root,file))).toString('base64')
const css=(await Promise.all(['main','editor','responsive'].map(name=>read('css/'+name+'.css')))).join('\n')
const license=await read('assets/fonts/OFL.txt')
const html=(await read('index.html'))
  .replace('</head>',()=>'<script type="text/plain" id="fontLicense">'+license+'</script>\n</head>')
  .replaceAll('assets/mark.svg',await data('assets/mark.svg','image/svg+xml'))
  .replace(/  <link rel="stylesheet".*\n/g,'')
  .replace('<script type="module" src="js/main.js"></script>','')
  .replace('</head>','<style>'+css.replace('../assets/fonts/jetBrainsMono.ttf',await data('assets/fonts/jetBrainsMono.ttf','font/ttf'))+'</style>\n</head>')
  .replace("default-src 'self';","default-src 'none'; script-src 'unsafe-inline';")
  .replace('</body>',()=>'<script type="module">\n'+main.replace(/<\/script/gi,'<\\/script')+'\n</script>\n</body>')
const out=resolve(process.argv[2]||'dist/charcoal.html')
await mkdir(dirname(out),{recursive:true})
await writeFile(out,html)
console.log(out)



