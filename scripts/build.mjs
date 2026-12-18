import {mkdir,readFile,writeFile,copyFile} from 'node:fs/promises'
const files={}
for(const [name,type] of Object.entries({'index.html':'text/html','icon.svg':'image/svg+xml','night.css':'text/css','live.js':'text/javascript','scene.js':'text/javascript'})){
  files['/'+name]=[type,await readFile('public/'+name,'utf8')]
}
await mkdir('dist/server',{recursive:true})
await mkdir('dist/.openai',{recursive:true})
await copyFile('.openai/hosting.json','dist/.openai/hosting.json')
await writeFile('dist/server/index.js','const FILES='+JSON.stringify(files)+';\n'+await readFile('worker.mjs','utf8'))
