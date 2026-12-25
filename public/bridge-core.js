/* Pure cross-calendar calculations. All calendar days use Vietnam local time. */
const Bridge=(()=>{
 const W=typeof module!=='undefined'?require('./workday-core.js'):Workday
 const serial=s=>Math.round(Date.parse(s)/86400000)+25569
 const date=n=>new Date((n-25569)*86400000).toISOString().slice(0,10)
 const absolute=(day,minute)=>day*1440+minute
 const clip=(x,a,b)=>x.start<b&&x.end>a
 function work(views,id,first,last){
  const out=[]
  for(const o of views){
   const m=o.members.find(x=>x.id===id)
   if(!m||m.role>=5)continue
   for(let d=first-1;d<=last;d++){
    const p=W.shift(o,m,date(d))
    if(p.off)continue
    const row=(start,end,kind,title)=>{if(end>start)out.push({start:absolute(d,start),end:absolute(d,end),kind,title,org:o.id,name:o.name,day:d})}
    row(p.start,p.pause,'work','Trong ca làm việc')
    row(p.pause,p.resume,'break','Nghỉ giữa ca')
    row(p.resume,p.end,'work','Trong ca làm việc')
   }
   for(const r of o.overtime||[]){
    if(r.by!==id||!['finished','rebalanced'].includes(r.state)||!Number.isFinite(r.start))continue
    const start=Math.floor(r.start/60000)+25569*1440+420,end=start+(r.state==='finished'?r.actual:r.minutes)
    if(end>start)out.push({start,end,kind:'ot',title:r.state==='finished'?'Làm thêm đã ghi nhận':'Làm thêm đã chủ động bắt đầu',org:o.id,name:o.name,day:serial(r.day)})
   }
  }
  return out.filter(x=>clip(x,absolute(first,0),absolute(last+1,0))).sort((a,b)=>a.start-b.start||a.end-b.end)
 }
 function personal(list,d,entries=[]){
  const out=[]
  for(const b of list||[]){
   const [time,...lines]=String(b.label||'').split('\n')
   const m=time.match(/^\s*((?:[01]\d|2[0-3]):[0-5]\d)\s*[–—-]\s*((?:[01]\d|2[0-3]):[0-5]\d)\s*$/)
   if(!m)continue
   const a=W.hm(m[1]),z=W.hm(m[2]),title=lines.join(' ').trim()||'Lịch cá nhân'
   const kind=b.color==='#dcebfa'?'basework':b.color==='#e0e4fa'?'sleep':b.color==='#d9f1eb'?'rest':b.color==='#e9ddf8'?'school':b.color==='#ddf1d8'?'sport':'personal'
   if(a!==z)out.push({start:absolute(d,a),end:absolute(d,z<a?z+1440:z),kind,title})
  }
  for(const e of entries.filter(e=>e.day===d&&e.state==='planned'))out.push({start:absolute(d,e.start),end:absolute(d,e.start+30),title:e.title,kind:'focus',id:e.id})
  return out
 }
 const conflicts=(personal,work)=>personal.filter(p=>p.kind!=='basework'&&work.some(w=>w.kind!=='break'&&clip(p,w.start,w.end)))
 const freeSlots=(slots,work)=>slots.filter(s=>!work.some(w=>clip(w,absolute(s.day,s.start),absolute(s.day,s.start+30))))
 function current(personal,work,t){
  const company=work.filter(w=>clip(w,t,t+1))
  const own=personal.filter(p=>clip(p,t,t+1))
  const active=company.find(w=>w.kind==='ot')||company.find(w=>w.kind==='work')||company[0]||own.find(p=>p.kind==='focus')||own[0]
  const nextPersonal=personal.filter(p=>p.end>t&&p.kind!=='basework'&&(!company.length||p.start>=Math.max(...company.map(w=>w.end)))).sort((a,b)=>Math.max(a.start,t)-Math.max(b.start,t))[0]
  return {active,company,own,nextPersonal}
 }
 return {serial,date,absolute,clip,work,personal,conflicts,freeSlots,current}
})()
if(typeof module!=='undefined')module.exports=Bridge
