const Smart=(()=>{
 const check=(v,msg='Bạn không có quyền thực hiện thao tác này.')=>{if(!v)throw Error(msg)}
 const text=(v,n)=>{check(typeof v==='string'&&v.trim()&&v.length<=n,'Kiểm tra nội dung nhập.');return v.trim()}
 const date=d=>{check(typeof d==='string'&&/^20\d\d-\d\d-\d\d$/.test(d)&&isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d,'Ngày không hợp lệ.');return d}
 const number=(v,max)=>{check(Number.isInteger(+v)&&+v>=1&&+v<=max,'Số giờ ngoài phạm vi cho phép.');return +v}
 const add=(day,n)=>new Date(Date.parse(day)+n*86400000).toISOString().slice(0,10)
 const actions=['milestone','planTask','linkGoal','capacity','sendReport','reviewReport']
 const blocked=(o,t)=>!!t.after&&o.tasks.find(x=>x.id===t.after)?.state!==4
 function bounds(o,t,due){
  if(t.start)check(t.start<=due,'Hạn trước ngày bắt đầu.')
  check(!o.tasks.some(x=>x.after===t.id&&x.state<4&&x.start<due),'Hạn vượt ngày bắt đầu việc kế tiếp.')
 }
 function route(o,by){
  const chain=[]
  for(let i=0;i<5;i++){
   const boss=o.members.find(x=>x.id===by&&x.active)?.boss
   if(!boss||!o.members.some(x=>x.id===boss&&x.active&&x.role<4))break
   chain.push(boss);by=boss
  }
  return chain
 }
 function shared(o,id,tasks,above){
  const ids=new Set(tasks.map(t=>t.id))
  return (o.periodicReports||[]).filter(r=>r.review?.chain.includes(id)&&above(o,id,r.by)&&r.taskIds.every(k=>ids.has(k)))
 }
 function apply(o,m,b,above,now,uid,scope){
  const id=m.id,view=scope(o,id),p=(o.projects||[]).find(x=>x.id===b.target),t=o.tasks.find(x=>x.id===b.target)
  const manager=p&&!p.closed&&(p.by===id||p.owner===id||above(o,id,p.owner))
  check(m.role<4)
  if(b.action==='capacity'){
   const x=o.members.find(x=>x.id===b.target&&x.active&&x.role<5)
   check(x&&(above(o,id,x.id)||id===x.id));x.capacity=number(b.hours,80)
  }else if(b.action==='milestone'){
   check(manager);const due=date(b.due)
   check(due>=p.start&&due<=p.due,'Mốc nằm ngoài dự án.')
   const marks=p.marks||[],mark=marks.find(x=>x.id===b.mark)
   if(b.mark){check(mark);mark.done=!mark.done}
   else{check(marks.length<60,'Tối đa 60 mốc.');p.marks=[...marks,{id:uid(),title:text(b.title,100),due,done:false}]}
  }else if(b.action==='linkGoal'){
   check(manager||t&&t.from===id&&t.state<4)
   check(b.goal===''||view.okrs.some(k=>k.id===b.goal&&!k.closed),'OKR không khả dụng.')
   ;(p||t).goal=b.goal
  }else if(b.action==='planTask'){
   check(t&&t.from===id&&t.state<4)
   const start=date(b.start),hours=b.estimate_minutes!=null?number(b.estimate_minutes,120000)/60:number(b.hours,2000),project=o.projects?.find(x=>x.id===t.project)
   check(start<=t.due&&(!project||start>=project.start),'Kiểm tra ngày bắt đầu và thời gian dự án.')
   const after=b.after||''
   if(after){
    const prev=view.tasks.find(x=>x.id===after)
    check(prev&&t.project&&prev.project===t.project&&prev.state!==5&&prev.id!==t.id&&prev.due<=start,'Chọn việc cùng dự án có hạn không sau ngày bắt đầu.')
    check(t.state===0||t.after===after||prev.state===4,'Không thêm điều kiện chưa hoàn thành cho việc đã nhận.')
    const seen=new Set(),stack=[after]
    while(stack.length){
     const key=stack.pop();check(key!==t.id,'Phụ thuộc vòng hoặc phụ thuộc việc cha.')
     if(seen.has(key))continue
     seen.add(key)
     const x=o.tasks.find(v=>v.id===key)
     if(x?.after)stack.push(x.after)
     for(const y of o.tasks)if(y.parent===key&&y.state!==5)stack.push(y.id)
    }
   }
   Object.assign(t,{start,hours,estimate_minutes:Math.round(hours*60),after,updated:now})
   t.history.push({by:id,at:now,label:'Kế hoạch · '+hours+' giờ từ '+start,note:after?'Sau #'+o.tasks.find(x=>x.id===after).num:''})
  }else{
   const r=o.periodicReports?.find(x=>x.id===b.target)
   check(r)
   if(b.action==='sendReport'){
    const chain=route(o,id)
    check(r.by===id&&view.periodicReports.some(x=>x.id===r.id)&&(!r.review||r.review.state==='returned')&&chain.length,'Chưa có cấp duyệt hoặc báo cáo đã trình.')
    check(chain.every(key=>scope(o,key).tasks.filter(x=>r.taskIds.includes(x.id)).length===r.taskIds.length),'Cấp duyệt không còn đủ quyền xem.')
    const note=text(b.note,500)
    r.review={chain,index:0,state:'waiting',history:[...(r.review?.history||[]),{by:id,at:now,note,label:'Trình duyệt'}]}
   }else{
    const a=r.review
    check(view.incoming.some(x=>x.id===r.id)&&a.state==='waiting'&&a.chain[a.index]===id&&['approve','return'].includes(b.decision))
    const note=text(b.note,500)
    a.history.push({by:id,at:now,note,label:b.decision==='return'?'Trả lại':'Duyệt'})
    if(b.decision==='return')a.state='returned'
    else if(++a.index===a.chain.length)a.state='approved'
   }
  }
  o.audit.push({by:id,at:now,note:['Cập nhật mốc','Lập kế hoạch việc','Liên kết OKR','Điều chỉnh giờ khả dụng','Trình báo cáo','Phản hồi báo cáo'][actions.indexOf(b.action)]})
  o.version++;return o
 }
 function loads(o,day){
  const end=add(day,6)
  return o.members.filter(m=>m.active&&m.role<5).map(m=>{
   const tasks=o.tasks.filter(t=>t.to===m.id&&t.state<4&&(!t.start||t.start<=end))
   const remaining=t=>t.state===2?0:Math.ceil((t.hours||0)*(100-t.percent)/100)
   const need=tasks.filter(t=>t.due<=end).reduce((s,t)=>s+remaining(t),0),cap=m.capacity||40
   const risk=tasks.filter(t=>t.due<day||(t.blocked??blocked(o,t))&&t.due<=end||t.due<=add(day,1)&&t.percent<50||remaining(t)>cap&&t.due<=end)
   return {m,need,cap,risk,unknown:tasks.filter(t=>!t.hours&&t.due<=end).length,free:cap-need}
  })
 }
 function slots({items,week,now,minute,available,busy}){
  const result=[],queue=items.slice()
  for(let d=Math.max(week,now);d<week+7&&queue.length;d++){
   for(let s=420;s<1260&&queue.length;s+=30){
    if(d===now&&s<minute||!available(d,s)||busy(d,s))continue
    const i=queue.findIndex(t=>!t.start||t.start<=new Date((d-25569)*86400000).toISOString().slice(0,10))
    if(i>=0)result.push({day:d,start:s,item:queue.splice(i,1)[0]})
   }
  }
  return {result,queue}
 }
 return {actions,apply,shared,blocked,bounds,route,loads,slots,add}
})()
if(typeof module!=='undefined')module.exports=Smart
