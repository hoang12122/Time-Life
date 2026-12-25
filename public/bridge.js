/* Private UI overlay. Never writes personal events to company storage. */
let bridgeSeq=0
const bridgeButton=(title,action,cl='')=>'<button type="button" class="'+cl+'" data-bridge="'+action+'">'+esc(title)+'</button>'
const bridgeKey=()=>JSON.stringify(['bridge75',planKey(),guideUser()||'guest',businessDay()])
const bridgeDay=(d)=>Bridge.absolute(d,0)
const bridgeClock=t=>planTime((t%1440+1440)%1440)
const bridgeRange=(x,d)=>bridgeClock(Math.max(x.start,bridgeDay(d)))+'–'+(x.end>=bridgeDay(d+1)?'24:00':bridgeClock(x.end))
const bridgeRead=async()=>{const id=guideUser();return id?(preview?[W.scope(sandboxOrg,id)]:(await lifeRequest('workdayRead')).views):[]}
function bridgePersonal(first,last){
 const rows=[],entries=planEntries()
 if(!file){for(let d=first;d<=last;d++){rows.push(...academicDay(d,Coordinator.personal(d,v8Schedule(),demo.subjects,demo.off,!!demo.off[d]&&entries.some(e=>e.day===d&&e.state==='planned'&&e.start>=1140&&e.start<1290))));for(const e of entries.filter(e=>e.day===d&&e.state==='planned'))rows.push({start:Bridge.absolute(d,e.start),end:Bridge.absolute(d,e.start+30),title:e.title,kind:'focus',id:e.id})}return rows}
 for(let d=first-1;d<=last;d++){
  let list=blocks[d-week]
  if(!list&&!file)list=((d-mon(d))<5?wd:we).map(([r,end,time,c,title])=>({label:time+'\n'+(c===3?(demo.off[d]?'Nghỉ ngơi / giải trí':demo.subjects[d-mon(d)]||title):title),color:colors[c===3&&demo.off[d]?6:c]}))
  rows.push(...Bridge.personal(list,d,entries))
 }
 return rows.filter(x=>Bridge.clip(x,bridgeDay(first),bridgeDay(last+1)))
}
async function bridgeSlots(slots){
 if(!guideUser()||!slots.length)return slots
 const id=guideUser(),key=planKey(),views=await bridgeRead()
 if(key!==planKey()||id!==guideUser())throw Error('Tài khoản đã thay đổi.')
 return Bridge.freeSlots(slots,Bridge.work(views,id,Math.min(...slots.map(s=>s.day)),Math.max(...slots.map(s=>s.day))))
}
function bridgeRender(views,known=true){
 if(tab===0)v8Timeline(views,known)
 const el=$('#bridgePanel')
 if(!el||![0,1].includes(tab))return
 const first=tab===1?week:day,last=tab===1?week+6:day,id=guideUser(),work=Bridge.work(views,id,first,last),personal=bridgePersonal(first,last)
 const conflict=Bridge.conflicts(personal,work),now=Coord.clock(Date.now()),t=Bridge.absolute(num(now.day),now.minute)
 const status=!known?'Chưa xác minh được ca công ty. Không tự coi thời gian này là trống.':views.length?'Ca doanh nghiệp đã đối chiếu · Chỉ bạn thấy lịch riêng.':id?'Chưa tham gia doanh nghiệp · Chỉ dùng lịch cá nhân.':'Lịch cá nhân · Chưa kết nối doanh nghiệp.'
 const cross=work.some((x,i)=>work.slice(i+1).some(y=>x.org!==y.org&&Bridge.clip(x,y.start,y.end)))
 const warning=(cross?'<div class="bridgeWarn"><b>Hai ca doanh nghiệp trùng thời gian.</b><p>Hãy trao đổi với người giao việc; hệ thống không tự chọn thay bạn hoặc kéo dài ngày làm.</p></div>':'')+(conflict.length?'<div class="bridgeWarn"><b>'+conflict.length+' khung cá nhân trùng giờ công việc</b>'+conflict.map(p=>'<p>'+esc(p.title)+' · '+date(Math.floor(p.start/1440))+' '+bridgeClock(p.start)+'–'+bridgeClock(p.end)+'</p>').join('')+'<small>Không tự dời lịch riêng, không tự đồng ý OT. Có thể sửa lịch, xếp lại phiên học hoặc báo quản lý về xung đột mà không tiết lộ nội dung riêng.</small><div class="line">'+btn('Đổi lịch riêng','change')+btn('Xếp lại phiên học','t9')+dayBtn('Trao đổi công việc','manual')+'</div></div>':'')
 const card=(d)=>{const w=work.filter(x=>Bridge.clip(x,bridgeDay(d),bridgeDay(d+1))),p=personal.filter(x=>Bridge.clip(x,bridgeDay(d),bridgeDay(d+1)))
  return '<div class="bridgeDay"><b>'+days[d-mon(d)]+' · '+date(d)+'</b>'+([...p,...w].sort((a,b)=>Math.max(a.start,bridgeDay(d))-Math.max(b.start,bridgeDay(d))||Number(!!b.org)-Number(!!a.org)).map(x=>'<div class="bridgeRow '+(x.org?'company':'')+(conflict.includes(x)?' clash':'')+'"><time>'+bridgeRange(x,d)+'</time><span>'+esc(x.kind==='basework'&&views.length?'Khung đi làm / di chuyển trong lịch cơ sở':x.title)+(x.org?' · '+esc(x.name):'')+(conflict.includes(x)?' · Trùng ca':'')+'</span></div>').join('')||'<small>Chưa có dữ liệu lịch.</small>')+'</div>'}
 let top=''
 if(tab===0&&day===today){
  const {active,company,own}=Bridge.current(personal,work,t),future=work.filter(w=>w.start>t),nextShift=future.find(w=>w.kind==='work'),inWork=company.some(w=>w.kind!=='break'),inBreak=company.length&&!inWork
  const prior=work.filter(w=>w.end<=t&&w.kind==='work'),ended=prior.length&&!nextShift,closed=!!localStorage.getItem(bridgeKey())
  const activeShiftEnd=Math.max(t,...company.flatMap(c=>work.filter(w=>w.org===c.org&&w.day===c.day).map(w=>w.end)))
  const next=personal.filter(x=>x.kind!=='basework'&&x.end>t&&x.start>=activeShiftEnd).sort((a,b)=>a.start-b.start)[0]
  const buffer=company.length&&personal.find(x=>x.kind==='basework'&&x.start<=activeShiftEnd&&x.end>activeShiftEnd)?bridgeClock(activeShiftEnd)+' · Di chuyển / hồi phục theo lịch cơ sở':''
  const nextLabel=[buffer,next?bridgeClock(next.start)+' · '+next.title:''].filter(Boolean).join(' → ')||'Chưa có'
  const prep=nextShift&&nextShift.start-t<=90&&!company.length
  const title=inWork?'Đang trong giờ công việc':inBreak?'Đến giờ nghỉ giữa ca':prep?'Chuẩn bị vào ca':ended&&!closed?'Kết thúc ca · Trở về cuộc sống':ended?'Đã khép lại công việc':'Thời gian của bạn'
  const main=active?(active.kind==='basework'&&views.length?(prep?'Chuẩn bị / di chuyển đến nơi làm việc':ended?'Di chuyển / hồi phục theo lịch cá nhân':'Khung đi làm theo lịch cơ sở'):active.title):'Chưa có hoạt động theo lịch'
  const ongoingPrivate=own.filter(x=>x.kind!=='basework'&&conflict.includes(x))
  const pending=views.reduce((n,o)=>n+o.tasks.filter(x=>x.to===id&&[0,1,3].includes(x.state)&&x.due<=now.day).length,0)
  top='<div class="bridgeNow"><div><small>'+esc(title)+'</small><h2>'+esc(main)+'</h2>'+(active?'<span>'+bridgeRange(active,day)+(active.org?' · '+esc(active.name):'')+'</span>':'')+(ongoingPrivate.length?'<p class="late">Lịch riêng đang trùng ca: '+ongoingPrivate.map(x=>esc(x.title)).join(', ')+'</p>':'')+'</div><div class="bridgeNext"><small>'+ (inWork?'Sau giờ công việc':inBreak?'Quay lại ca':prep?'Ca sắp tới':'Hoạt động cá nhân tiếp theo')+'</small><b>'+esc((inBreak||prep)&&nextShift?bridgeClock(nextShift.start)+' · '+nextShift.name:nextLabel).replace(/&#10;/g,' ')+'</b></div></div>'
  if(ended&&!company.length&&!closed)top+='<div class="bridgeHandoff"><b>'+ (pending?pending+' việc đến hạn chưa khép lại':'Bạn có thể kết thúc ngày làm việc')+'</b><p>Giữ nguyên nhiệm vụ công ty; nếu cần, xem lại và gửi báo cáo. Dành buổi tối cho lịch của bạn.</p><div class="line">'+bridgeButton('Khép lại công việc','close','primary')+dayBtn('Xem tổng kết / bàn giao','manual')+'</div></div>'
  if(ended&&closed)top+='<p class="bridgeNote">Đã chọn trở về lịch cá nhân. Công việc chưa xong vẫn nằm trong danh sách; không tự chuyển ngày, không tự gửi báo cáo. '+bridgeButton('Mở lại đề xuất cuối ca','undo')+'</p>'
  if(!company.length&&!prep)top+='<div class="line">'+btn('Kế hoạch cá nhân','t9')+btn('Thói quen','t2')+'</div>'
  if(inWork||inBreak)top+='<p class="bridgeNote">'+(inBreak?'Ưu tiên ăn uống và nghỉ ngơi.':'Chỉ hiển thị việc trong ca; lịch cá nhân vẫn được giữ nguyên.')+'</p>'
 }
 const html='<section class="card bridgeCard"><div class="line"><h2>'+(tab===1?'Đối chiếu cá nhân – doanh nghiệp':'Nhịp hôm nay')+'</h2>'+bridgeButton('Cập nhật','refresh')+'</div><p class="muted">'+esc(status)+'</p>'+top+warning+'<details><summary>'+(tab===1?'Xem giao thoa lịch cả tuần':'Xem dòng thời gian kết hợp')+'</summary>'+Array.from({length:last-first+1},(_,i)=>card(first+i)).join('')+'</details></section>'
 if(el.innerHTML!==html){const open=el.querySelector('details')?.open;el.innerHTML=html;if(open&&el.querySelector('details'))el.querySelector('details').open=true}
}
async function bridgeWeek(){
 const seq=++bridgeSeq,el=$('#bridgePanel'),id=guideUser(),w=week
 if(tab!==1||!el)return
 bridgeRender([],!id)
 try{const views=await bridgeRead();if(seq===bridgeSeq&&el.isConnected&&tab===1&&w===week&&id===guideUser())bridgeRender(views)}
 catch{if(seq===bridgeSeq&&el.isConnected&&tab===1&&w===week&&id===guideUser())bridgeRender([],false)}
}
document.addEventListener('click',e=>{
 const op=e.target.closest('[data-bridge]')?.dataset.bridge
 if(!op||busy||![0,1].includes(tab))return
 if(op==='close'&&tab===0&&day===today){localStorage.setItem(bridgeKey(),'1');localStorage.setItem(quietKey(),'1')}
 if(op==='undo'){localStorage.removeItem(bridgeKey());localStorage.removeItem(quietKey())}
 if(tab===1)bridgeWeek();else refreshWorkday()
})
