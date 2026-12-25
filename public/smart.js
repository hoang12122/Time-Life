const smBtn=(label,op,key='',cls='')=>'<button type="button" class="'+cls+'" data-smart="'+op+'" data-key="'+esc(key)+'">'+esc(label)+'</button>'
const smPick=(name,label,arr,v)=>'<label>'+label+'<select name="'+name+'">'+opts(arr,v)+'</select></label>'
const goalTitle=x=>org.okrs.find(k=>k.id===x.goal)?.title
function goalLinks(k){
 const ps=org.projects.filter(p=>p.goal===k.id),ts=org.tasks.filter(t=>t.goal===k.id||ps.some(p=>p.id===t.project))
 return '<details><summary>'+ps.length+' dự án · '+ts.filter(t=>t.state===4).length+'/'+ts.length+' việc đã nghiệm thu</summary>'+ps.map(p=>wb(p.title,'projectBoard',p.id)).join('')+ts.map(workRow).join('')+'</details>'
}
function taskPlan(t){
 const before=org.tasks.find(x=>x.id===t.after)
 return '<div class="smNote">'+(t.start?'Từ '+localDay(t.start)+' · '+Coord.duration(t)+' phút dự kiến':t.estimate_minutes?Coord.duration(t)+' phút dự kiến':'Chưa ước tính giờ')+(t.after?'<p>'+(t.blocked?'Chờ nghiệm thu':'Đã đáp ứng')+' · '+(before?wb('#'+before.num+' '+before.title,'detail',before.id):'Việc ngoài phạm vi')+'</p>':'')+(goalTitle(t)?'<p>OKR · '+esc(goalTitle(t))+'</p>':'')+(t.from===staffId&&t.state<4?'<div class="line">'+smBtn('Kế hoạch & phụ thuộc','planTask',t.id)+smBtn('Liên kết OKR','linkGoal',t.id)+'</div>':'')+'</div>'
}
function gantt(){
 const projects=org.projects.filter(p=>projectFilter==='all'||p.id===projectFilter)
 return '<section class="card"><div class="line"><h2>Tiến độ Gantt</h2>'+projectSelect(true)+'</div><p>Thanh màu thể hiện khoảng dự kiến. Việc chưa lập kế hoạch chỉ hiện ngày hạn. ◆ là mốc triển khai.</p>'+ (projects.map(p=>{
  const span=(Date.parse(p.due)-Date.parse(p.start))/86400000+1
  const offset=d=>Math.max(0,Math.min(span-1,(Date.parse(d)-Date.parse(p.start))/86400000))
  const bar=(a,b,c)=>'<div class="smTrack"><i style="left:'+100*offset(a)/span+'%;width:'+100*(offset(b)-offset(a)+1)/span+'%;background:'+c+'"></i></div>'
  const edit=projectManage(p)&&!p.closed
  return '<article class="projectCard"><div class="line"><h3>'+esc(p.title)+'</h3>'+(edit?smBtn('＋ Mốc','milestone',p.id)+smBtn('Liên kết OKR','linkGoal',p.id):'')+'</div>'+(goalTitle(p)?'<p>OKR · '+esc(goalTitle(p))+'</p>':'')+'<div class="line"><b>'+localDay(p.start)+'</b><b>'+localDay(p.due)+'</b></div>'+bar(p.start,p.due,'#183d53')+(p.marks||[]).slice().sort((a,b)=>a.due.localeCompare(b.due)).map(m=>'<div class="line"><span class="'+(!m.done&&m.due<businessDay()?'late':'')+'">◆ '+localDay(m.due)+' · '+esc(m.title)+(m.done?' ✓':'')+'</span>'+(edit?smBtn(m.done?'Mở lại':'Đạt mốc','mark',p.id+'/'+m.id):'')+'</div>'+bar(m.due,m.due,'#b57217')).join('')+org.tasks.filter(t=>t.project===p.id).sort((a,b)=>(a.start||a.due).localeCompare(b.start||b.due)).map(t=>'<div class="line">'+wb('#'+t.num+' '+t.title,'detail',t.id)+'<small>'+esc(staffName(t.to))+' · '+(t.start?localDay(t.start)+' – ':'Hạn ')+localDay(t.due)+' · '+(t.blocked?'Đang chờ việc trước':W.states[t.state])+' · '+t.percent+'%</small></div>'+bar(t.start||t.due,t.due,late(t)?'#bd4740':t.state>=4?'#849692':'#108272')).join('')+'</article>'
 }).join('')||'<p>Chọn dự án có thời hạn để xem biểu đồ.</p>')+'</section>'
}
function loadPanel(executive=false){
 const role=currentMember().role
 if(role>(executive?1:3))return ''
 const day=businessDay(),loads=Smart.loads(org,day),over=loads.filter(x=>x.free<0),risk=loads.flatMap(x=>x.risk)
 const review=org.incoming.filter(r=>r.review.state==='waiting'&&r.review.chain[r.review.index]===staffId)
 const open=org.projects.filter(p=>!p.closed),miss=open.flatMap(p=>(p.marks||[]).filter(m=>!m.done&&m.due<day).map(m=>p.title+' · '+m.title))
 if(executive)return '<section class="card"><h2>Tổng quan điều hành</h2>'+reportStats([['Dự án mở',open.length],['Mốc trễ',miss.length],['Người quá tải',over.length],['Việc rủi ro',risk.length],['Chờ duyệt báo cáo',review.length],['OKR mở',org.okrs.filter(k=>!k.closed).length]])+'<div class="line">'+wb('Xem Gantt','page','Gantt')+wb('Xem tải','page','Nguồn lực')+wb('Duyệt báo cáo','page','Báo cáo định kỳ')+'</div>'+miss.map(x=>'<p class="late">'+esc(x)+'</p>').join('')+'<h3>Việc cần chú ý</h3>'+risk.sort(W.rank(day)).map(workRow).join('')+'<h3>Tiến độ theo đơn vị</h3>'+reportTable(metricsRows(ProjectCore.summarize(org,day).units))+'</section>'
 return '<section class="card"><h2>Nguồn lực · '+localDay(day)+' – '+localDay(Smart.add(day,6))+'</h2><p>Giờ còn lại của việc đến hạn trong 7 ngày hoặc đã trễ, theo % tiến độ. Không tính giờ chờ duyệt. Mặc định 40 giờ/người. Chỉ tính phần việc trực tiếp, kể cả việc cha nếu có ước tính.</p><p>Rủi ro gồm việc trễ, việc bị chặn gần hạn, việc dưới 50% còn tối đa một ngày hoặc vượt giờ khả dụng trong kỳ.</p><div class="projectGrid">'+loads.map(x=>{
 const alt=loads.filter(y=>y.m.id!==x.m.id&&y.m.unit===x.m.unit&&y.free>0&&!y.unknown&&W.above(org,staffId,y.m.id)).sort((a,b)=>b.free-a.free)[0]
 return '<article class="projectCard"><small>'+esc(x.m.unit)+'</small><h3>'+esc(x.m.name)+'</h3><b class="'+(x.free<0?'late':'')+'">'+x.need+' / '+x.cap+' giờ'+(x.free<0?' · Vượt '+(-x.free)+' giờ':'')+'</b><progress max="'+x.cap+'" value="'+Math.min(x.need,x.cap)+'"></progress>'+(x.unknown?'<p>'+x.unknown+' việc chưa ước tính, chưa tính vào tổng giờ.</p>':'')+(x.free<0?'<p>'+(alt?'Gợi ý trao đổi với '+esc(alt.m.name)+' để hỗ trợ tối đa '+Math.min(-x.free,alt.free)+' giờ. Kiểm tra chuyên môn trước khi giao.':'Chưa có người cùng đơn vị đủ dữ liệu để đề xuất. Cân nhắc đổi hạn.')+'</p>':'')+(x.m.id===staffId||W.above(org,staffId,x.m.id)?smBtn('Giờ khả dụng','capacity',x.m.id):'')+x.risk.map(t=>'<div>'+wb('⚠ '+t.title,'detail',t.id)+'</div>').join('')+'</article>'
 }).join('')+'</div></section>'
}
function reviewLine(r){
 const a=r.review
 return '<p><b>'+(!a?'Chưa trình':a.state==='approved'?'Đã duyệt toàn bộ':a.state==='returned'?'Cần giải trình':'Cấp '+(a.index+1)+'/'+a.chain.length+' · '+esc(staffName(a.chain[a.index])))+'</b></p>'+(a?.history||[]).map(x=>'<p>'+esc(staffName(x.by))+' · '+stamp(x.at)+' · '+x.label+' · '+esc(x.note)+'</p>').join('')+(r.by===staffId&&currentMember().boss&&(!a||a.state==='returned')?smBtn('Trình cấp trên','sendReport',r.id):a?.state==='waiting'&&a.chain[a.index]===staffId?smBtn('Duyệt hoặc trả lại','reviewReport',r.id,'primary'):'')
}
function incomingPanel(){
 return org.incoming.length?'<section class="card"><h2>Báo cáo cấp dưới</h2>'+org.incoming.slice().reverse().map(r=>'<details><summary>'+esc(staffName(r.by))+' · '+localDay(r.start)+' – '+localDay(r.end)+'</summary>'+reportStats(metricPairs(r.stats))+reportTable(metricsRows(r.units))+reportTable(metricsRows(r.projects))+reviewLine(r)+'</details>').join('')+'</section>':''
}
function smartDialog(op,key){
 const [target,mark]=key.split('/'),p=org.projects.find(x=>x.id===target),t=org.tasks.find(x=>x.id===target)
 let html='',title='',action=op
 if(op==='mark'){action='milestone';title='Xác nhận thay đổi mốc';html=esc(p.marks.find(m=>m.id===mark).title)}
 if(op==='milestone'){title='Thêm mốc triển khai';html=input('title','Tên mốc','text','','maxlength=100')+input('due','Ngày dự kiến','date',p.due,'min="'+p.start+'" max="'+p.due+'"')}
 if(op==='planTask'){title='Kế hoạch thực hiện';html=input('start','Ngày bắt đầu','date',t.start||t.due,'max="'+t.due+'"')+input('estimate_minutes','Phút công trực tiếp dự kiến','number',t.estimate_minutes||Math.ceil((t.hours||1)*60),'min=1 max=120000')+smPick('after','Chờ nghiệm thu việc',[['','Không phụ thuộc'],...org.tasks.filter(x=>t.project&&x.project===t.project&&x.id!==t.id&&x.state!==5&&x.due<=t.due).map(x=>[x.id,'#'+x.num+' '+x.title+' · '+localDay(x.due)])],t.after)+'<small>Mỗi việc chọn một việc trước trong cùng dự án. Ngày bắt đầu phải từ hạn việc trước trở đi.</small>'}
 if(op==='linkGoal'){title='Liên kết OKR';html=smPick('goal','Mục tiêu',[['','Gỡ liên kết'],...org.okrs.filter(k=>!k.closed).map(k=>[k.id,k.title])],(p||t).goal)}
 if(op==='capacity'){title='Giờ khả dụng · '+staffName(target);html=input('hours','Số giờ mỗi 7 ngày','number',staff(target).capacity||40,'min=1 max=80')}
 if(op==='sendReport'||op==='reviewReport'){title=op==='sendReport'?'Trình báo cáo theo tuyến quản lý':'Phản hồi báo cáo';html=(op==='reviewReport'?smPick('decision','Quyết định',[['approve','Duyệt'],['return','Trả lại để giải trình']]):'<p>Chia sẻ số liệu đã chốt và giải trình với các cấp quản lý trực tiếp.</p>')+'<label>Ý kiến<textarea name="note" required maxlength="500"></textarea></label>'}
 if(title)modal(esc(title),html,async data=>workApi(action,{target,mark,...data}))
}
const mixKey=()=>JSON.stringify(['mix72',planKey(),preview?staffId:'real'])
const mixRead=()=>LocalState.parse(localStorage.getItem(mixKey()),[],Array.isArray)
const mixOn=()=>localStorage.getItem(mixKey()+'on')==='1'
function mixPanel(){
 if(!guideUser())return ''
 return '<section class="card"><div class="line"><h2>Lịch phối hợp</h2>'+smBtn(mixOn()?'Ẩn việc công ty':'Hiện việc công ty', 'mixToggle')+'</div><div id="mixBody"></div></section>'
}
async function mixProtected(){
 const skipped=new Set()
 if(!file)return skipped
 const w=week,lo=Math.max(w,46388),hi=Math.min(w+6,47118)
 const rows=lo<=hi?await read('Sức khỏe và nghỉ ngơi','B'+(lo-46388+6)+':F'+(hi-46388+6)):[]
 const config=await read(cfg,'C7:C7'),cells=await read('Lịch 7 ngày','D24:D359')
 if(+config[0][0]!==w||cells.length!==336||cells.some((r,i)=>r[0]!==guideSlots?.[i]))throw Error('Cần tải lại lịch tuần.')
 for(let d=w;d<w+7;d++){
  const row=rows[d-lo]
  if(!row||+row[0]!==d||!['','Bình thường'].includes(row[4]))skipped.add(d)
 }
 return skipped
}
function mixBuild(items,skipped=new Set()){
 const prefs=guidePrefs(),rest=lifePrefs().rest,entries=planEntries(),n=planNow()
 const available=(d,s)=>!skipped.has(d)&&!rest[d]&&[s,s+29].every(v=>inShift(prefs,d-week,planTime(v),guideSlots)&&inShift({...prefs,mode:'calendar'},d-week,planTime(v),guideSlots)&&!(prefs.pause<prefs.resume&&planTime(v)>=prefs.pause&&planTime(v)<prefs.resume))
 const busy=(d,s)=>entries.some(x=>x.day===d&&Math.abs(x.start-s)<30)
 const pinned=[],conflicts=[],used=new Set(),result=[],queue=[]
 const span=t=>t.splittable===false?Math.max(30,Math.ceil(t.minutes/30)*30):30
 const fits=(item,d,s)=>{
  const special=item.calendar?.find(x=>x.day===fmt(d)),shift=special?.shift||item.shift
  const length=span(item),reserved=[...pinned,...result].filter(x=>x.day===d)
  if(shift.off||special?.events.some(([a,b])=>s<b&&s+length>a)||d-week>=5||s+length>1260||item.start&&item.start>fmt(d)||reserved.reduce((v,x)=>v+span(x.item),0)+length>shift.cap-(shift.reserve??Math.min(30,Math.floor(shift.cap/5))))return false
  for(let z=s;z<s+length;z+=30)if(!Coord.on(shift,z)||!Coord.on(shift,z+29)||!available(d,z)||busy(d,z)||reserved.some(x=>x.start<=z&&x.start+span(x.item)>z))return false
  return true
 }
 for(const x of mixRead().filter(x=>x&&Number.isInteger(x.day)&&x.day>=week&&x.day<week+7&&Number.isInteger(x.start)&&x.start>=420&&x.start<1260&&x.start%30===0)){
  const item=items.find(t=>t.id===x.id&&t.org===x.org)
  if(!item)continue
  const row={...x,item}
  if(!fits(item,x.day,x.start)||x.length&&x.length!==span(item)){conflicts.push(row);continue}
  pinned.push(row);used.add(item.id)
 }
 for(const item of items.filter(t=>!used.has(t.id)).sort(Coord.compare)){
  let placed=false
  for(let d=Math.max(week,n.nowDay);d<week+5&&!placed;d++)for(let s=420;s<1260;s+=30){
   if(d===n.nowDay&&s<n.nowMinute||!fits(item,d,s))continue
   result.push({item,day:d,start:s,length:span(item)});placed=true;break
  }
  if(!placed)queue.push(item)
 }
 return {pinned,conflicts,result,queue}
}
async function mixRefresh(){
 const el=$('#mixBody'),key=mixKey(),w=week
 if(!el||!mixOn()||![0,1].includes(tab)||!guideUser())return
 el.innerHTML='Đang đối chiếu lịch…'
 try{
 const items=preview?W.agenda(sandboxOrg,staffId).sort(W.rank(businessDay())):(await lifeRequest('agenda')).items
 if(key!==mixKey()||w!==week||!el.isConnected||!mixOn())return
 const m=mixBuild(items,await mixProtected())
 if(key!==mixKey()||w!==week||!el.isConnected||!mixOn())return
 for(const node of document.querySelectorAll?.('[data-mixday]')||[]){
  node.innerHTML=m.pinned.filter(x=>x.day===Number(node.dataset.mixday)).sort((a,b)=>a.start-b.start).map(x=>'<small class="mixInline">'+planTime(x.start)+' · '+esc(x.item.title)+'</small>').join('')
 }
 el._items=items;el._mix=m
 const row=(x,label,op)=>'<div class="row"><span><b>'+date(x.day)+' · '+planTime(x.start)+' – '+planTime(x.start+(x.length||30))+'</b><br>'+esc(x.item.title)+'<br><small>'+esc(x.item.name)+' · Hạn '+localDay(x.item.due)+(fmt(x.day)>x.item.due?' · Sau hạn':'')+' · '+label+'</small></span><div>'+smBtn('Mở việc','mixOpen',x.item.id)+smBtn(op==='mixPin'?'Xác nhận':'Bỏ phiên',op,x.item.id)+'</div></div>'
 const plans=planEntries().filter(e=>e.day>=week&&e.day<week+7)
 el.innerHTML='<p>Gợi ý phiên đầu trong tuần, giữ nguyên khối với việc không thể chia. Giữ nguyên giờ học, nghỉ, ngày nghỉ đã chọn và phiên cá nhân. Xác nhận chỉ lưu trên thiết bị này.</p>'+smBtn('Cài đặt ca','mixSettings')+smBtn('Cập nhật','mixReload')+m.conflicts.map(x=>row(x,'Trùng lịch hoặc đổi ca','mixDrop')).join('')+
 [...m.pinned.map(x=>({...x,kept:true})),...m.result,...plans.map(x=>({...x,personal:true}))].sort((a,b)=>a.day-b.day||a.start-b.start).map(x=>x.personal?'<p class="smNote">'+date(x.day)+' · '+planTime(x.start)+' · Cá nhân · '+esc(x.title)+'</p>':row(x,x.kept?'Đã giữ giờ':'Gợi ý',x.kept?'mixDrop':'mixPin')).join('')+(m.queue.length?'<p class="late">Chưa có giờ phù hợp trong tuần</p>'+m.queue.map(t=>smBtn(t.title,'mixOpen',t.id)).join(''):'')+(!items.length?'<p>Không có việc công ty cần xử lý.</p>':'')
 }catch{if(el.isConnected)el.innerHTML=smBtn('Chưa tải được lịch · Thử lại','mixReload')}
}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-smart]');if(!el||busy||workPending)return
 const op=el.dataset.smart,key=el.dataset.key
 if(!op.startsWith('mix')){if(tab===7&&org)smartDialog(op,key);return}
 if(op==='mixSettings')return guideSettings()
 run(async()=>{
  if(op==='mixToggle'){localStorage.setItem(mixKey()+'on',mixOn()?'0':'1');return render()}
  if(op==='mixReload')return reload()
  const box=$('#mixBody'),item=box._items.find(t=>t.id===key)
  if(!item)return
  if(op==='mixOpen'){await workApi('read',{org:item.org});workReset();selectedWork=key;tab=7;return render()}
  const saved=mixRead().filter(x=>!(x.id===key&&x.day>=week&&x.day<week+7))
  if(op==='mixPin'){
   const before=box._mix.result.find(x=>x.item.id===key),scope=mixKey()
   const fresh=preview?W.agenda(sandboxOrg,staffId).sort(W.rank(businessDay())):(await lifeRequest('agenda')).items
   const next=mixBuild(fresh,await mixProtected()).result.find(x=>x.item.id===key)
   if(!before||scope!==mixKey()||next?.day!==before.day||next.start!==before.start||next.length!==before.length)throw Error('Lịch đã thay đổi. Hãy cập nhật trước khi xác nhận.')
   saved.push({id:key,org:item.org,day:before.day,start:before.start,length:before.length})
  }
  localStorage.setItem(mixKey(),JSON.stringify(saved));await mixRefresh()
 })
})
