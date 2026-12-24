const Workday=(()=>{
 const C=typeof module!=='undefined'?require('./coord-core.js'):Coord
 const check=(v,msg='Bạn không có quyền hoặc dữ liệu đã thay đổi.')=>{if(!v)throw Error(msg)}
 const iso=ms=>new Date(ms).toISOString().slice(0,10)
 const valid=d=>typeof d==='string'&&/^20\d\d-\d\d-\d\d$/.test(d)&&isFinite(Date.parse(d))&&iso(Date.parse(d))===d
 const plus=(day,n)=>iso(Date.parse(day)+86400000*n)
 const str=(x,n=500)=>{check(typeof x==='string'&&x.trim()&&x.length<=n,'Kiểm tra nội dung nhập.');return x.trim()}
 const hm=x=>{check(typeof x==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(x),'Giờ không hợp lệ.');return +x.slice(0,2)*60 + +x.slice(3)}
 const at=(day,n)=>Date.parse(day)-25200000+n*60000
 const record=(o,id,day)=>(o.days||[]).find(r=>r.by===id&&r.day===day)||{day,by:id,events:[],sessions:[],signals:[]}
 function shift(o,m,day){
  const special=record(o,m.id,day).shift
  if(special)return special
  const p=C.policy(m)
  return {...p,off:[0,6].includes(new Date(day).getUTCDay()),reserve:Math.min(30,Math.floor(p.cap/5))}
 }
 function context(o,m,now){
  const c=C.clock(now),prev=plus(c.day,-1),y=shift(o,m,prev)
  const prior=!y.off&&y.end>1440&&c.minute+1440<y.end+30
  const day=prior?prev:c.day,p=shift(o,m,day),minute=c.minute+(prior?1440:0)
  const phase=p.off?'off':minute<p.start-30?'personal':minute<p.start?'prep':minute>=p.end?'personal':minute>=p.pause&&minute<p.resume?'lunch':minute>=p.end-30?'close':minute>=p.pause-15&&minute<p.pause?'morning':'work'
  return {day,p,minute,phase,r:record(o,m.id,day)}
 }
 const overlap=(a,b,c,d)=>a<d&&b>c
 const elapsed=(s,now)=>Math.max(0,Math.floor((Math.min(s.stop||now,s.limit,now)-s.at)/60000))
 const running=(r,now)=>r.sessions.find(x=>!x.stop&&x.limit>now)
 const score=(t,d,minute,current,goals=[])=>{
  const delta=(Date.parse(t.due)-Date.parse(d))/60000+(t.byTime?hm(t.byTime):1440)-minute
  return 25*(t.importance||0)/2+25*(t.hard||delta<=120?1:delta<=720?.8:delta<=1440?.5:.2)+20*Number(!!t.blocker)+15*t.priority/2+10*Number(!!current&&(t.id===current.id||!!t.project&&t.project===current.project))+5*Number(goals.includes(t.id))
 }
 function plan(o,m,now,goals=[],first=''){
  const ctx=context(o,m,now),{p,r,day,minute}=ctx,active=running(r,now)
  const mine=o.tasks.filter(t=>t.to===m.id),current=mine.find(t=>t.id===active?.task)
  const reviewed=o.tasks.filter(t=>t.from===m.id&&t.state===2)
  const due=mine.filter(t=>[0,1,3].includes(t.state)&&(!t.start||t.start<=day))
  const blocked=t=>t.blocked||t.after&&o.tasks.find(x=>x.id===t.after)?.state!==4||o.tasks.some(x=>x.parent===t.id&&x.state<4)
  const closed=mine.filter(t=>t.state===4&&t.completed>=at(day,p.start)&&t.completed<at(day,p.end))
  const fixed=r.events.filter(e=>!e.canceled)
  const occupied=n=>!C.on(p,n)||fixed.some(e=>e.start<=n&&n<e.end)
  const slots=[]
  let total=0,consumed=0
  if(!p.off)for(let i=p.start;i<p.end;i++){
   if(!C.on(p,i))continue
   total++
   if(occupied(i)||i<minute){consumed++;continue}
   slots.push(i)
  }
  const capacity=Math.max(0,Math.min(slots.length,Math.min(total,p.cap)-consumed-(first?0:p.reserve||0)))
  slots.length=capacity
  const queue=[...due,...reviewed].map(t=>{
   const spent=r.sessions.filter(s=>s.task===t.id).reduce((a,s)=>a+elapsed(s,now),0)
   const mins=t.state===2?15:Math.max(1,Math.min(Math.ceil(C.duration(t)*(100-t.percent)/100),C.duration(t)-spent))
   const item={...t,mins,spent,blocked:!!blocked(t),blocker:t.blocker||t.state===2||o.tasks.some(x=>x.after===t.id&&x.state<4)}
   return {...item,score:score(item,day,minute,current,goals)}
  })
  const selected=first||current?.id
  queue.sort((a,b)=>Number(b.id===selected)-Number(a.id===selected)||Number(b.due<=day)-Number(a.due<=day)||b.score-a.score||a.due.localeCompare(b.due)||a.num-b.num)
  const need=queue.filter(t=>t.due<=day||t.id===current?.id).reduce((a,t)=>a+t.mins,0)
  const free=capacity-need
  for(const t of queue){
   const deadline=(Date.parse(t.due)-Date.parse(day))/60000+(t.byTime?hm(t.byTime):1440)
   t.segments=[];t.remaining=t.mins
   if(t.blocked)continue
   let index=0
   while(index<slots.length&&t.remaining){
    let end=index+1
    while(end<slots.length&&slots[end]===slots[end-1]+1)end++
    if((t.splittable===false||t.safety)&&end-index<t.remaining){index=end;continue}
    const count=Math.min(end-index,t.remaining),start=slots[index]
    slots.splice(index,count);t.remaining-=count;t.segments.push({start,end:start+count})
   }
   t.finish=t.segments.at(-1)?.end
   t.late=!!(t.finish>deadline||t.remaining&&t.due<=day)
  }
  const busy=fixed.find(x=>x.start<=minute&&x.end>minute)
  const primary=queue.find(t=>t.id===current?.id)||queue.find(t=>t.segments[0]?.start===Math.max(minute,p.start))||queue.find(t=>!t.blocked&&t.segments.length)
  const extras=fixed.filter(e=>e.extra)
  const stats={assigned:mine.filter(t=>t.created>=at(day,p.start)&&t.created<at(day,p.end)).length,closed:closed.length,working:due.filter(t=>t.state===1).length,waiting:mine.filter(t=>t.state===2).length+queue.filter(t=>t.blocked).length,extras:extras.length,extraMinutes:extras.reduce((n,e)=>n+e.end-e.start,0),shortage:Math.max(0,-free),tracked:r.sessions.reduce((s,x)=>s+elapsed(x,now),0)}
  return {...ctx,queue,current,active,primary,busy,capacity,need,free,total,stats,closed,atRisk:queue.filter(t=>t.late||t.blocked&&t.due<=day)}
 }
 const actions=['dayShift','dayEvent','dayCancel','dayStart','dayPause','daySignal','dayResolve','dayReport','dayAck','daySkill']
 function visible(o,m,above){
  return (o.days||[]).filter(r=>r.by===m.id||above(o,m.id,r.by)).map(r=>({...r,report:r.by===m.id||r.report?.to===m.id?r.report:undefined}))
 }
 function apply(o,m,b,now,uid,above){
  check(m.role<5)
  const admin=['dayShift','daySkill','dayResolve','dayAck'].includes(b.action)
  const member=admin?o.members.find(x=>x.active&&x.id===b.to&&x.role<5):m
  check(member&&(!admin||m.role<4&&(above(o,m.id,member.id)||member.id===m.id)))
  const ctx=context(o,member,now),date=admin&&b.day?b.day:ctx.day
  check(valid(date))
  const r=record(o,member.id,date),p=shift(o,member,date),t=o.tasks.find(x=>x.id===b.target),active=running(r,now)
  const close=()=>{if(active)active.stop=now}
  const log=label=>{t.history.push({by:m.id,at:now,label,note:''});t.updated=now}
  if(b.action==='daySkill'){
   member.skills=str(b.skills,150)
  }else if(b.action==='dayShift'){
   check(date>=C.clock(now).day&&!r.sessions.length&&!r.report&&!r.events.some(e=>!e.canceled),'Không thể đổi ca có dữ liệu hoặc đã qua.')
   if(b.off==='yes')r.shift={...C.policy(member),off:true,reserve:0}
   else{
    const start=hm(b.start),roll=n=>n<start?n+1440:n,end=roll(hm(b.end)),pause=roll(hm(b.pause)),resume=roll(hm(b.resume))
    check(end-start>=60&&end-start<=960&&pause<=resume&&resume<=end,'Kiểm tra ca và giờ nghỉ.')
    const cap=C.integer(b.cap,30,end-start-resume+pause),reserve=C.integer(b.reserve,0,cap-1)
    const y=shift(o,member,plus(date,-1)),z=shift(o,member,plus(date,1))
    check((y.off||y.end<=start+1440)&&(z.off||end<=1440+z.start),'Trùng ca liền kề.')
    r.shift={...C.policy(member),start,end,pause,resume,cap,reserve,off:false}
   }
  }else if(b.action==='dayEvent'){
   check(!p.off&&!r.report)
   let start=hm(b.start);if(start<p.start&&p.end>1440)start+=1440
   const end=start+C.integer(b.minutes,1,960)
   check(start>=p.start&&end<=p.end&&!overlap(start,end,p.pause,p.resume)&&!r.events.some(x=>!x.canceled&&overlap(start,end,x.start,x.end)),'Trùng lịch, giờ nghỉ hoặc ngoài ca.')
   check(!r.sessions.some(x=>overlap(at(date,start),at(date,end),x.at,Math.floor((x.stop||Math.min(now,x.limit))/60000)*60000)),'Trùng phiên đã ghi. Hãy tạm dừng và kiểm tra giờ.')
   const event={id:uid(),start,end,title:str(b.title,100),kind:str(b.kind,40),extra:b.extra==='yes',reason:str(b.reason,240)}
   if(active&&at(date,start)<active.limit){
    const current=o.tasks.find(x=>x.id===active.task)
    check(!current?.safety&&current?.splittable!==false,'Hãy xác nhận tạm dừng trước khi chèn lịch vào phiên liền mạch.')
    active.limit=Math.max(active.at,at(date,start))
   }
   r.events.push(event)
  }else if(b.action==='dayCancel'){
   const e=r.events.find(x=>x.id===b.target&&!x.canceled);check(e&&!r.report);e.canceled=now
   if(active&&active.limit===at(date,e.start))active.limit=at(date,Math.min(ctx.minute<p.pause?p.pause:p.end,...r.events.filter(x=>!x.canceled&&x.start>ctx.minute).map(x=>x.start)))
  }else if(b.action==='dayPause'){check(active);close()}
  else if(b.action==='dayStart'){
   const d=plan(o,m,now,[],b.target),job=d.queue.find(x=>x.id===b.target)
   check(job&&job.to===m.id&&!job.blocked&&!d.busy&&!r.report&&!p.off&&C.on(p,ctx.minute)&&job.segments[0]?.start===ctx.minute,'Chưa thể bắt đầu trong khung giờ này. Kiểm tra giờ nghỉ, phụ thuộc và thời gian còn lại.')
   check(!active||active.task!==t.id)
   check(!active||!d.current?.safety&&d.current?.splittable!==false,'Hãy xác nhận tạm dừng an toàn trước khi chuyển việc.')
   check(!t.safety||b.safe==='yes','Xác nhận đủ điều kiện theo quy trình trước khi bắt đầu.')
   close();t.state=1;log('Bắt đầu / tiếp tục')
   const end=Math.min(ctx.minute<p.pause?p.pause:p.end,...r.events.filter(e=>!e.canceled&&e.start>ctx.minute).map(e=>e.start))
   r.sessions.push({task:t.id,at:now,limit:at(date,end)})
  }else if(b.action==='daySignal'){
   check(t&&t.to===m.id&&t.state<4&&['Khó khăn','Cần hỗ trợ','Xung đột','Bàn giao'].includes(b.kind))
   const note=str(b.note);r.signals.push({id:uid(),task:t.id,kind:b.kind,note,at:now});log(b.kind+' · '+note)
  }else if(b.action==='dayResolve'){
   const s=r.signals.find(x=>x.id===b.target&&!x.reply);check(s&&member.id!==m.id);s.reply=str(b.note);s.responder=m.id
  }else if(b.action==='dayReport'){
   check(!r.report&&!active&&!p.off&&m.boss&&ctx.minute>=p.end-30,'Chỉ trình cuối ca, sau khi tạm dừng phiên đang chạy.')
   r.report={at:now,to:m.boss,stats:plan(o,m,now).stats,note:str(b.note,1800)}
  }else if(b.action==='dayAck'){
   check(r.report?.to===m.id&&!r.report.ack);r.report.ack=now
  }
  if(b.action!=='daySkill'&&!(o.days||[]).includes(r)){o.days??=[];o.days.push(r)}
  o.version++;return o
 }
 function finish(o,id,now){
  for(const r of o.days||[])for(const s of r.sessions)if(s.task===id&&!s.stop)s.stop=Math.min(now,s.limit)
 }
 return {actions,visible,apply,plan,context,shift,elapsed,finish,score,hm,at,plus}
})()
if(typeof module!=='undefined')module.exports=Workday
