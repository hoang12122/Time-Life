const otButton=(label,op,id='',cl='')=>'<button type="button" class="'+cl+'" data-ot="'+op+'" data-key="'+esc(id)+'">'+esc(label)+'</button>'
const quietKey=()=>lifeKey('skipOT-'+guideUser()+'-'+businessDay())
async function otPrompt(){
 const el=$('#otPrompt'),id=guideUser(),n=Coord.clock(Date.now())
 if(!el||!id||tab!==0||day!==today||lifePrefs().quiet||lifePrefs().rest[day]||n.weekday>=5||localStorage.getItem(quietKey())||document.hidden){if(el)el.innerHTML='';return}
 try{
 const items=preview?W.agenda(sandboxOrg,id):(await lifeRequest('agenda')).items
 if(!el.isConnected||id!==guideUser()||localStorage.getItem(quietKey()))return
 const t=items.find(x=>x.state!==2&&x.shift?.max&&n.minute>=x.shift.end&&n.minute<x.shift.end+60&&(!x.start||x.start<=n.day)&&!x.otToday)
 el.innerHTML=t?'<section class="card"><h2>Đã hết ca</h2><p>Bạn có thể dừng tại đây. Việc còn lại vẫn được giữ nguyên.</p><div class="line">'+otButton('Nghỉ hôm nay','skip','','primary')+otButton('Xem phương án làm thêm','open',t.org)+'</div></section>':''
 }catch{el.innerHTML=''}
}
const otState={proposed:'Đề xuất',pending_approval:'Chờ duyệt',approved:'Đã duyệt',rejected:'Từ chối',rebalanced:'Đang thực hiện',withdrawn:'Đã rút',finished:'Đã kết thúc'}
function shiftView(){
 const me=currentMember(),p=Coord.policy(me),n=Coord.clock(Date.now()),mine=org.overtime.filter(x=>x.by===staffId),recent=mine.filter(x=>x.day>=Smart.add(n.day,-6)&&['finished','rebalanced'].includes(x.state))
 const checkDay=Workday.plan(org,me,Date.now())
 const ready=!checkDay.r.shift&&checkDay.atRisk.length&&n.minute>=p.end&&n.minute<p.end+60&&n.weekday<5&&p.max&&me.boss&&!mine.some(x=>x.day===n.day)
 const plan=Coord.allocate(org,staffId,n.day,0)
 const advice='<p>Trao đổi với quản lý để dời hạn, giảm phạm vi hoặc chuyển một phần việc cho người phù hợp.</p>'
 const task=id=>org.tasks.find(t=>t.id===id)
 const deficit=list=>list.length?'<details open><summary>Phần việc còn lại · '+list.reduce((s,x)=>s+x.minutes,0)+' phút</summary>'+list.map(x=>'<div>'+wb(task(x.id)?.title||'Công việc','detail',x.id)+' · '+x.minutes+' phút'+(x.blocked?' · Đang chờ nghiệm thu':'')+' · Chuỗi phụ thuộc '+x.chain+' phút</div>').join('')+advice+'</details>':''
 return '<section class="card"><h2>Ca của tôi · Thứ Hai – Thứ Sáu</h2><p>'+planTime(p.start)+' – '+planTime(p.end)+' · Nghỉ '+planTime(p.pause)+' – '+planTime(p.resume)+' · Tối đa '+p.cap+' phút công việc/ngày · Giờ Việt Nam</p><p>Quản lý trực tiếp · '+esc(me.boss?staffName(me.boss):'Không có')+' · OT tối đa '+p.max+' phút, cần duyệt khi vượt '+p.threshold+' phút.</p><small>Hệ số ước tính việc mới của bạn · '+Coord.factor(org,staffId).toFixed(2)+'× theo tối đa 10 việc đã duyệt có số phút thực tế, từ 3 mẫu. Ưu tiên việc đang chặn người khác, hạn cứng và hạn gần. Ghi nhận thời gian độc lập với nghiệm thu. Chế độ lương và nghỉ bù chỉ là đề nghị.</small>'+(recent.length>=2?'<p class="late">Bạn đã có '+recent.length+' ngày làm thêm trong 7 ngày. Hãy cân nhắc nghỉ và trao đổi về khối lượng công việc.</p>':'')+deficit(plan.left)+(ready&&plan.rows.length+plan.left.length?'<div class="line">'+otButton('Nghỉ hôm nay','skip','','primary')+otButton('Đề xuất OT','offerOT')+'</div>':'<p>Đề xuất tự nguyện trong 60 phút sau ca khi còn việc và có cấp duyệt.</p>')+'</section>'+
 (me.role<4?'<section class="card"><h2>Ca làm của cấp dưới</h2>'+branch().map(x=>'<div class="row">'+esc(x.name)+' · '+planTime(Coord.policy(x).start)+' – '+planTime(Coord.policy(x).end)+otButton('Cài đặt ca','setShift',x.id)+'</div>').join('')+'</section>':'')+
 '<section class="card"><h2>Nhật ký làm thêm</h2>'+ (org.overtime.slice().reverse().map(r=>{
 const own=r.by===staffId,button=(s,a)=>otButton(s,a,r.id),expired=r.day!==n.day||n.minute+r.minutes>1320
 return '<article class="projectCard"><h3>'+esc(staffName(r.by))+' · '+localDay(r.day)+' · '+otState[r.state]+'</h3><p>'+r.minutes+' phút đề nghị · '+({effort:'Ghi giờ',pay:'Đề nghị tính lương',timeoff:'Đề nghị nghỉ bù'})[r.kind]+(r.actual!=null?' · Thực tế '+r.actual+' phút':'')+'</p>'+r.plan.rows.map(x=>'<p>'+esc(task(x.id)?.title)+' · '+x.minutes+' phút</p>').join('')+deficit(r.plan.left)+'<div class="line">'+(!own&&r.state==='pending_approval'?(!expired?button('Duyệt','approved'):'')+button('Từ chối','rejected'):'')+(own&&r.state==='approved'&&!expired?button('Tính lại và bắt đầu','rebalanceOT'):'')+(own&&r.state==='rebalanced'?button('Ghi giờ thực tế','finishOT'):'')+(own&&['pending_approval','approved','rebalanced'].includes(r.state)?button('Rút đề xuất','withdrawOT'):'')+'</div><details><summary>Lịch sử</summary>'+r.history.map(h=>'<p>'+stamp(h.at)+' · '+esc(staffName(h.by))+' · '+otState[h.state]+'</p>').join('')+'</details></article>'
 }).join('')||'<p>Chưa có phiên OT.</p>')+'</section>'
}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-ot]');if(!el||busy||workPending)return
 const op=el.dataset.ot,target=el.dataset.key
 if(op==='skip'){localStorage.setItem(quietKey(),'1');if(tab===0)otPrompt();return showToast('Đã tắt lời nhắc OT hôm nay.')}
 if(op==='open')return run(async()=>{await workApi('read',{org:target});workReset();workPage='Ca & OT';tab=7;render()})
 const p=Coord.policy(op==='setShift'?staff(target):currentMember()),r=org.overtime.find(x=>x.id===target)
 let html='',action=op
 if(op==='setShift')html=[['start','Bắt đầu'],['pause','Nghỉ từ'],['resume','Làm lại'],['end','Hết ca']].map(([k,s])=>input(k,s,'time',planTime(p[k]))).join('')+[['cap','Tải tối đa mỗi ngày'],['threshold','OT tự duyệt đến'],['max','OT tối đa']].map(([k,s])=>input(k,s+' (phút)','number',p[k],'min=0')).join('')
 if(op==='offerOT')html=input('minutes','Thời gian tự nguyện (phút)','number',Math.min(30,p.max),'min=1 max='+p.max)+smPick('kind','Cách ghi nhận',[['effort','Chỉ ghi giờ'],['timeoff','Đề nghị nghỉ bù'],['pay','Đề nghị tính lương']])+'<p>Kiểm tra lịch học và nghỉ trước khi gửi. Bạn có thể rút đề nghị.</p>'
 if(['approved','rejected'].includes(op)){action='decideOT';html='<p>'+otState[op]+' · '+esc(staffName(r.by))+' · '+r.minutes+' phút</p>'}
 if(op==='finishOT')html=input('actual','Phút đã thực hiện','number',Math.min(r.minutes,Math.floor((Date.now()-r.start)/60000)),'min=0 max='+r.minutes)
 if(op==='rebalanceOT')html='<p>Xác nhận bạn còn đủ thời gian và muốn bắt đầu ngay. Hệ thống tính lại theo tiến độ mới nhất.</p>'
 if(op==='withdrawOT')html='<p>Xác nhận rút phiên này?</p>'
 const version=org.version,orgId=org.id
 modal(esc(el.textContent),html,async fields=>{
  if(org?.id!==orgId||org.version!==version)throw Error('Tải lại dữ liệu trước khi lưu.')
  if(op==='setShift')for(const k of ['start','pause','resume','end'])fields[k]=fields[k].split(':').reduce((h,m)=>60*h+Number(m),0)
  if(['offerOT','rebalanceOT'].includes(op)){
   const now=planNow(),minutes=+(fields.minutes||r?.minutes)
   if(lifePrefs().rest[now.nowDay]||planEntries().some(x=>x.day===now.nowDay&&x.start<now.nowMinute+minutes&&x.start+30>now.nowMinute))throw Error('Trùng ngày nghỉ hoặc phiên cá nhân.')
   if(!file){
    if(now.nowMinute<1290&&now.nowMinute+minutes>1140&&!demo.off[now.nowDay])throw Error('Trùng giờ học 19:00–21:30.')
    const start=Bridge.absolute(now.nowDay,now.nowMinute),end=start+minutes
    const hits=bridgePersonal(now.nowDay,now.nowDay+1).filter(x=>Bridge.clip(x,start,end))
    if(hits.some(x=>['sleep','school','focus'].includes(x.kind)))throw Error('Trùng lịch ngủ, học hoặc phiên cá nhân. Hãy giữ nguyên cam kết.')
    const impact=hits.map(x=>x.kind==='basework'?'Khung di chuyển / đi làm':x.title)
    if(impact.length&&!confirm('Làm thêm có thể ảnh hưởng: '+[...new Set(impact)].join(', ')+'. Bạn có muốn tiếp tục tự nguyện? Nội dung lịch riêng không được gửi cho công ty.'))throw Error('Đã giữ nguyên lịch cá nhân.')
   }
   if(file){
    const w=Number((await read(cfg,'C7:C7'))[0][0]),i=now.nowDay-w
    if(i<0||i>4)throw Error('Mở đúng tuần hiện tại trong bảng tính để kiểm tra lịch.')
    const rows=await read('Lịch 7 ngày','D24:D359')
    for(let s=Math.floor(now.nowMinute/30);s*30<now.nowMinute+minutes;s++)if(!['Công việc','Trống'].includes(rows[i*48+s-12]?.[0]))throw Error('Trùng lịch cá nhân trong bảng tính.')
   }
  }
  await workApi(action,{...fields,target,decision:op})
 })
})
