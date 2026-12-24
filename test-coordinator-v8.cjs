const assert=require('node:assert/strict'),C=require('./public/coordinator-core'),B=require('./public/bridge-core'),P=require('./public/planner-core'),Life=require('./public/life-core')
const d=B.serial('2027-02-08'),s=C.empty(),a=C.abs
assert.equal(C.weekday(d),0)
const own=C.personal(d,s,['Toán'],{},false)
assert.equal(own.reduce((n,x)=>n+x.end-x.start,0),1440)
const work=[{start:a(d,480),end:a(d,720),kind:'work',title:'Ca sáng',org:'o'},{start:a(d,720),end:a(d,780),kind:'break',title:'Nghỉ trưa',org:'o'},{start:a(d,780),end:a(d,1020),kind:'work',title:'Ca chiều',org:'o'}]
let merged=C.merge(d,own,work)
for(const [minute,kind] of [[0,'sleep'],[360,'meal'],[465,'basework'],[490,'work'],[730,'break'],[1005,'work'],[1030,'basework'],[1155,'school'],[1335,'sleep']])assert.equal(merged.find(x=>x.start<=a(d,minute)&&x.end>a(d,minute)).kind,kind)
assert.equal(C.metrics(d,merged,s).sleep,480);assert.equal(C.metrics(d,merged,s).work,480)
assert.equal(merged.reduce((n,x)=>n+x.end-x.start,0),1440)
assert(!merged.some(x=>x.conflict))
const ot={start:a(d,1150),end:a(d,1180),kind:'ot',title:'OT',org:'o'}
assert(C.merge(d,own,[...work,ot]).some(x=>x.conflict&&x.own[0].title==='Toán'))
assert(C.merge(d,own,[...work,{...work[0],org:'other'}]).some(x=>x.conflict))
const off={[d]:true};assert.equal(C.slots(d,1,s,[],off,false).length,0)
assert.deepEqual(C.slots(d,1,s,[],off,true).map(x=>x.start),[1140,1170,1200])
const free={id:'e',day:d,start:1140,end:1290,kind:'free',title:'Hủy học'}
s.exceptions.push(free);const v=C.validate(s)
assert.deepEqual(C.slots(d,1,v,[],{},false).map(x=>x.start),[1140,1170,1200])
assert.equal(C.personal(d,C.empty(),[],{}).find(x=>x.start===a(d,1140)).kind,'school')
assert.throws(()=>C.validate({...s,exceptions:[{...free,start:1320,end:1440}]}))
assert.throws(()=>C.validate({...s,exceptions:[free,{...free,id:'f',start:1170}]}))
const h={...s,health:{[d]:{sleep:420,energy:'normal'}}}
assert.deepEqual(C.slots(d,1,C.validate(h),[],{},false),[])
assert.deepEqual(C.slots(d,1,v,[],{},false,{[d]:true}),[])
assert(!C.slots(d+5,2,s,[],{},false).some(x=>x.start<570))
const actual={id:'a',day:d,start:1140,end:1170,kind:'study',title:'Đã học'}
const logged=C.validate({...s,actual:[actual]})
assert(!C.slots(d,1,logged,[],{},false).some(x=>x.start===1140))
assert.equal(C.metrics(d,merged,logged).actual,30)
assert.throws(()=>C.validate({...s,actual:[actual,{...actual,id:'b'}]}))
const base={sample:{subjects:[],off:{},logs:{},tasks:[]},plans:[],goals:[],prefs:{}}
assert.deepEqual(Life.snapshot({...base,schedule8:v}).schedule8,v)
assert(!('schedule8' in Life.snapshot(base)))
const result=P.generate({tasks:[{key:'1',title:'T',due:d,minutes:200,priority:5,goal:4}],slots:C.slots(d,14,v,[],{},false),entries:[],cap:90,nowDay:d,nowMinute:0,strictDeadline:true})
assert(result.proposed.every(x=>x.day===d));assert(result.proposed.reduce((n,x)=>n+x.effort,0)<=90);assert(result.remaining.length===1)
assert.deepEqual(P.generate({tasks:[{key:'1',title:'T',due:d-1,minutes:30}],slots:C.slots(d,14,v,[],{},false),entries:[],cap:90,nowDay:d,nowMinute:0,strictDeadline:true}).proposed,[])
console.log('PASS V8 Coordinator: full-day coverage, real shifts, lunch, commute, school, sleep, conflict, OT, explicit released slots, rest reserve, fatigue, actual, strict deadline, validated snapshot')
