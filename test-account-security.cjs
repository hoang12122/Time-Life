const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto')
const {TOTP,Secret}=require('otpauth')
delete process.env.NH_DATABASE_URL
process.env.NH_TOTP_KEY='34'.repeat(32) // Local disposable fixture, not a deployed key.
const db=new Map(),sessions={}
const store={get:async k=>db.get(k)||null,put:async(k,v,o)=>{const prev=db.get(k);if(prev)assert.equal(o.ifMatch,prev.blob.etag);db.set(k,{stream:v,blob:{etag:crypto.randomUUID()}})}}
const load=name=>{const m={};new Function('module','require','store',fs.readFileSync('api/'+name+'.js','utf8').replace("await import('@vercel/blob')",'store'))(m,k=>k==='./work.js'?work:k.startsWith('../')?require(k.slice(1)):require(k),store);return m.exports}
const work=load('work'),community=load('community')
async function call(device,action,fields={},expected=200){
 let status=200,result
 await community({method:'POST',headers:{origin:'https://test',host:'test','content-type':'application/json'},cookies:{nh:sessions[device]},body:{action,...fields}},{setHeader(k,v){if(k==='Set-Cookie')sessions[device]=v.slice(3).split(';')[0]},status(s){status=s;return this},json(v){result=v}})
 assert.equal(status,expected,action+': '+result?.error);return result
}
;(async()=>{
 const one='OriginalPassword123',two='NewPassword456',three='ThirdPassword789',four='FourthPassword890'
 await call('a','signup',{handle:'security_test',pass:one})
 const fixtureKey=process.env.NH_TOTP_KEY;delete process.env.NH_TOTP_KEY
 assert.equal((await call('a','read')).me.mfaReady,false)
 assert.match((await call('a','enroll',{pass:one},400)).error,/chưa sẵn sàng/)
 process.env.NH_TOTP_KEY=fixtureKey
 assert.equal((await call('a','read')).me.mfaReady,true)
 await call('b','login',{handle:'security_test',pass:one})
 assert.equal((await call('stranger','changePassword',{pass:one,newPass:two})).me,null)
 await call('a','changePassword',{pass:'IncorrectPassword123',newPass:two},400)
 await call('a','changePassword',{pass:one,newPass:'short'},400)
 await call('a','changePassword',{pass:one,newPass:one},400)
 assert.equal((await call('a','changePassword',{pass:one,newPass:two})).ok,true)
 assert.ok((await call('a','read')).me)
 assert.equal((await call('b','read')).me,null)
 await call('b','login',{handle:'security_test',pass:one},400)
 await call('b','login',{handle:'security_test',pass:two})
 const enrollment=await call('a','enroll',{pass:two})
 const token=new TOTP({secret:Secret.fromBase32(enrollment.secret),digits:6,period:30}).generate()
 const backup=(await call('a','enable',{code:token})).codes
 assert.equal(backup.length,6)
 assert.equal((await call('b','read')).me,null)
 await call('b','login',{handle:'security_test',pass:two,code:backup[0]})
 await call('a','changePassword',{pass:two,newPass:three,code:'invalid'},400)
 assert.ok((await call('b','read')).me)
 await call('a','changePassword',{pass:two,newPass:three,code:backup[1]})
 assert.equal((await call('b','read')).me,null)
 await call('b','login',{handle:'security_test',pass:two},400)
 await call('b','login',{handle:'security_test',pass:three,code:backup[1]},400)
 await call('b','login',{handle:'security_test',pass:three,code:backup[2]})
 for(let i=0;i<5;i++)await call('a','changePassword',{pass:'IncorrectPassword123',newPass:four,code:backup[3]},400)
 assert.match((await call('a','changePassword',{pass:three,newPass:four,code:backup[3]},400)).error,/chờ 5 phút/)
 const key=[...db.keys()].find(k=>k.endsWith('community/v1.json')),stored=db.get(key),data=JSON.parse(stored.stream),account=data.users.find(u=>u.handle==='security_test')
 account.lockUntil=Date.now()-1;account.since=Date.now()-300001;stored.stream=JSON.stringify(data)
 await call('a','changePassword',{pass:three,newPass:four,code:backup[3]})
 assert.equal((await call('b','read')).me,null)
 console.log('PASS password change: reauthentication, MFA, recovery single use, session revocation and throttling')
})().catch(e=>{console.error(e);process.exit(1)})
