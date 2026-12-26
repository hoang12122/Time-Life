/* V8: one personal timeline, with the old advanced workday panels available below. */
const v8Schedule=()=>{try{return Coordinator.validate(JSON.parse(localStorage.getItem(lifeKey('schedule8')))||Coordinator.empty())}catch{return Coordinator.empty()}}
const v8Names=Coordinator.labels
const v8Tint={sleep:'#e0e4fa',meal:'#e8edf2',basework:'#dcebfa',school:'#e9ddf8',study:'#fff0c4',sport:'#ddf1d8',rest:'#d9f1eb',personal:'#f9e0ee',free:'#ffefcc',focus:'#fff0c4',work:'#dcebfa',break:'#d9f1eb',ot:'#ffe0cc'}
const v8Action=(name,op,id='',cl='')=>'<button type="button" class="'+cl+'" data-v8="'+esc(op)+'" data-id="'+esc(id)+'">'+esc(name)+'</button>'
function v8Timeline(views=[],known=false){
 const el=$('#v8Timeline');if(!el||tab!==0)return
 const s=v8Schedule(),own=bridgePersonal(day,day).filter(x=>x.kind!=='focus')
 const id=guideUser(),work=Bridge.work(views,id,day,day),segments=Coordinator.merge(day,own,work,planEntries()),m=Coordinator.metrics(day,segments,s)
 const n=planNow(),t=Coordinator.abs(day,n.nowMinute),cur=day===n.nowDay?segments.find(x=>x.start<=t&&t<x.end):null,next=cur?segments.find(x=>x.start>=cur.end):segments[0],clock=x=>bridgeRange(x,day)
 const label=x=>{if(x.kind!=='basework'||!views.length)return x.title;const earlier=work.some(w=>w.kind==='work'&&w.end<=x.start),later=work.some(w=>w.kind==='work'&&w.start>=x.end);return later&&!earlier?'Chuẩn bị / di chuyển vào ca':earlier&&!later?'Rời ca / di chuyển về nhà':'Khung đi làm theo lịch cá nhân'}
 const block=(x,active=false)=>'<div class="v8slot '+(active?'current ':'')+(x.conflict?'conflict':'')+'" style="--tint:'+v8Tint[x.kind]+'"><time>'+clock(x)+'</time><div><small>'+esc(x.kind==='basework'&&x.title.startsWith('Nghỉ trưa')?'Nghỉ giữa ngày':(v8Names[x.kind]||'Lịch'))+(active?' · Đang diễn ra':'')+'</small><b>'+esc(label(x))+'</b>'+(x.conflict?'<p>Trùng lịch · '+esc([...x.own,...x.work,...x.focus].map(y=>y.title).join(' / '))+'</p>':'')+'</div></div>'
 const activeTask=cur?.work.find(w=>w.kind==='work')
 const orgNow=activeTask?views.find(o=>o.id===activeTask.org):null,workPlan=orgNow?Workday.plan(orgNow,orgNow.members.find(x=>x.id===id),Date.now(),dayFlags(orgNow)):null,task=workPlan&&!workPlan.busy?workPlan.primary:null
 el.innerHTML='<section class="v8hero card"><div><small>'+(day===n.nowDay?'Bây giờ':'Ngày đã chọn')+'</small><h2>'+esc(cur?(workPlan?.busy?workPlan.busy.title:task?task.title:label(cur)):date(day))+'</h2><p>'+(cur?clock(cur):'Xem kế hoạch của bạn')+(task?' · Công việc trong ca':'')+'</p>'+(next?'<small>Tiếp theo</small><b class="v8next">'+clock(next)+' · '+esc(label(next))+'</b>':'')+'</div><div class="v8status"><span>'+(!known&&id?'Chưa xác minh ca':activeTask?'Trong ca công việc':'Thời gian của bạn')+'</span><span>Ngủ theo lịch: '+Math.round(m.sleep/6)/10+' giờ</span><span>Đã ghi nhận: '+m.actual+' phút</span></div><div class="line">'+btn('Thay đổi lịch',file?'change':'t18','primary')+btn('Trợ lý','t9')+(!file?v8Action('Ghi nhận thực tế','actual'):'')+'</div></section>'+
 (!known&&id?'<p class="v8alert">Chưa kết nối được nguồn công ty. Không xác nhận phiên mới dựa trên giờ trống chưa kiểm tra.</p>':'')+
 (m.conflicts?'<p class="v8alert">Có '+m.conflicts+' khoảng trùng lịch. Hệ thống giữ nguyên cả hai nguồn; bạn quyết định cách xử lý.</p>':'')+
 '<section class="card"><div class="line"><h2>Lịch trong ngày</h2>'+btn('Lịch 7 ngày','t1')+'</div>'+segments.map(x=>block(x,x===cur)).join('')+'</section>'+(!file&&s.actual.some(x=>x.day===day)?'<section class="card"><h2>Thực tế đã ghi nhận</h2>'+s.actual.filter(x=>x.day===day).map(x=>'<div class="v8slot" style="--tint:'+v8Tint[x.kind]+'"><time>'+planTime(x.start)+'–'+planTime(x.end)+'</time><div><small>'+esc(v8Names[x.kind])+'</small><b>'+esc(x.title)+'</b></div></div>').join('')+'</section>':'')
}
function v8Month(){
 const first=num(fmt(day).slice(0,7)+'-01'),end=num(new Date(Date.UTC(+fmt(day).slice(0,4),+fmt(day).slice(5,7),1)).toISOString().slice(0,10)),s=v8Schedule()
 const tile=d=>{const on=fmt(d).slice(0,7)===fmt(day).slice(0,7),own=file?[]:Coordinator.personal(d,s,demo.subjects,demo.off),kind=own.find(x=>x.kind==='school')?'school':own.find(x=>x.kind==='sport')?'sport':'rest';return '<button class="monthday '+(d===day?'picked ':'')+(!on?'dim':'')+'" data-v8="day" data-id="'+d+'" aria-label="'+date(d)+'"><b>'+Number(fmt(d).slice(-2))+'</b>'+(on&&!file?'<span style="background:'+v8Tint[kind]+'">'+esc(v8Names[kind])+'</span>':'')+'</button>'}
 return '<div class="line"><h1>Lịch tháng '+fmt(day).slice(5,7)+'/'+fmt(day).slice(0,4)+'</h1>'+btn('Lịch 7 ngày','t1')+'</div><div class="line">'+v8Action('‹ Tháng trước','month',-1)+v8Action('Tháng sau ›','month',1)+'</div>'+(file?'<p>Chọn ngày để đọc tuần tương ứng từ bảng tính. Lịch tháng không giả lập dữ liệu workbook.</p>':'')+'<section class="card v8month"><div class="monthgrid">'+['T2','T3','T4','T5','T6','T7','CN'].map(x=>'<div class="monthhead">'+x+'</div>').join('')+Array.from({length:Math.ceil((end-mon(first))/7)*7},(_,i)=>tile(mon(first)+i)).join('')+'</div></section>'
}
function v8View(){
 if(tab===15)return v8Month()
 if(tab===18){
  if(file)return '<h1>Điều chỉnh lịch</h1><section class="card"><p>Lịch đang lấy từ bảng tính. Giữ nguyên bố cục và công thức; dùng chức năng thay đổi lịch của bảng tính.</p>'+btn('Đổi lịch bảng tính','change','primary')+btn('Lịch tuần','t1')+'</section>'
  const s=v8Schedule(),list=(k,title)=>'<section class="card"><h2>'+title+'</h2>'+(s[k].length?s[k].map(r=>'<div class="row"><div><b>'+esc(r.title)+'</b><small> '+(k==='rules'?days[r.weekday]:date(r.day))+' · '+planTime(r.start)+'–'+planTime(r.end)+' · '+esc(v8Names[r.kind])+'</small></div>'+v8Action('Xóa','remove',k+':'+r.id)+'</div>').join(''):'<p>Chưa có dữ liệu.</p>')+'</section>'
  return '<div class="line"><h1>Lịch cơ sở, điều chỉnh và thực tế</h1>'+calendar()+'</div><section class="card"><h2>Chỉnh lịch của bạn</h2><p>Ngày đang xem: '+date(day)+'. Lịch cơ sở giữ nguyên; mỗi ngoại lệ chỉ áp dụng ngày được chọn. Giờ ngủ và ăn uống không bị thay thế.</p><div class="line">'+v8Action('＋ Lịch lặp','rules')+v8Action('＋ Ngoại lệ','exceptions','','primary')+v8Action('＋ Thực tế','actual')+v8Action('Ngủ / năng lượng','health')+'</div><p><small>'+(s.health[day]?'Ngủ thực tế: '+s.health[day].sleep+' phút · '+{normal:'Bình thường',tired:'Mệt',rest:'Ưu tiên nghỉ'}[s.health[day].energy]:'Chưa ghi nhận ngủ và năng lượng hôm này.')+'</small></p></section>'+list('rules','Lịch lặp theo thứ')+list('exceptions','Ngoại lệ theo ngày')+list('actual','Nhật ký thực tế')
 }
 const card=(title,desc,t)=>'<button class="v8tile" data-a="t'+t+'"><b>'+title+'</b><span>'+desc+'</span></button>'
 if(tab===16)return '<h1>Kết nối</h1><div class="v8tiles">'+card('Cộng đồng','Bạn bè, hồ sơ, bài đăng, nhóm và tin nhắn',6)+card('Doanh nghiệp','Công việc, ca làm, dự án, phân quyền',7)+'</div>'
 return '<h1>Cá nhân</h1>'+v8Action('Đổi cỡ chữ','font')+'<p>Quản lý cuộc sống của bạn, dù có tham gia doanh nghiệp hay không.</p><div class="v8tiles">'+card('Checklist & thói quen','Theo dõi việc thực hiện mỗi ngày',2)+card('Môn học','Môn học, lịch thi và bài tập',4)+card('Nhiệm vụ','Bài tập, công việc cá nhân, tự học',3)+card('Mục tiêu & thành tích','Tiến độ và cân bằng cuộc sống',10)+card('Báo cáo','Tuần, tháng và xuất dữ liệu',8)+card('Lưu trữ','Excel Online, Google Sheets',5)+card('Đồng bộ','Dữ liệu riêng giữa các thiết bị',13)+card('Thông báo','Nhắc việc, chế độ yên tĩnh',11)+card('Hồ sơ','Tài khoản và bảo mật',6)+'</div>'
}
function v8Dialog(op){
 if(file)throw Error('Chuyển về lịch cá nhân trước khi chỉnh lớp V8.')
 if(op==='health'){const h=v8Schedule().health[day];return modal('Ngủ và năng lượng',input('sleep','Số phút ngủ thực tế','number',h?.sleep??480,'min=0 max=1440')+'<label>Năng lượng<select name="energy">'+['normal','tired','rest'].map((k,i)=>'<option value="'+k+'" '+(h?.energy===k?'selected':'')+'>'+['Bình thường','Mệt','Ưu tiên nghỉ'][i]+'</option>').join('')+'</select></label>',v=>{const s=v8Schedule();s.health[day]={sleep:+v.sleep,energy:v.energy};lifeSet('schedule8',Coordinator.validate(s));planReady=false})}
 const selected=day
 return modal(op==='actual'?'Ghi nhận hoạt động thực tế':op==='rules'?'Điều chỉnh lịch lặp':'Ngoại lệ ngày '+date(day),
  (op==='rules'?'<label>Thứ<select name="weekday">'+days.map((d,i)=>'<option value="'+i+'" '+(i===Coordinator.weekday(day)?'selected':'')+'>'+d+'</option>').join('')+'</select></label>':input('day','Ngày','date',fmt(day)))+
  input('title','Tên hoạt động','text',op==='exceptions'?'Nghỉ / tự học thay lớp':'','maxlength=160')+
  '<label>Loại hoạt động<select name="kind">'+Coordinator.kinds.filter(k=>op==='actual'||!['sleep','meal'].includes(k)).map(k=>'<option value="'+k+'" '+(k==='rest'?'selected':'')+'>'+esc(v8Names[k])+'</option>').join('')+'</select></label>'+
  input('start','Bắt đầu','time','19:00')+input('end','Kết thúc (24:00 nhập 00:00)','time','21:30')+'<small>Muốn dành thời gian lớp đã hủy cho trợ lý, chọn “Trống có thể điều phối”. Không bắt buộc bù thể thao.</small>',v=>{
   const s=v8Schedule(),hm=x=>x.split(':').reduce((a,b)=>a*60+Number(b),0),start=hm(v.start),end=hm(v.end)||1440
   const r={id:crypto.randomUUID(),title:v.title,kind:v.kind,start,end,...(op==='rules'?{weekday:+v.weekday}:{day:num(v.day||fmt(selected))})}
   if(op==='actual'){const n=planNow();if(r.day>n.nowDay||r.day===n.nowDay&&end>n.nowMinute)throw Error('Chỉ ghi nhận thời gian đã diễn ra.')}
   s[op].push(r);lifeSet('schedule8',Coordinator.validate(s));planReady=false;planDraft=[]
 })
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-v8]');if(!b||busy)return
 run(async()=>{
  const op=b.dataset.v8,id=b.dataset.id
  if(op==='day'){tab=0;return navigate(+id)}
  if(op==='month'){const d=new Date((day-25569)*86400000);day=num(new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+Number(id),1)).toISOString().slice(0,10));return render()}
  if(op==='remove'){if(file||!confirm('Xóa thay đổi này?'))return;const [k,r]=id.split(':'),s=v8Schedule();if(!['rules','exceptions','actual'].includes(k))return;s[k]=s[k].filter(x=>x.id!==r);lifeSet('schedule8',Coordinator.validate(s));planReady=false;planDraft=[];return reload()}
  if(['rules','exceptions','actual','health'].includes(op))return v8Dialog(op)
 })
})

