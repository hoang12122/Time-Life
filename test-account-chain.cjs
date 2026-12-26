const assert=require('node:assert/strict'),fs=require('fs'),crypto=require('crypto'),vm=require('vm')
delete process.env.NH_DATABASE_URL
const db=new Map(),sessions={},users={}
const store={get:async k=>db.get(k),put:async(k,v,o)=>{if(db.has(k))assert.equal(o.ifMatch,db.get(k).blob.etag);db.set(k,{stream:v,blob:{etag:crypto.randomUUID()}})}}
const load=f=>{const m={};new Function('module','require','store',fs.readFileSync('api/'+f+'.js','utf8').replace("await import('@vercel/blob')","store"))(m,k=>k==='./work.js'?work:k.startsWith('../')?require(k.slice(1)):require(k),store);return m.exports}
const work=load('work'),community=load('community')
let org,version
async function call(api,user,action,fields={},expected=200){
 let status=200,out
 await api({method:'POST',headers:{origin:'https://test',host:'test','content-type':'application/json'},cookies:{nh:sessions[user]},body:{action,org,version,...fields}},{setHeader(k,v){if(k==='Set-Cookie')sessions[user]=v.slice(3).split(';')[0]},status(s){status=s;return this},json(x){out=x}})
 assert.equal(status,expected,action+': '+out?.error)
 if(out.current){org=out.current.id;version=out.current.version}
 return out
}
;(async()=>{
 const limitPass='FixturePassword123'
 await call(community,'limit','signup',{handle:'limit',pass:limitPass})
 await call(community,'limit','logout')
 for(let i=0;i<5;i++)await call(community,'limit','login',{handle:'limit',pass:'IncorrectPassword123'},400)
 assert.match((await call(community,'limit','login',{handle:'limit',pass:limitPass},400)).error,/Tạm khóa/)
 const accountBlob=db.get([...db.keys()].find(k=>k.endsWith('community/v1.json'))),account=JSON.parse(accountBlob.stream)
 account.users.find(x=>x.handle==='limit').loginLockedUntil=Date.now()-1;accountBlob.stream=JSON.stringify(account)
 await call(community,'limit','login',{handle:'limit',pass:limitPass})
 // The successful write replaces the previous blob entry.
 const latest=JSON.parse(db.get([...db.keys()].find(k=>k.endsWith('community/v1.json'))).stream).users.find(x=>x.handle==='limit')
 assert.equal(latest.loginFailures,undefined)
 for(const handle of ['owner','director','manager','leader','staff','outsider']){
  const pass=crypto.randomUUID()
  users[handle]=(await call(community,handle,'signup',{handle,pass})).me.id
  await call(community,handle,'logout')
  await call(work,handle,'agenda',{},401)
  assert.equal((await call(community,handle,'login',{handle,pass})).me.id,users[handle])
 }
 await call(work,'owner','create',{name:'Kiểm thử nội bộ'})
 for(const [handle,role,boss] of [['director',1,'owner'],['manager',2,'director'],['leader',3,'manager'],['staff',4,'leader']]){
  const {ticket}=await call(work,'owner','invite',{handle,role,boss:users[boss],unit:'Team'})
  await call(work,handle,'join',{code:ticket})
 }
 await call(work,'outsider','read',{},403)
 await call(work,'leader','assign',{to:users.staff,title:'Kiểm tra',due:'2027-09-20',priority:1})
 assert.equal((await call(work,'staff','workdayRead')).views[0].tasks[0].title,'Kiểm tra')
 await call(work,'staff','assign',{to:users.owner,title:'X',due:'2027-09-20',priority:1},400)
 const events=[]
 const ctx={window:{Capacitor:{isNativePlatform:()=>true,Plugins:{LocalNotifications:{cancel:async()=>events.push('cancel'),checkPermissions:async()=>({display:'prompt'}),requestPermissions:async()=>({display:'granted'}),schedule:async()=>events.push('schedule')}}},fetch(){}}}
 vm.runInNewContext(fs.readFileSync('public/native-runtime.js','utf8'),ctx)
 await ctx.window.NH_NATIVE_NOTIFY(Date.now()+60000);await ctx.window.NH_NATIVE_NOTIFY(null)
 assert.deepEqual(events,['cancel','schedule','cancel'])
 console.log('PASS six registered test accounts with login/logout, five levels, assignment, outsider and mock native notification lifecycle')
})().catch(e=>{console.error(e);process.exit(1)})
