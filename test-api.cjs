const assert=require('node:assert/strict'),{createHash}=require('node:crypto'),fs=require('node:fs')
let db
if(process.argv.includes('--postgres')){
 process.env.NH_DATABASE_URL='mock'
 const {PGlite}=require('@electric-sql/pglite')
 db=new PGlite()
}else delete process.env.NH_DATABASE_URL
const ids=['admin','manager','staff','guest']
const account={users:ids.map(id=>({id,name:id,handle:id})),sessions:ids.map(uid=>({uid,h:createHash('sha256').update(uid).digest('hex'),until:Date.now()+90000}))}
let state=null,rev=0
const store={get:async path=>path.startsWith('community/')?{stream:JSON.stringify(account)}:state?{stream:state,blob:{etag:rev}}:null,put:async(path,data,opts)=>{if(state)assert.equal(opts.ifMatch,rev);assert.equal(opts.access,'private');rev++;state=data}}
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
 await run('staff','classify',{target,priority:1,importance:2},400);await run('manager','classify',{target,priority:1,importance:2});assert.equal((await run('staff','agenda')).items[0].importance,2);assert.equal((await run('guest','agenda')).items.length,0)
 await run('staff','take',{target});await run('staff','submit',{target,note:'ready'})
 assert.equal((await run('staff','agenda')).items.length,0);assert.equal((await run('manager','agenda')).items.length,1)
 await run('staff','approve',{target},400)
 await run('guest','approve',{target},400)
 await run('manager','approve',{target})
 assert.equal((await run('admin','read')).current.tasks[0].percent,100)
 if(db)await db.close();console.log('PASS workspace API, membership, one-use invitations, isolation',db?'Postgres':'Blob')
})()
