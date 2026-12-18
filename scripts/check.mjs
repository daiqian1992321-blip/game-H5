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
