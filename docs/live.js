const $=selector=>document.querySelector(selector)
const publicSite=new URL('https://daiqian1992321-blip.github.io/game-H5/')
const apiBase=location.origin===publicSite.origin?'https://nightwave-live-th.daiqian1992321.chatgpt.site':''
let lastCards=''
const words={
 th:{share:'แชร์',watch:'ดูไลฟ์เกม',play:'เล่นไปด้วยกัน',hint:'เลือกห้องที่ชอบ แล้วแตะเพื่อดูไลฟ์บน TikTok',now:'กำลังไลฟ์',go:'เลือกห้องไลฟ์',refresh:'รีเฟรช',legal:'Nightwave เป็นเว็บไซต์อิสระ ไม่ใช่ส่วนหนึ่งของ TikTok',empty:'ยังไม่มีไลฟ์ให้ดูตอนนี้',later:'แวะกลับมาดูรอบถัดไปนะ',error:'โหลดรายการไลฟ์ไม่ได้',retry:'ลองรีเฟรชอีกครั้ง',view:'ดูไลฟ์บน TikTok',profile:'ดูโปรไฟล์ TikTok',updated:'ยังไม่มีไลฟ์ใหม่',done:'อัปเดตรายการแล้ว',copied:'คัดลอกลิงก์แล้ว',min:'นาที',duration:'ไลฟ์มาแล้ว',title:'ไลฟ์เกมบน TikTok'},
 zh:{share:'分享',watch:'看游戏直播',play:'一起玩',hint:'选一个喜欢的直播间，点进 TikTok 一起玩。',now:'正在直播',go:'选择直播间',refresh:'刷新',legal:'Nightwave 是独立网站，与 TikTok 无隶属关系。',empty:'暂时没有可看的直播',later:'晚点再来看看吧。',error:'直播列表加载失败',retry:'请刷新重试。',view:'进入 TikTok 直播间',profile:'查看 TikTok 主页',updated:'暂时没有新直播',done:'列表已刷新',copied:'链接已复制',min:'分钟',duration:'已开播',title:'TikTok 游戏直播'}
}
let lang='th', rooms=[], failed=false, loading=false, expiry,notice
try{if(localStorage.getItem('nightwave-lang')==='zh')lang='zh'}catch{}
const t=k=>words[lang][k]
function toast(key){
 clearTimeout(notice)
 $('#toast').textContent=t(key)
 $('#toast').hidden=false
 notice=setTimeout(()=>$('#toast').hidden=true,2400)
}
function profile(id){
 const dialog=$('#profile')
 const frame=document.createElement('iframe')
 frame.setAttribute('sandbox','allow-scripts allow-popups allow-popups-to-escape-sandbox')
 frame.title=t('profile')
 frame.src=apiBase+'/creator/'+id
 const anchor=document.createElement('a')
 anchor.href='https://www.tiktok.com/@'+id
 anchor.target='_blank'
 anchor.rel='noopener noreferrer'
 anchor.textContent=t('profile')+' · @'+id
 $('#embed').replaceChildren(frame,anchor)
 dialog.dataset.user=id
 dialog.showModal()
}
$('#close').onclick=()=>$('#profile').close()
$('#profile').onclose=()=>$('#embed').replaceChildren()
function card(r){
 const article=document.createElement('article')
 article.innerHTML='<a class="room" target="_blank" rel="noopener noreferrer"><div class="who"><div><span class="live">LIVE</span><h3 dir="auto"></h3><p class="meta"></p></div></div><div class="watch"></div></a><button class="profile"></button>'
 const find=s=>article.querySelector(s)
 find('.room').href='https://www.tiktok.com/@'+r.id+'/live'
 find('.room').onclick=e=>{if(Date.now()>=r.until){e.preventDefault();render()}}
 if(r.avatar){
   const pic=new Image(68,68)
   pic.alt=''
   pic.referrerPolicy='no-referrer'
   pic.onload=()=>find('.who').prepend(pic)
   pic.src=r.avatar
 }
 find('h3').textContent=r.name||'@'+r.id
 const meta=r.name?['@'+r.id]:[]
 if(r.minutes>0)meta.push(t('duration')+' '+(r.minutes+Math.floor((Date.now()-r.loaded)/60000))+' '+t('min'))
 find('.meta').textContent=meta.join(' · ')
 find('.watch').textContent=t('view')
 find('button').textContent=t('profile')
 find('button').onclick=()=>profile(r.id)
 return article
}
function render(){
 clearTimeout(expiry)
 const now=Date.now()
 rooms=rooms.filter(r=>r.until>now)
 if($('#profile').open&&!rooms.some(r=>r.id===$('#profile').dataset.user))$('#profile').close()
 const active=rooms.length>0
 document.documentElement.lang=lang
 document.title='Nightwave · '+t('title')
 $('#language span').textContent=lang==='th'?'中文':'ไทย'
 document.querySelectorAll('[data-t]').forEach(el=>el.textContent=t(el.dataset.t))
 document.body.classList.toggle('active',active)
 $('#count').hidden=failed||loading&&!active
 $('#count').textContent=rooms.length
 $('#join').hidden=!active
 $('#empty').hidden=active
 $('#message').textContent=failed?t('error'):t('empty')
 $('#detail').textContent=failed?t('retry'):t('later')
 const stamp=JSON.stringify([lang,rooms.map(({id,name,minutes,avatar})=>[id,name,minutes,avatar])])
 if(stamp!==lastCards){
   $('#cards').replaceChildren(...rooms.map(card))
   lastCards=stamp
 }
 if(active)expiry=setTimeout(render,Math.max(10,Math.min(...rooms.map(r=>r.until-now),60000)))
}
async function refresh(manual=false){
 if(loading)return
 const started=Date.now()
 loading=true
 $('#refresh').disabled=true
 try{
   const controller=new AbortController()
   const timer=setTimeout(()=>controller.abort(),8000)
   try{
    const response=await fetch(apiBase+'/rooms.json',{credentials:'omit',cache:'no-store',signal:controller.signal})
    if(!response.ok)throw Error()
    const list=await response.json()
    rooms=list.map(r=>{
      const existing=rooms.find(prev=>prev.id===r.id)
      return Object.assign(existing||{},r,{avatar:r.avatar,name:r.name,minutes:r.minutes,loaded:started,until:started+1000*r.seconds})
    })
    failed=false
   }finally{clearTimeout(timer)}
 }catch{rooms=rooms.filter(r=>r.until>Date.now());failed=rooms.length===0}
 loading=false
 $('#refresh').disabled=false
 render()
 if(manual&&!failed)toast(rooms.length?'done':'updated')
}
$('#refresh').onclick=()=>refresh(true)
$('#language').onclick=()=>{
 lang=lang==='th'?'zh':'th'
 try{localStorage.setItem('nightwave-lang',lang)}catch{}
 $('#toast').hidden=true
 render()
}
$('#share').onclick=async()=>{
 const url=publicSite.href
 try{
   if(navigator.share){await navigator.share({title:document.title,url});return}
   await navigator.clipboard.writeText(url)
   toast('copied')
 }catch(e){
   if(e.name==='AbortError')return
   $('#copy input').value=url
   $('#copy').showModal()
   $('#copy input').select()
 }
}
$('#done').onclick=()=>$('#copy').close()
window.addEventListener('pageshow',e=>{if(e.persisted){render();refresh()}})
document.addEventListener('visibilitychange',()=>{if(!document.hidden){render();refresh()}})
setInterval(()=>{if(!document.hidden)refresh()},30000)
refresh()
