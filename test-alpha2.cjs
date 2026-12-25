const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),Life=require('./public/life-core'),identity=require('./api/identity')
;(async()=>{
 const {generateKeyPair,SignJWT}=await import('jose'),keys=await generateKeyPair('RS256'),p={client_id:'expected',tenant:'common'}
 for(const provider of ['google','microsoft']){
  const tid='12345678-1234-1234-1234-123456789abc',iss=provider==='google'?'https://accounts.google.com':'https://login.microsoftonline.com/'+tid+'/v2.0'
  const sign=(aud,exp)=>new SignJWT({nonce:'n',tid}).setSubject('test').setIssuer(iss).setAudience(aud).setIssuedAt().setExpirationTime(exp).setProtectedHeader({alg:'RS256'}).sign(keys.privateKey)
  const token=await sign('expected','5m')
  assert.equal((await identity.verify(token,p,provider,'n',keys.publicKey)).length,64)
  await assert.rejects(identity.verify(token,p,provider,'other',keys.publicKey))
  await assert.rejects(identity.verify(await sign('wrong','5m'),p,provider,'n',keys.publicKey))
  await assert.rejects(identity.verify(await sign('expected',1),p,provider,'n',keys.publicKey))
 }
 const e={id:'a',i:0,day:46391,start:1140,end:1200,title:'Thi',room:'101',minutes:60}
 assert.throws(()=>Life.academic({courses:[],exams:[e,{...e,id:'b'}]}))
 const row={day:e.day,start:e.start,end:e.end,title:'Ôn tập',kind:'study'}
 for(const google of [true,false]){
  const data=Array.from({length:100},()=>Array(5).fill(''));let count=0
  const ctx={document:{addEventListener(){}},window:{addEventListener(){}},file:{google,edit:true},social:{me:{}},lifeUid:()=>1,v8Schedule:()=>({exceptions:[row]}),confirm:()=>true,tell(){},date:String,planTime:String,cfg:'cfg',ex:'ex',read:async sheet=>sheet==='cfg'?[['Đề xuất']]:data,write:async(sheet,addr,old,values)=>{assert.equal(addr,'B6:F6');data[0]=values[0];count++}}
  vm.runInNewContext(fs.readFileSync('public/upgrade.js','utf8'),ctx)
  await ctx.syncExceptions();await ctx.syncExceptions();assert.equal(count,1)
  data[0][4]='Khác';await ctx.syncExceptions();assert.equal(count,1)
  ctx.file.edit=false;await assert.rejects(ctx.syncExceptions())
 }
 for(const scenario of ['ok','changed','other','expired']){
  let sent=0,deleted=0
  const raw=JSON.stringify({uid:'a',data:{n:2},base:'{"n":1}',expires:scenario==='expired'?0:Date.now()+60000})
  const ctx={self:{addEventListener(){}},caches:{open:async()=>({keys:async()=>['key'],match:async()=>({text:async()=>raw}),delete:async()=>deleted++})},fetch:async(_,options)=>{const b=JSON.parse(options.body);if(b.action==='personalSave'){sent++;assert.equal(b.expectedUid,'a');assert.equal(b.revision,5)}return {ok:true,json:async()=>({uid:scenario==='other'?'b':'a',data:{n:scenario==='changed'?3:1},revision:5})}}}
  vm.runInNewContext(fs.readFileSync('public/sw.js','utf8'),ctx);await ctx.flushPersonal();assert.equal(sent,scenario==='ok'?1:0);assert.equal(deleted,1)
 }
 console.log('PASS alpha2 signed OIDC fixtures, wrong nonce/audience/expiry, exam overlap, sheet write policy, service worker conflict and identity checks')
})().catch(e=>{console.error(e);process.exit(1)})
