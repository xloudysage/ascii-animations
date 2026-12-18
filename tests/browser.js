import {existsSync} from 'node:fs'
import {mkdtemp,rm,readFile,writeFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {pathToFileURL} from 'node:url'
import {execFileSync,spawnSync} from 'node:child_process'
const browser=[process.env.CHROME_PATH,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe','/usr/bin/chromium','/usr/bin/google-chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(path=>path&&existsSync(path))
if(!browser) throw Error('Set CHROME_PATH to a Chromium executable.')
const temp=await mkdtemp(join(tmpdir(),'charcoal-qa-'))
try {
  const file=join(temp,'index.html')
  execFileSync(process.execPath,[resolve('tests/bundle.js'),file])
  const src=await readFile(file,'utf8')
  const tests=await readFile('tests/interaction.js','utf8')
  const startup=`<script>
    window.problems=[]
    addEventListener('error',event=>problems.push(event.message+' at '+event.lineno))
    addEventListener('unhandledrejection',event=>problems.push(String(event.reason)))
    addEventListener('securitypolicyviolation',event=>problems.push(event.violatedDirective))
    </script>`
  await writeFile(file,src.replace('<head>','<head>'+startup).replace('</script>\n</body>',()=>tests+'\n</script>\n</body>'))
  const run=spawnSync(browser,['--headless=new','--disable-background-networking','--no-first-run','--no-default-browser-check',
    '--user-data-dir='+join(temp,'profile'),'--window-size=1360,820','--virtual-time-budget=900000','--dump-dom',pathToFileURL(file).href],
    {windowsHide:true,encoding:'utf8',timeout:70000,maxBuffer:10000000})
  if(run.status!==0) throw Error(run.error?.message||run.stderr.slice(-500))
  const report=run.stdout.match(/<output id="qa">([^<]+)<\/output>/)?.[1]
  if(!report) throw Error('Browser exited without a test report.')
  const results=JSON.parse(decodeURIComponent(report))
  console.log(results)
  if(!results.done||results.errors.length) process.exitCode=1
}finally{
  await rm(temp,{recursive:true,force:true,maxRetries:5,retryDelay:300}).catch(()=>console.warn('Test profile locked in temp directory.'))
}

