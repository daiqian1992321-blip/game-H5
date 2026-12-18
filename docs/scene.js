(()=>{
 const c=document.querySelector('#sky').getContext('2d')
 let seed=725
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.floor(x),Math.floor(y),w,h)}
 function disk(x,y,r,color){
   for(let i=-r;i<=r;i++){let w=Math.round(Math.sqrt(r*r-i*i));box(x-w,y+i,2*w+1,1,color)}
 }
 const grad=c.createLinearGradient(0,0,0,150)
 ;['#101c4a','#293381','#5553b1','#c07dd1','#ffa0a7','#342767'].forEach((v,i)=>grad.addColorStop(i/5,v))
 box(0,0,288,192,grad)
 const halo=c.createRadialGradient(203,55,21,203,55,76)
 halo.addColorStop(0,'#7affffb0');halo.addColorStop(1,'#7affff00');box(115,0,180,145,halo)
 for(let i=0;i<150;i++){
   const x=rand()*288,y=rand()*84
   box(x,y,1,1,'#c5e9ff9e')
   if(i%16===0){box(x-2,y,5,1,'#97ebff');box(x,y-2,1,5,'#97ebff');box(x,y,1,1,'white')}
 }
 for(let j=0;j<26;j++)box(94+j,31-j*.45,2,1,'rgba(165,247,255,'+(1-j/26)+')')
 disk(203,55,29,'#9dfdee');disk(203,53,27,'#d1fff4')
 for(let j=0;j<17;j++){
  let x=rand()*310-35,y=46+rand()*46
  for(let k=0;k<6;k++)box(x+rand()*30,y+rand()*7,Math.ceil(rand()*36),2,'#ffc5f03b')
 }
 for(let i=0;i<3;i++)for(let x=0;x<288;x++){
   let y=82+i*11+Math.sin(x/16+i*4)*8+Math.cos(x/6)*2+Math.sin(x/3+i)*1.5+rand()*2+12*Math.cos((x-203)/29)
   box(x,y,1,45,['#675bb2','#424485','#262e62'][i])
 }
 for(let y=114;y<164;y++){
  box(0,y,288,1,'hsl(234,46%,'+(52-(y-114)*.65)+'%)')
  for(let j=0;j<23;j++)box(rand()*288,y,Math.ceil(rand()*12),1,'#99baff44')
  for(let j=0;j<6;j++)box(201+(rand()-.5)*(y-77),y,Math.ceil(rand()*12),1,j===0?'#aaffe7':'#e5bdff66')
 }
 function pine(x,y,h,color){
  box(x-1,y-h,2,h,color)
  for(let i=2;i<h*.9;i++){
   let w=Math.floor(i*.18*(1+(i%7)*.085)+rand())
   box(x-w,y-h+i,w*2+1,1,color)
  }
 }
 for(let u=0;u<2;u++)for(let x=0;x<288;x++){
  let d=Math.abs(x-188)
  let y=151+u*24-d*.4+Math.sin(x/14)*5
  if(y>164||d<56-u*18)continue
  let color=u?'#101430':'#1a2653'
  box(x,y,1,164,color)
  if(rand()<.19)pine(x,y,Math.floor((6+rand()*Math.min(105,d)*.32)*(1+u*.4)),color)
 }
 pine(281,155,117,'#0b112b');pine(22,150,112,'#0b112b')
 const ink='#100f26',dark='#24224b',side='#32335e',edge='#746bbb',mint='#65f8d5'
 box(0,155,288,37,ink);box(0,155,288,3,'#aaa0e2');box(0,158,288,13,side)
 for(let k=0;k<55;k++)box(rand()*288,159+rand()*9,3+rand()*10,1,rand()<.5?dark:edge)
 for(let k=0;k<9;k++)box(32*k,157,2,14,ink)
 function panel(x,y,w,h,r,color){
  box(x+r,y,w-r*2,h,color);box(x,y+r,w,h-r*2,color)
  const a=Math.ceil(r*.35)
  box(x+a,y+a,w-2*a,h-2*a,color)
 }
 // A little arcade set on the lookout deck
 panel(47,73,118,90,9,ink)
 panel(50,76,112,82,8,edge)
 panel(50,79,110,79,7,side)
 panel(52,79,97,79,6,'#615aa2')
 panel(53,82,94,72,6,'#464679')
 for(let i=0;i<6;i++)box(151,99+5*i,7,2,dark)
 panel(58,87,83,56,8,ink)
 panel(61,90,77,50,8,'#0f494e')
 panel(65,93,69,44,6,'#145b60')
 for(let y=96;y<137;y+=4)box(66,y,67,2,'#4aface16')
 for(let x of [80,110]){
  box(x,111,10,4,mint);box(x-2,108,3,5,mint);box(x+9,108,3,5,mint)
  box(x-4,119,11,3,'#fa96c5')
 }
 box(97,120,6,2,mint)
 box(65,148,6,2,mint);box(76,148,6,2,dark);box(126,148,10,2,dark)
 function sprite(x,y,scale,rows,palette){
   rows.forEach((row,j)=>[...row].forEach((s,i)=>{if(palette[s])box(x+i*scale,y+j*scale,scale,scale,palette[s])}))
 }
 const cat={x:ink,r:'#ca633c',a:'#f49b4d',b:'#ffce79',c:'#fff2d6',p:'#f37e89'}
 sprite(59,36,2,[
 '...xx..........xx......................',
 '...xbx........xbx......................',
 '...xbbxxxxxxxxbbx......................',
 '...xbpbbbrrbbbpbx....xxxxxxxxxxx.......',
 '..xbbpbaarraabpbbxxxxbbbbbbbbbbbxx.....',
 '..xbaaaararaaaabbbbaaaaraaaaraaaabx....',
 '.xbaaaraaaaaaraaaaaaaaarraaaarraaabx...',
 '.xbaaaaaaccaaaaaaarraaaaaaraaaaraaabx..',
 '.xaaaacccccccaaaaaaraaaaaaaaaaaaaaabx..',
 '.xaaxcccccccccxaaaaaaaaaaaaaaaaaaaabx..',
 '.xaacxxcccccxxcaaaaaaaaaaaaaaaaaaaabx..',
 '.xappcccxccxccppaaaaaaaaaaaaaaaaaaabx..',
 '..xacccccxxccccaaaarraaaaaaaaaaaaaarx..',
 '..xracccccccccaarraarraaaaaaaaaaaaarx..',
 '...xracccccccaarraaaarrrxxxxxxxxxxxxx..',
 '..xxcccccxxxxcccccxxxxxxaaaraaaaraaaxx.',
 '..xcccccccxcccccccxxbbbbaaaraaaaraaarx.',
 '..xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx.'
 ],cat)
 sprite(141,29,2,['.xx...xx.','xbbxxxbbx','xbppppppx','xpppppppx','.xpppppx.','..xpppx..','...xpx...','....x....'],cat)
 // Arcade controller, in front of the TV
 panel(154,144,61,23,8,ink);panel(154,146,17,29,6,ink);panel(198,146,17,29,6,ink)
 panel(157,143,55,20,6,edge);panel(157,146,55,17,6,'#b3ade7')
 panel(157,150,12,20,4,'#b3ade7');panel(200,150,12,20,4,'#b3ade7')
 box(163,152,14,4,dark);box(168,147,4,14,dark)
 disk(196,155,3,'#a12a68');disk(196,154,3,'#ff709d')
 disk(204,150,3,'#14777c');disk(204,149,3,mint)
 box(182,156,6,2,edge)
 for(let i=0;i<60;i++)box(rand()*288,172+rand()*20,Math.ceil(rand()*6),1,'#5c59843d')
})()
