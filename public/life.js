let lifeSyncing=false,lifeSyncStatus='',lifeConflict=false,lifeWork=[],lifeCloud=[],lifeLoaded='',lifeNoticeError=''
const lifeUid=()=>social.me?.id||'guest'
const lifeKey=k=>'nh-v7:'+lifeUid()+':'+k
const sampleKey=()=>lifeUid()==='guest'?'sample3':lifeKey('sample')
const localPlanKey=()=>JSON.stringify(['nh-plan-v1',lifeUid(),'local',''])
const lifeJSON=(k,def,validate)=>LocalState.parse(localStorage.getItem(lifeKey(k)),def,validate)
const lifeGoals=()=>lifeJSON('goals',[],Array.isArray).filter(g=>{try{Life.goal(g);return true}catch{return false}})
const lifePrefs=()=>{const p=lifeJSON('prefs',{},v=>v&&typeof v==='object'&&!Array.isArray(v));return {rest:p.rest&&typeof p.rest==='object'&&!Array.isArray(p.rest)?p.rest:{},quiet:!!p.quiet,lead:[15,30,60].includes(p.lead)?p.lead:30,rank:p.rank==='balanced'?'balanced':'deadline'}}
const lifeMeta=()=>lifeJSON('sync',{enabled:false,base:null},x=>x&&typeof x==='object'&&(x.base===null||typeof x.base==='string'))
const lifeSet=(k,v)=>{localStorage.setItem(lifeKey(k),JSON.stringify(v));if(['academic','schedule8','prefs','goals','sync'].includes(k))queuePersonal()}
const lifeAct=(txt,op,key='',cl='')=>'<button type="button" class="'+cl+'" data-life="'+esc(op)+'" data-key="'+esc(key)+'">'+esc(txt)+'</button>'
function lifeAccount(){
 demo=LocalState.sample(localStorage.getItem(sampleKey()));planScope='';planReady=false;planDraft=[];lifeWork=[];lifeCloud=[];lifeLoaded='';lifeNoticeError='';lifeSyncStatus='';lifeConflict=false;lifeReminder={}
}
function lifeSnapshot(){
 return Life.snapshot({sample:LocalState.sample(localStorage.getItem(sampleKey())),plans:Planner.restore(localStorage.getItem(localPlanKey())),goals:lifeGoals(),prefs:lifePrefs(),...(localStorage.getItem(lifeKey('academic'))?{academic:academic()}:{}),...(localStorage.getItem(lifeKey('schedule8'))?{schedule8:v8Schedule()}: {})})
}
function lifeApply(data){
 const clean=Life.snapshot(data)
 // The local account scope is separate from guest and all connected workbooks.
 localStorage.setItem(sampleKey(),JSON.stringify(clean.sample));demo=clean.sample
 localStorage.setItem(localPlanKey(),JSON.stringify(clean.plans));lifeSet('goals',clean.goals);lifeSet('prefs',clean.prefs);if(clean.academic)lifeSet('academic',clean.academic);else localStorage.removeItem(lifeKey('academic'));if(clean.schedule8)lifeSet('schedule8',clean.schedule8);else localStorage.removeItem(lifeKey('schedule8'));planDraft=[];planReady=false
}
async function lifeRequest(action,fields={}){
 const uid=lifeUid();if(uid==='guest')throw Error('Đăng nhập Nhịp ngày trước khi đồng bộ.')
 const r=await fetch('/api/work',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...fields}),cache:'no-store',signal:AbortSignal.timeout(15000)})
 const x=await r.json().catch(()=>({error:'Không kết nối được dịch vụ.'}))
 if(uid!==lifeUid())throw Error('Tài khoản đã thay đổi.')
 if(!r.ok||x.uid!==uid)throw Error(x.error||'Phiên đăng nhập thay đổi. Đăng nhập lại.')
 return x
}
async function lifeSync(choice='',manual=false){
 if(lifeSyncing||lifeUid()==='guest')return
 const meta=lifeMeta();if(!meta.enabled&&!manual)return
 lifeSyncing=true;let changed=false
 const uid=lifeUid()
 try{
  const local=lifeSnapshot(),str=JSON.stringify(local),remote=await lifeRequest('personalRead')
  if(uid!==lifeUid())return
  const canonical=remote.data?JSON.stringify(Life.snapshot(remote.data)):null
  const decision=choice||Life.syncDecision(meta.base,str,canonical)
  // Do not overwrite changes made in another tab while fetching.
  if(JSON.stringify(lifeSnapshot())!==str)throw Error('Dữ liệu thiết bị vừa thay đổi. Hãy thử đồng bộ lại.')
  if(decision==='conflict'){
   lifeConflict=true;lifeSyncStatus='Có hai bản dữ liệu khác nhau. Chọn bản muốn giữ; không tự ghi đè.'
   return
  }
  if(decision==='download'){
   if(!remote.data)throw Error('Máy chủ chưa có dữ liệu.')
   if(choice==='download')lifeSet('backup',local)
   lifeApply(remote.data);changed=true
  }else if(decision==='upload'){
   if(choice==='upload'&&remote.data)lifeSet('backup',Life.snapshot(remote.data))
   const saved=await lifeRequest('personalSave',{revision:remote.revision,data:local})
   if(uid!==lifeUid())return
   // Baseline is the saved snapshot; edits made during upload remain dirty.
   if(JSON.stringify(Life.snapshot(saved.data))!==str)throw Error('Chưa xác minh được bản lưu.')
  }else if(decision!=='same')throw Error('Lựa chọn đồng bộ chưa hợp lệ.')
  lifeSet('sync',{enabled:true,base:decision==='download'?canonical:str})
  lifeConflict=false;lifeSyncStatus='Đồng bộ thành công · '+new Date().toLocaleTimeString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})
 }catch(e){lifeSyncStatus=e.message; if(manual)throw e}
 finally{
  lifeSyncing=false
  if(uid===lifeUid()){
   if(changed&&!file&&tab!==7&&tab!==6&&tab!==8)await reload()
   else if(tab===13)render()
  }
 }
}
async function lifeNoticeLoad(){
 const uid=lifeUid(),source=file;lifeWork=[];lifeCloud=[];lifeNoticeError=''
 if(source)try{
  const raw=await read('Nhiệm vụ tồn đọng','B6:K50')
  lifeCloud=raw.filter(r=>typeof r[6]==='number'&&r[6]>0&&typeof r[1]==='string'&&Number.isInteger(+r[3])&&+r[3]>=40000&&+r[3]<=80000).map(r=>[r[1],+r[3],+r[6],types[0],'',false])
 }catch{lifeNoticeError='Chưa đọc được nhiệm vụ bảng tính.'}
 if(uid!=='guest'||preview)try{
  if(preview)lifeWork=W.agenda(sandboxOrg,staffId).sort(W.rank(businessDay()))
  else{
   const data=await lifeRequest('agenda');lifeWork=data.items||[]
  }
 }catch{lifeNoticeError+=(lifeNoticeError?' ':'')+'Chưa tải được việc doanh nghiệp.'}
 if(uid!==lifeUid()||source!==file){lifeWork=[];lifeCloud=[];lifeLoaded='';return}
 lifeLoaded=lifeNoticeKey()
}
const lifeNoticeKey=()=>JSON.stringify([lifeUid(),file?.id||'',preview?staffId:''])
function lifeCacheAgenda(items){
 if(lifeLoaded!==lifeNoticeKey())lifeCloud=[]
 lifeWork=items.slice();lifeLoaded=lifeNoticeKey();lifeNoticeHeader()
}
function lifeNotices(){
 const n=planNow(),raw=lifeLoaded===lifeNoticeKey()?lifeWork:[],cloud=lifeLoaded===lifeNoticeKey()?lifeCloud:[]
 return Life.reminders({sample:file?{tasks:cloud}:demo,plans:planEntries(),goals:lifeGoals(),now:businessDay(),minute:n.nowMinute,today:n.nowDay,work:raw,local:true,lead:lifePrefs().lead})
}
function lifeMarks(){return lifeJSON('marks',{},x=>x&&typeof x==='object'&&!Array.isArray(x))}
const lifeUnread=items=>{const marks=lifeMarks(),now=Date.now();return items.filter(x=>!(marks[x.id]>now))}
function lifeNoticeHeader(){
 const n=lifeUnread(lifeNotices()).length
 $('#lifeBell').textContent='Thông báo'+(n?' · '+Math.min(n,99):'')
 $('#lifeBell').setAttribute('aria-label','Thông báo'+(n?' · '+n+' chưa đọc':''))
}
function lifeNoticeView(){
 const items=lifeNotices(),unread=lifeUnread(items),marks=lifeMarks()
 return '<div class="line"><h1>Thông báo</h1>'+lifeAct('Làm mới','noticeReload')+'</div><section class="card"><div class="line"><h2>'+unread.length+' cần chú ý</h2>'+lifeAct(lifePrefs().quiet?'Bật nhắc trong ứng dụng':'Tắt nhắc trong ứng dụng','quiet')+'</div><small>Chỉ nhắc trong ứng dụng khi đang mở. Không gửi SMS, email hoặc thông báo khi đóng app. Không tự nhắc công việc ngoài ca; danh sách công việc mở khi bạn chủ động xem.</small><label>Nhắc phiên tập trung trước<select id="lifeLead">'+[15,30,60].map(n=>'<option value="'+n+'" '+(lifePrefs().lead===n?'selected':'')+'>'+n+' phút</option>').join('')+'</select></label>'+(lifeNoticeError?'<p class="late">'+esc(lifeNoticeError)+'</p>':'')+
 (items.length?items.map(x=>'<div class="row noticeRow"><div><small>'+esc({task:'Nhiệm vụ',plan:'Tập trung',goal:'Mục tiêu',work:'Doanh nghiệp'}[x.kind])+(marks[x.id]>Date.now()?' · Đã đọc/đang hoãn':'')+'</small><b>'+esc(x.title)+'</b><small>'+esc(x.detail)+'</small></div><div class="line">'+lifeAct('Mở','noticeOpen',x.id,'primary')+(marks[x.id]>Date.now()?lifeAct('Đánh dấu chưa đọc','unread',x.id):lifeAct('Hoãn 1 giờ','snooze',x.id)+lifeAct('Đã đọc','mark',x.id))+'</div></div>').join(''):'<p>Chưa có việc cần nhắc.</p>')+'</section>'
}
function lifeGoalsView(){
 const goals=lifeGoals(),active=goals.filter(g=>!g.archived),badges=Life.badges({sample:demo,plans:Planner.restore(localStorage.getItem(localPlanKey())),goals},mon(num(businessDay())))
 return '<div class="line"><h1>Mục tiêu cá nhân</h1>'+lifeAct('＋ Mục tiêu','goalAdd','','primary')+'</div><div class="stats lifeStats">'+[['Đang thực hiện',active.filter(g=>g.current<g.target).length],['Đạt mục tiêu',goals.filter(g=>g.current>=g.target).length],['Quá hạn',active.filter(g=>g.current<g.target&&g.due<businessDay()).length]].map(([t,n])=>'<div>'+esc(t)+'<strong>'+n+'</strong></div>').join('')+'</div><section class="card"><h2>Mục tiêu của tôi</h2>'+(goals.length?goals.map(g=>'<div class="row goalRow"><div><small>'+esc(g.category)+' · Hạn '+localDay(g.due)+(g.archived?' · Đã lưu trữ':'')+'</small><b>'+esc(g.title)+'</b><progress value="'+Life.ratio(g)+'" max="100" aria-label="Tiến độ"></progress><small>'+g.current+'/'+g.target+' '+esc(g.unit)+' · '+Life.ratio(g)+'%</small></div><div class="line">'+(!g.archived?lifeAct('Cập nhật','goalUpdate',g.id,'primary'):'')+lifeAct(g.archived?'Mở lại':'Lưu trữ','goalArchive',g.id)+'</div></div>').join(''):'<p>Đặt một mục tiêu đo được, chẳng hạn 10 giờ ôn tiếng Anh.</p>')+'</section><section class="card"><h2>Thành tích của tôi</h2><div class="goalBadges">'+badges.map(b=>'<div class="achievement '+(b.count>=b.target?'earned':'')+'"><b>'+esc(b.label)+'</b><strong>'+b.count+' / '+b.target+'</strong><small>'+esc(b.unit)+' · '+(b.count>=b.target?'Đạt':'Đang tiến bộ')+'</small></div>').join('')+'</div><small>Thành tích dựa trên mục tiêu, phiên đã ghi nhận và checklist lịch cá nhân trên thiết bị/tài khoản. Không trừ điểm khi nghỉ, không chia sẻ với tổ chức.</small></section>'
}
function lifeAssistantView(){
 const p=lifePrefs(),d=num(businessDay()),rest=!!p.rest[d],goals=lifeGoals().filter(g=>!g.archived&&g.current<g.target).sort((a,b)=>a.due.localeCompare(b.due)),n=planNow(),next=planEntries().filter(e=>e.state==='planned'&&(e.day>d||e.day===d&&e.start+30>n.nowMinute)).sort((a,b)=>a.day-b.day||a.start-b.start)[0],due=lifeNotices().filter(x=>x.kind==='task'),work=lifeLoaded===lifeNoticeKey()?lifeWork[0]:null
 return '<div class="line"><h1>Trợ lý lập lịch</h1>'+btn('Kế hoạch','t9','primary')+'</div><section class="card assistantHero"><h2>'+ (rest?'Hôm nay ưu tiên nghỉ':'Một bước vừa sức hôm nay')+'</h2><p>'+ (rest?'Không tạo phiên tập trung mới hôm nay. Các phiên đã xác nhận vẫn được giữ để bạn kiểm tra.':'Chọn việc quan trọng, bố trí phiên ngắn và giữ nguyên giờ ngủ, nghỉ, thể thao. Bạn luôn quyết định thay đổi lịch.')+'</p>'+lifeAct(rest?'Cho phép gợi ý lại hôm nay':'Ưu tiên nghỉ hôm nay','rest',String(d),rest?'':'primary')+'</section><div class="grid"><section class="card"><h2>Nhiệm vụ sắp đến hạn</h2>'+(due.length?due.slice(0,3).map(x=>'<div class="row"><b>'+esc(x.title)+'</b><small>'+esc(x.detail)+'</small></div>').join(''):'<p>Không có nhiệm vụ đến hạn đã được đọc.</p>')+btn('Xem nhiệm vụ','t3')+'</section><section class="card"><h2>Phiên tập trung tiếp theo</h2>'+(next?'<b>'+esc(next.title)+'</b><p>'+date(next.day)+' · '+planTime(next.start)+' · '+next.effort+' phút</p>':'<p>Chưa có phiên xác nhận còn lại.</p>')+btn('Xếp thời gian','t9')+'</section><section class="card"><h2>Mục tiêu đang theo đuổi</h2>'+(goals[0]?'<b>'+esc(goals[0].title)+'</b><p>'+Life.ratio(goals[0])+'% · Hạn '+localDay(goals[0].due)+'</p>':'<p>Chưa có mục tiêu cần thực hiện.</p>')+btn('Mục tiêu','t10')+'</section><section class="card"><h2>Việc doanh nghiệp</h2>'+(work?'<b>'+esc(work.title)+'</b><p>'+esc(work.name)+' · '+esc(W.levels[work.priority])+' · Hạn '+localDay(work.due)+'</p>':'<p>Chưa có việc cần xử lý đã được đọc.</p>')+btn('Mở doanh nghiệp','t7')+'<small>Việc doanh nghiệp được gợi ý theo ca làm; không tự chuyển sang giờ cá nhân.</small></section></div><section class="card"><h2>Cách trợ lý xếp việc</h2><label>Chiến lược<select id="lifeRank"><option value="deadline">Hạn gần trước</option><option value="balanced" '+(p.rank==='balanced'?'selected':'')+'>Cân bằng hạn và mức quan trọng</option></select></label><p>Trợ lý sử dụng quy tắc tính điểm, không gửi lịch cá nhân cho mô hình AI. Gợi ý theo ca doanh nghiệp vẫn riêng ở Hôm nay; không tự giao hoặc nghiệm thu công việc.</p></section>'
}
function lifeSyncView(){
 const meta=lifeMeta(),signed=lifeUid()!=='guest'
 return '<div class="line"><h1>Đồng bộ đa thiết bị</h1>'+btn('Lưu trữ','t5')+'</div><section class="card"><h2>'+(signed?(meta.enabled?'Đang bật đồng bộ tự động':'Chưa bật đồng bộ'):'Đăng nhập để đồng bộ')+'</h2><p>'+esc(lifeSyncStatus||'Đồng bộ riêng dữ liệu lịch cá nhân (không kết nối bảng tính), mục tiêu, phiên tập trung và tùy chọn trợ lý giữa các thiết bị.')+'</p>'+
 (!signed?btn('Đăng nhập','t6','primary'):lifeAct(meta.enabled?'Đồng bộ ngay':'Bật và đồng bộ','sync','','primary')+(meta.enabled?lifeAct('Tạm dừng trên máy này','syncOff'):'')+(lifeConflict?'<div class="card"><h2>Chọn bản dữ liệu</h2><p>Chọn bản phù hợp; bản bị thay thế được giữ dự phòng trên máy này.</p>'+lifeAct('Lấy bản máy chủ','syncRemote')+lifeAct('Giữ bản máy này','syncLocal')+'</div>':'')+'<details><summary>Dữ liệu trước V7.0</summary><p>V6.1.0 dùng lịch mẫu chung trên trình duyệt. Chỉ sao chép nếu đó là dữ liệu của bạn; thao tác sẽ thay lịch mẫu của tài khoản trên máy này, không thay bảng tính.</p>'+lifeAct('Sao chép lịch mẫu cũ','importGuest')+(localStorage.getItem(lifeKey('backup'))?lifeAct('Khôi phục bản cục bộ dự phòng','restoreLocal'):'')+'</details>')+
 '<p><small>Dữ liệu đồng bộ theo tài khoản Nhịp ngày qua kho riêng. Không tải bảng tính, OAuth token, nội dung doanh nghiệp hoặc phiên tập trung của bảng tính lên kho cá nhân. Không đồng bộ đồng hồ đang chạy, trạng thái đã đọc/hoãn thông báo hoặc chế độ cho phép ghi Excel. Lịch thi và thông tin môn học cũng đồng bộ. Trình duyệt hỗ trợ đồng bộ nền có thể gửi bản đang chờ trong 24 giờ. Khi mở lại ứng dụng, hệ thống kiểm tra lại phiên bản. Không bảo đảm chạy khi đã đóng.</small></p></section>'
}
function lifeGoalDialog(action,id){
 const goals=lifeGoals(),g=goals.find(x=>x.id===id)
 if(action==='goalAdd'){
  return modal('Mục tiêu mới',input('title','Tên mục tiêu','text','','maxlength=120')+'<label>Nhóm<select name="category">'+options(['Học tập','Công việc cá nhân','Sức khỏe','Phát triển bản thân','Khác'],'Học tập')+'</select></label>'+input('due','Hạn','date',businessDay())+input('target','Chỉ tiêu','number',10,'min=0.01 max=1000000 step=0.01')+input('unit','Đơn vị','text','giờ','maxlength=30'),v=>{
   const latest=lifeGoals();if(latest.length>=120)throw Error('Đã đạt giới hạn 120 mục tiêu.');lifeSet('goals',[...latest,Life.goal({...v,id:crypto.randomUUID(),target:+v.target,current:0,archived:false})])
  })
 }
 if(!g)return
 if(action==='goalUpdate')return modal('Cập nhật mục tiêu','<p>'+esc(g.title)+'</p>'+input('current','Đã đạt ('+g.unit.replace(/[&<>"']/g,'')+')','number',g.current,'min=0 max=1000000 step=0.01'),v=>{const latest=lifeGoals(),current=latest.find(x=>x.id===id);if(!current||JSON.stringify(current)!==JSON.stringify(g))throw Error('Mục tiêu đã đổi trên thiết bị khác. Tải lại trước khi sửa.');current.current=+v.current;lifeSet('goals',latest.map(Life.goal))})
 if(action==='goalArchive'){g.archived=!g.archived;lifeSet('goals',goals);render()}
}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-life]');if(!el||busy)return
 const op=el.dataset.life,key=el.dataset.key
 run(async()=>{
  if(op.startsWith('goal'))return lifeGoalDialog(op,key)
  if(op==='rest'){const p=lifePrefs();p.rest[key]=!p.rest[key];lifeSet('prefs',p);planDraft=[];planReady=false;return render()}
  if(op==='quiet'){const p=lifePrefs();p.quiet=!p.quiet;lifeSet('prefs',p);return render()}
  if(op==='noticeReload'){await lifeNoticeLoad();return render()}
  if(['mark','unread','snooze'].includes(op)){
   const m=lifeMarks();for(const k of Object.keys(m))if(m[k]<Date.now())delete m[k]
   if(op==='unread')delete m[key];else m[key]=Date.now()+(op==='mark'?7*86400000:3600000)
   lifeSet('marks',m);return render()
  }
  if(op==='noticeOpen'){
   const n=lifeNotices().find(x=>x.id===key);if(!n)return
   if(n.kind==='work'){
    const w=lifeWork.find(w=>'work:'+w.org+':'+w.id+':'+w.state+':'+w.due===key)
    if(w){await workApi('read',{org:w.org});workReset();selectedWork=w.id;tab=7;return render()}
   }
   return act({task:'t3',plan:'t9',goal:'t10',work:'t7'}[n.kind])
  }
  if(lifeUid()==='guest')throw Error('Đăng nhập trước khi đồng bộ.')
  if(op==='syncOff'){lifeSet('sync',{...lifeMeta(),enabled:false});lifeSyncStatus='Đã tạm dừng trên thiết bị này.';return render()}
  if(op==='sync'){if(!lifeMeta().enabled&&!confirm('Bật đồng bộ dữ liệu lịch cá nhân, mục tiêu và phiên tập trung vào tài khoản Nhịp ngày?'))return;lifeSet('sync',{...lifeMeta(),enabled:true});return lifeSync('',true)}
  if(op==='syncRemote'||op==='syncLocal'){if(!confirm(op==='syncRemote'?'Thay dữ liệu trên máy này bằng bản máy chủ? Giữ một bản dự phòng cục bộ.':'Thay bản máy chủ bằng dữ liệu trên thiết bị này? Giữ bản máy chủ cũ dự phòng trên thiết bị này.'))return;return lifeSync(op==='syncRemote'?'download':'upload',true)}
  if(op==='importGuest'){if(!confirm('Sao chép lịch mẫu cũ vào tài khoản này? Chỉ tiếp tục nếu dữ liệu cũ thuộc về bạn.'))return;lifeSet('backup',lifeSnapshot());lifeSet('sync',{...lifeMeta(),enabled:false});demo=LocalState.sample(localStorage.getItem('sample3'));save();lifeSyncStatus='Đã sao chép lịch mẫu cũ. Kiểm tra rồi đồng bộ.';return render()}
  if(op==='restoreLocal'){const old=lifeJSON('backup',null,v=>!!v);if(old&&confirm('Khôi phục dữ liệu dự phòng trên máy này?')){lifeApply(old);lifeSet('sync',{...lifeMeta(),enabled:false});lifeSyncStatus='Đã khôi phục; đồng bộ tạm dừng.';return render()}}
 })
})
document.addEventListener('change',e=>{if(e.target.id==='lifeRank'){const p=lifePrefs();p.rank=e.target.value==='balanced'?'balanced':'deadline';lifeSet('prefs',p);planReady=false;planDraft=[]}else if(e.target.id==='lifeLead'){const p=lifePrefs();p.lead=+e.target.value;lifeSet('prefs',p);render()}})
let lifeReminder={}
setInterval(()=>{
 if(document.hidden||busy||workPending||dlg.open||lifeSyncing)return
 lifeNoticeHeader()
 // Gentle in-app reminders only for a confirmed upcoming personal session during waking hours.
 const n=planNow(),p=lifePrefs()
 if(!dayQuiet&&!p.quiet&&!p.rest[n.nowDay]&&n.nowMinute>=420&&n.nowMinute<1260&&tab===0){
  const next=lifeUnread(lifeNotices()).find(x=>x.kind==='plan')
  if(next&&!(lifeReminder[next.id]>Date.now())){lifeReminder[next.id]=Date.now()+3600000;showToast('Có phiên tập trung sắp tới. Xem khi bạn sẵn sàng.','t11','Xem')}
 }
 if(lifeUid()!=='guest'&&lifeMeta().enabled&&!lifeConflict&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName)&&!document.activeElement?.isContentEditable)run(()=>lifeSync())
},45000)

window.addEventListener('storage',e=>{
 if(![sampleKey(),localPlanKey(),lifeKey('goals'),lifeKey('prefs'),lifeKey('marks'),lifeKey('academic'),lifeKey('schedule8')].includes(e.key))return
 if(e.key===sampleKey())demo=LocalState.sample(localStorage.getItem(sampleKey()))
 planReady=false;planDraft=[]
 if(!busy&&!dlg.open&&!workPending&&!file&&[0,1,2,3,4,9,10,11,12,13,14,15,16,18].includes(tab))run(reload)
})
