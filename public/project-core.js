const ProjectCore=(()=>{
 const need=(ok,msg='Không có quyền thao tác dự án.')=>{if(!ok)throw Error(msg)}
 const txt=(x,n,optional=false)=>{need(typeof x==='string'&&x.length<=n&&(optional||x.trim()),'Kiểm tra nội dung dự án.');return x.trim()}
 const date=x=>{need(typeof x==='string'&&/^20\d\d-\d\d-\d\d$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x,'Ngày không hợp lệ.');return x}
 const iso=ms=>new Date(ms+25200000).toISOString().slice(0,10)
 const add=(day,n)=>new Date(Date.parse(day)+n*86400000).toISOString().slice(0,10)
 function period(day,kind){
  date(day);need(['week','month'].includes(kind),'Kỳ báo cáo không hợp lệ.')
  const d=new Date(day),end=kind==='week'?add(day,-((d.getUTCDay()+6)%7)-1):add(day.slice(0,7)+'-01',-1)
  return {start:kind==='week'?add(end,-6):end.slice(0,7)+'-01',end}
 }
 const manage=(o,p,id,above)=>p.by===id||p.owner===id||above(o,id,p.owner)
 const visible=(o,id,above,tasks)=>(o.projects||[]).filter(p=>manage(o,p,id,above)||tasks.some(t=>t.project===p.id))
 const within=(o,p,to,above)=>to===p.owner||above(o,p.owner,to)
 function validateDue(o,project,due){
  if(!project)return
  const p=(o.projects||[]).find(x=>x.id===project)
  need(p&&!p.closed&&date(due)>=p.start&&due<=p.due,'Hạn công việc phải nằm trong thời gian dự án đang mở.')
 }
 function assignment(o,me,b,parent,above){
  const project=parent?parent.project||'':b.project||''
  need(!parent||!b.project||b.project===project,'Việc con phải thuộc cùng dự án.')
  if(project){
   const p=(o.projects||[]).find(x=>x.id===project)
   need(p&&(parent||manage(o,p,me.id,above))&&within(o,p,b.to,above))
   validateDue(o,project,b.due)
  }
  return project
 }
 function metrics(tasks,day){
  const total=tasks.length,approved=tasks.filter(t=>t.state===4).length,canceled=tasks.filter(t=>t.state===5).length,done=tasks.filter(t=>t.state===4&&Number.isFinite(t.completed))
  return {total,open:tasks.filter(t=>t.state<4).length,late:tasks.filter(t=>t.state<4&&t.due<day).length,review:tasks.filter(t=>t.state===2).length,approved,canceled,rate:total===canceled?null:Math.round(100*approved/(total-canceled)),onTime:done.length?Math.round(100*done.filter(t=>iso(t.completed)<=t.due).length/done.length):null}
 }
 const group=(tasks,day,key)=>Array.from(new Set(tasks.map(key))).sort((a,b)=>a.localeCompare(b,'vi')).map(name=>({name,...metrics(tasks.filter(t=>key(t)===name),day)}))
 function summarize(scoped,day,range){
  const tasks=range?scoped.tasks.filter(t=>t.due>=range.start&&t.due<=range.end):scoped.tasks
  return {taskIds:tasks.map(t=>t.id),stats:metrics(tasks,day),units:group(tasks,day,t=>scoped.members.find(m=>m.id===t.to)?.unit||'Chưa xác định'),projects:group(tasks,day,t=>t.project||'').map(r=>({...r,name:scoped.projects?.find(p=>p.id===r.name)?.title||'Không thuộc dự án'}))}
 }
 const reports=(o,id,tasks)=>{const ids=new Set(tasks.map(t=>t.id));return (o.periodicReports||[]).filter(r=>r.by===id&&r.taskIds.every(t=>ids.has(t)))}
 function apply(o,me,b,above,now,uid,scope){
  const id=me.id,day=iso(now),entries=o.projects||[],p=entries.find(x=>x.id===b.target)
  need(me.role<4)
  if(b.action==='reportConfig'){
   need(['off','week','month'].includes(b.kind),'Chu kỳ không hợp lệ.')
   o.reportSchedules={...o.reportSchedules,[id]:b.kind}
  }else if(b.action==='reportClose'){
   const range=period(day,b.kind),list=o.periodicReports||[]
   need(!list.some(r=>r.by===id&&r.kind===b.kind&&r.start===range.start),'Kỳ này đã chốt báo cáo.')
   need(list.length<500,'Kho báo cáo đã đầy. Liên hệ quản trị viên để lưu trữ.')
   const snapshot=summarize(scope(o,id),day,range)
   o.periodicReports=[...list,{id:uid(),by:id,kind:b.kind,...range,created:now,...snapshot}]
  }else if(b.action==='projectCreate'){
   const owner=o.members.find(m=>m.id===b.to&&m.active&&m.role<4)
   need(owner&&(owner.id===id||above(o,id,owner.id)),'Chọn quản lý trong phạm vi cấp dưới.')
   need(entries.length<200,'Tổ chức đã đạt giới hạn 200 dự án.')
   const start=date(b.start),due=date(b.due);need(start<=due,'Ngày bắt đầu phải trước hoặc bằng hạn.')
   o.projects=[...entries,{id:uid(),title:txt(b.title,120),description:txt(b.description||'',1200,true),owner:owner.id,by:id,start,due,closed:false,created:now}]
  }else{
   need(p&&!p.closed&&manage(o,p,id,above))
   if(b.action==='projectUpdate'){
    const start=date(b.start),due=date(b.due)
    need(start<=due&&(p.marks||[]).every(x=>x.due>=start&&x.due<=due)&&o.tasks.filter(t=>t.project===p.id).every(t=>(!t.start||t.start>=start)&&t.due>=start&&t.due<=due),'Khoảng thời gian phải bao phủ các hạn công việc đã giao.')
    Object.assign(p,{title:txt(b.title,120),description:txt(b.description||'',1200,true),start,due})
   }else if(b.action==='projectClose'){
    need(!(p.marks||[]).some(x=>!x.done),'Còn mốc chưa hoàn thành.');need(!o.tasks.some(t=>t.project===p.id&&t.state<4),'Cần xử lý hết các công việc đang mở trước khi đóng dự án.');p.closed=true;p.completed=now
   }else if(b.action==='projectLink'){
    const t=o.tasks.find(x=>x.id===b.task)
    need(t&&t.from===id&&!t.parent&&!t.project&&t.state<4&&!o.tasks.some(x=>x.parent===t.id)&&within(o,p,t.to,above),'Chỉ gắn việc do bạn giao, chưa có việc con, thuộc nhánh dự án.')
    need(!t.start||t.start>=p.start,'Ngày bắt đầu nằm ngoài dự án.');validateDue(o,p.id,t.due);t.project=p.id;t.history.push({by:id,at:now,label:'Gắn dự án',note:p.title});t.updated=now
   }else need(false)
  }
  o.audit.push({at:now,by:id,note:({projectCreate:'Tạo dự án',projectUpdate:'Cập nhật dự án',projectClose:'Đóng dự án',projectLink:'Gắn việc vào dự án',reportConfig:'Cấu hình kỳ báo cáo',reportClose:'Chốt báo cáo định kỳ'})[b.action]})
  o.version++;return o
 }
 return {manage,visible,validateDue,assignment,metrics,period,summarize,reports,apply}
})()
if(typeof module!=='undefined')module.exports=ProjectCore
