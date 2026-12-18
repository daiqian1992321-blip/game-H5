import test from 'node:test'
import assert from 'node:assert/strict'
import app,{listing} from '../dist/server/index.js'
const now=Date.now()
const valid={id:'demo.test',name:'Test',state:'live',at:now-20000,start:now-605000,private:'NO'}
test('only confirmed fresh streams and permitted fields',()=>{
 const result=listing(JSON.stringify([valid,valid,{...valid,id:'offline',state:'offline'},{...valid,id:'unknown',state:'unknown'},{...valid,id:'gone',at:now-180000},{...valid,id:'future',at:now+10},{...valid,id:'invalid/user'}]),now)
 assert.deepEqual(result,[{id:'demo.test',name:'Test',minutes:10,seconds:160}])
 assert.deepEqual(listing('invalid',now),[])
 assert.deepEqual(listing('',now),[])
})
test('images restricted to approved TikTok CDN domains',()=>{
 const pic=avatar=>listing(JSON.stringify([{...valid,avatar}]),now)[0].avatar
 assert(!pic('https://a.tiktokcdn.com.fake.example/1'))
 assert(pic('https://a.tiktokcdn.com/1'))
})
test('read-only routes, public assets, expiry and no cache',async()=>{
 const request=(path,method='GET')=>app.fetch(new Request('https://example.org'+path,{method}),{})
 for(const path of ['/','/live/','/night.css','/scene.js','/live.js','/icon.svg','/rooms.json']){
  const r=await request(path)
  assert.equal(r.status,200)
  assert.match(r.headers.get('cache-control'),/no-store/)
 }
 assert.deepEqual(await (await request('/rooms.json')).json(),[])
 for(const path of ['/api/channels','/worker.mjs','/.git/config','/creator/demo','/accounts.csv'])assert.equal((await request(path)).status,404)
 assert.equal((await request('/rooms.json','POST')).status,405)
})

import {update} from '../dist/server/index.js'
import {generateKeyPairSync,sign} from 'node:crypto'
const keys=generateKeyPairSync('ec',{namedCurve:'prime256v1'})
const pub=keys.publicKey.export({format:'der',type:'spki'}).subarray(-65).toString('base64')
function packet(sent,rooms,alter=false){
 const body=JSON.stringify({sent,rooms})
 const signature=sign('sha256',Buffer.from('nightwave-live-v1\n'+body),{key:keys.privateKey,dsaEncoding:'ieee-p1363'}).toString('base64')
 return new Request('https://example.org/api/publish',{method:'POST',body:alter?body+' ':body,headers:{'X-Nightwave-Signature':signature,'content-length':String(Buffer.byteLength(body))}})
}
test('signed publishing, schema isolation, replay blocking and live removal',async()=>{
 const store={
  async head(){return this.entry},
  async put(key,body,opts){this.entry={...opts,etag:'v1',text:async()=>body};return this.entry},
  async get(){return this.entry}
 }
 const read=async()=> (await app.fetch(new Request('https://example.org/rooms.json'),{BUCKET:store})).json()
 const send=async req=>(await update(req,store,now,pub)).status
 assert.equal(await send(new Request('https://example.org/api/publish',{method:'POST'})),401)
 assert.equal(await send(packet(now,[valid],true)),401)
 assert.equal(await send(packet(now-91000,[])),400)
 const record={...valid,avatar:'https://test.tiktokcdn.com/head.jpg'}
 assert.equal(await send(packet(now,[record,{...valid,id:'stopped',state:'offline'}])),204)
 assert.equal((await read())[0].avatar,record.avatar)
 assert.equal((await read()).length,1)
 assert(!JSON.stringify(await store.entry.text()).includes('private'))
 assert.equal(await send(packet(now,[])),409)
 assert.equal(await send(packet(now+1,[])),204)
 assert.deepEqual(await read(),[])
 assert.equal(await send(packet(now,[valid])),409)
})

test('Pages serves its own assets and reads only the public listings across origins',async()=>{
 const base='https://daiqian1992321-blip.github.io/game-H5/'
 const origin=new URL(base).origin
 const get=(path,source=origin)=>app.fetch(new Request('https://example.org'+path,{headers:{Origin:source}}),{})
 const html=await (await get('/')).text()
 assert(html.includes('rel="canonical" href="'+base+'"'))
 for(const [,url] of html.matchAll(/(?:src|href)="(\.\/[^"]*)"/g)){
   assert(new URL(url,base).href.startsWith(base))
   assert.equal((await get('/live/'+url.slice(2))).status,200)
 }
 const live=await get('/rooms.json')
 assert.equal(live.headers.get('Access-Control-Allow-Origin'),origin)
 assert.equal((await get('/rooms.json','https://other.example')).headers.get('Access-Control-Allow-Origin'),null)
 assert.equal((await get('/api/publish')).headers.get('Access-Control-Allow-Origin'),null)
 assert.equal((await get('/worker.mjs')).status,404)
})
