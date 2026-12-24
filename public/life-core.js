const Life=(()=>{
 const day=n=>Number.isInteger(n)&&n>=40000&&n<=80000
 const iso=s=>typeof s==='string'&&/^20\d\d-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s
 const obj=x=>x&&typeof x==='object'&&!Array.isArray(x)
 const need=(ok,msg='Dữ liệu không hợp lệ.')=>{if(!ok)throw Error(msg)}
 const text=(v,max,empty=false)=>{need(typeof v==='string'&&v.length<=max&&(empty||v.trim()));return v.trim()}
 const value=(v,min,max)=>{need(typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max);return v}
 const list=(v,max)=>{need(Array.isArray(v)&&v.length<=max);return v}
 const id=v=>text(v,750)
 const goal=g=>{need(obj(g)&&iso(g.due));return {id:id(g.id),title:text(g.title,120),category:text(g.category,30),due:g.due,unit:text(g.unit,30),target:value(g.target,0.01,1000000),current:value(g.current,0,1000000),archived:!!g.archived}}
 const ratio=g=>g.current>=g.target?100:Math.min(99,Math.floor(g.current/g.target*100))
 const dates=(v,fn,max=1500)=>{need(obj(v)&&Object.keys(v).length<=max);return Object.fromEntries(Object.keys(v).sort().map(k=>{need(day(+k)&&String(+k)===k);return [k,fn(v[k])]}))}
 const allStates=['','Hoàn thành','Chưa hoàn thành','Không áp dụng']
 const types=['Bài tập và lịch thi','Công việc và dự án','Kế hoạch tự học']
 const entry=e=>{
  need(obj(e)&&day(e.day)&&Number.isInteger(e.start)&&e.start>=420&&e.start<=1230&&e.start%30===0&&Number.isInteger(e.effort)&&e.effort>0&&e.effort<=30&&['planned','done'].includes(e.state)&&(!e.due||day(e.due)))
  return {day:e.day,start:e.start,key:id(e.key),title:text(e.title,250),effort:e.effort,state:e.state,due:e.due||0,id:id(e.id)}
 }
 function unique(items){need(new Set(items.map(i=>i.id)).size===items.length,'Có mã trùng.');return items}
 function academic(x){
  need(obj(x))
  const courses=list(x.courses,15).map(c=>{need(Number.isInteger(c.i)&&c.i>=0&&c.i<15);return {i:c.i,teacher:text(c.teacher,120,true),room:text(c.room,120,true),note:text(c.note,120,true)}})
  need(new Set(courses.map(c=>c.i)).size===courses.length)
  const exams=unique(list(x.exams,300).map(e=>{need(Number.isInteger(e.i)&&e.i>=0&&e.i<15&&day(e.day)&&Number.isInteger(e.start)&&Number.isInteger(e.end)&&e.start>=0&&e.end<=1440&&e.start<e.end&&Number.isInteger(e.minutes)&&e.minutes>=1&&e.minutes<=10000);return {id:text(e.id,80),i:e.i,day:e.day,start:e.start,end:e.end,title:text(e.title,80),room:text(e.room,120),minutes:e.minutes}})).sort((a,b)=>a.day-b.day||a.start-b.start)
  need(!exams.some((e,i)=>i&&e.day===exams[i-1].day&&e.start<exams[i-1].end),'Hai lịch thi trùng nhau.')
  return {courses,exams}
 }
 function snapshot(x){
  need(obj(x)&&obj(x.sample)&&obj(x.prefs))
  const s=x.sample
  const logs=dates(s.logs,v=>{need(Array.isArray(v)&&v.length===8&&v.every(a=>allStates.includes(a)));return v.slice()})
  const off=dates(s.off,v=>{need(typeof v==='boolean');return v})
  const tasks=list(s.tasks,500).map(t=>{
   need(Array.isArray(t)&&day(t[1])&&Number.isInteger(t[2])&&t[2]>=1&&t[2]<=10000&&types.includes(t[3]))
   return [text(t[0],100),t[1],t[2],t[3],'',!!t[5],Number.isInteger(t[6])&&t[6]>=1&&t[6]<=5?t[6]:3,Number.isInteger(t[7])&&t[7]>=1&&t[7]<=5?t[7]:3]
  })
  const subjects=list(s.subjects,15).map(v=>text(v,80,true))
  const plans=unique(list(x.plans,1500).map(entry))
  const goals=unique(list(x.goals,120).map(goal))
  const prefs={rest:dates(x.prefs.rest||{},v=>{need(typeof v==='boolean');return v}),quiet:!!x.prefs.quiet,lead:[15,30,60].includes(x.prefs.lead)?x.prefs.lead:30,rank:x.prefs.rank==='balanced'?'balanced':'deadline'}
  return {sample:{logs,subjects,tasks,off},plans,goals,prefs,...(x.academic?{academic:academic(x.academic)}:{}),...(x.schedule8!==undefined?{schedule8:(typeof module!=='undefined'?require('./coordinator-core.js'):Coordinator).validate(x.schedule8)}:{})}
 }
 function syncDecision(base,local,remote){
  if(!remote)return base===null?'upload':'conflict'
  if(local===remote)return 'same'
  if(base===null)return 'conflict'
  if(local===base)return 'download'
  if(remote===base)return 'upload'
  return 'conflict'
 }
 function badges({sample,plans,goals},week){
  const days=Object.entries(sample.logs).filter(([d])=>+d>=week&&+d<week+7)
  const healthy=days.filter(([,v])=>v[0]==='Hoàn thành'&&v[6]==='Hoàn thành').length
  const focus=plans.filter(p=>p.state==='done'&&p.day>=week&&p.day<week+7).length
  const done=goals.filter(g=>g.current>=g.target).length
  const regular=days.filter(([,v])=>Array.isArray(v)&&v.filter(x=>x==='Hoàn thành').length>=3).length
  const balance=days.filter(([,v])=>v[6]==='Hoàn thành'&&v[0]==='Hoàn thành'&&[v[2],v[4],v[5]].includes('Hoàn thành')).length
  return [{label:'Giữ nhịp nghỉ ngơi',count:healthy,target:3,unit:'ngày'},{label:'Tập trung có chủ đích',count:focus,target:3,unit:'phiên'},{label:'Chinh phục mục tiêu',count:done,target:1,unit:'mục tiêu'},{label:'Duy trì thói quen',count:regular,target:4,unit:'ngày'},{label:'Nghỉ và phát triển bản thân',count:balance,target:3,unit:'ngày'}]
 }
 function reminders({sample,plans,goals,now,minute,today,work=[],local=true,lead=30}){
  let result=[]
  const add=(id,title,detail,kind,priority)=>result.push({id,title,detail,kind,priority})
  if(local)sample.tasks.forEach((t,i)=>{if(!t[5]&&day(t[1])&&t[1]<=today+1)add('task:'+i+':'+t[1]+':'+t[0],t[0],t[1]<today?'Nhiệm vụ quá hạn':t[1]===today?'Hạn hôm nay':'Hạn ngày mai','task',(t[1]<today?4:3)+0.1*(t[6]||3))})
  plans.forEach(p=>{if(p.state==='planned'&&p.day===today&&p.start<=minute+lead&&p.start+30>minute)add('plan:'+p.id,p.title,'Phiên tập trung '+String(Math.floor(p.start/60)).padStart(2,'0')+':'+String(p.start%60).padStart(2,'0'),'plan',2)})
  const tomorrow=new Date((today+1-25569)*86400000).toISOString().slice(0,10)
  goals.forEach(g=>{if(!g.archived&&g.current<g.target&&g.due<=tomorrow)add('goal:'+g.id+':'+g.due,g.title,g.due===now?'Mục tiêu đến hạn':g.due<now?'Mục tiêu quá hạn':'Hạn mục tiêu ngày mai','goal',3)})
  work.forEach(w=>{if(w.due<=now||w.state===2||w.state===3)add('work:'+w.org+':'+w.id+':'+w.state+':'+w.due,w.title,w.name+' · '+(w.state===2?'Chờ bạn duyệt':w.state===3?'Cần bổ sung':w.due<now?'Quá hạn':'Hạn hôm nay'),'work',(w.due<now?5:4)+0.1*(w.priority||0)+0.05*(w.importance||0))})
  return result.sort((a,b)=>b.priority-a.priority||a.id.localeCompare(b.id))
 }
 return {academic,snapshot,syncDecision,goal,ratio,badges,reminders,iso}
})()
if(typeof module!=='undefined')module.exports=Life
