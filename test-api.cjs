const assert=require('node:assert/strict'),{createHash}=require('node:crypto'),fs=require('node:fs')
let db
if(process.argv.includes('--postgres')){
 process.env.NH_DATABASE_URL='mock'
 const {PGlite}=require('@electric-sql/pglite')
 db=new PGlite()
}else delete process.env.NH_DATABASE_URL
const prefix=process.env.VERCEL_ENV==='preview'?'preview-v8/':''
const ids=['admin','manager','staff','guest']
const account={users:ids.map(id=>({id,name:id,handle:id})),sessions:ids.map(uid=>({uid,h:createHash('sha256').update(uid).digest('hex'),until:Date.now()+90000}))}
let state=null,rev=0
const blobs=new Map()
const store={get:async path=>path===prefix+'community/v1.json'?{stream:JSON.stringify(account)}:blobs.get(path)||null,put:async(path,data,opts)=>{const prior=blobs.get(path);if(prior)assert.equal(opts.ifMatch,prior.blob.etag);assert.equal(opts.access,'private');rev++;blobs.set(path,{stream:data,blob:{etag:rev}});if(path.startsWith(prefix+'business/'))state=data}}
const mod={}
new Function('module','require','store',fs.readFileSync('./api/work.js','utf8').replace("await import('@vercel/blob')","store"))(mod,n=>n==='pg'?{Pool:class{async query(q,args){const r=await db.query(q,args);return {...r,rowCount:r.affectedRows}}}}:n.startsWith('../')?require(n.slice(1)):require(n),store)
let org='',version=0
async function run(user,action,b={},expected=200){
 let status=200,out
 await mod.exports({headers:{origin:'https://test',host:'test','content-type':'application/json'},cookies:{nh:user},method:'POST',body:{org,version,action,...b}},{setHeader(){},status(v){status=v;return this},json(x){out=x}})
 assert.equal(status,expected,action+': '+out?.error)
 if(out?.current){org=out.current.id;version=out.current.version}
 return out
}
;(async()=>{
 await run('expired','create',{name:'test'},401)
 const p={sample:{logs:{},subjects:['A'],tasks:[],off:{}},plans:[],goals:[],prefs:{quiet:false,rest:{},rank:'deadline'}}
 await run('guest','personalSave',{expectedUid:'admin',revision:0,data:p},401)
 assert.equal((await run('admin','personalRead')).revision,0)
 assert.equal((await run('admin','personalSave',{revision:0,data:p})).revision,1)
 assert.equal((await run('guest','personalRead',{uid:'admin'})).data,null)
 assert.equal((await run('guest','personalSave',{uid:'admin',revision:0,data:{...p,sample:{...p.sample,subjects:['B']}}})).revision,1)
 assert.equal((await run('admin','personalRead')).data.sample.subjects[0],'A')
 await run('admin','personalSave',{revision:0,data:p},409)
 await run('admin','personalSave',{revision:1,data:{...p,goals:[{title:'invalid'}]}},400)
 assert.equal((await run('admin','personalRead')).revision,1)
 await run('expired','personalRead',{},401)
 const start=await run('admin','create',{name:'test'})
 await run('guest','read',{},403)
 for(const [handle,role,boss] of [['manager',2,'admin'],['staff',4,'manager']]){
 const {ticket}=await run('admin','invite',{handle,role,boss,unit:'Test'})
 assert(!state?.includes(ticket));await run('guest','join',{code:ticket},400)
 await run(handle,'join',{code:ticket});await run(handle,'join',{code:ticket},400)
 }
 const task={title:'test',to:'staff',priority:1,due:'2027-07-01'}
 const r=await run('manager','assign',task)
 assert(!JSON.stringify(r).includes('digest'))
 const target=r.current.tasks[0].id
 const dayData=await run('staff','workdayRead')
 assert.equal(dayData.views[0].tasks[0].id,target)
 assert.equal(dayData.views[0].tasks[0].history,undefined)
 assert.deepEqual((await run('guest','workdayRead')).views,[])
 await run('staff','daySignal',{target,kind:'Cần hỗ trợ',note:'Cần vật tư'})
 assert.equal((await run('manager','read')).current.days[0].signals[0].note,'Cần vật tư')
 await run('staff','classify',{target,priority:1,importance:2},400);await run('manager','classify',{target,priority:1,importance:2});assert.equal((await run('staff','agenda')).items[0].importance,2);assert.equal((await run('guest','agenda')).items.length,0)
 await run('staff','take',{target});await run('staff','submit',{target,note:'ready'})
 assert.equal((await run('staff','agenda')).items.length,0);assert.equal((await run('manager','agenda')).items.length,1)
 await run('staff','approve',{target},400)
 await run('guest','approve',{target},400)
 await run('manager','approve',{target})
 assert.equal((await run('admin','read')).current.tasks[0].percent,100)
 const okr=(await run('manager','okrCreate',{title:'OKR',to:'staff',due:'2027-07-10',results:[{title:'Files',target:5,unit:'files'}]})).current.okrs[0]
 await run('guest','okrUpdate',{target:okr.id,result:okr.results[0].id,current:3,note:'test'},400)
 await run('staff','okrUpdate',{target:okr.id,result:okr.results[0].id,current:3,note:'test'})
 assert.equal((await run('manager','read')).current.okrs[0].results[0].current,3)
 await run('manager','okrClose',{target:okr.id,note:'review'})
 assert((await run('admin','read')).current.okrs[0].closed)
 assert([...blobs.keys()].every(k=>k.startsWith(prefix)));if(db)await db.close();console.log('PASS workspace API, membership, OKR, private personal sync, conflicts, isolation',db?'Postgres':'Blob')
})()
