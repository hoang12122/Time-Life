const {createCipheriv,createDecipheriv,randomBytes,createHash,timingSafeEqual,scryptSync}=require('node:crypto')
const {TOTP,Secret}=require('otpauth')
const QR=require('qrcode')
const digest=x=>createHash('sha256').update(x).digest('hex')
function key(){
 const k=process.env.NH_TOTP_KEY
 if(!/^[0-9a-f]{64}$/.test(k||''))throw Error('Unavailable')
 return Buffer.from(k,'hex')
}
function seal(secret,uid){
 const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',key(),iv)
 c.setAAD(Buffer.from(uid))
 return [iv,Buffer.concat([c.update(secret,'utf8'),c.final()]),c.getAuthTag()].map(x=>x.toString('base64'))
}
function open(data,uid){
 const [iv,buf,tag]=data.map(x=>Buffer.from(x,'base64')),c=createDecipheriv('aes-256-gcm',key(),iv)
 c.setAAD(Buffer.from(uid));c.setAuthTag(tag)
 return Buffer.concat([c.update(buf),c.final()]).toString()
}
const otp=(me,secret)=>new TOTP({issuer:'Nhip Ngay',label:me.handle,algorithm:'SHA1',digits:6,period:30,secret:Secret.fromBase32(secret)})
async function start(me,session,now){
 const secret=new Secret({size:20}).base32
 me.enroll={data:seal(secret,me.id),session,until:now+300000}
 return {image:await QR.toDataURL(otp(me,secret).toString(),{width:292,margin:4,errorCorrectionLevel:'M'}),secret}
}
function backup(){
 return Array.from({length:6},()=>randomBytes(8).toString('hex').match(/.{4}/g).join('-'))
}
function check(me,code,now,enrolling=false){
 const raw=String(code||'').trim().toLowerCase().replace(/[- ]/g,'')
 if(!enrolling&&/^[a-f0-9]{16}$/.test(raw)){
 const idx=me.mfa.recovery.indexOf(digest(raw));if(idx<0)return false
 me.mfa.recovery.splice(idx,1);return true
 }
 if(!/^\d{6}$/.test(raw))return false
 const o=otp(me,open((enrolling?me.enroll:me.mfa).data,me.id))
 const delta=o.validate({token:raw,timestamp:now,window:1})
 if(delta===null)return false
 const step=Math.floor(now/30000)+delta
 if(!enrolling&&step<=me.mfa.last)return false
 if(enrolling)me.mfa={data:me.enroll.data,recovery:[],last:step}
 me.mfa.last=step;return true
}
function password(me,pass){return typeof pass==='string'&&pass.length<=150&&timingSafeEqual(scryptSync(pass,me.salt,64),Buffer.from(me.pwd,'hex'))}
module.exports={start,backup,check,password,digest}
