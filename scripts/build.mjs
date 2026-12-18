import {mkdir,readFile,writeFile,copyFile} from 'node:fs/promises'
const files={}
for(const [name,type] of Object.entries({'index.html':'text/html','icon.svg':'image/svg+xml','night.css':'text/css','live.js':'text/javascript','scene.js':'text/javascript'})){
  files['/'+name]=[type,await readFile('public/'+name,'utf8')]
}
await mkdir('dist/server',{recursive:true})
await mkdir('dist/.openai',{recursive:true})
await copyFile('.openai/hosting.json','dist/.openai/hosting.json')
const key=(await readFile("sync-public.txt","utf8")).trim()
if (Buffer.from(key,'base64').length!==65) throw Error('missing public key')
await writeFile('dist/server/index.js','const VERIFY_KEY='+JSON.stringify(key)+';const FILES='+JSON.stringify(files)+';\n'+await readFile('worker.mjs','utf8'))
