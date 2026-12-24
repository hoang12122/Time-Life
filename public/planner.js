let planWeek=null,planScope='',planTasks=[],planSlots=[],planDraft=[],planRemaining=[],planCap=60,planUseOff=false,planReady=false,planSpan=1
const planKey=()=>JSON.stringify(['nh-plan-v1',social.me?.id||'guest',file?(file.google?'google':'microsoft'):'local',file?.id||''])
const planEntries=()=>Planner.restore(localStorage.getItem(planKey()))
const planSave=entries=>{localStorage.setItem(planKey(),JSON.stringify(entries));if(!file)queuePersonal()}
const planBtn=(label,action,cls='')=>'<button type="button" data-plan="'+esc(action)+'" class="'+cls+'">'+esc(label)+'</button>'
const planTime=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')
const planNow=()=>({nowDay:num(businessDay()),nowMinute:timeNow().split(':').reduce((h,m)=>h*60+Number(m),0)})
const planRating=n=>Number.isInteger(+n)&&+n>=1&&+n<=5?+n:3
function planTask(key,title,due,minutes,priority,goal,done=false){
 if(!title||typeof title!=='string'||title.startsWith('#')||!Number.isFinite(+minutes)||+minutes<=0)return null
 return {key:JSON.stringify([key,title,+due||0,+minutes]),title,due:Number.isInteger(+due)&&+due>=40000&&+due<=80000?+due:0,minutes:Math.min(10000,+minutes),priority:planRating(priority),goal:planRating(goal),done}
}
async function loadPlanner(reset=true){
 const scope=planKey(),source=file
 planReady=false
 if(reset||scope!==planScope){planDraft=[];planRemaining=[]}
 if(scope!==planScope){planWeek=mon(num(businessDay()));planUseOff=false;planCap=60;planSpan=1}
 let slots=[],list=[],w=planWeek||mon(num(businessDay()))
 if(source){
  const before=await read(cfg,'C7:C9');w=Number(before[0][0])
  const raw=await read('Lịch 7 ngày','A24:F359')
  slots=Planner.cloudSlots(w,raw)
  // Only the workbook's generic study/free slots, with health days excluded.
  const lo=Math.max(w,46388),hi=Math.min(w+6,46388+730),protectedDays=new Set()
  if(lo<=hi){
   const rest=await read('Sức khỏe và nghỉ ngơi','B'+(lo-46388+6)+':F'+(hi-46388+6))
   for(let i=0;i<=hi-lo;i++){const r=rest[i];if(!r||+r[0]!==lo+i||!['','Bình thường'].includes(r[4]))protectedDays.add(lo+i)}
   slots=slots.filter(x=>x.day>=lo&&x.day<=hi&&!protectedDays.has(x.day))
  }else slots=[]
  const backlog=await read('Nhiệm vụ tồn đọng','B6:K50')
  backlog.forEach((r,i)=>{
   if(!['Bài tập','Tự học'].includes(r[2])||typeof r[5]!=='number'||r[5]<0||typeof r[6]!=='number')return
   const t=planTask('backlog:'+i+':'+r[0],r[1],r[3],r[4],r[7],r[9],r[6]<=0)
   if(t){t.actual=r[5];list.push(t)}
  })
  const after=await read(cfg,'C7:C9')
  if(JSON.stringify(before)!==JSON.stringify(after))throw Error('Tuần hoặc chế độ lịch đã thay đổi. Hãy tải lại kế hoạch.')
 }else{
  slots=Coordinator.slots(w,planSpan*7,v8Schedule(),demo.subjects,demo.off,planUseOff,lifePrefs().rest)
  slots=slots.filter(x=>!examRows(x.day).some(e=>Coordinator.over(e,{start:x.day*1440+x.start,end:x.day*1440+x.start+30})))
  list=demo.tasks.map((r,i)=>r[3]===types[1]?null:planTask('local:'+i,r[0],r[1],r[2],r[6],r[7],!!r[5])).concat(examTasks())
 }
 slots=await bridgeSlots(slots)
 if(scope!==planKey()||tab!==9)throw Error('Nguồn lịch đã thay đổi. Hãy mở lại kế hoạch.')
 planWeek=w;planScope=scope;planSlots=slots.filter(x=>!lifePrefs().rest[x.day]);planTasks=list.filter(Boolean);planReady=true
}
function planConflict(e){return !planSlots.some(x=>x.day===e.day&&x.start===e.start)||!planTasks.some(t=>t.key===e.key&&!t.done)}
function planToday(){
 return '<section class="card planEntry"><div class="line"><div><h2>Kế hoạch tập trung</h2><small>Xếp bài tập và tự học vào khung trống, có thời gian nghỉ.</small></div><div class="line">'+btn('Trợ lý','t12')+btn('Mở kế hoạch','t9','primary')+'</div>'+'</div></section>'
}
function planView(){
 if(!planReady||planKey()!==planScope)return '<h1>Kế hoạch tập trung</h1><p>Chưa tải được nguồn lịch hoặc ca công ty; không tạo phiên mới khi chưa kiểm tra được.</p>'+planBtn('Tải lại','reload','primary')
 const now=planNow(),entries=planEntries(),current=entries.filter(e=>e.day>=planWeek&&e.day<planWeek+7*planSpan).sort((a,b)=>a.day-b.day||a.start-b.start)
 const pending=entries.filter(e=>e.state==='planned'&&(e.day<now.nowDay||e.day===now.nowDay&&e.start+30<=now.nowMinute)&&!current.includes(e))
 const row=(e,i,draft=false,old=false)=>{
  const past=e.day<now.nowDay||e.day===now.nowDay&&e.start+30<=now.nowMinute,conflict=!old&&e.state!=='done'&&planConflict(e)
  return '<div class="row planRow"><div><small>'+date(e.day)+' · '+planTime(e.start)+'–'+planTime(e.start+30)+'</small><b>'+esc(e.title)+'</b><small>'+e.effort+' phút'+(e.due?' · Hạn '+date(e.due):'')+(e.due&&e.day>e.due?' · Sau hạn':'')+'</small></div><div class="planActions">'+(draft?planBtn('Xác nhận','accept:'+i,'primary')+planBtn('Bỏ qua','skip:'+i):e.state==='done'?'<span class="planTag">Đã thực hiện</span>'+planBtn('Mở lại','reopen:'+encodeURIComponent(e.id)):'<span class="planTag'+(conflict||past?' late':'')+'">'+(conflict?'Cần kiểm tra lại lịch':past?'Chưa đánh dấu':'Đã xác nhận')+'</span>'+(!conflict&& !old&&!past&&e.day===now.nowDay&&e.start<=now.nowMinute?planBtn('Tập trung','start:'+encodeURIComponent(e.id),'primary'):'')+(past||e.day===now.nowDay&&e.start<=now.nowMinute?planBtn('Đã thực hiện','done:'+encodeURIComponent(e.id)):'')+(!past&&!old&&conflict?planBtn('Đề xuất dời','move:'+encodeURIComponent(e.id)):'')+planBtn('Bỏ lịch','remove:'+encodeURIComponent(e.id)))+'</div></div>'
 }
 return '<div class="line"><h1>Kế hoạch tập trung</h1>'+btn('Về hôm nay','t0')+'</div><section class="card"><div class="line">'+(!file?planBtn('‹ Tuần trước','prev'):'')+'<b>'+date(planWeek)+' – '+date(planWeek+7*planSpan-1)+'</b>'+(!file?planBtn('Tuần sau ›','next'):planBtn('Tải lại lịch','reload'))+'</div><small>'+(file?'Theo tuần và chế độ lịch đang mở trong bảng tính; đổi tuần ở lịch 7 ngày. Dựa trên số phút còn lại và cảnh báo nghỉ trong bảng tính.':'Lịch cá nhân và kế hoạch ôn thi.')+'</small><div class="grid"><label>Thời lượng tối đa mỗi ngày<select id="planCap">'+[30,60,90].map(n=>'<option value="'+n+'" '+(n===planCap?'selected':'')+'>'+n+' phút</option>').join('')+'</select></label>'+(!file?'<label>Ngày nghỉ học<select id="planOff"><option value="0">Giữ thời gian nghỉ</option><option value="1" '+(planUseOff?'selected':'')+'>Cho phép tự học 19:00–20:30</option></select></label>':'')+'</div><p>Chỉ dùng giờ tự học, bài tập hoặc ô trống; mỗi phiên tối đa 30 phút, nghỉ ít nhất 30 phút giữa các phiên. Không dùng giờ ngủ, công việc, thể thao hay giờ nghỉ.</p><div class="line">'+planBtn('Tạo gợi ý tuần','generate','primary')+(!file?planBtn('Gợi ý 14 ngày','generate14'):'')+btn('Thêm nhiệm vụ','add')+'</div><small>'+planTasks.filter(t=>!t.done).length+' nhiệm vụ có thể lập lịch · '+(lifePrefs().rank==='balanced'?'Cân bằng hạn và mức quan trọng':'Hạn gần trước')+' · Ngày ưu tiên nghỉ được loại bỏ.</small></section>'+
 '<section class="card"><h2>Gợi ý chờ xác nhận</h2>'+(planDraft.length?planDraft.map((e,i)=>row(e,i,true)).join(''):'<p>Chọn Tạo gợi ý để xem các phiên phù hợp.</p>')+(planRemaining.length?'<details><summary>Chưa đủ thời gian · '+planRemaining.length+' nhiệm vụ</summary>'+planRemaining.map(t=>'<p>'+esc(t.title)+' · còn '+t.minutes+' phút</p>').join('')+'<small>Đổi sang tuần sau hoặc điều chỉnh nhiệm vụ. Không tự tăng giờ học.</small></details>':'')+'</section>'+
 '<section class="card"><div class="line"><h2>Phiên đã xác nhận</h2><b>'+current.filter(e=>e.state==='done').length+'/'+current.length+' đã thực hiện</b></div>'+(current.length?current.map(e=>row(e,entries.indexOf(e))).join(''):'<p>Chưa xác nhận phiên nào trong tuần.</p>')+'</section>'+
 (pending.length?'<section class="card"><h2>Phiên cũ chưa ghi nhận</h2>'+pending.map(e=>row(e,entries.indexOf(e),false,true)).join('')+'</section>':'')+
 '<p class="muted">Phiên đề xuất tránh ca công ty, giờ nghỉ giữa ca và OT đã bắt đầu. Khi ca thay đổi, tải lại để kiểm tra xung đột; không tự dời phiên đã xác nhận. Kế hoạch và trạng thái phiên lưu theo tài khoản và nguồn lịch; lịch cá nhân có thể đồng bộ khi bạn bật trong Lưu trữ. Phiên của bảng tính vẫn chỉ lưu trên trình duyệt. Không ghi vào Excel/Google Sheets, không tự hoàn thành nhiệm vụ gốc. Khi đổi lịch, kiểm tra lại các phiên đã xác nhận. Phút đã làm từ bảng tính và phiên cục bộ dùng giá trị lớn hơn để tránh tính hai lần. Xác nhận phiên chỉ dành cho bạn.</p>'
}
document.addEventListener('change',e=>{
 if(tab!==9||busy||!['planCap','planOff'].includes(e.target.id))return
 const cap=+$('#planCap').value,off=$('#planOff')?.value==='1'
 run(async()=>{planCap=cap;planUseOff=off;await loadPlanner();render()})
})
document.addEventListener('click',e=>{
 const k=e.target.closest('[data-plan]')?.dataset.plan
 if(!k||tab!==9||busy)return
 run(async()=>{
  const [op,index]=k.split(':')
  if(op==='prev'||op==='next'){if(file)return;planSpan=1;planWeek+=(op==='prev'?-7:7);await loadPlanner();return render()}
  if(op==='reload'){return reload()}
  if(!planReady||planScope!==planKey())throw Error('Tải lại kế hoạch trước khi thao tác.')
  if(op==='generate'||op==='generate14'){planSpan=op==='generate14'&&!file?2:1;try{await loadPlanner()}catch(err){render();throw err};const r=Planner.generate({tasks:planTasks,slots:planSlots,entries:planEntries(),cap:planCap,strictDeadline:true,rankMode:lifePrefs().rank,...planNow()});planDraft=r.proposed;planRemaining=r.remaining;return render()}
  if(op==='skip'){const skipped=planDraft.splice(+index,1)[0];if(skipped){const r=planRemaining.find(x=>x.key===skipped.key);if(r)r.minutes+=skipped.effort;else planRemaining.push({key:skipped.key,title:skipped.title,minutes:skipped.effort})}return render()}
  const entries=planEntries()
  if(op==='accept'){
   const candidate=planDraft[+index];if(!candidate)return
   try{await loadPlanner(false)}catch(err){render();throw err}
   const current=planEntries(),task=planTasks.find(t=>t.key===candidate.key),n=planNow()
   // A skipped/changed draft never overrides the current schedule or workload.
   if(planConflict(candidate)||!Planner.canUse(candidate,planSlots,planEntries(),planCap,planNow().nowDay,planNow().nowMinute)||!task||Planner.remaining(task,current,n.nowDay,n.nowMinute)<candidate.effort)throw Error('Lịch hoặc nhiệm vụ đã đổi. Hãy tạo lại gợi ý.')
   planSave([...current,candidate]);planDraft.splice(+index,1);render();showToast('Đã xác nhận phiên tập trung');return
  }
  const item=entries.find(x=>x.id===decodeURIComponent(index||''));if(!item)return
  if(op==='move'){
   const signature=JSON.stringify(entries),old=JSON.stringify(item),id=item.id
   if(item.state!=='planned')return
   try{await loadPlanner(false)}catch(err){render();throw err}
   const current=planEntries(),n=planNow(),task=planTasks.find(t=>t.key===item.key&&!t.done)
   if(JSON.stringify(current)!==signature||!task)throw Error('Phiên hoặc nhiệm vụ đã thay đổi. Hãy tải lại.')
   const alt=planSlots.filter(s=>s.day!==item.day||s.start!==item.start).sort((a,b)=>a.day-b.day||a.start-b.start).find(s=>(!item.due||s.day<=item.due)&&Planner.canUse(s,planSlots,current.filter(x=>x.id!==id),planCap,n.nowDay,n.nowMinute))
   if(!alt){render();throw Error('Không có khung phù hợp trong phạm vi đang xem. Giữ phiên cũ; thử tuần tiếp theo hoặc trao đổi về hạn.')}
   if(!confirm('Dời '+item.title+' sang '+date(alt.day)+' '+planTime(alt.start)+'–'+planTime(alt.start+30)+(item.due&&alt.day>item.due?' (sau hạn)':'')+'? Phiên cũ chỉ được thay thế khi xác nhận.'))return
   try{await loadPlanner(false)}catch(err){render();throw err}
   const latest=planEntries(),time=planNow(),found=latest.find(x=>x.id===id)
   if(JSON.stringify(latest)!==signature||JSON.stringify(found)!==old||!planTasks.some(t=>t.key===item.key&&!t.done)||!Planner.canUse(alt,planSlots,latest.filter(x=>x.id!==id),planCap,time.nowDay,time.nowMinute))throw Error('Lịch vừa đổi; phiên cũ được giữ nguyên.')
   Object.assign(found,alt);planSave(latest);planDraft=[];planRemaining=[];render();showToast('Đã dời phiên học theo xác nhận');return
  }
  if(op==='start'){try{await loadPlanner(false)}catch(err){render();throw err};const n=planNow();if(planConflict(item)||item.day!==n.nowDay||n.nowMinute<item.start||n.nowMinute>=item.start+30)throw Error('Phiên không còn phù hợp. Hãy kiểm tra lịch.');if(timer)throw Error('Bạn đang có đồng hồ tập trung. Kết thúc phiên trước khi bắt đầu.');clockAction('focus'+Math.min(item.effort,item.start+30-n.nowMinute));tab=0;return reload()}
  if(op==='remove'){if(!confirm('Bỏ phiên này? Nhiệm vụ gốc vẫn được giữ.'))return;entries.splice(entries.indexOf(item),1)}
  else if(op==='done'){const n=planNow();if(item.day>n.nowDay||item.day===n.nowDay&&item.start>n.nowMinute)return;item.state='done'}
  else if(op==='reopen')item.state='planned'
  else return
  planSave(entries);planDraft=[];planRemaining=[];render();showToast(op==='done'?'Đã ghi nhận phiên tập trung':'Đã cập nhật kế hoạch')
 })
})
