const assert=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs')
const E=require('./lib/enterprise-domain.cjs'),identity=require('./api/identity')
const usePostgres=process.argv.includes('--postgres')
let database
if(usePostgres){process.env.NH_DATABASE_URL='mock';database=new (require('@electric-sql/pglite').PGlite)()}else delete process.env.NH_DATABASE_URL
const hash=x=>crypto.createHash('sha256').update(x).digest('hex'),now=Date.now()
const tid='12345678-1234-1234-1234-123456789abc',other='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
const ownerProof={provider:'microsoft',tenant:tid,oid:'11111111-1111-1111-1111-111111111111',domain:'example.com',at:now}
const workerProof={provider:'microsoft',tenant:tid,oid:'22222222-2222-2222-2222-222222222222',domain:'example.com',at:now}
const wrongProof={...workerProof,tenant:other}
function savedProof(p){const {at,...v}=p;return v}
const users=[{id:'owner',name:'Owner',handle:'owner',entra:savedProof(ownerProof),friends:[],requests:[]},{id:'worker',name:'Worker',handle:'worker',entra:savedProof(workerProof),friends:[],requests:[]},{id:'legacy',name:'Legacy',handle:'legacy',friends:[],requests:[]}]
const sessions=[['owner','owner',ownerProof],['worker','worker',workerProof],['wrong','worker',wrongProof],['expired','worker',{...workerProof,at:now-E.maxAge-1000}],['legacy','legacy',null]].map(([token,uid,enterprise])=>({uid,h:hash(token),until:now+600000,...(enterprise?{enterprise}:{})}))
const accountKey=require('./lib/storage-prefix.cjs')()+'community/v1.json'
const blobs=new Map([[accountKey,{stream:JSON.stringify({users,sessions,posts:[],pairs:[],groups:[],messages:[]}),blob:{etag:'initial'}}]])
const blob={get:async k=>blobs.get(k)||null,put:async(k,v,o)=>{const prior=blobs.get(k);if(prior)assert.equal(o.ifMatch,prior.blob.etag);blobs.set(k,{stream:v,blob:{etag:crypto.randomUUID()}})}}
const load=name=>{const m={};new Function('module','require','store',fs.readFileSync('api/'+name+'.js','utf8').replace("await import('@vercel/blob')",'store'))(m,k=>k==='pg'?{Pool:class{async query(q,args){const r=await database.query(q,args);return {...r,rowCount:r.affectedRows}}}}:k==='./work.js'?work:k.startsWith('../')?require(k.slice(1)):require(k),blob);return m.exports}
const work=load('work'),community=load('community')
let org='',version=0
async function call(handler,who,action,fields={},expect=200){
 let status=200,out
 await handler({method:'POST',headers:{origin:'https://test',host:'test','content-type':'application/json'},cookies:{nh:who},body:{org,version,action,...fields}},{setHeader(){},status(n){status=n;return this},json(x){out=x},end(){}})
 assert.equal(status,expect,action+': '+out?.error)
 if(out?.current){org=out.current.id;version=out.current.version}
 return out
}
;(async()=>{
 assert.equal(E.domain('Example.COM'),'example.com')
 for(const bad of ['example.com.evil/','a@b.com','localhost','x..com','example.com:443'])assert.throws(()=>E.domain(bad))
 const draft=E.draft('Example.com',tid,now)
 const good={resolve:async host=>{assert.equal(host,'_nhipngay-challenge.example.com');return [[draft.challenge.slice(0,20),draft.challenge.slice(20)]]},request:async url=>{assert.equal(url,'https://login.microsoftonline.com/example.com/v2.0/.well-known/openid-configuration');return {ok:true,json:async()=>({issuer:'https://login.microsoftonline.com/'+tid+'/v2.0'})}},now}
 assert.equal((await E.verify(draft,good)).verifiedAt,now)
 await assert.rejects(E.verify(draft,{...good,resolve:async()=>[['wrong']]}))
 await assert.rejects(E.verify(draft,{...good,request:async()=>({ok:true,json:async()=>({issuer:'https://login.microsoftonline.com/'+other+'/v2.0'})})}))
 await assert.rejects(E.verify({...draft,expires:now-1},good))
 assert.equal(E.allowed({...draft,verifiedAt:now},{enterprise:ownerProof},{entra:savedProof(ownerProof)},now),true)
 assert.equal(E.allowed({...draft,verifiedAt:now},{enterprise:{...ownerProof,domain:'example.com.evil'}},{entra:savedProof(ownerProof)},now),false)
 assert.equal(E.allowed({...draft,verifiedAt:now},{enterprise:{...ownerProof,at:now-E.maxAge-1}},{entra:savedProof(ownerProof)},now),false)
 const {generateKeyPair,SignJWT}=await import('jose'),keys=await generateKeyPair('RS256'),p={client_id:'client',tenant:'organizations'}
 const sign=claims=>new SignJWT({nonce:'n',tid,oid:ownerProof.oid,...claims}).setSubject('user').setIssuer('https://login.microsoftonline.com/'+tid+'/v2.0').setAudience('client').setIssuedAt().setExpirationTime('5m').setProtectedHeader({alg:'RS256'}).sign(keys.privateKey)
 const valid=await identity.verifyDetails(await sign({email:'a@example.com',xms_edov:true}),p,'microsoft','n',keys.publicKey)
 assert.equal(valid.enterprise.domain,'example.com');assert.equal(valid.subject.length,64)
 assert.equal((await identity.verifyDetails(await sign({email:'a@example.com'}),p,'microsoft','n',keys.publicKey)).enterprise,null)
 assert.equal((await identity.verifyDetails(await sign({email:'a@example.com',xms_edov:false}),p,'microsoft','n',keys.publicKey)).enterprise,null)
 await assert.rejects(identity.verifyDetails(await sign({email:'a@example.com',xms_edov:true}),p,'microsoft','wrong',keys.publicKey))
 const realVerify=E.verify
 try{
  E.verify=async d=>({...d,verifiedAt:Date.now()})
  await call(work,'owner','create',{name:'Công ty thử'})
  await call(work,'owner','domainBegin',{domain:'example.com',tenant:tid})
  await call(work,'legacy','domainVerify',{},403)
  await call(work,'owner','domainVerify')
  await call(work,'owner','domainEnable')
  assert.equal((await call(work,'owner','read')).current.domainSecurity.active.domain,'example.com')
  await call(community,'legacy','profile',{name:'Legacy',bio:'',goal:'Làm cùng',provider:'Microsoft',entra:savedProof(workerProof)})
  assert.equal(JSON.parse(blobs.get(accountKey).stream).users.find(x=>x.id==='legacy').entra,undefined)
  await call(work,'owner','invite',{handle:'legacy',unit:'Tổ',role:4,boss:'owner'},400)
  const ticket=(await call(work,'owner','invite',{handle:'worker',unit:'Tổ',role:4,boss:'owner'})).ticket
  await call(work,'wrong','join',{code:ticket},403)
  await call(work,'worker','join',{code:ticket})
  await call(work,'wrong','read',{org},403)
  await call(work,'expired','read',{org},403)
  assert.equal((await call(work,'wrong','workdayRead')).views.length,0)
  const feedBlob=blobs.get(accountKey),feed=JSON.parse(feedBlob.stream)
  feed.posts.push({id:'post1',by:'owner',space:'org:'+org,text:'Nội bộ',comments:[],emoji:{}});feedBlob.stream=JSON.stringify(feed)
  assert.equal((await call(community,'wrong','read')).companies.length,0)
  assert.equal((await call(community,'wrong','read')).posts.length,0)
  const allowedFeed=await call(community,'worker','read');assert.equal(allowedFeed.companies.length,1);assert.equal(allowedFeed.posts.length,1)
  await call(work,'owner','create',{name:'Tổ chức cũ'})
  const legacyTicket=(await call(work,'owner','invite',{handle:'legacy',unit:'Tổ',role:4,boss:'owner'})).ticket
  await call(work,'legacy','join',{code:legacyTicket})
  const accountBlob=blobs.get(accountKey),accounts=JSON.parse(accountBlob.stream)
  accounts.users.find(x=>x.id==='owner').entra.domain='second.example.com'
  accounts.sessions.find(x=>x.h===hash('owner')).enterprise.domain='second.example.com'
  accountBlob.stream=JSON.stringify(accounts)
  await call(work,'owner','domainBegin',{domain:'second.example.com',tenant:tid})
  await call(work,'owner','domainVerify')
  const blocked=await call(work,'owner','domainEnable',{},400)
  assert.match(blocked.error,/thành viên đang hoạt động/)
  assert.equal((await call(work,'owner','read')).current.domainSecurity.active,null)
 }finally{E.verify=realVerify}
 if(database)await database.close()
 console.log('PASS enterprise domain: DNS proof, tenant issuer, signed identity, invitation, isolation and migration lockout prevention ('+(usePostgres?'PGlite':'Blob')+')')
})().catch(e=>{console.error(e);process.exit(1)})
