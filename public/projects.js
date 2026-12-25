let projectFilter='all',unitFilter='all'
const projectName=id=>org.projects?.find(p=>p.id===id)?.title||'Không thuộc dự án'
const projectManage=p=>currentMember().role<4&&ProjectCore.manage(org,p,staffId,W.above)
const assignableProjects=()=> (org.projects||[]).filter(p=>!p.closed&&projectManage(p))
const metricPairs=m=>[['Tổng việc',m.total],['Đang mở',m.open],['Quá hạn',m.late],['Chờ duyệt',m.review],['Đã nghiệm thu',m.approved],['Đã hủy',m.canceled],['Tỷ lệ nghiệm thu',rateText(m.rate)],['Đúng hạn',rateText(m.onTime)]]
const statsHeader=['Đơn vị / dự án','Tổng','Đang mở','Quá hạn','Chờ duyệt','Đã nghiệm thu','Hủy','Nghiệm thu (%)','Đúng hạn (%)']
const metricsRows=(rows,first=statsHeader[0])=>[[first,...statsHeader.slice(1)],...rows.map(r=>[r.name,r.total,r.open,r.late,r.review,r.approved,r.canceled,r.rate??'—',r.onTime??'—'])]
const projectSelect=(onlyProjects=false)=>'<label>Dự án<select id="projectFilter">'+opts([['all','Tất cả dự án'],...(onlyProjects?[]:[['none','Không thuộc dự án']]),...(org.projects||[]).map(p=>[p.id,p.title])],projectFilter)+'</select></label>'
const unitSelect=()=>'<label>Phòng ban / Tổ<select id="unitFilter">'+opts([['all','Tất cả đơn vị'],...Array.from(new Set(org.members.map(m=>m.unit))).sort().map(x=>['unit:'+x,x])],unitFilter)+'</select></label>'
const projectTasks=()=>org.tasks.filter(t=>(projectFilter==='all'||(projectFilter==='none'?!t.project:t.project===projectFilter))&&(unitFilter==='all'||unitFilter==='unit:'+staff(t.to)?.unit))
function projectsView(){
 return '<section class="card"><div class="line"><h2>Dự án</h2>'+(currentMember().role<4?wb('＋ Tạo dự án','projectCreate','','primary'):'')+'</div><p class="muted">Tiến độ theo số việc được nghiệm thu trong phạm vi bạn được xem. Đóng dự án không tự nghiệm thu nhiệm vụ.</p><div class="projectGrid">'+((org.projects||[]).map(p=>{
 const m=ProjectCore.metrics(org.tasks.filter(t=>t.project===p.id),businessDay())
 return '<article class="projectCard"><div class="line"><span class="badge '+(p.closed?'s4':'s1')+'">'+(p.closed?'Đã đóng':'Đang mở')+'</span><small>'+esc(staffName(p.owner))+'</small></div><h3>'+esc(p.title)+'</h3><p class="copy">'+esc(p.description)+'</p><small>'+localDay(p.start)+' – '+localDay(p.due)+'</small><div class="line"><b>'+m.approved+' / '+(m.total-m.canceled)+' nghiệm thu</b><span class="'+(m.late?'late':'')+'">'+m.late+' quá hạn</span></div><progress max="100" value="'+(m.rate??0)+'"></progress><div class="line">'+wb('Xem Kanban','projectBoard',p.id)+(projectManage(p)&&!p.closed?wb('Chỉnh sửa','projectUpdate',p.id)+wb('Gắn việc','projectLink',p.id)+wb('Đóng dự án','projectClose',p.id):'')+'</div></article>'
 }).join('')||'<p class="empty">Chưa có dự án trong phạm vi của bạn.</p>')+'</div></section>'
}
function kanbanView(){
 const tasks=projectTasks().sort(W.rank(businessDay()))
 return '<section class="card"><h2>Kanban</h2><div class="line">'+projectSelect()+unitSelect()+'</div><p class="muted">Chọn thẻ để xử lý theo quyền: nhận việc, cập nhật, trình duyệt hoặc nghiệm thu. Các cột phản ánh trạng thái thực tế.</p><div class="kanbanBoard" role="region" aria-label="Bảng Kanban; cuộn ngang để xem các trạng thái" tabindex="0">'+[0,1,3,2,4,5].map(i=>{
 const rows=tasks.filter(t=>t.state===i)
 return '<section class="kanbanCol"><h3><span class="badge s'+i+'">'+W.states[i]+'</span> '+rows.length+'</h3>'+rows.map(t=>'<button type="button" class="kanbanTask" data-work="detail" data-key="'+esc(t.id)+'"><small>#'+t.num+' · '+esc(projectName(t.project))+'</small><b>'+esc(t.title)+'</b><small>'+esc(staffName(t.to))+' · '+esc(staff(t.to)?.unit||'')+'</small><small class="'+(late(t)?'late':'')+'">'+localDay(t.due)+' · '+W.levels[t.priority]+' · '+W.weights[t.importance??0]+'</small><span>'+t.percent+'%</span><progress value="'+t.percent+'" max="100"></progress></button>').join('')+(rows.length?'':'<p class="empty">Không có việc</p>')+'</section>'
 }).join('')+'</div></section>'
}
function departmentsView(){
 const s=ProjectCore.summarize({...org,tasks:projectTasks()},businessDay())
 return '<section class="card"><h2>Tiến độ phòng ban</h2><div class="line">'+projectSelect()+unitSelect()+'</div>'+reportStats(metricPairs(s.stats))+'<p class="muted">Đếm công việc được giao (gồm việc con), phân nhóm theo đơn vị hiện tại của người nhận. Không tính việc hủy trong tỷ lệ nghiệm thu. Chỉ hiển thị phạm vi quyền của bạn.</p>'+reportTable(metricsRows(s.units,'Phòng ban / Tổ'))+'<h3>Theo dự án</h3>'+reportTable(metricsRows(s.projects,'Dự án'))+'</section>'
}
function periodicReminder(){
 if(currentMember().role>=4||!['week','month'].includes(org.reportSchedule))return ''
 const p=ProjectCore.period(businessDay(),org.reportSchedule)
 return org.periodicReports.some(r=>r.kind===org.reportSchedule&&r.start===p.start)?'':wb('Đến kỳ chốt báo cáo','page','Báo cáo định kỳ')
}
function periodicView(){
 if(currentMember().role>=4)return '<section class="card"><h2>Báo cáo định kỳ</h2><p>Chức năng chốt báo cáo dành cho quản lý. Bạn có thể xem báo cáo công việc trong phạm vi của mình ở mục Báo cáo.</p></section>'
 return incomingPanel()+'<section class="card"><div class="line"><h2>Báo cáo định kỳ</h2>'+wb('Chu kỳ nhắc việc','reportConfig')+'</div><p>Nhắc trong ứng dụng: <b>'+({off:'Đang tắt',week:'Hằng tuần',month:'Hằng tháng'})[org.reportSchedule]+'</b>.</p><p class="muted">Chốt kỳ đã kết thúc theo hạn công việc, giờ Việt Nam. Số liệu là trạng thái lúc chốt, không phải dữ liệu lịch sử được tái dựng. Hệ thống không tự gửi báo cáo.</p><div class="projectGrid">'+['week','month'].map(kind=>{
 const range=ProjectCore.period(businessDay(),kind),saved=org.periodicReports.find(r=>r.kind===kind&&r.start===range.start),s=ProjectCore.summarize(org,businessDay(),range)
 return '<article class="projectCard"><h3>'+(kind==='week'?'Tuần trước':'Tháng trước')+'</h3><small>'+localDay(range.start)+' – '+localDay(range.end)+'</small>'+reportStats(metricPairs(saved?.stats||s.stats).slice(0,5))+(saved?'<b>Đã chốt</b>':wb('Xác nhận chốt báo cáo','reportClose',kind,'primary'))+'</article>'
 }).join('')+'</div><h3>Báo cáo đã chốt</h3>'+((org.periodicReports||[]).slice().reverse().map(r=>'<details class="projectCard"><summary>'+ (r.kind==='week'?'Tuần':'Tháng')+' · '+localDay(r.start)+' – '+localDay(r.end)+'</summary><small>Chốt '+stamp(r.created)+'</small>'+reviewLine(r)+reportStats(metricPairs(r.stats))+reportTable(metricsRows(r.units,'Phòng ban / Tổ'))+reportTable(metricsRows(r.projects,'Dự án'))+'<div class="line">'+wb('Xuất Excel','periodXlsx',r.id)+wb('Xuất CSV','periodCsv',r.id)+wb('In / PDF','periodPrint',r.id)+'</div></details>').join('')||'<p class="empty">Chưa có báo cáo đã chốt.</p>')+'</section>'
}
function projectDialog(action,target){
 const p=org.projects?.find(x=>x.id===target),pick=(name,label,arr,value)=>'<label>'+label+'<select name="'+name+'" required>'+opts(arr,value)+'</select></label>'
 const titles={projectCreate:'Tạo dự án',projectUpdate:'Chỉnh sửa dự án',projectClose:'Đóng dự án',projectLink:'Gắn công việc vào dự án',reportConfig:'Chu kỳ báo cáo',reportClose:'Chốt báo cáo định kỳ'}
 let html='',fields={target}
 if(action==='projectCreate'||action==='projectUpdate'){
  html=input('title','Tên dự án','text',p?.title||'','maxlength=120')+'<label>Mô tả<textarea name="description" maxlength="1200">'+esc(p?.description||'')+'</textarea></label>'+(!p?pick('to','Quản lý phụ trách',peopleOpts([currentMember(),...branch().filter(m=>m.role<4)]),staffId):'')+input('start','Bắt đầu','date',p?.start||businessDay())+input('due','Hạn dự án','date',p?.due||businessDay())
 }else if(action==='projectLink'){
  const ts=org.tasks.filter(t=>t.from===staffId&&!t.parent&&!t.project&&t.state<4&&!org.tasks.some(x=>x.parent===t.id)&&t.due>=p.start&&t.due<=p.due&&(t.to===p.owner||W.above(org,p.owner,t.to)))
  if(!ts.length)html='<p>Không có việc phù hợp. Hãy chọn dự án khi giao việc mới.</p>'
  else html=pick('task','Công việc',ts.map(t=>[t.id,'#'+t.num+' · '+t.title]),ts[0].id)
 }else if(action==='projectClose')html='<p>Đóng dự án <b>'+esc(p.title)+'</b>? Không thể giao thêm việc vào dự án đã đóng.</p>'
 else if(action==='reportConfig')html=pick('kind','Nhắc chốt báo cáo',[['off','Tắt'],['week','Hằng tuần'],['month','Hằng tháng']],org.reportSchedule)
 else if(action==='reportClose'){fields={kind:target};const range=ProjectCore.period(businessDay(),target);html='<p>Xác nhận lưu báo cáo từ '+localDay(range.start)+' đến '+localDay(range.end)+'? Số liệu đã chốt sẽ không tự thay đổi.</p>'}
 else return
 form.innerHTML='<h2>'+titles[action]+'</h2>'+html+'<p id="error" role="alert" class="late"></p><div class="line">'+wb('Quay lại','dismiss')+((action==='projectLink'&&!html.includes('<select'))?'':'<button class="primary">Xác nhận</button>')+'</div>'
 form.onsubmit=async e=>{e.preventDefault();if(workPending)return;workPending=true;const button=form.querySelector('.primary');if(!button){workPending=false;return}button.disabled=true;try{await workApi(action,{...fields,...Object.fromEntries(new FormData(form))});dlg.close();render();showToast('Đã lưu thay đổi')}catch(err){$('#error').textContent=err.message}finally{button.disabled=false;workPending=false}}
 dlg.showModal()
}
function periodicExport(action,id){
 const r=org.periodicReports.find(x=>x.id===id);if(!r)return
 const stats=metricPairs(r.stats),notes='Số liệu tại thời điểm chốt theo hạn công việc trong kỳ, phạm vi quyền của người lập. Gồm việc con, tỷ lệ không tính việc hủy.'
 const sheets=[{name:'Tổng quan',rows:[['Chỉ tiêu','Giá trị'],['Tổ chức',org.name],['Từ ngày',r.start],['Đến ngày',r.end],['Chốt lúc',stamp(r.created)],...stats,['Ghi chú',notes]]},{name:'Phòng ban',rows:metricsRows(r.units,'Phòng ban / Tổ')},{name:'Dự án',rows:metricsRows(r.projects,'Dự án')}]
 const previous=reportResult
 reportResult={kind:'dinh-ky',a:r.start,b:r.end,title:'Báo cáo định kỳ',source:org.name,stats,notes,sheets}
 try{if(action==='periodXlsx')downloadReportFile(ReportXlsx.workbook(sheets),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','xlsx');else if(action==='periodCsv')downloadReportFile(Reports.csv(sheets[1].rows),'text/csv;charset=utf-8','csv');else reportPrint(reportResult)}finally{reportResult=previous}
}
document.addEventListener('change',e=>{
 if(e.target.id==='projectFilter'){projectFilter=e.target.value;render()}
 if(e.target.id==='unitFilter'){unitFilter=e.target.value;render()}
})
