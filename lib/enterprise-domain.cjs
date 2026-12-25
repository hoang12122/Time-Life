const {domainToASCII}=require('node:url')
const {resolveTxt}=require('node:dns/promises')
const {randomBytes}=require('node:crypto')
const guid=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i
const personalTenant='9188040d-6c67-4c5b-b112-36a304b66dad'
const maxAge=24*60*60*1000
function domain(value){
 if(typeof value!=='string'||value!==value.trim()||value.length>253||/[\/@:#?\s]/.test(value))throw Error('Domain không hợp lệ.')
 const d=domainToASCII(value).toLowerCase(),labels=d.split('.')
 if(labels.length<2||labels.some(x=>!x||x.length>63||!/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(x)))throw Error('Domain không hợp lệ.')
 return d
}
function tenant(value){if(typeof value!=='string'||!guid.test(value)||value.toLowerCase()===personalTenant)throw Error('Tenant ID Microsoft Entra không hợp lệ.');return value.toLowerCase()}
function draft(name,id,now=Date.now()){
 return {domain:domain(name),tenant:tenant(id),challenge:'nhip-ngay-verification='+randomBytes(24).toString('hex'),expires:now+7*86400000,verifiedAt:0}
}
function principal(payload,now=Date.now()){
 try{
  const t=tenant(payload.tid),oid=String(payload.oid||'').toLowerCase()
  if(!guid.test(oid)||payload.xms_edov!==true||typeof payload.email!=='string')return null
  const parts=payload.email.split('@');if(parts.length!==2||!parts[0]||parts[0].length>64)return null
  return {provider:'microsoft',tenant:t,oid,domain:domain(parts[1]),at:now}
 }catch{return null}
}
function matches(policy,proof){
 // Domain is an extra restriction, never the account key or an automatic grant.
 try{return !!proof&&proof.provider==='microsoft'&&guid.test(proof.oid||'')&&tenant(proof.tenant)===tenant(policy.tenant)&&domain(proof.domain)===domain(policy.domain)}catch{return false}
}
function allowed(policy,session,user,now=Date.now()){
 if(!policy)return true
 const proof=session?.enterprise
 return Number.isFinite(policy.verifiedAt)&&policy.verifiedAt>0&&matches(policy,proof)&&matches(policy,user?.entra)&&proof.oid===user.entra.oid&&Number.isFinite(proof.at)&&proof.at<=now+30000&&now-proof.at<=maxAge
}
async function verify(record,{resolve=resolveTxt,request=fetch,now=Date.now()}={}){
 const d=domain(record?.domain),t=tenant(record?.tenant)
 if(!Number.isFinite(record.expires)||record.expires<=now||!/^nhip-ngay-verification=[0-9a-f]{48}$/.test(record.challenge||''))throw Error('Yêu cầu xác minh đã hết hạn. Hãy tạo lại.')
 try{
  const timeout=AbortSignal.timeout(5000)
  const txt=await Promise.race([resolve('_nhipngay-challenge.'+d),new Promise((_,reject)=>timeout.addEventListener('abort',()=>reject(Error('timeout')),{once:true}))])
  if(!txt.some(parts=>Array.isArray(parts)&&parts.join('')===record.challenge))throw Error('dns')
  const response=await request('https://login.microsoftonline.com/'+d+'/v2.0/.well-known/openid-configuration',{redirect:'error',signal:timeout})
  if(!response.ok||(await response.json()).issuer!=='https://login.microsoftonline.com/'+t+'/v2.0')throw Error('tenant')
 }catch{throw Error('Chưa xác minh được DNS hoặc domain không thuộc tenant Entra đã nhập.')}
 return {...record,verifiedAt:now}
}
module.exports={domain,tenant,draft,principal,matches,allowed,verify,maxAge}
