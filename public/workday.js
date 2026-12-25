let dayQuiet=false,daySequence=0
const dayTime=n=>planTime(n%1440)+(n>=1440?' (+1)':'')
const dayNames={prep:'Chuẩn bị vào ca',work:'Đang trong ca',lunch:'Nghỉ giữa ca',morning:'Chốt buổi sáng',close:'Tổng kết cuối ca',personal:'Ngoài ca',off:'Ngày nghỉ'}
const dayBtn=(title,op,key='',cl='')=>'<button type="button" class="'+cl+'" data-dayop="'+op+'" data-value="'+esc(key)+'">'+esc(title)+'</button>'
const dayFlags=o=>lifeJSON('dayGoal:'+o.id,[],Array.isArray)
const dayLabels={assigned:'Giao trong ca',closed:'Đã nghiệm thu',working:'Đang làm',waiting:'Chờ phối hợp',extras:'Việc phát sinh',extraMinutes:'Phút phát sinh',shortage:'Phút thiếu',tracked:'Phút tập trung'}
const daySummary=s=>Object.entries(s).map(([k,v])=>dayLabels[k]+' · '+v).join(' | ')
function dayView(o,id,compact){
 const me=o.members.find(x=>x.id===id)
 if(!me||me.role>=5)return ''
 const now=Date.now(),flags=dayFlags(o),d=Workday.plan(o,me,now,flags),{p,r,minute,phase,primary:t}=d
 const names=key=>o.members.find(x=>x.id===key)?.name||'Thành viên'
 const during=['work','morning','close'].includes(phase)
 const metadata=' data-company="'+esc(o.id)+'" data-rev="'+o.version+'" data-actor="'+esc(id)+'"'
 const open=x=>dayBtn('Mở việc','detail',x.id)
 const start=x=>during&&!d.busy&&!r.report&&x.to===id&&!x.blocked&&x.id!==d.current?.id&&(!d.current||!d.current.safety&&d.current.splittable!==false)?dayBtn(d.current?'Chuyển việc':x.spent?'Tiếp tục':'Bắt đầu','dayStart',x.id,'primary'):''
 const extra=dayBtn('＋ Việc phát sinh','dayEvent','yes')+dayBtn('Lên lịch họp / di chuyển','dayEvent','no')
 const report=()=>'<div class="smNote"><b>Tổng kết · '+localDay(d.day)+'</b><p>'+esc(daySummary(r.report?.stats||d.stats))+'</p>'+(r.report?'<p class="copy">'+esc(r.report.note)+'</p><b>'+(r.report.ack?'Đã được xác nhận':'Đã trình cấp trên')+'</b>':(minute>=p.end-30&&me.boss&&!p.off?dayBtn('Chỉnh và trình báo cáo','dayReport'):'<small>Bản nháp tự cập nhật. Có thể trình từ 30 phút trước cuối ca.</small>'))+'</div>'
 let h='<section class="card dayBox"'+metadata+'><div class="line"><div><small>'+esc(o.name)+' · '+localDay(d.day)+'</small><h2>'+dayNames[phase]+'</h2></div><div class="line">'+(compact?dayBtn('Chi tiết ca','full'):'')+dayBtn('Cập nhật','refresh')+'</div></div>'
 if(phase==='lunch'&&compact)return h+'<p>Tiếp tục lúc '+dayTime(p.resume)+'. Đã tạm ẩn nhắc việc.</p></section>'
 if(!p.off){
  h+='<small>'+dayTime(p.start)+' – '+dayTime(p.end)+' · Dự phòng '+p.reserve+' phút · '+d.queue.length+' việc, '+d.queue.filter(x=>x.priority===2).length+' khẩn</small>'
  h+='<div class="dayNumbers">'+[['Còn khả dụng',d.capacity],['Cần trong ca',d.need],[d.free<0?'Còn thiếu':'Còn dư',Math.abs(d.free)]].map(([label,v],i)=>'<div class="'+(i===2&&d.free<0?'late':'')+'">'+label+'<b>'+v+' phút</b></div>').join('')+'</div>'
  h+='<p class="'+(d.atRisk.length?'late':'')+'">'+(d.atRisk.length?d.atRisk.length+' việc có nguy cơ trễ hoặc đang bị chặn. Trao đổi để đổi hạn, giảm phạm vi hoặc nhờ hỗ trợ.':d.free<0?'Không đủ thời gian trong ca.':'Theo dữ liệu hiện có, các việc đến hạn có thể kịp trong ca.')+'</p>'
  if(d.busy)h+='<div class="smNote">'+esc(d.busy.kind)+' · '+esc(d.busy.title)+' đến '+dayTime(d.busy.end)+'</div>'
  else if(t&&phase!=='lunch'){
   const project=o.projects.find(x=>x.id===t.project)
   h+='<article class="dayHero"><small>'+(d.current?'ĐANG THỰC HIỆN':t.state===2?'CHỜ BẠN DUYỆT':'VIỆC ƯU TIÊN')+' · '+W.levels[t.priority]+'</small><h2>'+esc(t.title)+'</h2><p>'+esc(project?.title||'Việc độc lập')+' · '+esc(names(t.from))+' → '+esc(names(t.to))+'</p><b>Hạn '+localDay(t.due)+' '+esc(t.byTime||'')+'</b><p>'+t.percent+'% · Còn khoảng '+t.mins+' phút · Đã ghi '+t.spent+' phút trong ca</p><progress max="100" value="'+t.percent+'"></progress>'+(t.safety?'<p>Chỉ bắt đầu hoặc dừng khi quy trình tại hiện trường cho phép.</p>':'')+'<div class="line">'+(d.current?dayBtn('Tạm dừng','dayPause',t.id):start(t))+(t.to===id&&[1,3].includes(t.state)?dayBtn('Cập nhật','update',t.id)+dayBtn('Hoàn thành và trình','submit',t.id):'')+open(t)+'</div>'+(t.to===id?'<div class="line">'+dayBtn('Báo khó khăn','signal',t.id)+dayBtn('Yêu cầu hỗ trợ','help',t.id)+dayBtn('Bàn giao','handoff',t.id)+'</div>':'')+'</article>'
   const urgent=d.current&&d.queue.find(x=>x.id!==t.id&&x.priority===2&&!x.blocked&&x.to===id)
   if(urgent){
    const sim=Workday.plan(o,me,now,flags,urgent.id),old=sim.queue.find(x=>x.id===t.id)
    h+='<div class="smNote"><b>Việc khẩn · '+esc(urgent.title)+'</b><p>'+(t.safety||t.splittable===false?'Tiếp tục theo quy trình. Không tự ngắt việc hiện tại.':'Nếu chuyển ngay, việc hiện tại '+(old.remaining?'còn thiếu '+old.remaining+' phút.':'dự kiến xong '+dayTime(old.finish)+'.'))+'</p><div class="line">'+start(urgent)+dayBtn('Giữ việc hiện tại','keep')+dayBtn('Báo xung đột','conflict',urgent.id)+dayBtn('Nhờ hỗ trợ','help',urgent.id)+'</div></div>'
   }
  }
  if(during&&[p.start+120,p.resume+120].some(n=>minute>=n&&minute<n+10))h+='<p>Gợi ý nghỉ ngắn nếu công việc cho phép.</p>'
  if(!r.report)h+='<div class="line">'+extra+'</div>'
  if(phase==='close')h+=report()
  if(phase==='morning')h+='<p>Trước giờ nghỉ, bạn có thể cập nhật tiến độ để tính lại phần việc buổi chiều.</p>'
  h+='<details '+(!compact||phase==='prep'?'open':'')+'><summary>Kế hoạch và việc tồn · '+d.queue.length+'</summary><p>Ước tính theo ca. Đánh dấu mục tiêu riêng chỉ lưu trên thiết bị.</p>'+d.queue.map(x=>'<div class="dayJob"><b>'+esc(x.title)+'</b><small>'+localDay(x.due)+' '+esc(x.byTime||'')+' · '+Math.round(x.score)+'/100 · '+(x.blocked?'Chờ điều kiện':x.segments.map(s=>dayTime(s.start)+'–'+dayTime(s.end)).join(', ')||'Chưa có giờ')+(x.remaining?' · Thiếu '+x.remaining+' phút':'')+'</small><div class="line">'+open(x)+start(x)+dayBtn(flags.includes(x.id)?'★ Mục tiêu riêng':'☆ Mục tiêu riêng','goal',x.id)+'</div></div>').join('')+'</details>'
  h+=r.events.filter(e=>!e.canceled).map(e=>'<div class="row">'+dayTime(e.start)+'–'+dayTime(e.end)+' · '+esc(e.kind)+' · '+esc(e.title)+(r.report?'':dayBtn('Hủy lịch','dayCancel',e.id))+'</div>').join('')
  if(!compact&&phase!=='close')h+=report()
 }
 if(!compact){
  const history=o.tasks.filter(x=>x.to===id&&x.state===4&&x.actualMinutes&&x.estimate_minutes).slice(-10)
  h+='<details><summary>So sánh thời gian · '+history.length+' việc</summary>'+history.map(x=>'<p>'+esc(x.title)+' · '+x.estimate_minutes+' phút dự kiến / '+x.actualMinutes+' phút thực tế · lệch '+(x.actualMinutes-x.estimate_minutes)+' phút</p>').join('')+'<p>Hệ số dự kiến theo lịch sử · '+Coord.factor(o,id).toFixed(2)+'×</p></details>'
  const sessions=(o.days||[]).filter(x=>x.by===id).flatMap(x=>x.sessions).filter(x=>Workday.elapsed(x,now)>=5).slice(-20)
  if(sessions.length>=3){
   const bins=[0,0,0,0]
   for(const s of sessions)bins[Math.floor(Coord.clock(s.at).minute/360)]+=Workday.elapsed(s,now)
   const top=bins.indexOf(Math.max(...bins))
   h+='<p class="smNote">Trong '+sessions.length+' phiên gần nhất, bạn ghi nhiều phút tập trung nhất vào khung '+['00–06','06–12','12–18','18–24'][top]+' giờ. Có thể dành khung này cho việc cần tập trung nếu phù hợp ca.</p>'
  }
  if(me.role<4)h+='<details><summary>Ca xoay, ngày nghỉ và kỹ năng</summary>'+[me,...o.members.filter(x=>x.active&&x.role<5&&W.above(o,id,x.id))].map(x=>'<div class="row"><span>'+esc(x.name)+' · '+esc(x.skills||'Chưa khai báo')+'</span><div>'+dayBtn('Xếp ca','dayShift',x.id)+dayBtn('Kỹ năng','daySkill',x.id)+'</div></div>').join('')+'</details>'
  h+='<h3>Hỗ trợ và bàn giao</h3>'
  for(const rec of o.days.slice().reverse()){
   for(const s of rec.signals){
    const job=o.tasks.find(x=>x.id===s.task)
    if(!job)continue
    h+='<div class="smNote"><b>'+esc(names(rec.by))+' · '+localDay(rec.day)+' · '+esc(s.kind)+'</b><p>'+esc(job.title)+' · '+esc(s.note)+'</p>'+open(job)+(s.reply?'<p>Phản hồi · '+esc(s.reply)+'</p>':rec.by!==id?dayBtn('Phản hồi','dayResolve',rec.by+'/'+rec.day+'/'+s.id):' Đã gửi')+'</div>'
   }
   if(rec.report&&(rec.by!==id||rec.day!==d.day))h+='<details><summary>'+localDay(rec.day)+' · Báo cáo của '+esc(names(rec.by))+'</summary><p>'+esc(daySummary(rec.report.stats))+'</p><p class="copy">'+esc(rec.report.note)+'</p>'+(rec.report.ack?'Đã xác nhận':rec.by!==id?dayBtn('Xác nhận đã nhận','dayAck',rec.by+'/'+rec.day):'Chờ xác nhận')+'</details>'
  }
 }
 return h+'</section>'
}
async function refreshWorkday(){
 const seq=++daySequence,el=$('#workdayPanel'),id=guideUser(),selected=day
 if(!el||tab!==0||document.hidden)return
 if(!id){dayQuiet=false;bridgeRender([]);el.innerHTML='';return}
 const pref=guidePrefs(),hide=day!==today||lifePrefs().rest[day]||pref.mode==='off'||localStorage.getItem(pref.key+'-hide')===businessDay()
 // Display preferences affect the cards, not actual shift conflicts.
 if(!$('#bridgePanel')?.innerHTML)bridgeRender([],false)
 try{
 const views=await bridgeRead()
 if(seq!==daySequence||guideUser()!==id||!el.isConnected||tab!==0||day!==selected||dlg.open)return
 bridgeRender(views)
 let html='',canOT=false
 const n=Coord.clock(Date.now()),absolute=Bridge.absolute(Bridge.serial(n.day),n.minute)
 dayQuiet=day===today&&Bridge.work(views,id,day,day).some(w=>Bridge.clip(w,absolute,absolute+1))
 if(!hide)for(const o of views){
  const m=o.members.find(x=>x.id===id),d=Workday.plan(o,m,Date.now())
  if(['off','personal'].includes(d.phase)){
   if(!d.p.off&&!d.r.shift&&d.minute>=d.p.end&&d.atRisk.length)canOT=true
   continue
  }
  if(pref.mode==='custom'&&!inShift(pref,day-week,timeNow(),guideSlots))continue
  html+=dayView(o,id,true)
 }
 if(html&&!file){
  const own=demo.tasks.filter(t=>t[3]===types[1]&&!t[5]&&t[1]<=today)
  if(own.length)html+='<details class="card"><summary>Việc công ty tự ghi · '+own.length+' việc · '+own.reduce((s,x)=>s+Number(x[2]),0)+' phút</summary><p>Chỉ bạn thấy. Chưa cộng vào tải của doanh nghiệp.</p>'+own.map(x=>'<p>'+esc(x[0])+' · '+x[2]+' phút</p>').join('')+btn('Mở nhiệm vụ','t3')+'</details>'
 }
 if(el.innerHTML!==html){
  const expanded=Array.from(el.querySelectorAll?.('details')||[]).map(x=>x.open)
  el.innerHTML=html
  Array.from(el.querySelectorAll?.('details')||[]).forEach((x,i)=>{if(i<expanded.length)x.open=expanded[i]})
 }
 if($('#otPrompt'))$('#otPrompt').innerHTML=''
 if(canOT&&!html&&!dayQuiet)otPrompt()
 if($('#guide'))$('#guide').innerHTML=html?guideButton('settings','Cài đặt hiển thị'):dayBtn('Xem việc cơ quan','manual')+guideButton('settings','Tùy chỉnh')
 }catch{if(seq===daySequence&&el.isConnected&&day===selected&&tab===0&&guideUser()===id){bridgeRender([],false);el.innerHTML=dayBtn('Chưa tải được kế hoạch · Thử lại','refresh');if($('#otPrompt'))$('#otPrompt').innerHTML=''}}
}
function dayAssignment(f,parent){
 const refresh=()=>{
  const who=staff(f.elements.to.value),est=Number(f.elements.estimate_minutes.value),skill=f.elements.skill.value.trim().toLowerCase(),p=org.projects.find(x=>x.id===(parent?.project||f.elements.project?.value))
  if(!who)return
  const date=f.elements.due.value,now=Date.now(),d=Workday.plan(org,who,now)
  const matches=x=>!skill||String(x.skills||'').toLowerCase().split(',').map(s=>s.trim()).includes(skill)
  const candidates=branch().filter(x=>x.id!==who.id&&matches(x)&&(!p||p.owner===x.id||W.above(org,p.owner,x.id))).map(x=>({x,d:Workday.plan(org,x,now)})).filter(x=>x.d.free>=Math.ceil(est*Coord.factor(org,x.x.id))).sort((a,b)=>b.d.free-a.d.free)
  const effort=Math.ceil(est*Coord.factor(org,who.id)),after=d.free-effort
  const slotWarning=date===d.day&&f.elements.byTime.value&&d.minute+effort>Workday.hm(f.elements.byTime.value)?'Hạn giờ quá gần. ':''
  $('#dayLoad').textContent=slotWarning+'Ca hiện tại · '+who.name+' · '+d.capacity+' phút khả dụng, '+d.need+' phút cần làm. '+(date>d.day?'Hạn thuộc ngày sau. ':after<0?'Nếu giao thêm sẽ thiếu '+(-after)+' phút. ':'Sau giao còn '+after+' phút. ')+(!matches(who)?'Chưa xác nhận kỹ năng. ':'')+(candidates[0]?'Có thể cân nhắc '+candidates[0].x.name+' ('+candidates[0].d.free+' phút trống).':'')
 }
 for(const field of f.elements)field.addEventListener("input",refresh);refresh()
}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-dayop]');if(!el||busy||workPending)return
 const op=el.dataset.dayop,key=el.dataset.value,root=el.closest('[data-company]')?.dataset
 if(op==='manual')return run(async()=>{workReset();workPage='Ngày làm việc';tab=7;await openWork()})
 if(op==='refresh')return run(reload)
 if(op==='keep')return showToast('Vẫn giữ việc hiện tại.')
 run(async()=>{
  if(!root||root.actor!==guideUser())throw Error('Tài khoản đã thay đổi.')
  if(tab===0)await workApi('read',{org:root.company})
  if(org.id!==root.company||staffId!==root.actor||org.version!==Number(root.rev))throw Error('Đã có thay đổi. Hãy cập nhật ca.')
  const m=currentMember(),d=Workday.plan(org,m,Date.now()),t=org.tasks.find(x=>x.id===key)
  if(op==='full'||op==='detail'){tab=7;workReset();workPage='Ngày làm việc';selectedWork=op==='detail'?key:'';return render()}
  if(op==='goal'){const flags=dayFlags(org);lifeSet('dayGoal:'+org.id,flags.includes(key)?flags.filter(x=>x!==key):[...flags,key]);return render()}
  if(['submit','update'].includes(op))return workDialog(op,key)
  let action=op,fields={target:key},html=''
  const note=(v='',max=500)=>'<label>Nội dung<textarea required name="note" maxlength="'+max+'">'+esc(v)+'</textarea></label>'
  if(op==='dayStart'){
   html='<p>'+esc(t.title)+'</p>'+(d.active?'<p>Phiên hiện tại sẽ tạm dừng sau khi bạn xác nhận.</p>':'')+(t.safety?'<label><input type="checkbox" name="safe" value="yes" required> Tôi xác nhận đủ điều kiện làm việc theo quy trình tại hiện trường.</label>':'')
  }else if(op==='dayPause')html='<p>Xác nhận đã có thể tạm dừng theo quy trình công việc.</p>'
  else if(op==='dayEvent'){
   fields.extra=key
   html=smPick('kind','Phân loại',['Họp','Di chuyển','Kiểm tra','Bảo trì','Hỗ trợ đồng nghiệp','Chờ vật tư','Xử lý sự cố','Điện thoại','Khác'].map(x=>[x,x]))+input('title','Tên việc','text','','maxlength=100')+input('start','Bắt đầu','time',planTime(Math.max(d.minute,d.p.start)%1440))+input('minutes','Thời lượng (phút)','number',30,'min=1 max=960')+input('reason','Lý do / ghi chú','text','','maxlength=240')+'<p>Nội dung này được chia sẻ với quản lý. Chỉ nhập thông tin công việc.</p>'
  }else if(op==='dayShift'){
   fields.to=key
   const p=Coord.policy(staff(key))
   html=input('day','Ngày bắt đầu ca','date',businessDay())+smPick('off','Loại ngày',[['no','Ca ngày hoặc qua đêm'],['yes','Ngày nghỉ']])+[['start','Vào ca'],['pause','Nghỉ từ'],['resume','Tiếp tục'],['end','Hết ca']].map(([k,s])=>input(k,s,'time',planTime(p[k]))).join('')+input('cap','Tải tối đa (phút)','number',p.cap,'min=30 max=960')+input('reserve','Dự phòng (phút)','number',Math.min(30,p.cap-1),'min=0')+'<p>Chỉ áp dụng cho ngày đã chọn. Giờ kết thúc sớm hơn giờ bắt đầu được tính sang hôm sau.</p>'
  }else if(op==='daySkill'){fields.to=key;html=input('skills','Kỹ năng, cách nhau bằng dấu phẩy','text',staff(key).skills||'','maxlength=150')}
  else if(op==='dayReport')html='<p>'+esc(daySummary(d.stats))+'</p>'+note('Cần theo dõi và bàn giao: '+(d.queue.map(x=>'#'+x.num+' '+x.title).join(', ')||'Không có việc mở.')+'\nPhát sinh: '+(d.r.events.filter(x=>!x.canceled&&x.extra).map(x=>x.title).join(', ')||'Không có.'),1800)+'<p>Gửi quản lý trực tiếp. Số liệu sẽ được chốt khi gửi.</p>'
  else if(op==='dayResolve'||op==='dayAck'){const [to,day,target]=key.split('/');fields={to,day,target};html=op==='dayResolve'?note():'<p>Xác nhận bạn đã nhận báo cáo này.</p>'}
  else if(op==='dayCancel')html='<p>Hủy khung giờ này và tính lại lịch?</p>'
  else{action='daySignal';fields.kind={signal:'Khó khăn',help:'Cần hỗ trợ',conflict:'Xung đột',handoff:'Bàn giao'}[op];html='<p>'+esc(t.title)+' · Gửi quản lý</p>'+note()}
  modal(esc(el.textContent),html,async data=>{
   if(org.id!==root.company||staffId!==root.actor||org.version!==Number(root.rev))throw Error('Mở lại kế hoạch sau khi cập nhật.')
   await workApi(action,{...fields,...data})
  })
 })
})
