const assert=require('node:assert/strict'),P=require('./public/planner-core')
const week=46391,off={[week]:true}
const sample=P.sampleSlots(week,off,false)
assert(sample.every(s=>s.day>=week+5))
const unlocked=P.sampleSlots(week,off,true)
assert.deepEqual(unlocked.filter(s=>s.day===week).map(s=>s.start),[1140,1170,1200])
assert(!unlocked.some(s=>s.start>=1260||s.start<420))
const tasks=[{key:'b',title:'B',due:week+3,minutes:60,priority:5,goal:5},{key:'a',title:'A',due:week+1,minutes:70,priority:1,goal:1},{key:'x',title:'Done',due:week,minutes:10,done:true}]
const params={tasks,slots:unlocked,entries:[],cap:60,nowDay:week,nowMinute:1100}
let r=P.generate(params)
assert.deepEqual(r.proposed.slice(0,2).map(e=>[e.key,e.start]),[['a',1140],['a',1200]])
assert.deepEqual(r.proposed[2].effort,10)
assert.equal(r.proposed.reduce((s,e)=>s+e.effort,0),130)
assert.equal(r.remaining.length,0)
const entry={...r.proposed[0],state:'done'}
assert.equal(P.remaining({...tasks[1],actual:20},[entry],week+1,0),40)
assert.equal(P.remaining({...tasks[1],actual:40},[entry],week+1,0),30)
assert.equal(P.remaining(tasks[1],[{...entry,state:'planned'}],week+1,0),70)
assert.equal(P.remaining(tasks[1],[{...entry,state:'planned'}],week,1145),40)
r=P.generate({...params,entries:[entry],nowMinute:1141})
assert(!r.proposed.some(s=>s.day===week&&s.start<=1170))
assert(P.generate({...params,slots:[],entries:[]}).remaining.length===2)
assert.deepEqual(P.restore('{broken'),[])
assert.deepEqual(P.restore(JSON.stringify([{},entry])),[entry])
const rows=Array.from({length:336},(_,i)=>{
 const start=((i%48)*30+(i<240?360:420))%1440
 return [start/1440,(start+30)/1440,'Tự học / bài tập','Tự học','TH','']
})
rows[4][3]='Ngủ';rows[5][5]='Cảnh báo';rows[6][2]='Bài tập cụ thể';rows[7][0]=0;rows[8][3]='Thể thao';rows[9][3]='Nghỉ ngơi'
const cloud=P.cloudSlots(week,rows)
assert(cloud.some(x=>x.day===week&&x.start===420))
assert(!cloud.some(x=>x.day===week&&[480,510,540,570,600,630].includes(x.start)))
assert(cloud.every(x=>x.start>=420&&x.start<=1230))
assert.equal(new Set(cloud.map(x=>x.day+'-'+x.start)).size,cloud.length)
assert.throws(()=>P.cloudSlots(week,rows.slice(1)))
const sameDue=[{key:'low',title:'Low',due:week+1,minutes:30,priority:1,goal:5},{key:'high',title:'High',due:week+1,minutes:30,priority:5,goal:1}]
assert.equal(P.generate({...params,tasks:sameDue}).proposed[0].key,'high')
console.log('PASS v6.1.0 planner: protected slots, opt-in school cancellation, deadline/importance ranking, breaks, cap, partial minutes, remaining effort, existing plans and stale slots')
