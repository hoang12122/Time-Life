const fs=require('fs'),assert=require('assert'),crypto=require('crypto');let db=null,etag=0
const store={get:async()=>db?{stream:db,blob:{etag}}:null,put:async(k,v,o)=>{if(db)assert.equal(o.ifMatch,etag);db=v;etag++}}
const mod={};new Function('module','require','store',fs.readFileSync('api/community.js','utf8').replace("await import('@vercel/blob')","store"))(mod,x=>x==='../lib/second.cjs'?require('./lib/second.cjs'):require(x),store)
process.env.NH_TOTP_KEY=crypto.randomBytes(32).toString('hex');let cookies={},pass=crypto.randomUUID()
async function call(u,action,d={}){let result;await mod.exports({method:'POST',headers:{origin:'https://test',host:'test','content-type':'application/json'},cookies:{nh:cookies[u]},body:{action,...d}},{status(){return this},setHeader(k,v){if(k==='Set-Cookie')cookies[u]=v.slice(3).split(';')[0]},json(o){result=o}});if(result.error)throw Error(result.error);return result}
;(async()=>{
let [a,b,c]=[];const create=async handle=>(await call(handle,'signup',{handle,pass})).me.id
a=await create('alice');b=await create('bob');c=await create('cat')
await call('alice','add',{target:b});await call('bob','accept',{target:a});let p=await call('alice','post',{text:'hello'})
await call('bob','react',{target:p.posts[0].id,icon:'❤️'})
let g=await call('alice','group',{members:[b],text:'test'})
await call('bob','message',{target:g.groups[0].id,text:'group'});await call('alice','message',{target:b,text:'hello'})
let q=await call('alice','pair',{target:b,text:'test'}),t={target:q.pairs[0].id}
await call('bob','yes',t);await call('alice','finish',t);let v=await call('bob','finish',t)
assert.equal(v.people[0].score,10);assert.equal(v.messages.length,2);assert.equal(v.posts[0].emoji.length,1)
let x=await call('cat','read');assert(!x.groups.length&&!x.posts.length&&!x.messages.length)
await assert.rejects(call('cat','message',{target:b,text:'x'}))
await call('bob','logout');assert(!(await call('bob','read')).me);await call('bob','login',{handle:'bob',pass});const {TOTP}=require('otpauth')
let qr=await call('bob','enroll',{pass})
await call('bob','cancelEnroll')
await assert.rejects(call('bob','enable',{code:'000000'}))
qr=await call('bob','enroll',{pass})
const otp=new TOTP({secret:qr.secret}),code=otp.generate()
const saved=await call('bob','enable',{code})
assert(saved.codes.length===6)
await call('bob','logout')
const info={handle:'bob',pass}
assert((await call('bob','login',info)).needCode)
await assert.rejects(call('bob','login',{...info,code}))
await assert.rejects(call('bob','login',{...info,code:otp.generate({timestamp:Date.now()-300000})}))
assert((await call('bob','login',{...info,code:saved.codes[0]})).me.twoStep)
await assert.rejects(call('bob','disable',{pass,code:saved.codes[0]}))
await call('bob','disable',{pass,code:saved.codes[1]})
assert(!(await call('bob','read')).me.twoStep)
console.log('PASS')
})()
