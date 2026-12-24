const prefix=process.env.VERCEL_ENV==='preview'?'preview-v7/':''
const second=require('../lib/second.cjs')
const {randomBytes,createHash,scryptSync,timingSafeEqual}=require('node:crypto')
const id=()=>randomBytes(16).toString('hex'),hash=x=>createHash('sha256').update(x).digest('hex'),fail=(message='Không thể thực hiện yêu cầu này.')=>{throw Object.assign(Error(message),{safe:true})}
const clean=(x,n=500)=>typeof x==='string'?x.trim().slice(0,n):'',valid=(x,n)=>clean(x,n)||fail('Hãy nhập đủ thông tin.')
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','private, no-store')
 if(req.method!=='POST'||req.headers.origin!=='https://'+req.headers.host||!req.headers['content-type']?.startsWith('application/json'))return res.status(403).end()
 try{
 const {put,get}=await import('@vercel/blob'),key=prefix+'community/v1.json',b=req.body,a=b.action,now=Date.now(),day=Math.floor((now+25200000)/86400000),week=Math.floor((day+3)/7)
 const old=await get(key,{access:'private',useCache:false})
 const db=old?await new Response(old.stream).json():{users:[],sessions:[],posts:[],pairs:[],groups:[],messages:[]}
 const users=db.users,find=x=>users.find(u=>u.id===x),session=hash(req.cookies?.nh || 'none')
 let me=find(db.sessions.find(s=>s.h===session&&s.until>now)?.uid),cookie
 async function persist(){
 const data=JSON.stringify(db)
 if(Buffer.byteLength(data)>3500000)fail('Kho thử nghiệm đã đầy.')
 if(old&&!old.blob?.etag)fail('Không xác minh được phiên bản dữ liệu.')
 await put(key,data,{access:'private',addRandomSuffix:false,allowOverwrite:!!old,...(old?{ifMatch:old.blob.etag}:{}),contentType:'application/json'})
 }
 function throttle(){
 if(me.lockUntil>now)fail('Đã thử sai nhiều lần. Vui lòng chờ 5 phút.')
 if(!me.since||now-me.since>=300000){me.since=now;me.tries=0}
 }
 async function rejectCode(){
 me.tries=(me.tries||0)+1;if(me.tries>=5)me.lockUntil=now+300000
 await persist();fail(me.tries>=5?'Đã khóa bước xác thực trong 5 phút.':'Mã sai, hết hạn hoặc đã dùng. Hãy chờ mã mới hoặc dùng mã dự phòng.')
 }
 if(a==='signup'||a==='login'){
 const handle=clean(b.handle,32).toLowerCase()
 if(!/^[a-z0-9_]{3,24}$/.test(handle)||typeof b.pass!=='string'||b.pass.length<10||b.pass.length>150)fail('Tên đăng nhập gồm 3–24 chữ không dấu, số hoặc dấu _. Mật khẩu từ 10 đến 150 ký tự.')
 me=users.find(u=>u.handle===handle)
 const salt=me?.salt||id(),pwd=scryptSync(b.pass,salt,64)
 if(a==='signup'){
 if(me)fail('Tên đăng nhập đã được sử dụng.')
 if(users.length>=120)fail('Đã đạt giới hạn bản thử nghiệm.')
 me={id:id(),handle,salt,pwd:pwd.toString('hex'),name:handle,bio:'',avatar:'',friends:[],requests:[],provider:'Microsoft',goal:'Học cùng'}
 users.push(me)
 }else if(!me||!timingSafeEqual(pwd,Buffer.from(me.pwd,'hex')))fail('Tên đăng nhập hoặc mật khẩu chưa đúng.')
 if(me.mfa){
 if(!b.code)return res.json({needCode:true})
 throttle()
 if(!second.check(me,b.code,now))await rejectCode()
 me.tries=0
 }
 const token=id()+id();db.sessions=db.sessions.filter(s=>s.until>now&&s.h!==session);db.sessions.push({uid:me.id,h:hash(token),until:now+604800000});cookie=token
 }
 if(!me)return res.status(200).json({me:null})
 if(['enroll','enable','disable','renew','cancelEnroll'].includes(a)){
 const invalidate=()=>{db.sessions=db.sessions.filter(x=>x.uid!==me.id||x.h===session)}
 let out={ok:true}
 if(a==='cancelEnroll'){if(me.enroll?.session===session)delete me.enroll}
 else{
 throttle()
 if(a!=='enable'&&!second.password(me,b.pass))fail('Mật khẩu Nhịp ngày chưa đúng.')
 if(a==='enroll'){
 if(me.mfa)fail('Tài khoản đã bật xác thực hai bước.')
 out=await second.start(me,session,now)
 }else{
 if(a==='enable'){
 if(me.mfa||me.enroll?.session!==session||!(me.enroll.until>now))fail('Phiên thiết lập không còn hiệu lực. Vui lòng tạo QR mới.')
 }else if(!me.mfa)fail('Chưa bật xác thực hai bước.')
 if(!second.check(me,b.code,now,a==='enable'))await rejectCode()
 me.tries=0;delete me.enroll;invalidate()
 if(a==='disable')delete me.mfa
 else{out.codes=second.backup();me.mfa.recovery=out.codes.map(x=>hash(x.replace(/-/g,'')))}
 }
 }
 await persist();return res.json(out)
 }
 const uid=me.id,t=find(b.target),friend=x=>me.friends.includes(x),pair=db.pairs.find(p=>p.id===b.target&&p.ids.includes(uid)),group=db.groups.find(g=>g.id===b.target&&g.members.includes(uid)),canRead=p=>p.by===uid||friend(p.by)
 if(a==='logout'){db.sessions=db.sessions.filter(s=>s.h!==session);cookie=''}
 else if(a==='profile'){
 me.name=valid(b.name,40);me.bio=clean(b.bio,160);me.goal=b.goal==='Làm cùng'?'Làm cùng':'Học cùng';me.provider=b.provider==='Google'?'Google':'Microsoft'
 if(b.avatar==='')me.avatar='';else if(b.avatar){if(b.avatar.length>18000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(b.avatar))fail('Ảnh quá lớn.');me.avatar=b.avatar}
 }else if(a==='add'){
 if(!t||t===me||friend(t.id)||t.requests.includes(uid)||me.requests.includes(t.id))fail()
 t.requests.push(uid)
 }else if(a==='accept'||a==='decline'){
 if(!t||!me.requests.includes(t.id))fail()
 me.requests=me.requests.filter(x=>x!==t.id);if(a==='accept'){me.friends.push(t.id);t.friends.push(uid)}
 }else if(a==='pair'){
 if(!t||!friend(t.id))fail()
 db.pairs.push({id:id(),ids:[uid,t.id],topic:valid(b.text,100),kind:b.kind==='Làm cùng'?'Làm cùng':'Học cùng',state:'Chờ nhận',done:[],created:now})
 }else if(['yes','no','finish'].includes(a)){
 if(!pair)fail()
 if(a==='finish'){
 if(pair.state!=='Đang thực hiện'||pair.done.includes(uid))fail()
 pair.done.push(uid);if(pair.done.length===2){pair.state='Đã hoàn thành';pair.week=week;pair.day=day}
 }else{if(pair.ids[1]!==uid||pair.state!=='Chờ nhận')fail();pair.state=a==='yes'?'Đang thực hiện':'Từ chối'}
 }else if(a==='group'){
 const members=[...new Set([uid,...(b.members||[]).filter(friend)])]
 if(members.length<2)fail('Hãy chọn bạn cùng nhóm.')
 db.groups.push({id:id(),name:valid(b.text,50),members})
 }else if(a==='message'){
 if(!group&&!friend(b.target))fail()
 db.messages.push({by:uid,to:b.target,text:valid(b.text,800),at:now})
 }else if(a==='post')db.posts.unshift({by:uid,id:id(),at:now,text:valid(b.text,800),emoji:{}})
 else if(a==='react'||a==='remove'){
 let p=db.posts.find(x=>x.id===b.target&&canRead(x));if(!p)fail()
 if(a==='remove'){if(p.by!==uid)fail();db.posts=db.posts.filter(x=>x!==p)}
 else{if(!['❤️','👍','🔥','👏','😂','😮'].includes(b.icon))fail();if(p.emoji[uid]===b.icon)delete p.emoji[uid];else p.emoji[uid]=b.icon}
 }else if(!['login','signup','logout','read'].includes(a))fail()
 if(a!=='read')await persist()
 if(cookie!==undefined)res.setHeader('Set-Cookie','nh='+cookie+'; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age='+(cookie?604800:0))
 if(a==='logout')return res.json({me:null})
 const groups=db.groups.filter(g=>g.members.includes(uid)),people=users.filter(u=>u===me||friend(u.id)||me.requests.includes(u.id)||u.requests.includes(uid)||groups.some(g=>g.members.includes(u.id))||u.handle===clean(b.search,24).toLowerCase()).map(u=>({id:u.id,name:u.name,handle:u.handle,bio:u.bio,goal:u.goal,avatar:u.avatar,pending:u.requests.includes(uid),score:(friend(u.id)||u===me)?10*new Set(db.pairs.filter(p=>p.week===week&&p.ids.includes(u.id)).map(p=>p.day)).size:0}))
 res.json({me:{twoStep:!!me.mfa,remaining:me.mfa?.recovery.length||0,id:uid,provider:me.provider,friends:me.friends,requests:me.requests},people,groups,pairs:db.pairs.filter(p=>p.ids.includes(uid)),posts:db.posts.filter(canRead).slice(0,80).map(p=>({...p,emoji:Object.values(p.emoji),mine:p.emoji[uid]})),messages:db.messages.filter(m=>m.by===uid||m.to===uid||groups.some(g=>g.id===m.to)).slice(-300)})
 }catch(e){if(!e.safe)console.error(e.name);res.status(400).json({error:e.safe?e.message:'Dữ liệu đang thay đổi hoặc dịch vụ chưa sẵn sàng. Hãy tải lại.'})}
}
