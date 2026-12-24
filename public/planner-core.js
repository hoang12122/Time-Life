const Planner=(()=>{
 const validDay=n=>Number.isInteger(n)&&n>=40000&&n<=80000
 const generic={'Tự học':['Tự học / bài tập','Tự học'], 'Bài tập':['Bài tập'], 'Trống':['Thời gian được giải phóng']}
 const validEntry=e=>e&&typeof e.id==='string'&&typeof e.key==='string'&&typeof e.title==='string'&&validDay(e.day)&&Number.isInteger(e.start)&&e.start>=420&&e.start<=1230&&e.start%30===0&&Number.isInteger(e.effort)&&e.effort>=1&&e.effort<=30&&['planned','done'].includes(e.state)
 function restore(raw){try{const p=JSON.parse(raw);return Array.isArray(p)?p.filter(validEntry):[]}catch{return []}}
 function cloudSlots(week,rows){
  if(!validDay(week)||rows.length!==336)throw Error('Lịch tuần không đủ 336 ô nửa giờ.')
  const result=[]
  for(let i=0;i<336;i++){
   const day=week+Math.floor(i/48),row=rows[i],start=((i%48)*30+(i<240?360:420))%1440
   // Verify source time; do not use the next morning of the following day.
   if(start<420||start>1230||i%48>=((1440-(i<240?360:420))/30)||!row||typeof row[0]!=='number'||Math.abs(row[0]*1440-start)>0.01||typeof row[1]!=='number'||Math.abs((row[1]*1440)%1440-(start+30))>0.01)continue
   if(Array.isArray(generic[row[3]])&&generic[row[3]].includes(row[2])&&row[5]==='')result.push({day,start})
  }
  return result
 }
 function sampleSlots(week,off,useOff){
  const result=[]
  for(let d=0;d<7;d++){
   const windows=d>=5?[[570,690],[840,960]]:useOff&&off[week+d]?[[1140,1230]]:[]
   for(const [a,b] of windows)for(let start=a;start<b;start+=30)result.push({day:week+d,start})
  }
  return result
 }
 function canUse(slot,slots,entries,cap,nowDay,nowMinute){
  return slot.day>nowDay||slot.day===nowDay&&slot.start>=nowMinute
   ? slots.some(x=>x.day===slot.day&&x.start===slot.start)&&entries.filter(x=>x.day===slot.day).length*30<cap&&
      !entries.some(x=>x.day===slot.day&&Math.abs(x.start-slot.start)<60)
   :false
 }
 function remaining(t,entries,nowDay,nowMinute){
  const same=entries.filter(x=>x.key===t.key)
  const done=same.filter(x=>x.state==='done').reduce((n,x)=>n+x.effort,0)
  const reserved=same.filter(x=>x.state==='planned'&&(x.day>nowDay||x.day===nowDay&&x.start+30>nowMinute)).reduce((n,x)=>n+x.effort,0)
  return Math.max(0,Math.ceil(t.minutes)-Math.max(done,t.actual||0)-reserved)
 }
 function rank(task,nowDay){
  const left=task.due?task.due-nowDay:Infinity
  return (typeof module!=='undefined'?require('./coordinator-core.js'):Coordinator).priority(task,nowDay)
 }
 function generate({tasks,slots,entries,cap,nowDay,nowMinute,rankMode='deadline',strictDeadline=false}){
  const active=entries.filter(validEntry),queue=tasks.filter(t=>t.key&&t.title&&Number.isFinite(t.minutes)&&t.minutes>0&&!t.done).map(t=>({...t,left:remaining(t,active,nowDay,nowMinute)}))
    .sort((a,b)=>(rankMode==='balanced'?rank(b,nowDay)-rank(a,nowDay):0)||(a.due||Infinity)-(b.due||Infinity)||b.priority-a.priority||b.goal-a.goal||a.key.localeCompare(b.key))
  const proposed=[]
  for(const slot of slots.slice().sort((a,b)=>a.day-b.day||a.start-b.start)){
   const task=queue.find(t=>t.left>0&&(!strictDeadline||!t.due||slot.day<=t.due))
   if(!task)continue
   if(!canUse(slot,slots,[...active,...proposed],cap,nowDay,nowMinute))continue
   const effort=Math.min(30,task.left);task.left-=effort
   proposed.push({...slot,key:task.key,title:task.title,effort,state:'planned',due:task.due,id:slot.day+'-'+slot.start+'-'+task.key})
  }
  return {proposed,remaining:queue.filter(t=>t.left>0).map(t=>({key:t.key,title:t.title,minutes:t.left}))}
 }
 return {restore,cloudSlots,sampleSlots,canUse,remaining,rank,generate}
})()
if(typeof module!=='undefined')module.exports=Planner
