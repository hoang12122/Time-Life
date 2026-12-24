const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),{randomUUID}=require('node:crypto')
const store=new Map(),localStorage=new Proxy({getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)},{get:(o,k)=>k in o?o[k]:store.get(k),set:(o,k,v)=>{store.set(k,String(v));return true}})
const elements=new Map(),el=k=>{if(!elements.has(k))elements.set(k,{innerHTML:'',textContent:'',hidden:false,style:{},dataset:{},isConnected:true,querySelector:()=>null,addEventListener(){},setAttribute(){}});return elements.get(k)}
const handlers={},document={querySelector:el,addEventListener:(n,f)=>(handlers[n]??=[]).push(f),body:el('body'),activeElement:el('body'),hidden:false}
const remote=new Map(),context=vm.createContext({console,document,localStorage,sessionStorage:localStorage,location:{origin:'https://mock'},navigator:{},Date,TextEncoder,crypto:{randomUUID},structuredClone,AbortSignal,confirm:()=>true,matchMedia:()=>({matches:true}),setInterval:()=>0,clearInterval(){},setTimeout:()=>0,clearTimeout(){},addEventListener(){},fetch:async(url,opts)=>{
 const b=JSON.parse(opts.body)
 if(url==='/api/community')return {ok:true,json:async()=>({me:null})}
 if(url==='/api/work'){
  const uid=vm.runInContext('lifeUid()',context),p=remote.get(uid)||{revision:0,data:null}
  if(b.action==='workdayRead')return {ok:true,json:async()=>({uid,views:[]})}
  if(b.action==='agenda')return {ok:true,json:async()=>({uid,items:[]})}
  if(b.action==='personalRead')return {ok:true,json:async()=>({uid,...p})}
  if(b.action==='personalSave'){
   if(p.revision!==b.revision)return {ok:false,json:async()=>({error:'conflict'})}
   const saved={revision:p.revision+1,data:b.data};remote.set(uid,saved);return {ok:true,json:async()=>({uid,...saved})}
  }
 }
 throw Error('Unexpected request '+url)
}})
context.window=context
const run=code=>vm.runInContext(code,context),wait=()=>new Promise(r=>setImmediate(r))
;(async()=>{
 const html=fs.readFileSync('public/index.html','utf8')
 for(const [,name] of html.matchAll(/<script src="\/([^"]+)"/g)){if(['login.js','providers.js'].includes(name))continue;run(fs.readFileSync('public/'+name,'utf8'))}
 await wait()
 assert.match(el('#v8Timeline').innerHTML,/Lịch trong ngày/)
 await run("act('t10')");assert.match(el('#body').innerHTML,/Mục tiêu cá nhân/)
 await run("act('t11')");assert.match(el('#body').innerHTML,/Thông báo/)
 await run("act('t12')");assert.match(el('#body').innerHTML,/Trợ lý lập lịch/)
 await run("act('t13')");assert.match(el('#body').innerHTML,/Đăng nhập để đồng bộ/)
 run("demo.tasks.push(['Guest only',today,30,types[0],'',false,5,5]);save();social.me={id:'acct'};lifeAccount()")
 assert.equal(run('demo.tasks.length'),0)
 run("demo.tasks.push(['Account only',today+10,60,types[0],'',false,5,5]);save();lifeSet('sync',{enabled:true,base:null})")
 await run("lifeSync('',true)");assert.equal(remote.get('acct').data.sample.tasks[0][0],'Account only')
 // A concurrent local and remote edit must not silently overwrite either.
 run("demo.tasks.push(['Local edit',today+1,30,types[0],'',false,3,3]);save()")
 const p=remote.get('acct');p.revision++;p.data.sample.subjects=['Remote edit']
 await run("lifeSync('',true)");assert.equal(run('lifeConflict'),true)
 assert.equal(remote.get('acct').data.sample.subjects[0],'Remote edit')
 assert.equal(run('demo.tasks.length'),2)
 await run("lifeSync('download',true)");assert.equal(run('demo.subjects[0]'),'Remote edit');assert.equal(run("lifeJSON('backup',null,Boolean).sample.tasks.length"),2)
 await run("act('t9')");assert.match(el('#body').innerHTML,/Gợi ý 14 ngày/)
 run("makeSample();tab=7;workPage='OKR';selectedWork='';render()")
 assert.match(el('#body').innerHTML,/Nâng chất lượng kiểm tra thiết bị/)
 assert.match(el('#body').innerHTML,/Cập nhật/)
 run("workPage='Dự án';render()");assert.match(el('#body').innerHTML,/Bảo trì định kỳ/)
 run("workPage='Kanban';render()");assert.match(el('#body').innerHTML,/kanbanBoard/);assert.match(el('#body').innerHTML,/Đối chiếu danh sách thiết bị/)
 run("workPage='Phòng ban';render()");assert.match(el('#body').innerHTML,/Tổ bảo trì/)
 run("workPage='Báo cáo định kỳ';render()");assert.match(el('#body').innerHTML,/Xác nhận chốt báo cáo/)
 await run("workApi('reportConfig',{kind:'week'})");assert.match(run('periodicReminder()'),/Đến kỳ/)
 await run("workApi('reportClose',{kind:'week'})");assert.equal(run('periodicReminder()'),'');run("render()");assert.match(el('#body').innerHTML,/Xuất Excel/)
 run("workPage='Gantt';render()");assert.match(el('#body').innerHTML,/Kiểm tra hồ sơ/)
 run("workPage='Nguồn lực';render()");assert.match(el('#body').innerHTML,/Giờ khả dụng/)
 run("staffId='demo1';sampleView();workPage='Điều hành';render()");assert.match(el('#body').innerHTML,/Tổng quan điều hành/)
 run("staffId='demo4';sampleView();workPage='Theo dõi';render()");assert.doesNotMatch(el('#body').innerHTML,/Điều hành/)
 run("week=mon(today)+7;day=week;tab=1;makeBlocks();localStorage.setItem(mixKey()+'on','1');render()")
 await run("mixRefresh()");assert.match(el('#mixBody').innerHTML,/Đối chiếu danh sách thiết bị/)
 assert.equal(run("mixBuild(W.agenda(sandboxOrg,staffId)).result[0].start"),480)
 run("lifeSet('prefs',{rest:{[week]:true}})")
 assert.equal(run("mixBuild(W.agenda(sandboxOrg,staffId)).result[0].day"),run("week+1"))
 run("tab=0;day=today=num('2027-02-08');week=mon(day);demo.subjects[0]='Học Toán';makeBlocks();globalThis.oldNow=Date.now;Date.now=()=>Workday.at('2027-02-08',420);bridgeRender([W.scope(sandboxOrg,staffId)])")
 assert.match(el('#bridgePanel').innerHTML,/Chuẩn bị vào ca/)
 run("Date.now=()=>Workday.at('2027-02-08',600);bridgeRender([W.scope(sandboxOrg,staffId)])")
 assert.match(el('#bridgePanel').innerHTML,/Đang trong giờ công việc/);assert.match(el('#bridgePanel').innerHTML,/Sau giờ công việc/)
 run("Date.now=()=>Workday.at('2027-02-08',730);bridgeRender([W.scope(sandboxOrg,staffId)])")
 assert.match(el('#bridgePanel').innerHTML,/Đến giờ nghỉ giữa ca/)
 run("Date.now=()=>Workday.at('2027-02-08',1050);bridgeRender([W.scope(sandboxOrg,staffId)])")
 assert.match(el('#bridgePanel').innerHTML,/Khép lại công việc/)
 run("localStorage.setItem(bridgeKey(),'1');bridgeRender([W.scope(sandboxOrg,staffId)])")
 assert.match(el('#bridgePanel').innerHTML,/Đã khép lại công việc/)
 run("bridgeRender([],false)");assert.match(el('#bridgePanel').innerHTML,/Chưa xác minh được ca/)
 run("tab=1;bridgeRender([W.scope(sandboxOrg,staffId)]);Date.now=oldNow")
 assert.match(el('#bridgePanel').innerHTML,/Xem giao thoa lịch cả tuần/);assert.match(el('#bridgePanel').innerHTML,/Học Toán/)
 run("tab=7;workPage='Ngày làm việc';render()");assert.match(el('#body').innerHTML,/Hỗ trợ và bàn giao/)
 run("staffId='demo2';sampleView();render()");assert.match(el('#body').innerHTML,/Ca xoay/)
 run("tab=7;workPage='Ca & OT';render()");assert.match(el('#body').innerHTML,/Ca của tôi/)
 run("social={me:{id:'acct',friends:[],requests:[]},people:[{id:'acct',name:'A'}],companies:[{id:'company',name:'Co'}],groups:[{id:'g',name:'G'}],posts:[{by:'acct',id:'p',comments:[],picture:true,text:'<test>',emoji:[]}]};tab=6;render()")
 assert.match(el('#body').innerHTML,/Nội bộ · Co/);assert.match(el('#body').innerHTML,/Nhóm · G/);assert.match(el('#body').innerHTML,/&\#60;test&\#62;/)
 run("social.me=null;lifeAccount()");assert.equal(run('demo.tasks[0][0]'),'Guest only')
 console.log('PASS UI shell: navigation, account isolation, sync upload/download/conflict backup, 14-day planner, OKR, projects, Kanban, periodic reports')
})().catch(e=>{console.error(e);process.exit(1)})
