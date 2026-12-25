const assert=require('node:assert/strict'),W=require('./public/workflow'),C=require('./public/coord-core')
const now=Date.parse('2027-02-08T10:00Z')
let o={version:1,id:'test',name:'Test',audit:[],members:['a','b','c'].map((id,i)=>({id,role:i?4:0,boss:i?'a':'',active:true})),tasks:[],invites:[]}
const act=(id,action,b={},at=now)=>o=W.apply(structuredClone(o),{id},{action,version:o.version,...b},at)
const task={to:'b',priority:1,due:'2027-02-08',title:'Prep',estimate_minutes:90,splittable:false}
act('a','assign',task);act('a','assign',{...task,title:'Split',splittable:true,estimate_minutes:75})
const cfg={target:'b',start:480,end:1020,pause:720,resume:780,cap:480,max:120,threshold:30}
assert.throws(()=>act('c','setShift',cfg));act('a','setShift',cfg)
const offer={minutes:60,kind:'timeoff'}
assert.throws(()=>act('b','offerOT',offer,now-60000))
assert.throws(()=>act('b','offerOT',{...offer,minutes:150}))
act('b','offerOT',offer)
const r=o.overtime[0],target=r.id
assert.deepEqual(r.history.map(h=>h.state),['proposed','pending_approval'])
assert.deepEqual(r.plan.rows.map(x=>x.minutes),[30,30]);assert.equal(r.plan.left[0].minutes,90)
assert.equal(W.scope(o,'c').overtime.length,0)
assert.throws(()=>act('b','rebalanceOT',{target}))
assert.throws(()=>act('c','decideOT',{target,decision:'approved'}))
const saved=structuredClone(o)
act('a','decideOT',{target,decision:'rejected'});assert.throws(()=>act('b','rebalanceOT',{target}))
o=saved;act('a','decideOT',{target,decision:'approved'});act('b','rebalanceOT',{target})
assert.throws(()=>act('b','finishOT',{target,actual:60},now+60000))
act('b','finishOT',{target,actual:25},now+30*60000)
assert.equal(o.overtime[0].actual,25);assert.equal(o.tasks[0].state,0)
act('b','offerOT',{minutes:30,kind:'effort'},now+86400000)
assert.equal(o.overtime[1].state,'approved')
assert.equal(C.on(cfg,730),false)
console.log('PASS shift, OT consent, review, rejection, unsplit, actual time and privacy')
