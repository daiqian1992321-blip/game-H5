// One signed, replaceable snapshot. Public responses always enforce the observation TTL.
const pagesOrigin='https://daiqian1992321-blip.github.io'
const TTL = 180000
const keyName='now.json'
function from64(raw){
  return Uint8Array.from(atob(raw),v=>v.charCodeAt(0))
}
export async function update(request,bucket,now,publicKey=VERIFY_KEY) {
  const reply=status=>new Response(null,{status,headers:{'Cache-Control':'no-store'}})
  const sig=request.headers.get('X-Nightwave-Signature')||''
  if(!/^[A-Za-z0-9+/]{86}==$/.test(sig))return reply(401)
  const size=Number(request.headers.get('content-length'))
  if(!Number.isInteger(size)||size<=0||size>65536)return reply(413)
  const body=await request.text()
  if(body.length>65536)return reply(413)
  const pub=await crypto.subtle.importKey('raw',from64(publicKey),{name:'ECDSA',namedCurve:'P-256'},false,['verify'])
  const bytes=new TextEncoder().encode('nightwave-live-v1\n'+body)
  if(!await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},pub,from64(sig),bytes))return reply(401)
  let data
  try { data=JSON.parse(body) } catch {return reply(400)}
  if(!Number.isSafeInteger(data?.sent)||Math.abs(data.sent-now)>90000 ||
     !Array.isArray(data.rooms)||data.rooms.length>100)return reply(400)
  const clean=[]
  for(const item of data.rooms){
    if(!Number.isSafeInteger(item?.at)||item.at>data.sent||item.at>now+10000)return reply(400)
    const [room]=listing(JSON.stringify([item]),Math.max(now,item.at))
    if(!room)continue
    const copy={id:room.id,state:'live',at:item.at,name:room.name,avatar:room.avatar}
    if(room.minutes!==undefined)copy.start=item.start
    clean.push(copy)
  }
  if(!bucket)return reply(503)
  const prior=await bucket.head(keyName)
  if(prior && Number(prior.customMetadata?.sent)>=data.sent)return reply(409)
  const result=await bucket.put(keyName,JSON.stringify(clean),{
    customMetadata:{sent:String(data.sent)},onlyIf:prior?{etagMatches:prior.etag}:{etagDoesNotMatch:'*'}
  })
  return reply(result?204:409)
}
async function current(env) {
  const raw=env.BUCKET?await (await env.BUCKET.get(keyName))?.text():env.PREVIEW_ROOMS
  return listing(raw,Date.now())
}
export function listing(raw, now) {
  const rooms = []
  const seen = new Set()
  let entries
  try { entries = JSON.parse(raw || '[]') } catch { return rooms }
  if (!Array.isArray(entries)) return rooms
  for (const item of entries) {
    if (!item || typeof item.id !== 'string' || !/^[a-zA-Z0-9_.]{1,30}$/.test(item.id)) continue
    const id = item.id.toLowerCase()
    if (seen.has(id) || item.state !== 'live' || !Number.isSafeInteger(item.at) ||
        item.at > now || item.at + TTL <= now) continue
    seen.add(id)
    const room = {id:item.id, seconds:Math.floor((item.at + TTL - now)/1000)}
    if (room.seconds <= 0) continue
    if (typeof item.name === 'string') room.name = item.name.slice(0,80)
    if (Number.isSafeInteger(item.start) && item.start > 0 && item.start <= item.at) {
      room.minutes = Math.floor((now - item.start)/60000)
    }
    if(typeof item.avatar === 'string' && item.avatar.length < 1800) {
      try {
        const url = new URL(item.avatar)
        if (url.protocol === 'https:' && !url.username && !url.password && !url.port &&
           /\.(tiktokcdn|tiktokcdn-us|tiktokcdn-eu)\.com$/.test(url.hostname)) room.avatar=url.href
      } catch {}
    }
    rooms.push(room)
  }
  return rooms
}
export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname
    const headers = {
      'Cache-Control':'no-store, max-age=0','Referrer-Policy':'no-referrer',
      'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY',
      'Content-Security-Policy':"default-src 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'none'; base-uri 'none'; img-src 'self' https://*.tiktokcdn.com https://*.tiktokcdn-us.com https://*.tiktokcdn-eu.com; frame-src 'self'"
    }
    if(path==='/api/publish'&&request.method==='POST')return update(request,env.BUCKET,Date.now())
    if (!['GET','HEAD'].includes(request.method)) return new Response(null,{status:405,headers})
    if(path.startsWith('/creator/')){
      const room=(await current(env)).find(r=>'/creator/'+r.id===path)
      if(!room) return new Response(null,{status:404,headers})
      headers['Content-Security-Policy']="default-src 'none'; script-src https://www.tiktok.com/embed.js; frame-src https://www.tiktok.com; style-src 'unsafe-inline'; frame-ancestors 'self' https://daiqian1992321-blip.github.io; base-uri 'none'"
      delete headers['X-Frame-Options']
      headers['Content-Type']='text/html; charset=utf-8'
      const id=room.id
      const markup='<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0"><blockquote class="tiktok-embed" cite="https://www.tiktok.com/@'+id+'" data-unique-id="'+id+'" data-embed-type="creator" data-embed-from="oembed" style="margin:0;min-width:288px"><section><a href="https://www.tiktok.com/@'+id+'" target="_blank" rel="noopener noreferrer">@'+id+'</a></section></blockquote><script async src="https://www.tiktok.com/embed.js"></script></body></html>'
      return new Response(request.method==='HEAD'?null:markup,{headers})
    }
    if(path==='/rooms.json'){
      headers['Vary']='Origin'
      if(request.headers.get('Origin')===pagesOrigin){
        headers['Access-Control-Allow-Origin']=pagesOrigin
      }
    }
    const asset=path.startsWith('/live/')?path.slice(5):path
    const entry = path === '/rooms.json' ?
      ['application/json',JSON.stringify(await current(env))] :
      FILES[asset==='/'?'/index.html':asset]
    if(!entry) return new Response(null,{status:404,headers})
    headers['Content-Type']=entry[0]+'; charset=utf-8'
    return new Response(request.method==='HEAD'?null:entry[1],{headers})
  }
}
