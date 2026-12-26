const W=Workflow,roleNames=W.roles,workLabels=W.states
let org=null,orgList=[],staffId='',sandboxOrg=null,preview=false,workPage='Việc của tôi',selectedWork='',workSearch='',workFilter='all',workPending=false,school=false
const staff=id=>org?.members.find(m=>m.id===id),staffName=id=>staff(id)?.name||'Thành viên',currentMember=()=>staff(staffId),branch=()=>org.members.filter(m=>m.active&&m.role<4+1&&W.above(org,staffId,m.id)),businessDay=()=>new Date(Date.now()+25200000).toISOString().slice(0,10)
const late=t=>t.state<4&&t.due<businessDay(),localDay=d=>d.split('-').reverse().join('/'),wb=(title,action,key='',cls='')=>'<button type="button" class="'+cls+'" data-work="'+action+'" data-key="'+esc(key)+'">'+esc(title)+'</button>',opts=(a,selected)=>a.map(([v,l])=>'<option value="'+esc(v)+'" '+(String(v)===String(selected)?'selected':'')+'>'+esc(l)+'</option>').join('')
const peopleOpts=people=>people.map(m=>[m.id,m.name+' · '+roleNames[m.role]+' · '+m.unit])
function makeSample(){
 const list=['An','Minh','Phương','Huy','Linh']
 const user=i=>({id:'demo'+i,handle:'demo'+i,name:list[i]})
 let o=W.apply(null,user(0),{action:'create',name:'Đội kỹ thuật mẫu'})
 const go=(i,action,fields)=>o=W.apply(o,user(i),{action,version:o.version,...fields})
 for(let i=1;i<5;i++){
 go(0,'invite',{handle:user(i).handle,unit:i<2?'Ban giám đốc':i===2?'Kỹ thuật':'Tổ bảo trì',role:i,boss:user(i-1).id,digest:String(i)})
 go(i,'join',{digest:String(i)})
 }
 go(1,'projectCreate',{title:'Bảo trì định kỳ',description:'Kiểm tra và hoàn thiện hồ sơ kỹ thuật.',to:'demo2',start:fmt(today-7),due:fmt(today+30)})
 const add=(i,title,daysLeft,priority,parent='',project='')=>{go(i,'assign',{title,detail:'Tổng hợp kết quả và gửi báo cáo để cấp trên kiểm tra.',to:user(i+1).id,due:fmt(today+daysLeft),target:parent,project,priority,importance:daysLeft===0?2:1});return o.tasks.at(-1).id}
 const root=add(1,'Tổng hợp báo cáo bảo trì tháng',5,1,'',o.projects[0].id)
 go(2,'take',{target:root})
 const mid=add(2,'Rà soát biên bản kiểm tra',3,1,root);go(3,'take',{target:mid})
 add(3,'Đối chiếu danh sách thiết bị',1,2,mid)
 let t=add(3,'Tổng hợp hình ảnh hiện trường',0,1,mid)
 go(4,'take',{target:t});go(4,'submit',{target:t,note:'Đã tổng hợp danh sách và hình ảnh theo từng vị trí.'})
 t=add(2,'Lập dự trù vật tư',-1,0);go(3,'take',{target:t});go(3,'update',{target:t,percent:60,note:'Đang đối chiếu số lượng.'})
 go(2,'okrCreate',{title:'Nâng chất lượng kiểm tra thiết bị',to:'demo3',due:fmt(today+14),results:[{title:'Biên bản kiểm tra được hoàn thiện',unit:'biên bản',target:10},{title:'Hồ sơ ảnh đã rà soát',unit:'hồ sơ',target:8}]});
 go(1,'milestone',{target:o.projects[0].id,title:'Kiểm tra hồ sơ',due:fmt(today+3)})
 go(2,'linkGoal',{target:o.projects[0].id,goal:o.okrs[0].id})
 go(2,'planTask',{target:mid,start:fmt(today-1),hours:10})
 go(2,'planTask',{target:t,start:fmt(today-4),hours:80})
 sandboxOrg=o;staffId='demo3';preview=true;sampleView()
}
function sampleView(){org=W.scope(sandboxOrg,staffId);orgList=[]}
async function workApi(action='read',fields={}){
 if(preview){if(action!=='read')sandboxOrg=W.apply(structuredClone(sandboxOrg),currentMember(),{...fields,action,version:org.version});sampleView();return {}}
 const r=await fetch('/api/work',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({org:org?.id,version:org?.version,...fields,action}),cache:'no-store'})
 const data=await r.json().catch(()=>({error:'Máy chủ không phản hồi.'}))
 if(!r.ok||data.error){if(r.status===401||r.status===403){org=null;orgList=[];staffId='';if(tab===7)render()}throw Error(data.error||'Chưa lưu được.')}
 org=data.current;orgList=data.orgs;staffId=data.uid;return data
}
async function openWork(){
 if(!preview){
 if(!social.me)await api('read')
 if(social.me){await workApi();if(!org)workReset()}
 else{org=null;staffId='';orgList=[]}
 }
 render()
}
const tabsWork=['Ngày làm việc','Việc của tôi','Theo dõi','Chờ tôi duyệt','Ca & OT','Thành viên','OKR','Dự án','Kanban','Gantt','Nguồn lực','Điều hành','Phòng ban','Báo cáo định kỳ','Báo cáo']
const orgTools=()=>preview?wb('Thoát bản mẫu','exit'):social.me?wb('Tạo tổ chức','create')+wb('Nhập mã mời','join'):''
function workHome(){
 if(!org)return '<section class="bizHome"><div><small>NHỊP NGÀY &nbsp; / &nbsp; V7.5.1</small><h1>Doanh nghiệp</h1><p>Giao việc theo cấp, theo dõi tiến độ từng nhánh và nghiệm thu kết quả.</p><div class="line">'+(social.me?orgTools():btn('Đăng nhập để bắt đầu','t6','primary'))+wb('Thử giao việc mẫu →','sample')+'</div></div><div class="orgDemo">'+['Giám đốc','Trưởng phòng','Tổ trưởng','Nhân viên'].map((x,i)=>'<div style="margin-left:'+i*8+'%">'+x+'<small>'+['Giao nhiệm vụ','Chia việc','Kiểm tra kết quả','Thực hiện'][i]+'</small></div>').join('')+'</div></section><div class="grid"><div class="card"><h2>Quản lý</h2>Tạo tổ chức, mời thành viên bằng tên đăng nhập và chọn quản lý trực tiếp.</div><div class="card"><h2>Thành viên</h2>Nhập mã được cấp, nhận việc và trình kết quả. Lịch cá nhân vẫn được giữ riêng.</div></div>'
 const m=currentMember(),ts=org.tasks,waiting=ts.filter(t=>t.state===2&&t.from===staffId)
 let h='<div class="line"><div><h1>'+esc(org.name)+'</h1><small>'+esc(m.name)+' · '+roleNames[m.role]+' · '+esc(m.unit)+'</small></div><div class="line">'+(preview?'<label>Vai trò mẫu <select id="roleDemo">'+opts(peopleOpts(sandboxOrg.members),staffId)+'</select></label>':orgList.length>1?'<select aria-label="Chuyển tổ chức" id="switchOrg">'+opts(orgList.map(o=>[o.id,o.name]),org.id)+'</select>':'')+wb('Làm mới','refresh')+(branch().length?wb('＋ Giao việc','assign','','primary'):m.role===0&&!preview?wb('Mời thành viên','invite','','primary'):'')+'</div></div>'
 h+='<div class="stats">'+[['Đang mở',ts.filter(t=>t.state<4).length],['Quá hạn',ts.filter(late).length],['Chờ tôi duyệt',waiting.length],['Đã nghiệm thu',ts.filter(t=>t.state===4).length]].map(([k,v],i)=>'<div>'+k+'<strong>'+v+'</strong></div>').join('')+'</div>'
 const inbox=ts.filter(t=>t.to===staffId&&(t.state===0||t.state===3))
 if(periodicReminder())h+='<div class="workInbox">'+periodicReminder()+'</div>'
 if(inbox.length||waiting.length)h+='<div class="workInbox">'+(inbox.length?wb(inbox.length+' việc cần nhận hoặc bổ sung','page','Việc của tôi'):'')+(waiting.length?wb(waiting.length+' kết quả cần duyệt','page','Chờ tôi duyệt'):'')+'</div>'
 h+='<div class="line worknav">'+tabsWork.filter(s=>s==='Điều hành'?m.role<=1:s==='Nguồn lực'?m.role<4:true).map(s=>wb(s,'page',s,workPage===s?'active':'')).join('')+'</div>'
 let t=ts.find(x=>x.id===selectedWork)
 if(t)h+=detail(t)
 else if(workPage==='Thành viên')h+=directory()
 else if(workPage==='Báo cáo')h+=report()
 else if(workPage==='OKR')h+=okrView()
 else if(workPage==='Ngày làm việc')h+=dayView(org,staffId,false)
 else if(workPage==='Ca & OT')h+=shiftView()
 else if(workPage==='Gantt')h+=gantt()
 else if(workPage==='Nguồn lực')h+=loadPanel()
 else if(workPage==='Điều hành')h+=loadPanel(true)
 else if(workPage==='Dự án')h+=projectsView()
 else if(workPage==='Kanban')h+=kanbanView()
 else if(workPage==='Phòng ban')h+=departmentsView()
 else if(workPage==='Báo cáo định kỳ')h+=periodicView()
 else h+='<div class="card"><div class="line"><input type="search" id="findWork" placeholder="Tìm mã, tên việc, người nhận…" aria-label="Tìm việc" value="'+esc(workSearch)+'"><select id="workFilter" aria-label="Trạng thái">'+opts([['all','Tất cả trạng thái'],['late','Quá hạn'],...workLabels.map((s,i)=>[i,s])],workFilter)+'</select></div><div id="workList">'+workList()+'</div></div>'
 return h+'<div class="line orgTools">'+(!preview&&m.role<5?sb('Bảng tin nội bộ','feed','org:'+org.id):'')+orgTools()+'</div>'
}
function badge(t){return '<span class="badge s'+t.state+'">'+workLabels[t.state]+'</span>'}
function workRow(t){
 return '<button class="workRow" data-work="detail" data-key="'+t.id+'"><span><small>#'+t.num+' · '+W.levels[t.priority]+' · '+W.weights[t.importance??0]+(t.parent?' · Việc con':'')+'</small><b>'+esc(t.title)+'</b><small>'+esc(staffName(t.from))+' → '+esc(staffName(t.to))+'</small></span><span>'+badge(t)+'<small class="'+(late(t)?'late':'')+'">'+(late(t)?'Quá hạn · ':'')+localDay(t.due)+'</small></span><span>'+t.percent+'%<progress value="'+t.percent+'" max="100"></progress></span></button>'
}
function workList(){
 return org.tasks.filter(t=>(workPage==='Theo dõi'||(workPage==='Việc của tôi'?t.to===staffId:t.from===staffId&&t.state===2))&&(workFilter==='all'||(workFilter==='late'?late(t):t.state===Number(workFilter)))&&('#'+t.num+' '+t.title+' '+staffName(t.to)).toLowerCase().includes(workSearch.toLowerCase())).sort((a,b)=>(a.state>=4)-(b.state>=4)||W.rank(businessDay())(a,b)).map(workRow).join('')||'<p class="empty">Không có việc phù hợp trong mục này.</p>'
}
function directory(){
 const admin=currentMember().role===0&&!preview
 let h='<div class="card"><div class="line"><h2>Cơ cấu tổ chức</h2>'+(admin?wb('Mời thành viên','invite','','primary'):'')+'</div>'
 for(const m of org.members.slice().sort((a,b)=>a.role-b.role))h+='<div class="row"><span><b>'+esc(m.name)+'</b> @'+esc(m.handle)+'<br><small>'+roleNames[m.role]+' · '+esc(m.unit)+(m.boss?' · Báo cáo cho '+esc(staffName(m.boss)):'')+(m.active?'':' · Đã tạm dừng')+'</small></span><div>'+(admin&&m.role!==0?(m.active?wb('Phân quyền','transfer',m.id)+wb('Tạm dừng','suspend',m.id):wb('Khôi phục','restore',m.id)):'')+'</div></div>'
 if(admin&&org.invites.length)h+='<h3>Lời mời</h3>'+org.invites.map(i=>'<div class="row"><span>@'+esc(i.handle)+' · '+roleNames[i.role]+' · '+(i.until<Date.now()?'Hết hạn':stamp(i.until))+'</span>'+wb('Thu hồi','revoke',i.id)+'</div>').join('')
 if(admin)h+='<details><summary>Nhật ký quản trị</summary>'+org.audit.slice().reverse().map(a=>'<p>'+stamp(a.at)+' · '+esc(staffName(a.by))+' · '+esc(a.note)+'</p>').join('')+'</details>'
 return h+'</div>'+(admin?domainSecurity(): '')
}
function domainSecurity(){
 const s=org.domainSecurity||{},d=s.draft,a=s.active
 let h='<section class="card"><h2>Domain và Microsoft Entra</h2><p>'+(a?'Đang kiểm soát doanh nghiệp theo domain '+esc(a.domain)+' và tenant đã xác minh.':'Chưa bật kiểm soát domain. Tổ chức vẫn dùng mã mời theo tài khoản.')+'</p><p>Quản trị viên cần quyền thêm bản ghi DNS và tài khoản Microsoft Entra thuộc tenant của doanh nghiệp. Tên miền không tự cấp quyền; mỗi thành viên vẫn cần lời mời.</p>'+wb(a?'Đăng ký domain thay thế':'Đăng ký domain','domainBegin')
 if(d){
  h+='<div class="v8alert"><b>Yêu cầu '+(d.verifiedAt?'đã xác minh':'chờ xác minh')+' · '+esc(d.domain)+'</b><p>Thêm bản ghi TXT cho <code>_nhipngay-challenge.'+esc(d.domain)+'</code> với giá trị:</p><code>'+esc(d.challenge)+'</code><p>Hết hạn: '+stamp(d.expires)+'. Domain phải thuộc đúng tenant Microsoft Entra đã nhập.</p><div class="line">'+wb('Kiểm tra DNS và tenant','domainVerify')+(d.verifiedAt?wb('Bật kiểm soát doanh nghiệp','domainEnable','','primary'):'')+'</div></div>'
 }
 return h+'<small>Trước khi bật, mọi thành viên đang hoạt động cần đăng nhập Microsoft đúng tenant và domain. Tài khoản mật khẩu và Google không tự ghép với Microsoft; chưa hỗ trợ tự chuyển tài khoản cũ.</small></section>'
}
function report(){return reportView('business')}
function detail(t){
 const worker=t.to===staffId,manager=t.from===staffId,sub=org.tasks.filter(c=>c.parent===t.id),parent=org.tasks.find(c=>c.id===t.parent),action=(s,a,cls='')=>wb(s,a,t.id,cls)
 let controls=''
 if(worker&&t.state===0&&!t.blocked)controls+=action('Nhận việc','take','primary')
 if(worker&&[1,3].includes(t.state))controls+=action('Cập nhật tiến độ','update')+(branch().length?action('Chia việc cho cấp dưới','assign'):'')+(sub.some(c=>c.state<4)?'<small>Chờ xử lý xong việc con trước khi trình.</small>':action('Trình kết quả','submit','primary'))
 if(manager&&t.state===2)controls+=action('Yêu cầu bổ sung','revise')+action('Nghiệm thu','approve','primary')
 if(manager&&t.state<4)controls+=action('Đổi ưu tiên','classify')+action('Đổi hạn','move')+action('Hủy việc','cancel')
 if(t.state<4&&currentMember().role<5)controls+=action('Trao đổi','comment')
 return '<div class="grid"><div class="card"><div class="line">'+wb('‹ Danh sách','detail')+badge(t)+'</div><h2 class="copy">#'+t.num+' · '+esc(t.title)+'</h2><div>'+esc(staffName(t.from))+' → '+esc(staffName(t.to))+'</div><p class="copy">'+esc(t.detail)+'</p>'+taskPlan(t)+'<p>'+W.levels[t.priority]+' · '+W.weights[t.importance??0]+' · Hạn '+localDay(t.due)+' · '+t.percent+'%</p><progress max="100" value="'+t.percent+'"></progress><div class="line worknav">'+controls+'</div>'+(parent?wb('↑ Việc cha #'+parent.num,'detail',parent.id):'')+(sub.length?'<h3>Việc cấp dưới</h3>'+sub.map(workRow).join(''):'')+'</div><div class="card"><h2>Lịch sử xử lý</h2>'+t.history.slice().reverse().map(e=>'<div class="history"><small>'+stamp(e.at)+' · '+esc(staffName(e.by))+'</small><b>'+esc(e.label)+'</b><div>'+esc(e.note)+'</div></div>').join('')+'</div></div>'
}
function workDialog(action,target){
 const t=org?.tasks.find(x=>x.id===target),x=staff(target)
 const pick=(name,label,arr,value)=>'<label>'+label+'<select required name="'+name+'">'+opts(arr,value)+'</select></label>'
 let title={classify:'Đổi ưu tiên',create:'Tạo tổ chức',join:'Tham gia bằng mã mời',domainBegin:'Đăng ký domain doanh nghiệp',invite:'Mời thành viên',transfer:'Phân quyền',assign:target?'Chia việc cho cấp dưới':'Giao việc',take:'Nhận việc',update:'Cập nhật tiến độ',submit:'Trình kết quả',approve:'Nghiệm thu',revise:'Yêu cầu bổ sung',move:'Đổi thời hạn',cancel:'Hủy việc',comment:'Trao đổi',suspend:'Tạm dừng quyền truy cập',restore:'Khôi phục thành viên',revoke:'Thu hồi mã mời'}[action]
 if(!title)return
 const classification=pick('priority','Ưu tiên',W.levels.map((s,i)=>[i,s]),t?.priority||0)+pick('importance','Mức quan trọng',W.weights.map((s,i)=>[i,s]),t?.importance??0)
 let html=''
 if(action==='create')html=input('name','Tên tổ chức','text','','maxlength=80')+'<small>Bạn là quản trị viên đầu tiên. Bạn có thể giao trực tiếp cho cấp dưới hoặc bổ nhiệm giám đốc.</small>'
 else if(action==='join')html=input('code','Mã mời do quản trị viên cung cấp','text','','maxlength=90')
 else if(action==='domainBegin')html=input('domain','Domain email doanh nghiệp','text','','maxlength=253 placeholder="example.com"')+input('tenant','Directory (tenant) ID của Microsoft Entra','text','','maxlength=36')+'<small>Đây là yêu cầu xác minh, chưa bật hoặc thay đổi quyền truy cập.</small>'
 else if(['invite','transfer'].includes(action)){
 const managers=org.members.filter(m=>m.active&&m.role<4&&m.id!==target)
 html=(x?'<p>'+esc(x.name)+'</p>':input('handle','Tên đăng nhập Nhịp ngày của người nhận','text','','pattern="[a-zA-Z0-9_]{3,24}"'))+input('unit','Phòng ban / Tổ','text',x?.unit||'','maxlength=60')+pick('boss','Quản lý trực tiếp',peopleOpts(managers),x?.boss)+pick('role','Vai trò',roleNames.map((r,i)=>[i,r]).slice(1),x?.role||4)+'<small>Khách chỉ xem thông tin cơ cấu liên quan. Mã mời dùng một lần trong 48 giờ.</small>'
 }else if(action==='classify')html=classification
 else if(action==='assign'){
 html=(t?'<p>Thuộc việc #'+t.num+' · '+esc(t.title)+'</p>':assignableProjects().length?pick('project','Dự án (tùy chọn)',[['','Không thuộc dự án'],...assignableProjects().map(p=>[p.id,p.title])],assignableProjects().some(p=>p.id===projectFilter)?projectFilter:''):'')+input('title','Tên công việc','text','','maxlength=120')+pick('to','Người chịu trách nhiệm',branch().map(m=>[m.id,m.name+' · '+roleNames[m.role]+' (@'+m.handle+')']))+input('due','Hạn hoàn thành','date',t?.due||businessDay(),t?'max="'+t.due+'"':'')+classification+input('estimate_minutes','Ước tính (phút)','number',30,'min=1 max=120000')+pick('splittable','Cách thực hiện',[['yes','Có thể chia nhỏ'],['no','Cần làm liền mạch']])+pick('hard','Loại hạn',[['no','Thông thường'],['yes','Hạn cứng / SLA']])+'<label>Hạn trong ngày (tùy chọn)<input type="time" name="byTime"></label>'+pick('safety','Điều kiện an toàn',[['no','Thông thường'],['yes','Yêu cầu xác nhận trước khi làm']])+'<label>Kỹ năng cần có<input name="skill" maxlength="50"></label><div id="dayLoad" role="status"></div><label>Yêu cầu và tiêu chí nghiệm thu<textarea name="detail" maxlength="1600"></textarea></label>'
 }else if(t){
 html='<p>#'+t.num+' · '+esc(t.title)+'</p>'+(action==='update'?input('percent','Tiến độ (%)','number',t.percent,'min=0 max=99'):'')+(action==='submit'?'<label>Phút làm thực tế (tùy chọn)<input name="actualMinutes" type="number" min="1" max="120000"></label>':'')+(action==='move'?input('due','Hạn mới','date',t.due):'')+'<label>'+({submit:'Kết quả và đường dẫn minh chứng',revise:'Nội dung cần bổ sung',cancel:'Lý do hủy',move:'Lý do đổi hạn',comment:'Nội dung'}[action]||'Ghi chú (tùy chọn)')+'<textarea name="note" maxlength="1200" '+(['submit','revise','cancel','move','comment'].includes(action)?'required':'')+'></textarea></label>'
 }else html='<p>'+esc(x?.name||org.invites.find(i=>i.id===target)?.handle)+'</p>'
 form.innerHTML='<h2>'+title+'</h2>'+html+'<p id="error" role="alert" class="late"></p><div class="line">'+wb('Quay lại','dismiss')+'<button class="primary">'+title+'</button></div>'
 if(action==='assign')dayAssignment(form,t)
 if(form.elements.boss){
 const validate=()=>{let r=form.elements.role;for(const op of r.options)op.disabled=+op.value<=staff(form.elements.boss.value).role;if(r.selectedOptions[0]?.disabled)r.value='4'}
 form.elements.boss.onchange=validate;validate()
 }
 form.onsubmit=async e=>{
 e.preventDefault();if(workPending)return;workPending=true
 const fields=Object.fromEntries(new FormData(form))
 const submit=form.querySelector('.primary');submit.disabled=true
 try{
 const data=await workApi(action,{...fields,target})
 if(action==='create'||action==='join'){workPage=action==='create'?'Thành viên':'Việc của tôi';selectedWork='';workSearch='';workFilter='all'}
 if(action==='assign'){workPage='Theo dõi';selectedWork=org.tasks.at(-1).id}
 render()
 if(data.ticket){
 form.innerHTML='<h2>Mã mời cho @'+esc(fields.handle)+'</h2><p>Gửi riêng cho người nhận. Mã chỉ hiển thị lần này và hết hạn sau 48 giờ.</p><textarea id="ticket" readonly>'+esc(data.ticket)+'</textarea><div class="line">'+wb('Đóng','dismiss')+wb('Sao chép mã','copy','','primary')+'</div>';form.onsubmit=e=>e.preventDefault()
 }else{dlg.close();showToast(preview?'Đã cập nhật bản mẫu':'Đã lưu thay đổi')}
 }catch(err){$('#error').textContent=err.message}finally{submit.disabled=false;workPending=false}
 }
 dlg.showModal()
}
function workReset(){projectFilter='all';unitFilter='all';selectedWork='';workSearch='';workFilter='all';workPage='Việc của tôi'}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-work]');if(!el||workPending)return
 const a=el.dataset.work,k=el.dataset.key
 if(a==='copy'){navigator.clipboard.writeText($('#ticket').value).then(()=>el.textContent='Đã sao chép').catch(()=>$('#ticket').select());return}
 if(a==='dismiss')return dlg.close()
 run(async()=>{
 if(a==='sample'){makeSample();workReset();workPage='Theo dõi'}
 else if(a==='exit'){preview=false;org=null;sandboxOrg=null;workReset();return openWork()}
 else if(a==='page'){workReset();workPage=k}
 else if(a==='detail')selectedWork=k
 else if(a==='projectBoard'){workReset();workPage='Kanban';projectFilter=k}
 else if(['projectCreate','projectUpdate','projectClose','projectLink','reportConfig','reportClose'].includes(a))return projectDialog(a,k)
 else if(['periodXlsx','periodCsv','periodPrint'].includes(a))return periodicExport(a,k)
 else if(a==='domainVerify'||a==='domainEnable'){
  if(a==='domainEnable'&&!confirm('Bật kiểm soát domain và Microsoft Entra? Tài khoản không đáp ứng sẽ không truy cập được doanh nghiệp.'))return
  await workApi(a);render();showToast(a==='domainVerify'?'Đã xác minh domain và tenant':'Đã bật kiểm soát doanh nghiệp');return
 }
 else if(a==='refresh')return openWork()
 else return workDialog(a,k)
 render()
 })
})
document.addEventListener('change',e=>{
 const v=e.target.value
 if(e.target.id==='roleDemo'){staffId=v;sampleView();workReset();workPage='Theo dõi';render()}
 if(e.target.id==='switchOrg')run(async()=>{await workApi('read',{org:v});workReset();render()})
 if(e.target.id==='workFilter'){workFilter=v;$('#workList').innerHTML=workList()}
})
document.addEventListener('input',e=>{if(e.target.id==='findWork'){workSearch=e.target.value;$('#workList').innerHTML=workList()}})
function spaces(){
 const main=[1,15,18].includes(tab)?1:[9,12,3].includes(tab)?9:[6,7,16].includes(tab)?16:[2,4,5,8,10,11,13,14].includes(tab)?14:0
 $('#spaces').innerHTML=[[0,'Hôm nay','◷'],[1,'Lịch','▦'],[9,'Trợ lý','✧'],[16,'Kết nối','◎'],[14,'Cá nhân','●']].map(([i,n,icon])=>'<button data-a="t'+i+'" class="'+(i===main?'active':'')+'" aria-current="'+(i===main?'page':'false')+'"><span aria-hidden="true">'+icon+'</span>'+n+'</button>').join('')
 const menu=main===1?[[1,'Lịch 7 ngày'],[15,'Lịch tháng'],[18,'Điều chỉnh / thực tế']]:main===9?[[9,'Kế hoạch'],[12,'Trợ lý'],[3,'Nhiệm vụ']]:main===16?[[16,'Tổng quan'],[6,'Cộng đồng'],[7,'Doanh nghiệp']]:main===14&&tab!==14?[[14,'Cá nhân']]:[]
 $('main>nav').innerHTML=menu.map(([i,n])=>btn(n,'t'+i,tab===i?'active':'')).join('')
}

setInterval(()=>{
 if(tab!==7||!org||preview||busy||workPending||dlg.open||document.hidden||document.activeElement!==document.body)return
 run(async()=>{const previous=org.version;await workApi();if(org.version!==previous||workPage==='Ngày làm việc'){render();if(org.version!==previous)showToast('Có cập nhật mới trong tổ chức')}})
},60000)
