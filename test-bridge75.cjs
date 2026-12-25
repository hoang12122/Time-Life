const assert=require('node:assert/strict'),B=require('./public/bridge-core'),D=require('./public/workday-core')
const day='2027-02-08',m=B.serial(day),a=(d,n)=>B.absolute(d,n),org={id:'A',name:'Công ty A',members:[{id:'me',role:4}],days:[],overtime:[]}
const list=[org],get=(d=m,z=d)=>B.work(list,'me',d,z)
assert.deepEqual(get().map(x=>[x.start-a(m,0),x.end-a(m,0),x.kind]),[[480,720,'work'],[720,780,'break'],[780,1020,'work']])
assert.equal(B.work([],'me',m,m).length,0)
assert.equal(get(m+5).length,0)
const blocks=[{label:'06:30 – 18:30\nĐi làm',color:'#dcebfa'},{label:'19:00 – 21:30\nHọc Toán',color:'#e9ddf8'},{label:'22:00 – 06:00\nNgủ',color:'#e0e4fa'}]
const p=B.personal(blocks,m,[{day:m,start:900,title:'Học thêm',state:'planned',id:'focus'}])
assert.deepEqual(B.conflicts(p,get()).map(x=>x.title),['Học thêm'])
assert.deepEqual(B.freeSlots([{day:m,start:480},{day:m,start:720},{day:m,start:1020},{day:m,start:1140}],get()).map(s=>s.start),[1020,1140])
assert.equal(B.current(p,get(),a(m,730)).active.kind,'break')
org.days.push({day,by:'me',shift:{start:1200,end:1800,pause:1560,resume:1590,off:false,cap:570}})
assert.deepEqual(B.conflicts(p,get()).map(x=>x.title),['Học Toán','Ngủ'])
assert.equal(get(m+1)[0].start,a(m,1200))
assert.equal(B.freeSlots([{day:m+1,start:330}],get(m+1)).length,0)
org.days[0].shift={off:true}
assert.equal(get().length,0)
org.overtime=[{by:'me',day,state:'approved',start:D.at(day,1140),minutes:60},{by:'other',day,state:'rebalanced',start:D.at(day,1140),minutes:60}]
assert.equal(get().length,0)
org.overtime[0].state='rebalanced'
assert.equal(get()[0].start,a(m,1140));assert.equal(B.conflicts(p,get())[0].title,'Học Toán')
org.overtime[0].state='finished';org.overtime[0].actual=15;assert.equal(get()[0].end,a(m,1155))
assert.equal(B.work(list,'other',m,m).length,0)
org.days.push({day:D.plus(day,5),by:'me',shift:{start:480,end:720,pause:600,resume:630,cap:210,off:false}})
assert.equal(get(m+5).length,3)
console.log('PASS bridge: dual calendars, sleep, study, actual shift override, night, weekend, approved vs started OT, focus collisions and slot filtering')
