const Life=require('../public/life-core.js'),flow=require('../public/workflow.js'),{createHash,randomBytes}=require('node:crypto')
const Enterprise=require('../lib/enterprise-domain.cjs')
const prefix=require('../lib/storage-prefix.cjs')()
const hash=x=>createHash('sha256').update(x).digest('hex')
let pool
async function documents(blob,key){
 const load=async()=>{const source=await blob.get(key,{access:'private',useCache:false});return {body:source?await new Response(source.stream).json():[],etag:source?.blob?.etag,exists:!!source}}
 if(process.env.NH_DATABASE_URL){
 const {Pool}=require('pg')
 pool??=new Pool({connectionString:process.env.NH_DATABASE_URL,max:3})
 await pool.query('CREATE TABLE IF NOT EXISTS nh_documents (path text PRIMARY KEY, revision bigint NOT NULL, content jsonb NOT NULL)')
 let {rows}=await pool.query('SELECT revision,content FROM nh_documents WHERE path=$1',[key])
 if(!rows.length){
 const source=await load()
 await pool.query('INSERT INTO nh_documents VALUES ($1,1,$2::jsonb) ON CONFLICT DO NOTHING',[key,JSON.stringify(source.body)])
 rows=(await pool.query('SELECT revision,content FROM nh_documents WHERE path=$1',[key])).rows
 }
 const {revision,content}=rows[0]
 return {orgs:content,save:async()=>{const r=await pool.query('UPDATE nh_documents SET revision=revision+1,content=$1::jsonb WHERE path=$2 AND revision=$3',[JSON.stringify(content),key,revision]);if(!r.rowCount)throw Error('conflict')}}
 }
 const {body,exists,etag}=await load()
 return {orgs:body,save:async()=>{
 if(exists&&!etag)throw Error('conflict')
 await blob.put(key,JSON.stringify(body),{access:'private',contentType:'application/json',addRandomSuffix:false,allowOverwrite:exists,...(etag?{ifMatch:etag}:{})})
 }}
}
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','private, no-store')
 if(req.method!=='POST'||req.headers.origin!=='https://'+req.headers.host||!req.headers['content-type']?.startsWith('application/json'))return res.status(403).end()
 const denied=()=>res.status(401).json({error:'Đăng nhập Nhịp ngày để mở tổ chức.'})
 if(!req.cookies?.nh)return denied()
 try{
 const blob=await import('@vercel/blob')
 const account=await blob.get(prefix+'community/v1.json',{access:'private',useCache:false})
 if(!account)return denied()
 const {sessions,users}=await new Response(account.stream).json()
 const session=sessions.find(x=>x.h===hash(req.cookies.nh)&&x.until>Date.now()),user=users.find(u=>u.id===session?.uid)
 if(!user)return denied()
 const {id,name,handle}=user, u={id,name,handle},b=req.body
 if(['personalRead','personalSave'].includes(b.action)){
  if(b.expectedUid!==undefined&&b.expectedUid!==id)return denied()
  const {orgs:personal,save}=await documents(blob,prefix+'personal/v7/'+hash(id)+'.json')
  const current=personal[0]||{revision:0,data:null,updated:null}
  if(b.action==='personalRead')return res.json({uid:id,...current})
  if(!Number.isSafeInteger(b.revision)||b.revision!==current.revision)return res.status(409).json({error:'Có bản dữ liệu mới trên thiết bị khác. Hãy đồng bộ lại.'})
  let data
  try{data=Life.snapshot(b.data);if(Buffer.byteLength(JSON.stringify(data))>450000)throw Error('Dữ liệu vượt giới hạn đồng bộ.')}catch(e){return res.status(400).json({error:e.message})}
  const record={revision:current.revision+1,data,updated:Date.now()}
  personal[0]=record;await save();return res.json({uid:id,...record})
 }
 const {orgs,save}=await documents(blob,prefix+'business/workspaces-v5.json')
 const list=()=>orgs.filter(o=>Enterprise.allowed(o.domainPolicy,session,user)&&o.members.some(m=>m.id===id&&m.active))
 if(b.action==='workdayRead'){
 const now=Date.now()
 const views=list().filter(x=>x.members.some(m=>m.id===id&&m.role<5)).map(x=>{
 const v=flow.scope(x,id)
 return {id:x.id,name:x.name,version:x.version,members:v.members.map(({id,name,role,shift,boss})=>({id,name,role,shift,boss})),days:v.days.filter(r=>r.by===id),overtime:v.overtime.filter(r=>r.by===id).map(({by,day,state,start,minutes,actual})=>({by,day,state,start,minutes,actual})),projects:v.projects.map(({id,title})=>({id,title})),tasks:v.tasks.filter(t=>t.to===id||t.from===id).map(({history,detail,...t})=>({...t,blocked:t.blocked||x.tasks.some(y=>y.parent===t.id&&y.state<4),blocker:x.tasks.some(y=>y.after===t.id&&y.state<4)}))}
 })
 return res.json({uid:id,views})
 }
 if(b.action==='dayStart'&&list().some(x=>x.id!==b.org&&x.days?.some(r=>r.by===id&&r.sessions.some(s=>!s.stop&&s.limit>Date.now()))))return res.status(400).json({error:'Hãy tạm dừng phiên tại tổ chức khác trước.'})
 if(b.action==='agenda')return res.json({uid:id,items:list().flatMap(x=>flow.agenda(x,id)).sort(flow.rank(new Date(Date.now()+25200000).toISOString().slice(0,10)))})
 let o=list().find(o=>o.id===b.org),ticket
 if(b.action==='read'){
  if(!b.org){
   o=list()[0]
   if(!o&&orgs.some(x=>x.domainPolicy&&x.members.some(m=>m.id===id&&m.active)))return res.status(403).json({error:'Phiên doanh nghiệp chưa phù hợp hoặc đã hết hạn. Hãy đăng xuất và đăng nhập lại bằng Microsoft Entra của tổ chức.'})
  }else if(!o){
   const member=orgs.find(x=>x.id===b.org&&x.members.some(m=>m.id===id&&m.active))
   return res.status(403).json({error:member?.domainPolicy?'Phiên doanh nghiệp chưa phù hợp hoặc đã hết hạn. Hãy đăng xuất và đăng nhập lại bằng Microsoft Entra của tổ chức.':'Không có quyền xem tổ chức.'})
  }
 }
 else{
 if(b.action==='join'){
 const code=String(b.code||'').trim()
 o=orgs.find(i=>i.id===code.split('.')[0]);b.digest=hash(code)
 if(o&&!Enterprise.allowed(o.domainPolicy,session,user))return res.status(403).json({error:'Tổ chức yêu cầu đăng nhập Microsoft Entra đúng tenant và domain đã xác minh.'})
 }
 if(b.action==='invite'&&o?.domainPolicy){
 const admin=o.members.find(m=>m.id===id&&m.active&&m.role===0),candidate=users.find(x=>x.handle===String(b.handle||'').trim().toLowerCase())
 if(!admin)return res.status(403).json({error:'Chỉ quản trị viên tổ chức được mời thành viên.'})
 if(!candidate||!Enterprise.matches(o.domainPolicy,candidate.entra))return res.status(400).json({error:'Người được mời cần đăng nhập Microsoft Entra đúng tenant và domain của tổ chức trước.'})
 }
 if(b.action==='invite'&&o){ticket=o.id+'.'+randomBytes(16).toString('hex');b.digest=hash(ticket)}
 if(b.action==='create'&&list().filter(z=>z.members[0].id===id).length>=8)return res.status(400).json({error:'Mỗi tài khoản tạo tối đa 8 tổ chức.'})
 if(['offerOT','rebalanceOT'].includes(b.action)&&list().some(other=>other.id!==o?.id&&other.overtime?.some(r=>r.by===id&&r.day===new Date(Date.now()+25200000).toISOString().slice(0,10)&&!['withdrawn','rejected'].includes(r.state))))return res.status(400).json({error:'Bạn đã có phiên OT ở tổ chức khác hôm nay.'})
 const domainAction=['domainBegin','domainVerify','domainEnable'].includes(b.action)
 if(domainAction){
  if(!o?.members.some(m=>m.id===id&&m.active&&m.role===0))return res.status(403).json({error:'Chỉ quản trị viên tổ chức được cấu hình domain.'})
  if(o.version!==b.version)return res.status(409).json({error:'Có thay đổi mới. Hãy làm mới trước khi thao tác.'})
  try{
   if(b.action==='domainBegin')o.domainDraft=Enterprise.draft(b.domain,b.tenant)
   else if(b.action==='domainVerify'){
    if(!o.domainDraft)throw Error('Chưa có yêu cầu xác minh domain.')
    if(orgs.some(x=>x.id!==o.id&&x.domainPolicy?.domain===o.domainDraft.domain))throw Error('Domain đã được sử dụng bởi tổ chức khác.')
    o.domainDraft=await Enterprise.verify(o.domainDraft)
   }else{
    const d=o.domainDraft,now=Date.now()
    if(!d?.verifiedAt||d.expires<=now)throw Error('Hãy xác minh lại domain trước khi bật.')
    if(orgs.some(x=>x.id!==o.id&&x.domainPolicy?.domain===d.domain))throw Error('Domain đã được sử dụng bởi tổ chức khác.')
    if(!Enterprise.allowed(d,session,user,now))throw Error('Quản trị viên cần đăng nhập lại bằng Microsoft Entra đúng tenant và domain đã xác minh.')
    const missing=o.members.filter(m=>m.active&&!Enterprise.matches(d,users.find(x=>x.id===m.id)?.entra)).length
    if(missing)throw Error('Còn '+missing+' thành viên đang hoạt động chưa xác minh Microsoft Entra đúng domain. Chưa bật để tránh khóa tài khoản.')
    o.domainPolicy={domain:d.domain,tenant:d.tenant,verifiedAt:d.verifiedAt};delete o.domainDraft
   }
   o.version++;o.audit.push({at:Date.now(),by:id,note:b.action==='domainBegin'?'Đăng ký xác minh domain':b.action==='domainVerify'?'Đã xác minh domain và tenant':'Bật kiểm soát domain và tenant'})
  }catch(e){return res.status(400).json({error:e.message})}
 }else try{o=flow.apply(o,u,b)}catch(e){return res.status(400).json({error:e.message})}
 if(b.action==='create')orgs.push(o)
 if(Buffer.byteLength(JSON.stringify(o))>2800000)return res.status(400).json({error:'Tổ chức đã đạt hạn mức dữ liệu. Hãy liên hệ quản trị viên.'})
 await save()
 }
 const current=o?flow.scope(o,id):null
 if(current)current.members=current.members.map(m=>({...m,name:users.find(x=>x.id===m.id)?.name||m.name}))
 return res.json({current,uid:id,ticket,orgs:list().map(x=>({id:x.id,name:x.name}))})
 }catch(e){console.error(e.name);return res.status(409).json({error:'Không lưu được hoặc có người vừa cập nhật. Hãy làm mới và kiểm tra trước khi thử lại.'})}
}

module.exports.documents=documents
