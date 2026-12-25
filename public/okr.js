const okBtn=(txt,op,id='',key='',cl='')=>'<button type="button" class="'+cl+'" data-okr="'+esc(op)+'" data-id="'+esc(id)+'" data-result="'+esc(key)+'">'+esc(txt)+'</button>'
function okrView(){
 const list=org.okrs||[],open=list.filter(k=>!k.closed)
 return '<section class="card"><div class="line"><div><h2>OKR tổ chức</h2><small>Mục tiêu và kết quả then chốt theo phạm vi được phân quyền.</small></div><div class="line">'+(currentMember().role<5?okBtn('＋ Tạo OKR','create','','','primary'):'')+okBtn('Xuất CSV','export')+'</div></div><div class="stats lifeStats">'+[['Mục tiêu mở',open.length],['Đạt chỉ tiêu',list.filter(k=>OKR.progress(k)===100&&k.results.every(r=>r.current>=r.target)).length],['Quá hạn',open.filter(k=>k.due<businessDay()&&k.results.some(r=>r.current<r.target)).length]].map(([s,n])=>'<div>'+s+'<strong>'+n+'</strong></div>').join('')+'</div></section>'+
 (list.length?list.slice().sort((a,b)=>Number(a.closed)-Number(b.closed)||a.due.localeCompare(b.due)).map(k=>{
  const p=OKR.progress(k)
  return '<article class="card"><div class="line"><div><small>'+esc(staffName(k.by))+' → '+esc(staffName(k.owner))+' · Hạn '+localDay(k.due)+(k.closed?' · Đã kết thúc':'')+'</small><h2>'+esc(k.title)+'</h2></div><b>'+p+'%</b></div>'+goalLinks(k)+'<progress value="'+p+'" max="100"></progress>'+k.results.map(r=>'<div class="row goalRow"><div><b>'+esc(r.title)+'</b><small>'+r.current+'/'+r.target+' '+esc(r.unit)+' · '+Math.min(100,Math.round(r.current/r.target*100))+'%</small><progress value="'+Math.min(100,r.current/r.target*100)+'" max="100"></progress></div>'+(!k.closed&&k.owner===staffId?okBtn('Cập nhật','update',k.id,r.id,'primary'):'')+'</div>').join('')+
  '<div class="line">'+(!k.closed&&k.by===staffId?okBtn('Kết thúc OKR','close',k.id):'')+'</div><details><summary>Lịch sử cập nhật</summary>'+k.history.slice().reverse().map(h=>'<p><small>'+stamp(h.at)+' · '+esc(staffName(h.by))+'</small> '+esc(h.note)+'</p>').join('')+'</details></article>'
 }).join(''):'<section class="card"><p>Chưa có OKR trong phạm vi của bạn.</p></section>')+'<small>Tiến độ OKR = trung bình tỷ lệ đạt từng kết quả (giới hạn 100%). Kết thúc OKR không tự nghiệm thu công việc. Dữ liệu mục tiêu cá nhân không xuất hiện tại đây.</small>'
}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-okr]');if(!el||busy||workPending||tab!==7||!org)return
 const op=el.dataset.okr,k=(org.okrs||[]).find(k=>k.id===el.dataset.id),r=k?.results.find(r=>r.id===el.dataset.result)
 run(async()=>{
  if(op==='create'){
   const owners=[currentMember(),...branch()]
   const kr=(i,required)=>'<fieldset><legend>Kết quả '+i+(required?' (bắt buộc)':' (tùy chọn)')+'</legend><label>Tên chỉ số<input name="kr'+i+'" maxlength="120" '+(required?'required':'')+'></label><div class="grid"><label>Chỉ tiêu<input name="kt'+i+'" type="number" min="0.01" max="1000000" step="0.01" '+(required?'required':'')+'></label><label>Đơn vị<input name="ku'+i+'" maxlength="30" '+(required?'required':'')+'></label></div></fieldset>'
   return modal('Tạo OKR',input('title','Mục tiêu','text','','maxlength=120')+'<label>Người chịu trách nhiệm<select name="to">'+opts(owners.map(m=>[m.id,m.name+' · '+m.unit]),staffId)+'</select></label>'+input('due','Hạn','date',businessDay())+kr(1,true)+kr(2,false)+kr(3,false),async v=>{
    const results=[]
    for(let i=1;i<=3;i++)if(v['kr'+i]||v['kt'+i]||v['ku'+i])results.push({title:v['kr'+i],target:+v['kt'+i],unit:v['ku'+i]})
    await workApi('okrCreate',{title:v.title,to:v.to,due:v.due,results})
   })
  }
  if(op==='export'){
   const rows=[['Mục tiêu','Người giao','Người chịu trách nhiệm','Hạn','Trạng thái','Kết quả then chốt','Chỉ tiêu','Thực tế','Đơn vị','Tiến độ OKR (%)'],...(org.okrs||[]).flatMap(k=>k.results.map(r=>[k.title,staffName(k.by),staffName(k.owner),k.due,k.closed?'Kết thúc':'Đang mở',r.title,r.target,r.current,r.unit,OKR.progress(k)]))]
   const url=URL.createObjectURL(new Blob([Reports.csv(rows)],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='NhipNgay-OKR-'+businessDay()+'.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);return
  }
  if(!k)return
  if(op==='update'&&r)return modal('Cập nhật kết quả','<p>'+esc(k.title)+' · '+esc(r.title)+'</p>'+input('current','Giá trị thực tế','number',r.current,'min=0 max=1000000 step=0.01')+input('note','Minh chứng / ghi chú','text','','maxlength=300'),v=>workApi('okrUpdate',{target:k.id,result:r.id,current:+v.current,note:v.note}))
  if(op==='close')return modal('Kết thúc OKR','<p>'+esc(k.title)+' · '+OKR.progress(k)+'%</p>'+input('note','Lý do / kết luận','text','','maxlength=300'),v=>workApi('okrClose',{target:k.id,note:v.note}))
 })
})
