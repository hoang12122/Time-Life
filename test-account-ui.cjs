const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto'),vm=require('node:vm')
const {TOTP,Secret}=require('otpauth')
delete process.env.NH_DATABASE_URL
process.env.NH_TOTP_KEY='12'.repeat(32) // Disposable fixture, never a deployed key.
const blobs=new Map(),requests=[]
const blob={get:async k=>blobs.get(k)||null,put:async(k,v,o)=>{const prior=blobs.get(k);if(prior)assert.equal(o.ifMatch,prior.blob.etag);blobs.set(k,{stream:v,blob:{etag:crypto.randomUUID()}})}}
const load=name=>{const m={};new Function('module','require','store',fs.readFileSync('api/'+name+'.js','utf8').replace("await import('@vercel/blob')",'store'))(m,k=>k==='./work.js'?work:k.startsWith('../')?require(k.slice(1)):require(k),blob);return m.exports}
const work=load('work'),community=load('community')
let session='',networkDown=false
async function server(action,fields={}){
 let status=200,output
 requests.push({action,...fields})
 await community({method:'POST',headers:{origin:'https://test',host:'test','content-type':'application/json'},cookies:{nh:session},body:{action,...fields}},{setHeader(k,v){if(k==='Set-Cookie')session=v.slice(3).split(';')[0]},status(n){status=n;return this},json(x){output=x}})
 return {ok:status>=200&&status<300,status,json:async()=>output,output}
}
function storage(){const values=new Map();return new Proxy({getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,String(v)),removeItem:k=>values.delete(k),clear:()=>values.clear()},{get:(o,k)=>k in o?o[k]:values.get(k),set:(o,k,v)=>{values.set(k,String(v));return true}})}
const elements=new Map(),el=k=>{if(!elements.has(k))elements.set(k,{innerHTML:'',textContent:'',hidden:false,style:{},dataset:{},isConnected:true,querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){},setAttribute(n,v){this[n]=v},scrollIntoView(){}});return elements.get(k)}
const loginForm=el('form[data-social="login"]');loginForm.elements={code:{value:'',focus(){this.focused=true}}}
el('dialog').showModal=function(){this.open=true}
el('#form').elements={}
let securityFormData={}
class TestFormData{*[Symbol.iterator](){yield* Object.entries(securityFormData)}}
const document={querySelector:el,addEventListener(){},body:el('body'),activeElement:el('body'),hidden:false}
const context=vm.createContext({console,document,FormData:TestFormData,localStorage:storage(),sessionStorage:storage(),location:{origin:'https://test',replace(){}},navigator:{},Date,TextEncoder,crypto:{randomUUID:crypto.randomUUID},structuredClone,AbortSignal,confirm:()=>true,matchMedia:()=>({matches:true}),setInterval:()=>0,clearInterval(){},setTimeout:()=>0,clearTimeout(){},addEventListener(){},fetch:async(url,opts)=>{
 if(networkDown)throw Error('offline')
 const b=JSON.parse(opts.body)
 if(url==='/api/community'){const {action,...fields}=b;return server(action,fields)}
 if(url==='/api/work')return {ok:true,json:async()=>({views:[],items:[]})}
 throw Error('Unexpected request '+url)
}})
context.window=context
const run=code=>vm.runInContext(code,context),wait=()=>new Promise(r=>setImmediate(r))
;(async()=>{
 const html=fs.readFileSync('public/index.html','utf8')
 for(const [,name] of html.matchAll(/<script src="\/([^"]+)"/g)){if(['login.js','providers.js'].includes(name))continue;run(fs.readFileSync('public/'+name,'utf8'))}
 await wait()
 await run("act('account')")
 assert.match(el('#body').innerHTML,/data-social="login"/)
 assert.match(el('#body').innerHTML,/data-target="signup"/)
 await run("changeSocial('account-mode',{target:'signup'})")
 assert.match(el('#body').innerHTML,/data-social="signup"/)
 assert.match(el('#body').innerHTML,/name="confirmPass"/)
 const count=requests.length
 await run("changeSocial('signup',{handle:'ui_test',pass:'TestPassword123',confirmPass:'does-not-match'})")
 assert.equal(requests.length,count)
 assert.match(el('#accountError').textContent,/chưa khớp/)
 await run("changeSocial('signup',{handle:'ui_test',pass:'TestPassword123',confirmPass:'TestPassword123'})")
 assert.ok(run('social.me.id'))
 assert.equal(el('#account').textContent,'Tài khoản')
 assert.match(el('#body').innerHTML,/data-op="logout"/)
 const created=requests.find(r=>r.action==='signup')
 assert.equal(created.handle,'ui_test');assert.equal(Object.hasOwn(created,'confirmPass'),false)
 assert.match(run('securityCard()'),/data-security="changePassword"/)
 run('social.me.mfaReady=false')
 assert.match(run('securityCard()'),/chưa sẵn sàng trên máy chủ/)
 assert.doesNotMatch(run('securityCard()'),/data-security="enroll"/)
 run('social.me.mfaReady=true')
 run("secureBox('Đổi mật khẩu','', 'changePassword','Đổi')")
 securityFormData={pass:'TestPassword123',newPass:'SecondPassword456',confirmPass:'mismatch'}
 const beforeChange=requests.length
 await run("form.onsubmit({preventDefault(){}})")
 assert.equal(requests.length,beforeChange)
 assert.match(el('#secError').textContent,/chưa khớp/)
 securityFormData.confirmPass='SecondPassword456'
 await run("form.onsubmit({preventDefault(){}})")
 assert.match(el('#form').innerHTML,/Đã đổi mật khẩu/)
 const changed=requests.find(r=>r.action==='changePassword')
 assert.equal(Object.hasOwn(changed,'confirmPass'),false)
 await run("act('t0')");await run("act('account')")
 assert.equal(run('page'),'Hồ sơ')
 assert.match(el('#body').innerHTML,/data-op="logout"/)
 const enrollment=(await server('enroll',{pass:'SecondPassword456'})).output
 const token=new TOTP({secret:Secret.fromBase32(enrollment.secret),digits:6,period:30}).generate()
 const enabled=(await server('enable',{code:token})).output
 assert.equal(enabled.codes.length,6)
 await run("changeSocial('logout')");assert.equal(run('social.me'),null);assert.equal(session,'')
 await run("changeSocial('account-mode',{target:'login'})")
 await run("changeSocial('login',{handle:'ui_test',pass:'WrongPassword123'})")
 assert.match(el('#accountError').textContent,/chưa đúng/)
 await run("changeSocial('login',{handle:'ui_test',pass:'SecondPassword456'})")
 assert.equal(loginForm.elements.code.focused,true)
 context.testBackup=enabled.codes[0]
 await run("changeSocial('login',{handle:'ui_test',pass:'SecondPassword456',code:testBackup})")
 assert.ok(run('social.me.twoStep'))
 await run("changeSocial('logout')")
 networkDown=true
 await run("changeSocial('login',{handle:'ui_test',pass:'SecondPassword456'})")
 assert.match(el('#accountError').textContent,/kiểm tra mạng/i)
 networkDown=false;context.NH_NATIVE=true;context.NH_NATIVE_API=''
 assert.match(run('accountForm()'),/chưa kết nối máy chủ tài khoản/)
 await assert.rejects(run("api('read')"),/chưa kết nối máy chủ tài khoản/)
 console.log('PASS account UI: create, confirmation, sign-in, two-step challenge, sign-out, navigation and offline state')
})().catch(e=>{console.error(e);process.exit(1)})
