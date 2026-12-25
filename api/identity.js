const {randomBytes,createHash}=require('node:crypto')
const Enterprise=require('../lib/enterprise-domain.cjs')
const random=()=>randomBytes(32).toString('base64url')
const digest=v=>createHash('sha256').update(v)
const tenantId=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i
function settings(provider){
 if(!['google','microsoft'].includes(provider))throw Error()
 const key=provider.toUpperCase(),client_id=process.env[key+'_CLIENT_ID'],client_secret=process.env[key+'_CLIENT_SECRET']
 if(!client_id||!client_secret)throw Error()
 const tenant=process.env.MICROSOFT_TENANT_ID||'organizations'
 if(!['common','organizations'].includes(tenant)&&!tenantId.test(tenant))throw Error()
 const ms='https://login.microsoftonline.com/'+tenant
 return {client_id,client_secret,tenant,...(provider==='google'?{authorize:'https://accounts.google.com/o/oauth2/v2/auth',token:'https://oauth2.googleapis.com/token',keys:'https://www.googleapis.com/oauth2/v3/certs'}:{authorize:ms+'/oauth2/v2.0/authorize',token:ms+'/oauth2/v2.0/token',keys:ms+'/discovery/v2.0/keys'})}
}
async function verifyDetails(token,p,provider,nonce,key){
 const {jwtVerify,createRemoteJWKSet,decodeJwt}=await import('jose')
 let issuer='https://accounts.google.com',keys=p.keys
 if(provider==='microsoft'){
  const {tid}=decodeJwt(token)
  if(!tenantId.test(tid)||tenantId.test(p.tenant)&&tid.toLowerCase()!==p.tenant.toLowerCase()||p.tenant==='organizations'&&tid==='9188040d-6c67-4c5b-b112-36a304b66dad')throw Error()
  issuer='https://login.microsoftonline.com/'+tid+'/v2.0'
  keys='https://login.microsoftonline.com/'+tid+'/discovery/v2.0/keys'
 }
 const {payload}=await jwtVerify(token,key||createRemoteJWKSet(new URL(keys)),{issuer,audience:p.client_id,algorithms:['RS256'],requiredClaims:['sub','exp','iat','nonce'],maxTokenAge:'10m'})
 if(payload.nonce!==nonce||typeof payload.sub!=='string'||!payload.sub||payload.azp&&payload.azp!==p.client_id)throw Error()
 return {subject:digest(JSON.stringify([issuer,payload.sub])).digest('hex'),enterprise:provider==='microsoft'?Enterprise.principal(payload):null}
}
async function verify(token,p,provider,nonce,key){return (await verifyDetails(token,p,provider,nonce,key)).subject}
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','no-store');res.setHeader('Referrer-Policy','no-referrer')
 const go=url=>{res.setHeader('Location',url);return res.status(303).end()}
 const cookie=(v,age)=>'__Host-nhflow='+v+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age='+age
 if(req.method!=='GET')return res.status(405).end()
 try{
  const host=req.headers.host
  if(!/^[a-z0-9.-]+$/i.test(host))throw Error()
  const redirect_uri='https://'+host+'/api/identity',q=req.query
  if(q.provider){
   const p=settings(q.provider),state=random(),nonce=random(),verifier=random()
   res.setHeader('Set-Cookie',cookie([q.provider,state,nonce,verifier,Date.now()].join('.'),600))
   return go(p.authorize+'?'+new URLSearchParams({client_id:p.client_id,redirect_uri,scope:'openid profile email',response_type:'code',state,nonce,code_challenge:digest(verifier).digest('base64url'),code_challenge_method:'S256',prompt:'select_account'}))
  }
  const [provider,state,nonce,code_verifier,at]=(req.cookies?.['__Host-nhflow']||'').split('.')
  res.setHeader('Set-Cookie',cookie('',0))
  if(!state||state!==q.state||!nonce||!code_verifier||!(Date.now()-Number(at)<600000)||typeof q.code!=='string'||q.error)throw Error()
  const p=settings(provider)
  const response=await fetch(p.token,{method:'POST',body:new URLSearchParams({client_id:p.client_id,client_secret:p.client_secret,redirect_uri,code:q.code,code_verifier,grant_type:'authorization_code'}),signal:AbortSignal.timeout(12000)})
  if(!response.ok)throw Error()
  const {subject,enterprise}=await verifyDetails((await response.json()).id_token,p,provider,nonce)
  const {get,put}=await import('@vercel/blob'),key=require('../lib/storage-prefix.cjs')()+'community/v1.json'
  const old=await get(key,{access:'private',useCache:false})
  if(old&&!old.blob?.etag)throw Error()
  const db=old?await new Response(old.stream).json():{users:[],sessions:[],posts:[],pairs:[],groups:[],messages:[]}
  let u=db.users.find(x=>x.subject===subject)
  if(!u){
   if(db.users.length>=120)throw Error()
   const handle='nn_'+randomBytes(8).toString('hex')
   u={subject,handle,id:randomBytes(16).toString('hex'),name:handle,bio:'',avatar:'',friends:[],requests:[],provider:provider==='google'?'Google':'Microsoft',goal:'Học cùng'}
   db.users.push(u)
  }
  if(u.mfa)throw Error()
  if(provider==='microsoft'){if(enterprise)u.entra={provider:enterprise.provider,tenant:enterprise.tenant,oid:enterprise.oid,domain:enterprise.domain};else delete u.entra}
  const session=random(),now=Date.now()
  db.sessions=db.sessions.filter(x=>x.until>now&&x.h!==digest(req.cookies?.nh||'').digest('hex'))
  db.sessions.push({uid:u.id,h:digest(session).digest('hex'),until:now+604800000,...(enterprise?{enterprise}:{} )})
  const data=JSON.stringify(db);if(Buffer.byteLength(data)>3500000)throw Error()
  await put(key,data,{access:'private',addRandomSuffix:false,allowOverwrite:!!old,...(old?{ifMatch:old.blob.etag}:{}),contentType:'application/json'})
  res.setHeader('Set-Cookie',[cookie('',0),'nh='+session+'; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=604800'])
  return go('/#signed-in')
 }catch{return go('/#identity-error')}
}
module.exports.verify=verify
module.exports.verifyDetails=verifyDetails
