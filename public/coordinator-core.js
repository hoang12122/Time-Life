/* Canonical local-day coordinator. Pure, shared by UI and snapshot validation. */
const Coordinator=(()=>{
 const kinds=['sleep','meal','basework','school','study','sport','rest','personal','free']
 const labels={sleep:'Ngủ',meal:'Sinh hoạt / ăn uống',basework:'Đi làm / di chuyển',school:'Học trên trường',study:'Tự học / bài tập',sport:'Thể thao',rest:'Nghỉ ngơi',personal:'Cá nhân',free:'Trống có thể điều phối',focus:'Phiên đã xác nhận',work:'Công việc',break:'Nghỉ giữa ca',ot:'OT đã bắt đầu'}
 const need=(x,m='Dữ liệu lịch không hợp lệ.')=>{if(!x)throw Error(m)}
 const int=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b
 const weekday=d=>(d+5)%7,abs=(d,t)=>d*1440+t,over=(a,b)=>a.start<b.end&&b.start<a.end
 const empty=()=>({rules:[],exceptions:[],actual:[],health:{}})
 const protectedKind=k=>['sleep','meal'].includes(k)
 const defaults=(d,subjects=[],off={},allowOff=false)=>{
  const w=weekday(d),school=off[d]?(allowOff?'free':'rest'):'school'
  const rows=w<5?[[0,360,'sleep'],[360,390,'meal'],[390,480,'basework','Di chuyển đến nơi làm việc'],[480,720,'basework','Làm việc · buổi sáng'],[720,780,'basework','Nghỉ trưa theo lịch cơ sở'],[780,1020,'basework','Làm việc · buổi chiều'],[1020,1110,'basework','Di chuyển về nhà'],[1110,1140,'meal'],[1140,1290,school,school==='school'?(subjects[w]||labels.school):labels[school]],[1290,1320,'rest'],[1320,1440,'sleep']]:[[0,420,'sleep'],[420,480,'meal'],[480,540,'sport'],[540,570,'meal'],[570,690,'study'],[690,840,'rest'],[840,960,'study'],[960,1080,'rest'],[1080,1140,'meal'],[1140,1320,'rest'],[1320,1440,'sleep']]
  return rows.map(([start,end,kind,title])=>({start,end,kind,title:title||labels[kind],source:'base'}))
 }
 function validate(x){
  need(x&&typeof x==='object'&&!Array.isArray(x))
  const out=empty(),set=new Set()
  for(const key of ['rules','exceptions','actual']){
   need(Array.isArray(x[key])&&x[key].length<=(key==='rules'?100:1500))
   out[key]=x[key].map(r=>{
    need(r&&typeof r.id==='string'&&r.id.length<=120&&!set.has(r.id)&&r.id.length>0);set.add(r.id)
    const field=key==='rules'?'weekday':'day';need(int(r[field],key==='rules'?0:40000,key==='rules'?6:80000))
    need(int(r.start,0,1439)&&int(r.end,1,1440)&&r.end>r.start&&kinds.includes(r.kind)&&typeof r.title==='string'&&r.title.trim()&&r.title.length<=160)
    if(key!=='actual')need(!protectedKind(r.kind),'Khung ngủ và ăn mặc định được bảo vệ trong bản thử nghiệm.')
    return {id:r.id,[field]:r[field],start:r.start,end:r.end,kind:r.kind,title:r.title.trim()}
   }).sort((a,b)=>a[key==='rules'?'weekday':'day']-b[key==='rules'?'weekday':'day']||a.start-b.start||a.id.localeCompare(b.id))
   for(let i=1;i<out[key].length;i++){const a=out[key][i-1],b=out[key][i],f=key==='rules'?'weekday':'day';need(a[f]!==b[f]||!over(a,b),'Các khung cùng lớp không được trùng nhau.')}
   if(key!=='actual')for(const r of out[key]){
    const d=key==='rules'?46000+((r.weekday-weekday(46000)+7)%7):r.day
    need(!defaults(d).some(b=>protectedKind(b.kind)&&over(b,r)&&b.kind!==r.kind),'Không được thay thế khung ngủ hoặc ăn uống.')
   }
  }
  need(x.health&&typeof x.health==='object'&&!Array.isArray(x.health)&&Object.keys(x.health).length<=1500)
  for(const [k,h] of Object.entries(x.health).sort()){need(int(+k,40000,80000)&&String(+k)===k&&h&&int(h.sleep,0,1440)&&['normal','tired','rest'].includes(h.energy));out.health[k]={sleep:h.sleep,energy:h.energy}}
  return out
 }
 function overlay(rows,r,source){
  return [...rows.flatMap(x=>!over(x,r)?[x]:[...(x.start<r.start?[{...x,end:r.start}]:[]),...(r.end<x.end?[{...x,start:r.end}]:[])]),{...r,source}].sort((a,b)=>a.start-b.start)
 }
 function personal(d,s,subjects,off,allowOff=false){
  let rows=defaults(d,subjects,off,allowOff)
  for(const r of s.rules.filter(r=>r.weekday===weekday(d)))rows=overlay(rows,r,'rule')
  for(const r of s.exceptions.filter(r=>r.day===d)){
   if(rows.some(b=>protectedKind(b.kind)&&b.kind!==r.kind&&over(b,r)))continue
   rows=overlay(rows,r,'exception')
  }
  return rows.map(r=>({...r,start:abs(d,r.start),end:abs(d,r.end)}))
 }
 function merge(d,own,company,entries=[]){
  const a=abs(d,0),b=abs(d+1,0),focus=entries.filter(e=>e.day===d&&e.state==='planned').map(e=>({start:abs(d,e.start),end:abs(d,e.start+30),kind:'focus',title:e.title,id:e.id}))
  const events=[...own,...company,...focus].filter(x=>x.start<b&&x.end>a)
  const cuts=[...new Set([a,b,...events.flatMap(x=>[Math.max(a,x.start),Math.min(b,x.end)])])].sort((x,y)=>x-y)
  return cuts.slice(0,-1).map((start,i)=>{
   const end=cuts[i+1],hit=x=>x.start<=start&&x.end>=end,p=own.filter(hit),w=company.filter(hit),f=focus.filter(hit),busy=w.filter(x=>x.kind!=='break')
   const clash=busy.length>0&&p.some(x=>x.kind!=='basework')||w.length>1||f.length>1||f.length>0&&(w.length>0||p.some(x=>!['study','free'].includes(x.kind)))
   const main=busy[0]||w[0]||f[0]||p[0]
   return {start,end,kind:main?.kind||'personal',title:main?.title||'Chưa có lịch',own:p,work:w,focus:f,conflict:!!clash}
  })
 }
 function slots(first,days,s,subjects,off,useOff,rest={}){
  const out=[]
  for(let d=first;d<first+days;d++){
   const h=s.health[d];if(rest[d]||h&&(h.sleep<480||h.energy!=='normal'))continue
   const rows=personal(d,s,subjects,off,useOff)
   // Preserve 60 minutes of each day's explicitly released time; normal study is already surrounded by rest.
   let released=rows.filter(x=>x.kind==='free').reduce((n,x)=>n+x.end-x.start,0)
   released=Math.max(0,released-60)
   for(const r of rows.filter(x=>['study','free'].includes(x.kind)))for(let t=Math.ceil((r.start-abs(d,0))/30)*30;t+30<=r.end-abs(d,0);t+=30){
    if(t<420||t>1230||s.actual.some(a=>a.day===d&&over(a,{start:t,end:t+30})))continue
    if(r.kind==='free'){if(released<30)continue;released-=30}
    out.push({day:d,start:t})
   }
  }
  return out
 }
 const metrics=(d,segments,s)=>{
  const sleep=segments.filter(x=>x.own.some(p=>p.kind==='sleep')).reduce((n,x)=>n+x.end-x.start,0)
  const work=segments.filter(x=>x.work.some(w=>w.kind!=='break')).reduce((n,x)=>n+x.end-x.start,0)
  const actual=s.actual.filter(x=>x.day===d).reduce((n,x)=>n+x.end-x.start,0)
  return {sleep,work,actual,conflicts:segments.filter(x=>x.conflict).length}
 }
 const priority=(t,nowDay)=>.35*(t.priority||3)*20+.35*(t.due?Math.max(0,100-Math.max(0,t.due-nowDay)*12):0)+.2*(t.goal||3)*20+.1*(t.due&&t.due<nowDay?100:0)
 return {empty,validate,personal,merge,slots,metrics,priority,kinds,labels,weekday,abs,over}
})()
if(typeof module!=='undefined')module.exports=Coordinator
