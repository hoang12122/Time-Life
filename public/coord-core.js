const Coord=(()=>{
 const need=(v,msg='Không được phép hoặc trạng thái đã thay đổi.')=>{if(!v)throw Error(msg)}
 const integer=(n,min,max)=>{need(typeof n==='number'||typeof n==='string'&&/^\d+$/.test(n));n=Number(n);need(Number.isInteger(n)&&n>=min&&n<=max,'Kiểm tra thời lượng.');return n}
 const policy=m=>m.shift||{start:480,end:1020,pause:720,resume:780,cap:480,threshold:0,max:120}
 const clock=now=>{const d=new Date(now+25200000);return {day:d.toISOString().slice(0,10),minute:d.getUTCHours()*60+d.getUTCMinutes(),weekday:(d.getUTCDay()+6)%7}}
 function factor(o,id){
  const samples=o.tasks.filter(t=>t.to===id&&t.state===4&&t.actualMinutes&&t.estimate_minutes).sort((a,b)=>b.completed-a.completed).slice(0,10)
  return samples.length<3?1:Math.min(2,Math.max(.75,samples.reduce((s,t)=>s+t.actualMinutes/t.estimate_minutes,0)/samples.length))
 }
 const duration=t=>Math.ceil((t.estimate_minutes||t.hours*60||30)*(t.factor||1))
 const remain=t=>t.state>=4?0:Math.ceil(duration(t)*(100-t.percent)/100)
 const on=(p,s)=>s>=p.start&&s<p.end&&(s<p.pause||s>=p.resume)
 function path(o){
  const next=new Map(),memo=new Map()
  for(const t of o.tasks.filter(x=>x.state<4)){
   for(const k of [t.after,...o.tasks.filter(x=>x.parent===t.id&&x.state<4).map(x=>x.id)].filter(Boolean)){
    if(!next.has(k))next.set(k,[])
    next.get(k).push(t)
   }
  }
  function minutes(t){
   if(!memo.has(t.id))memo.set(t.id,remain(t)+Math.max(0,...(next.get(t.id)||[]).map(minutes)))
   return memo.get(t.id)
  }
  return t=>({chain:minutes(t),blocker:next.has(t.id)})
 }
 const compare=(a,b)=>Number(!!b.blocker)-Number(!!a.blocker)||Number(!!b.hard)-Number(!!a.hard)||a.due.localeCompare(b.due)||b.priority-a.priority||b.chain-a.chain
 function allocate(o,id,day,budget){
  const weight=path(o),list=o.tasks.filter(t=>t.to===id&&[0,1,3].includes(t.state)&&(!t.start||t.start<=day)).map(t=>({...t,...weight(t)})).sort(compare)
  const rows=[],left=[];let project=''
  while(list.length){
   const i=project?list.findIndex(t=>t.project===project&&t.blocker===list[0].blocker&&!!t.hard===!!list[0].hard&&t.due===list[0].due):0
   const t=list.splice(Math.max(i,0),1)[0],n=remain(t)
   const blocked=t.after&&o.tasks.find(x=>x.id===t.after)?.state!==4||o.tasks.some(x=>x.parent===t.id&&x.state<4)
   const take=blocked?0:t.splittable===false?(n<=budget?n:0):Math.min(n,budget)
   if(take){project=t.project;let rest=take
    while(rest){const minutes=t.splittable===false?rest:Math.min(30,rest);rows.push({id:t.id,minutes});rest-=minutes}
    budget-=take
   }
   if(n>take)left.push({id:t.id,minutes:n-take,blocked:!!blocked,chain:t.chain})
  }
  return {rows,left,unused:budget}
 }
 const actions=['setShift','offerOT','decideOT','rebalanceOT','finishOT','withdrawOT']
 function visible(o,m){return (o.overtime||[]).filter(r=>r.by===m.id||r.boss===m.id&&o.members.some(x=>x.id===r.by&&x.active&&x.boss===m.id))}
 function apply(o,m,b,now,uid,above){
  const {day,minute,weekday}=clock(now),p=policy(m),id=m.id,all=o.overtime||[],r=visible(o,m).find(x=>x.id===b.target)
  const log=(x,state)=>{x.state=state;x.history.push({state,by:id,at:now})}
  need(m.role<5)
  if(b.action==='setShift'){
   const member=o.members.find(x=>x.active&&x.id===b.target&&x.role<5)
   need(member&&m.role<4&&(above(o,id,member.id)||m.role===0&&member.id===id))
   const start=integer(b.start,360,1200),end=integer(b.end,420,1260),pause=integer(b.pause,start,end),resume=integer(b.resume,pause,end),cap=integer(b.cap,30,end-start-resume+pause),max=integer(b.max,0,Math.min(240,1320-end)),threshold=integer(b.threshold,0,max)
   need(!all.some(x=>x.by===member.id&&x.day===day&&['pending_approval','approved','rebalanced'].includes(x.state)),'Đang có phiên OT hôm nay.')
   member.shift={start,end,pause,resume,cap,max,threshold}
  }else if(b.action==='offerOT'){
   need(m.boss&&weekday<5&&minute>=p.end&&minute<p.end+60,'Chỉ đề xuất trong 60 phút sau ca ngày thường.')
   need(!all.some(x=>x.by===id&&(x.day===day||x.state==='rebalanced')),'Đã có yêu cầu hôm nay.')
   const minutes=integer(b.minutes,1,p.max)
   need(minute+minutes<=1320&&['effort','timeoff','pay'].includes(b.kind),'Kiểm tra giờ kết thúc và cách ghi nhận.')
   const plan=allocate(o,id,day,minutes)
   need(plan.rows.length,'Không có việc phù hợp để làm thêm.')
   const entry={id:uid(),by:id,boss:m.boss,day,minutes,kind:b.kind,history:[],plan}
   log(entry,'proposed');log(entry,minutes>p.threshold?'pending_approval':'approved')
   o.overtime=[...all,entry]
  }else{
   need(r)
   if(b.action==='decideOT'){
    need(r.boss===id&&r.state==='pending_approval'&&['approved','rejected'].includes(b.decision))
    if(b.decision==='approved')need(r.day===day&&minute+r.minutes<=1320,'Đã quá giờ phê duyệt.')
    log(r,b.decision)
   }else{
    need(r.by===id)
    if(b.action==='withdrawOT'){need(['pending_approval','approved','rebalanced'].includes(r.state));log(r,'withdrawn')}
    if(b.action==='rebalanceOT'){
     need(r.state==='approved'&&r.day===day&&minute+r.minutes<=1320,'Không còn đủ thời gian trước 22 giờ.')
     r.plan=allocate(o,id,day,r.minutes);need(r.plan.rows.length,'Không còn việc phù hợp.')
     r.start=now;log(r,'rebalanced')
    }
    if(b.action==='finishOT'){
     need(r.state==='rebalanced')
     r.actual=integer(b.actual,0,Math.min(r.minutes,Math.floor((now-r.start)/60000)))
     log(r,'finished')
    }
   }
  }
  o.version++;o.audit.push({by:id,at:now,note:b.action==='setShift'?'Cập nhật ca làm':'Cập nhật phiên OT'});return o
 }
 return {factor,policy,clock,on,actions,visible,apply,path,compare,allocate,duration,integer}
})()
if(typeof module!=='undefined')module.exports=Coord
