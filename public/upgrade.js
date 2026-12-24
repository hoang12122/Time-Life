function identityPanel(){
 if(window.NH_NATIVE)return '<p>Đăng nhập Google và Microsoft hiện dùng trên trình duyệt.</p>'
 const list=oauth.signIn||[]
 return '<div class="line">'+['google','microsoft'].map(k=>list.includes(k)?'<a class="button" href="/api/identity?provider='+k+'">Tiếp tục với '+(k==='google'?'Google':'Microsoft')+'</a>':'').join('')+'</div><p>'+(list.length?'Lần đầu tiếp tục sẽ tạo hồ sơ mới. Tài khoản dùng mật khẩu vẫn độc lập.':'Đăng nhập Google/Microsoft chưa được cấu hình trên máy chủ.')+'</p>'
}
const academic=()=>Life.academic(lifeJSON('academic',{courses:[],exams:[]},x=>!!x))
const academicId=i=>'MH'+String(i+1).padStart(2,'0')
function studyPanel(){
 const a=academic()
 return '<section class="card"><div class="line"><h2>Môn học của tôi</h2>'+v8Action('Thêm môn','course',-1,'primary')+'</div><p>Năm dòng đầu tương ứng lớp tối từ thứ Hai đến thứ Sáu. Bạn có thể đặt tên từng môn.</p>'+Array.from({length:Math.max(5,demo.subjects.length)},(_,i)=>{
 const c=a.courses.find(x=>x.i===i)
 return '<div class="row"><div><b>'+academicId(i)+' · '+esc(demo.subjects[i]||'Chưa đặt tên')+'</b><small style="display:block">'+esc([i<5?days[i]:'',c?.teacher,c?.room,c?.note].filter(Boolean).join(' · '))+'</small></div><div class="line">'+v8Action('Sửa môn','course',i)+(demo.subjects[i]?v8Action('Thêm lịch thi','exam',i):'')+'</div></div>'
 }).join('')+'</section><section class="card"><div class="line"><h2>Lịch thi và ôn tập</h2>'+btn('Lập kế hoạch tự học','t9')+'</div>'+ (a.exams.map(e=>'<div class="row"><div><b>'+esc(demo.subjects[e.i])+' · '+esc(e.title)+'</b><p>'+date(e.day)+' · '+planTime(e.start)+'–'+planTime(e.end)+' · '+esc(e.room)+'</p><small>Ôn '+e.minutes+' phút trước ngày thi</small></div>'+v8Action('Hủy lịch thi','cancelExam',e.id)+'</div>').join('')||'<p>Chọn môn để thêm buổi thi. Trợ lý sẽ dành thời gian ôn trước ngày thi.</p>')+'</section>'
}
function examRows(d){return academic().exams.filter(e=>e.day===d).map(e=>({...e,kind:'school',title:'Thi '+demo.subjects[e.i]+' · '+e.title+' · '+e.room,source:'exam',start:d*1440+e.start,end:d*1440+e.end}))}
function academicDay(d,rows){
 for(const exam of examRows(d))rows=[...rows.flatMap(x=>!Coordinator.over(x,exam)?[x]:[...(x.start<exam.start?[{...x,end:exam.start}]:[]),...(x.end>exam.end?[{...x,start:exam.end}]:[])]),exam].sort((a,b)=>a.start-b.start)
 return rows
}
function examTasks(){return academic().exams.map(e=>({...planTask('exam:'+e.id,'Ôn thi '+demo.subjects[e.i]+' · '+e.title,e.day-1,e.minutes,5,5),key:'exam:'+e.id}))}
function editAcademic(op,id){
 const a=academic(),key=lifeUid(),initial=JSON.stringify(a),i=+id===-1?Math.max(5,demo.subjects.length):+id
 const saveData=()=>{if(file||key!==lifeUid()||JSON.stringify(academic())!==initial)throw Error('Dữ liệu đã thay đổi. Hãy tải lại.');lifeSet('academic',Life.academic(a));planReady=false;planDraft=[]}
 const optional=(name,label,value='')=>input(name,label,'text',value,'maxlength=120').replace(' required ',' ')
 if(op==='course'){
  if(i>=15)throw Error('Danh mục đã đủ 15 môn.')
  const c=a.courses.find(x=>x.i===i)
  return modal('Thông tin môn '+academicId(i),input('name','Tên môn','text',demo.subjects[i]||'','maxlength=80')+optional('teacher','Giảng viên',c?.teacher)+optional('room','Phòng học',c?.room)+optional('note','Tài liệu / ghi chú',c?.note),v=>{
   if(!v.name.trim())throw Error('Cần nhập tên môn.')
   a.courses=a.courses.filter(x=>x.i!==i);a.courses.push({i,teacher:v.teacher,room:v.room,note:v.note});saveData();demo.subjects[i]=v.name.trim();save()
  })
 }
 if(op==='cancelExam'){
  if(!confirm('Bỏ lịch thi và đề xuất ôn tập? Các phiên đã xác nhận sẽ được giữ để bạn xem lại.'))return
  a.exams=a.exams.filter(e=>e.id!==id);saveData();return render()
 }
 return modal('Lịch thi · '+esc(demo.subjects[i]),input('title','Tên bài thi','text','Cuối kỳ','maxlength=80')+input('date','Ngày thi','date',fmt(day))+input('start','Giờ thi','time','19:00')+input('end','Giờ kết thúc','time','20:30')+input('room','Địa điểm','text',a.courses.find(x=>x.i===i)?.room||'','maxlength=120')+input('minutes','Tổng số phút cần ôn','number',120,'min=1 max=10000'),async v=>{
  const e={id:crypto.randomUUID(),i,title:v.title,day:num(v.date),start:Workday.hm(v.start),end:Workday.hm(v.end),room:v.room,minutes:+v.minutes}
  a.exams.push(e);Life.academic(a)
  const span={start:e.day*1440+e.start,end:e.day*1440+e.end}
  const hit=Coordinator.personal(e.day,v8Schedule(),demo.subjects,demo.off).filter(x=>Coordinator.over(x,span))
  if(hit.some(x=>['sleep','meal'].includes(x.kind)))throw Error('Trùng giờ ngủ hoặc ăn. Kiểm tra lại giờ thi.')
  const views=await bridgeRead()
  if((Bridge.work(views,guideUser(),e.day,e.day).some(x=>Coordinator.over(x,span))||hit.some(x=>!['school','study','free'].includes(x.kind))||planEntries().some(x=>x.day===e.day&&x.state==='planned'&&Coordinator.over(e,{start:x.start,end:x.start+30})))&&!confirm('Trùng lịch đã có. Vẫn ghi nhận lịch thi để chủ động sắp xếp?'))return
  saveData()
 })
}
function exceptionRow(e){
 const code={personal:'CN',basework:'CV',sport:'TT',study:'TH',free:'FREE',rest:'NN'}[e.kind]
 if(!code||e.start%30||e.end%30||e.end>=1440||e.day<46388||e.day>47118||/^[=+@-]/.test(e.title))return null
 return [e.day,e.start/1440,e.end/1440,code,e.title]
}
async function syncExceptions(){
 const source=file,owner=lifeUid(),rows=v8Schedule().exceptions
 if(!source?.edit||!social.me)throw Error('Cần đăng nhập và bật quyền ghi cho tệp đang mở.')
 if(!rows.length)throw Error('Chưa có ngoại lệ trong lịch của tài khoản này.')
 const guard=()=>{if(file!==source||!source.edit||lifeUid()!==owner||JSON.stringify(v8Schedule().exceptions)!==JSON.stringify(rows))throw Error('Nguồn đã thay đổi. Dừng đồng bộ.')}
 const items=rows.map(e=>({e,row:exceptionRow(e)})),ok=items.filter(x=>x.row)
 if(!ok.length)throw Error('Chưa có dòng phù hợp mẫu V2.0. Kiểm tra mã môn, năm và bước 30 phút.')
 if(!confirm('Ghi ngoại lệ vào '+source.name+'? Nội dung bên dưới sẽ xuất hiện trong tệp, kể cả với người được chia sẻ.\n'+ok.map(({e})=>date(e.day)+' '+planTime(e.start)+'–'+planTime(e.end)+' '+e.title).join('\n')))return
 let added=0,duplicate=0,blocked=items.length-ok.length
 for(const {row} of ok){
  guard()
  if((await read(cfg,'C8'))[0][0]==='Đã xác nhận')throw Error('Tuần đang khóa. Đã ghi '+added+' dòng. Hãy xem đề xuất trước khi sửa.')
  const data=await read(ex,'B6:F105');guard()
  if(data.some(r=>+r[0]===row[0]&&Math.abs(r[1]-row[1])<1e-8&&Math.abs(r[2]-row[2])<1e-8&&r[3]===row[3]&&r[4]===row[4])){duplicate++;continue}
  if(data.some(r=>+r[0]===row[0]&&r[1]<row[2]-1e-8&&r[2]>row[1]+1e-8)){blocked++;continue}
  const i=data.findIndex(r=>r.length===5&&r.every(v=>v===''))
  if(i<0)throw Error('Không còn dòng trống. Đã ghi '+added+' dòng.')
  await write(ex,'B'+(6+i)+':F'+(6+i),[data[i]],[row]);added++
 }
 tell('Đã ghi '+added+' · Đã có '+duplicate+' · Bỏ qua do trùng hoặc không tương thích '+blocked,blocked>0)
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-v8]');if(!b||busy)return
 const op=b.dataset.v8
 if(op==='font'){localStorage.largeText=localStorage.largeText==='1'?'0':'1';document.documentElement.classList.toggle('largeText',localStorage.largeText==='1');return}
 if(op==='sheetSync')return run(syncExceptions)
 if(!file&&['course','exam','cancelExam'].includes(op))run(()=>editAcademic(op,b.dataset.id))
})
// Stash only an opt-in personal snapshot. A worker cannot read localStorage.
let queueTail=Promise.resolve()
function queuePersonal(){
 if(window.NH_NATIVE||!navigator.serviceWorker||!window.caches||lifeUid()==='guest')return
 const uid=lifeUid(),key='/_private/pending/'+encodeURIComponent(uid),meta=lifeMeta()
 queueTail=queueTail.catch(()=>{}).then(async()=>{
  const cache=await caches.open('nh-private-outbox')
  if(uid!==lifeUid()||!lifeMeta().enabled||lifeConflict||meta.base===null)return cache.delete(key)
  const data=lifeSnapshot()
  if(JSON.stringify(data)===meta.base)return cache.delete(key)
  await cache.put(key,new Response(JSON.stringify({uid,base:meta.base,data,expires:Date.now()+86400000})))
  const reg=await navigator.serviceWorker.ready
  if(reg.sync)await reg.sync.register('nh-personal')
 }).catch(()=>{})
}
function syncVisible(){
 if(document.hidden||busy||dlg.open||lifeConflict||lifeSyncing||!lifeMeta().enabled||lifeUid()==='guest')return
 run(()=>lifeSync())
}
window.addEventListener('online',syncVisible)
document.addEventListener('visibilitychange',()=>document.hidden?queuePersonal():syncVisible())
window.addEventListener('pageshow',syncVisible)
document.documentElement?.classList.toggle('largeText',localStorage.largeText==='1')
