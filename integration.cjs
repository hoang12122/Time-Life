const fs=require('fs'),assert=require('assert'),crypto=require('crypto');let db=null,etag=0
const images=new Map(),orgs=[]
const store={get:async k=>k.includes('pictures/')?images.get(k):db?{stream:db,blob:{etag}}:null,put:async(k,v,o)=>{if(k.includes('pictures/')){assert.equal(o.access,'private');images.set(k,{stream:v});return}if(db)assert.equal(o.ifMatch,etag);db=v;etag++},del:async k=>images.delete(k)}
const mod={};new Function('module','require','store',fs.readFileSync('api/community.js','utf8').replace("await import('@vercel/blob')","store"))(mod,x=>x==='./work.js'?{documents:async()=>({orgs})}:x==='../lib/second.cjs'?require('./lib/second.cjs'):require(x),store)
process.env.NH_TOTP_KEY=crypto.randomBytes(32).toString('hex');let cookies={},pass=crypto.randomUUID()
async function call(u,action,d={}){let result;await mod.exports({method:'POST',headers:{origin:'https://test',host:'test','content-type':'application/json'},cookies:{nh:cookies[u]},body:{action,...d}},{status(){return this},setHeader(k,v){if(k==='Set-Cookie')cookies[u]=v.slice(3).split(';')[0]},send(o){result=o},json(o){result=o}});if(result.error)throw Error(result.error);return result}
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
const members=[a,b].map(id=>({id,active:true,role:4}));orgs.push({id:'corp',name:'Corp',members})
const image='data:image/jpeg;base64,'+(await require('sharp')({create:{width:3,height:2,channels:3,background:'red'}}).jpeg().toBuffer()).toString('base64')
for(const space of ['private','friends','group:'+g.groups[0].id,'org:corp']){
 const post=(await call('alice','post',{space,image,text:'Photo'})).posts[0],target=post.id
 assert(post.picture);assert(Buffer.isBuffer(await call('alice','picture',{target})))
 for(const action of ['comment','share','picture','react'])await assert.rejects(call('cat',action,{target,text:'x',icon:'👍'}))
 if(space==='private')await assert.rejects(call('bob','picture',{target}))
 else{
 const commented=await call('bob','comment',{target,text:'test'});assert.equal(commented.posts[0].comments.length,1)
 await call('bob','uncomment',{target,comment:commented.posts[0].comments[0].id})
 const share=(await call('bob','share',{target,text:'note'})).posts[0];assert.equal(share.shared.text,'Photo')
 assert(Buffer.isBuffer(await call('alice','picture',{target:share.id})))
 if(space==='org:corp'){
  await assert.rejects(call('bob','share',{target,space:'friends'}))
  members[1].active=false
  await assert.rejects(call('bob','picture',{target:share.id}));members[1].active=true
 }
 }
 await call('alice','remove',{target});assert.equal(images.size,0)
 assert(!(await call('bob','read')).posts.some(p=>p.source===target))
}
await assert.rejects(call('cat','post',{space:'org:corp',text:'test'}))
console.log('PASS feed image upload, ACL, comments, share, revoke and delete')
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
