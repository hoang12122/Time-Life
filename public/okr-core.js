const OKR=(()=>{
 const need=(ok,msg='Không có quyền thao tác OKR.')=>{if(!ok)throw Error(msg)}
 const text=(x,n)=>{need(typeof x==='string'&&x.trim()&&x.length<=n,'Kiểm tra nội dung OKR.');return x.trim()}
 const date=x=>{need(typeof x==='string'&&/^20\d\d-\d\d-\d\d$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x,'Hạn không hợp lệ.');return x}
 const number=(x,min)=>{need(typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=1000000,'Chỉ số không hợp lệ.');return x}
 const progress=o=>o.results.every(k=>k.current>=k.target)?100:Math.min(99,Math.floor(o.results.reduce((n,k)=>n+Math.min(100,k.current/k.target*100),0)/o.results.length))
 const visible=(o,id,above)=>(o.okrs||[]).filter(k=>k.owner===id||k.by===id||above(o,id,k.owner,!!k.closed))
 function apply(o,me,b,above,now,uid){
  const entries=o.okrs||[],k=entries.find(x=>x.id===b.target),owner=o.members.find(m=>m.id===b.to&&m.active&&m.role<5)
  need(me.role<5)
  if(b.action==='okrCreate'){
   need(owner&&(owner.id===me.id||me.role<4&&above(o,me.id,owner.id)),'Chỉ giao OKR cho bản thân hoặc người thuộc cấp dưới.')
   need(entries.length<200&&Array.isArray(b.results)&&b.results.length>=1&&b.results.length<=5,'Mỗi OKR cần 1–5 kết quả then chốt.')
   const record={id:uid(),title:text(b.title,120),due:date(b.due),owner:owner.id,by:me.id,created:now,closed:false,results:b.results.map(r=>({id:uid(),title:text(r.title,120),unit:text(r.unit,30),target:number(r.target,0.01),current:0})),history:[{by:me.id,at:now,note:'Tạo mục tiêu'}]}
   if(!o.okrs)o.okrs=entries
   entries.push(record)
  }else{
   need(k&&!k.closed)
   if(b.action==='okrUpdate'){
    need(k.owner===me.id,'Chỉ người chịu trách nhiệm cập nhật kết quả.')
    const r=k.results.find(r=>r.id===b.result);need(r)
    const current=number(b.current,0),note=text(b.note,300)
    r.current=current;k.history.push({by:me.id,at:now,note:r.title+': '+current+' '+r.unit+' · '+note})
   }else if(b.action==='okrClose'){
    need(k.by===me.id,'Chỉ người giao OKR được kết thúc mục tiêu.')
    const note=text(b.note,300);k.closed=true;k.history.push({by:me.id,at:now,note:'Kết thúc · '+note})
   }else need(false)
  }
  o.version++;return o
 }
 return {visible,apply,progress}
})()
if(typeof module!=='undefined')module.exports=OKR