function v8WeekTimeline(d){
 const entries=planEntries(),useOff=!!demo.off[d]&&entries.some(e=>e.day===d&&e.state==='planned'&&e.start>=1140&&e.start<1290)
 const personal=academicDay(d,Coordinator.personal(d,v8Schedule(),demo.subjects,demo.off,useOff))
 return Coordinator.merge(d,personal,[],entries)
}
function v8WeekCell(d,b,timeline){
 const original={html:esc(b.label),color:b.color},lines=String(b.label).split('\n'),m=lines[0].match(/(\d\d:\d\d)\s*[–-]\s*(\d\d:\d\d)/)
 if(!m)return original
 const hm=t=>t.split(':').reduce((a,x)=>a*60+Number(x),0),start=hm(m[1]),end=hm(m[2])||1440
 const from=Coordinator.abs(d,start),to=Coordinator.abs(d,end<=start?1440:end)
 const rows=timeline.filter(x=>x.start<to&&x.end>from)
 if(!rows.some(x=>x.focus.length||x.own.some(o=>o.source!=='base')))return original
 const originalTitle=lines.slice(1).join(' ').trim(),parts=[]
 for(const x of rows){
  const changed=x.own.some(o=>o.source!=='base'),focus=x.focus.length>0,base=originalTitle||x.title
  const titles=x.conflict?[...x.own.map(o=>o.source==='base'?base:o.title),...x.focus.map(o=>o.title)]:[focus||changed?x.title:base]
  const part={start:Math.max(x.start,from),end:Math.min(x.end,to),title:[...new Set(titles)].join(' / '),kind:x.kind,tag:x.conflict?'Trùng lịch':focus?'Phiên đã xác nhận':changed?'Điều chỉnh':'Theo lịch'}
  const last=parts.at(-1)
  if(last&&last.end===part.start&&last.title===part.title&&last.tag===part.tag&&last.kind===part.kind)last.end=part.end
  else parts.push(part)
 }
 return {color:parts.length===1&&!parts[0].tag.startsWith('Trùng')?v8Tint[parts[0].kind]||b.color:'#fff8e8',html:'<div class="v8week-current"><small>Lịch đang áp dụng</small>'+parts.map(p=>'<div class="v8week-part'+(p.tag==='Trùng lịch'?' conflict':'')+'"><time>'+esc(bridgeRange(p,d))+'</time><b>'+esc(p.title)+'</b><small>'+esc(p.tag)+'</small></div>').join('')+'</div>'}
}
