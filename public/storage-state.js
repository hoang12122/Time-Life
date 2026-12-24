// A corrupt optional browser preference must not prevent the app from opening.
const LocalState=(()=>{
 function object(value){return !!value&&typeof value==='object'&&!Array.isArray(value)}
 function parse(raw,fallback,validate=()=>true){
  try{const value=JSON.parse(raw);return raw!==null&&raw!==undefined&&validate(value)?value:fallback}catch{return fallback}
 }
 function sample(raw){
  const fallback={logs:{},subjects:['Tiếng Anh','Kỹ năng viết','Tin học','Quản trị','Kinh tế'],tasks:[],off:{}}
  const value=parse(raw,fallback,object)
  return {logs:object(value.logs)?value.logs:fallback.logs,subjects:Array.isArray(value.subjects)&&value.subjects.every(v=>typeof v==='string')?value.subjects:fallback.subjects,tasks:Array.isArray(value.tasks)?value.tasks.filter(v=>Array.isArray(v)&&typeof v[0]==='string'):fallback.tasks,off:object(value.off)?value.off:fallback.off}
 }
 function clock(raw){return parse(raw,null,v=>object(v)&&(Number.isFinite(v.until)&&v.until>0||Number.isFinite(v.left)&&v.left>0))}
 function shift(raw){return parse(raw,{},v=>object(v)&&(!('days'in v)||Array.isArray(v.days))&&(!('mode'in v)||['auto','calendar','custom','off'].includes(v.mode)))}
 return {parse,sample,clock,shift}
})()
if(typeof module!=='undefined')module.exports=LocalState
