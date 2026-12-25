const prefix=require('../lib/storage-prefix.cjs')()
const second=require('../lib/second.cjs')
const Enterprise=require('../lib/enterprise-domain.cjs')
const {randomBytes,createHash,scryptSync,timingSafeEqual}=require('node:crypto')
const id=()=>randomBytes(16).toString('hex'),hash=x=>createHash('sha256').update(x).digest('hex'),fail=(message='Không thể thực hiện yêu cầu này.')=>{throw Object.assign(Error(message),{safe:true})}
const clean=(x,n=500)=>typeof x==='string'?x.trim().slice(0,n):'',valid=(x,n)=>clean(x,n)||fail('Hãy nhập đủ thông tin.')
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','private, no-store')
 if(req.method!=='POST'||req.headers.origin!=='https://'+req.headers.host||!req.headers['content-type']?.startsWith('application/json'))return res.status(403).end()
 try{
 const blob=await import('@vercel/blob'),{put,get}=blob,key=prefix+'community/v1.json',b=req.body,a=b.action,now=Date.now(),day=Math.floor((now+25200000)/86400000),week=Math.floor((day+3)/7)
 const old=await get(key,{access:'private',useCache:false})
 const db=old?await new Response(old.stream).json():{users:[],sessions:[],posts:[],pairs:[],groups:[],messages:[]}
 const users=db.users,find=x=>users.find(u=>u.id===x),session=hash(req.cookies?.nh || 'none')
 let sessionRecord=db.sessions.find(s=>s.h===session&&s.until>now),me=find(sessionRecord?.uid),cookie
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
 async function rejectPassword(){
 me.tries=(me.tries||0)+1;if(me.tries>=5)me.lockUntil=now+300000
 await persist();fail(me.tries>=5?'Đã khóa bước xác thực trong 5 phút.':'Mật khẩu Nhịp Ngày chưa đúng.')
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
 }else{
  if(me?.loginLockedUntil>now)fail('Tạm khóa đăng nhập trong 5 phút sau nhiều lần sai. Hãy thử lại sau.')
  if(!me||me.subject||!me.pwd||!timingSafeEqual(pwd,Buffer.from(me.pwd,'hex'))){
   if(me&&!me.subject&&me.pwd){
    if(!me.loginSince||now-me.loginSince>=900000){me.loginSince=now;me.loginFailures=0}
    me.loginFailures=(me.loginFailures||0)+1
    if(me.loginFailures>=5)me.loginLockedUntil=now+300000
    await persist()
   }
   fail('Tên đăng nhập hoặc mật khẩu chưa đúng.')
  }
 }
 if(me.mfa){
 if(!b.code)return res.json({needCode:true})
 throttle()
 if(!second.check(me,b.code,now))await rejectCode()
 me.tries=0
 }
 delete me.loginFailures;delete me.loginSince;delete me.loginLockedUntil
 const token=id()+id();db.sessions=db.sessions.filter(s=>s.until>now&&s.h!==session);sessionRecord={uid:me.id,h:hash(token),until:now+604800000};db.sessions.push(sessionRecord);cookie=token
 }
 if(!me)return res.status(200).json({me:null})
 if(['enroll','enable','disable','renew','cancelEnroll','changePassword'].includes(a)){
 if(me.subject)fail("Quản lý xác thực hai bước tại nhà cung cấp đăng nhập.")
 const invalidate=()=>{db.sessions=db.sessions.filter(x=>x.uid!==me.id||x.h===session)}
 let out={ok:true}
 if(a==='cancelEnroll'){if(me.enroll?.session===session)delete me.enroll}
 else{
 throttle()
 if(a!=='enable'&&!second.password(me,b.pass))await rejectPassword()
 if(a==='enroll'){
 if(me.mfa)fail('Tài khoản đã bật xác thực hai bước.')
 if(!/^[0-9a-f]{64}$/.test(process.env.NH_TOTP_KEY||''))fail('Thiết lập xác thực hai bước chưa sẵn sàng. Hãy liên hệ quản trị viên.')
 out=await second.start(me,session,now)
 }else if(a==='changePassword'){
 if(typeof b.newPass!=='string'||b.newPass.length<10||b.newPass.length>150)fail('Mật khẩu mới cần từ 10 đến 150 ký tự.')
 if(b.newPass===b.pass)fail('Mật khẩu mới phải khác mật khẩu hiện tại.')
 if(me.mfa&&!second.check(me,b.code,now))await rejectCode()
 const salt=id();me.salt=salt;me.pwd=scryptSync(b.newPass,salt,64).toString('hex')
 delete me.enroll;delete me.loginFailures;delete me.loginSince;delete me.loginLockedUntil
 me.tries=0;delete me.lockUntil;invalidate()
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
 const uid=me.id,t=find(b.target),friend=x=>me.friends.includes(x),pair=db.pairs.find(p=>p.id===b.target&&p.ids.includes(uid)),group=db.groups.find(g=>g.id===b.target&&g.members.includes(uid))
 const groups=db.groups.filter(g=>g.members.includes(uid))
 let companies=[]
 if(a!=='logout'){
  try{
   const {orgs}=await require('./work.js').documents(blob,prefix+'business/workspaces-v5.json')
   companies=orgs.filter(o=>Enterprise.allowed(o.domainPolicy,sessionRecord,me,now)&&o.members.some(x=>x.id===uid&&x.active&&x.role<5)).map(({id,name})=>({id,name}))
  }catch{if(b.space?.startsWith?.('org:'))fail('Chưa xác minh được thành viên doanh nghiệp.')}
 }
 const allowed=space=>groups.some(g=>'group:'+g.id===space)||companies.some(o=>'org:'+o.id===space)
 const readable=p=>p&&(p.space==='private'?p.by===uid:!p.space||p.space==='friends'?p.by===uid||friend(p.by):allowed(p.space))
 const original=p=>p.source?db.posts.find(x=>x.id===p.source&&!x.source):p
 const canRead=p=>readable(p)&&readable(original(p))
 const post=db.posts.find(x=>x.id===b.target&&canRead(x))
 const imageKey=p=>prefix+'community/pictures/'+p.id+'.jpg'
 let added,removed
 if(a==='picture'){
  if(!post||!original(post).picture)fail()
  const source=await get(imageKey(original(post)),{access:'private',useCache:false})
  if(!source)fail()
  res.setHeader('Content-Type','image/jpeg');res.setHeader('X-Content-Type-Options','nosniff')
  return res.send(Buffer.from(await new Response(source.stream).arrayBuffer()))
 }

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
 const created={id:id(),name:valid(b.text,50),members};db.groups.push(created);groups.push(created)
 }else if(a==='message'){
 if(!group&&!friend(b.target))fail()
 db.messages.push({by:uid,to:b.target,text:valid(b.text,800),at:now})
 }else if(a==='post'||a==='share'){
  if(a==='share'&&(!post||post.space==='private'))fail()
  const src=a==='share'?original(post):null,space=src?src.space||'friends':b.space||'friends'
  if(!['private','friends'].includes(space)&&!allowed(space))fail()
  if(src&&b.space&&b.space!==space)fail('Chỉ chia sẻ trong phạm vi gốc.')
  const entry={id:id(),space,by:uid,at:now,text:clean(b.text,800),emoji:{},comments:[]}
  if(src)entry.source=src.id
  else if(b.image){
   if(typeof b.image!=='string'||b.image.length>1800000||!/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(b.image))fail('Ảnh không hợp lệ hoặc quá lớn.')
   const raw=Buffer.from(b.image.split(',')[1],'base64')
   if(raw[0]!==255||raw[1]!==216)fail('Cần ảnh JPEG.')
   const jpg=await require('sharp')(raw,{limitInputPixels:4000000}).rotate().resize({width:1600,height:1600,fit:'inside',withoutEnlargement:true}).jpeg({quality:82}).toBuffer()
   await put(imageKey(entry),jpg,{access:'private',addRandomSuffix:false,allowOverwrite:false,contentType:'image/jpeg'})
   added=entry;entry.picture=true
  }
  if(!src&&!entry.text&&!entry.picture)fail('Nhập nội dung hoặc chọn ảnh.')
  db.posts.unshift(entry)
 }else if(['comment','uncomment','react','remove'].includes(a)){
  const p=post;if(!p)fail()
  if(a==='comment'){
   p.comments??=[]
   if(p.comments.length>=150)fail('Đã đủ 150 bình luận.')
   p.comments.push({id:id(),by:uid,at:now,text:valid(b.text,500)})
  }else if(a==='uncomment'){
   const c=p.comments?.find(x=>x.id===b.comment)
   if(!c||c.by!==uid&&p.by!==uid)fail()
   p.comments=p.comments.filter(x=>x!==c)
  }else if(a==='remove'){
   if(p.by!==uid)fail()
   db.posts=db.posts.filter(x=>x!==p&&x.source!==p.id)
   if(p.picture)removed=p
  }else{if(!['❤️','👍','🔥','👏','😂','😮'].includes(b.icon))fail();if(p.emoji[uid]===b.icon)delete p.emoji[uid];else p.emoji[uid]=b.icon}
 }else if(!['login','signup','logout','read'].includes(a))fail()
 if(a!=='read')try{await persist()}catch(e){if(added&&e.safe)await blob.del(imageKey(added)).catch(()=>{});throw e}
 if(removed)await blob.del(imageKey(removed)).catch(()=>{})
 if(cookie!==undefined)res.setHeader('Set-Cookie','nh='+cookie+'; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age='+(cookie?604800:0))
 if(a==='logout')return res.json({me:null})
 const people=users.filter(u=>u===me||friend(u.id)||me.requests.includes(u.id)||u.requests.includes(uid)||groups.some(g=>g.members.includes(u.id))||u.handle===clean(b.search,24).toLowerCase()).map(u=>({id:u.id,name:u.name,handle:u.handle,bio:u.bio,goal:u.goal,avatar:u.avatar,pending:u.requests.includes(uid),score:(friend(u.id)||u===me)?10*new Set(db.pairs.filter(p=>p.week===week&&p.ids.includes(u.id)).map(p=>p.day)).size:0}))
 res.json({me:{federated:!!me.subject,twoStep:!!me.mfa,mfaReady:/^[0-9a-f]{64}$/.test(process.env.NH_TOTP_KEY||''),remaining:me.mfa?.recovery.length||0,id:uid,provider:me.provider,friends:me.friends,requests:me.requests},people,groups,companies,pairs:db.pairs.filter(p=>p.ids.includes(uid)),posts:db.posts.filter(canRead).slice(0,80).map(p=>{const src=original(p);return {...p,author:find(p.by)?.name,comments:(p.comments||[]).map(c=>({...c,author:find(c.by)?.name})),shared:p.source?{author:find(src.by)?.name,text:src.text}:null,picture:!!src.picture,emoji:Object.values(p.emoji),mine:p.emoji[uid]}}),messages:db.messages.filter(m=>m.by===uid||m.to===uid||groups.some(g=>g.id===m.to)).slice(-300)})
 }catch(e){if(!e.safe)console.error(e.name);res.status(400).json({error:e.safe?e.message:'Dữ liệu đang thay đổi hoặc dịch vụ chưa sẵn sàng. Hãy tải lại.'})}
}
