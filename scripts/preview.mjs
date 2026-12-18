import {createServer} from 'node:http'
import app from '../dist/server/index.js'
const demo=process.argv.includes('--fixture')
const port=demo?4192:4191
const server=createServer(async(req,res)=>{
  const sample={id:'demo_only',name:'ช่องทดสอบ',state:'live',at:Date.now(),start:Date.now()-13*60000}
  const response=await app.fetch(new Request('http://127.0.0.1:'+port+req.url,{method:req.method}),demo?{PREVIEW_ROOMS:JSON.stringify([sample])}:{})
  res.writeHead(response.status,Object.fromEntries(response.headers))
  res.end(Buffer.from(await response.arrayBuffer()))
})
server.listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port))
