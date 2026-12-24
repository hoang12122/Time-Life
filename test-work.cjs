const assert=require('node:assert/strict'),{apply,scope}=require('./public/workflow')
const u=i=>({id:'u'+i,name:'Test '+i,handle:'user'+i})
let o=apply(null,u(0),{action:'create',name:'Demo'})
function act(i,action,data={}){let t=structuredClone(o);o=apply(t,u(i),{action,version:o.version,...data})}
for(let i=1;i<=6;i++){
 const boss=u(i===6?2:i===5?0:i-1).id
 act(0,'invite',{handle:u(i).handle,unit:'Test',role:i===6?3:i,boss,digest:'secret'+i})
 assert.throws(()=>act(7,'join',{digest:'secret'+i}))
 act(i,'join',{digest:'secret'+i})
}
assert.throws(()=>scope(o,'u9'));assert.throws(()=>act(3,'invite',{}))
let values={title:'Test',priority:1,due:'2027-11-12'}
const assign=(i,j,parent='',due=values.due)=>act(i,'assign',{...values,to:u(j).id,target:parent,due})
assign(1,2);const root=o.tasks[0].id
assert.throws(()=>assign(2,1));assert.throws(()=>assign(2,3,root));assert.throws(()=>assign(1,5))
act(2,'take',{target:root});assert.throws(()=>assign(2,3,root,'2027-11-13'));assign(2,3,root)
const mid=o.tasks[1].id;act(3,'take',{target:mid});assign(3,4,mid)
const leaf=o.tasks[2].id
assert.throws(()=>act(4,'take',{target:leaf,version:1}));assert.throws(()=>act(6,'take',{target:leaf}))
assert.throws(()=>act(2,'submit',{target:root,note:'early'}));assert.equal(scope(o,'u6').tasks.length,0);assert.equal(scope(o,'u5').tasks.length,0);assert.equal(scope(o,'u4').tasks.length,1)
assert.equal(scope(o,'u1').tasks.length,3)
act(4,'take',{target:leaf});act(4,'update',{target:leaf,percent:60})
const result={target:leaf,note:'Work'}
act(4,'submit',result);assert.throws(()=>act(4,'approve',result));assert.throws(()=>act(1,'approve',result))
act(3,'revise',result);act(4,'submit',result);act(3,'approve',result)
act(3,'submit',{...result,target:mid});act(2,'approve',{target:mid})
act(2,'submit',{...result,target:root});act(1,'approve',{target:root})
assert(o.tasks.every(t=>t.state===4&&t.percent===100))
act(0,'suspend',{target:'u4'});assert.throws(()=>scope(o,'u4'));act(0,'restore',{target:'u4'})
console.log('PASS workflow: hierarchy, scope, approval, stale writes, suspension')
