// Only the operator can set a manual release. No browser write routes or collector access.
const TTL = 180000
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
    if (!['GET','HEAD'].includes(request.method)) return new Response(null,{status:405,headers})
    if(path.startsWith('/creator/')){
      const room=listing(env.LIVE_ROOMS,Date.now()).find(r=>'/creator/'+r.id===path)
      if(!room) return new Response(null,{status:404,headers})
      headers['Content-Security-Policy']="default-src 'none'; script-src https://www.tiktok.com/embed.js; frame-src https://www.tiktok.com; style-src 'unsafe-inline'; frame-ancestors 'self'; base-uri 'none'"
      headers['X-Frame-Options']='SAMEORIGIN'
      headers['Content-Type']='text/html; charset=utf-8'
      const id=room.id
      const markup='<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0"><blockquote class="tiktok-embed" cite="https://www.tiktok.com/@'+id+'" data-unique-id="'+id+'" data-embed-type="creator" data-embed-from="oembed" style="margin:0;min-width:288px"><section><a href="https://www.tiktok.com/@'+id+'" target="_blank" rel="noopener noreferrer">@'+id+'</a></section></blockquote><script async src="https://www.tiktok.com/embed.js"></script></body></html>'
      return new Response(request.method==='HEAD'?null:markup,{headers})
    }
    const entry = path === '/rooms.json' ?
      ['application/json',JSON.stringify(listing(env.LIVE_ROOMS,Date.now()))] :
      FILES[path==='/' || path==='/live/'?'/index.html':path]
    if(!entry) return new Response(null,{status:404,headers})
    headers['Content-Type']=entry[0]+'; charset=utf-8'
    return new Response(request.method==='HEAD'?null:entry[1],{headers})
  }
}
