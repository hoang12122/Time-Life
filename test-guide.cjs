const check=require('node:assert/strict'),shift=require('./public/guide.js'),W=require('./public/workflow.js')
const p={start:'08:00',pause:'12:00',resume:'13:00',end:'17:00',mode:'auto'}
for(const t of ['08:00','11:59','13:00','16:59'])check(shift(p,1,t))
for(const t of ['07:59','12:00','12:59','17:00','22:00'])check(!shift(p,1,t))
check(!shift(p,6,'09:00'))
const slots=Array(336).fill('Nghỉ ngơi')
slots[4]='Công việc'
check(shift(p,0,'08:00',slots));check(!shift(p,0,'08:30',slots))
check(!shift({...p,mode:'off'},0,'08:00',slots))
check(shift({...p,mode:'custom',days:['6']},6,'09:00',slots))
const a={id:'a',priority:0,importance:2,due:'2027-06-01',state:1,to:'me'},b={...a,id:'b',priority:1,importance:0}
check.deepEqual([b,a].sort(W.rank(a.due)),[a,b])
const o={members:[{id:'me',active:true}],tasks:[a,{...b,parent:'a',to:'staff',from:'me',state:2}]}
check.deepEqual(W.agenda(o,'me').map(t=>t.id),['b'])
console.log('PASS guide')
