const assert=require('node:assert/strict'),Local=require('./public/storage-state'),Reports=require('./public/report-core'),shift=require('./public/guide'),W=require('./public/workflow')
assert.equal(Local.clock('{broken'),null)
assert.equal(Local.clock('{"left":-1}'),null)
assert.deepEqual(Local.clock('{"left":120}'),{left:120})
assert.deepEqual(Local.shift('{"days":null}'),{})
assert.equal(Local.sample('{bad').subjects.length,5)
const original={logs:{46388:['Hoàn thành']},subjects:['Môn A'],tasks:[['A',46388,30,'Tự học']],off:{46388:true}}
assert.deepEqual(Local.sample(JSON.stringify(original)),original)
assert.equal(Local.sample('{"tasks":[null,["Việc"]]}').tasks.length,1)
const p={mode:'calendar'},slots=Array(336).fill('Nghỉ ngơi')
slots[48-1]='Công việc' // Monday 05:30 next day
assert(shift(p,1,'05:30',slots))
assert(!shift(p,0,'05:30',slots)) // previous week unknown
slots[48-1]='Nghỉ ngơi';slots[95]='Công việc'
assert(!shift(p,1,'05:30',slots)) // Tuesday night must not count Tuesday morning
assert(shift(p,2,'05:30',slots))
assert(!shift(p,5,'06:30',slots)) // Friday ends 06:00, Saturday starts 07:00
assert.deepEqual(Reports.preset('2026-12-24',1,['2027-01-01','2028-12-31']),{start:'2027-01-01',end:'2027-01-01'})
assert.deepEqual(Reports.preset('2027-01-02',1,['2027-01-01','2028-12-31']),{start:'2027-01-01',end:'2027-01-02'})
assert.deepEqual(Reports.preset('2028-03-01',3),{start:'2028-02-01',end:'2028-02-29'})
assert.deepEqual(Reports.preset('2029-01-05',0,['2027-01-01','2028-12-31']),{start:'2028-12-31',end:'2028-12-31'})
const u=id=>({id,handle:id,name:id})
let o=W.apply(null,u('admin'),{action:'create',name:'Test'})
const action=(id,a,data)=>{o=W.apply(o,u(id),{action:a,version:o.version,...data})}
for(const [id,boss,role] of [['manager','admin',2],['worker','manager',4],['other','admin',3]]){
 action('admin','invite',{handle:id,boss,role,unit:'Unit',digest:id})
 action(id,'join',{digest:id})
}
const task={title:'Test',to:'worker',due:'2027-01-01',priority:1,importance:2}
assert.throws(()=>action('manager','assign',{...task,priority:''}))
assert.throws(()=>action('manager','assign',{...task,importance:[]}))
action('manager','assign',task)
const target=o.tasks[0].id
assert.throws(()=>action('manager','classify',{target,priority:1,importance:null}))
action('worker','take',{target});action('worker','submit',{target,note:'OK'});action('manager','approve',{target})
action('admin','suspend',{target:'worker'})
assert.equal(W.scope(o,'admin').tasks.length,1)
assert.equal(W.scope(o,'manager').tasks.length,1)
assert.equal(W.scope(o,'other').tasks.length,0)
assert.throws(()=>W.scope(o,'worker'))
assert.equal(W.above(o,'manager','worker'),false)
assert.throws(()=>action('manager','assign',task))
console.log('PASS v6.0.1: storage recovery, midnight slots, report bounds, strict priority, suspended member history')
