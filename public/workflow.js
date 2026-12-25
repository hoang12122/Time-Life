const Workflow=(()=>{
const D=typeof module!=='undefined'?require('./workday-core.js'):Workday
const C=typeof module!=='undefined'?require('./coord-core.js'):Coord
const S=typeof module!=='undefined'?require('./smart-core.js'):Smart
const Objectives=typeof module!=='undefined'?require('./okr-core.js'):OKR
const Projects=typeof module!=='undefined'?require('./project-core.js'):ProjectCore
const roles=['Quản trị tổ chức','Giám đốc','Trưởng phòng','Tổ trưởng','Nhân viên','Khách'],states=['Chờ nhận','Đang làm','Chờ duyệt','Cần bổ sung','Đã duyệt','Đã hủy'],levels=['Bình thường','Cao','Khẩn']
const uid=()=>crypto.randomUUID(),need=(ok,msg='Bạn không có quyền thực hiện thao tác này.')=>{if(!ok)throw Error(msg)}
const str=(v,n,optional=false)=>{need(typeof v==='string'&&v.length<=n&&(optional||v.trim()),'Kiểm tra nội dung và độ dài trường nhập.');return v.trim()}
function above(o,manager,id,includeInactive=false){
 for(let i=0;i<6;i++){let m=o.members.find(x=>x.id===id&&(includeInactive||x.active));if(!m?.boss)return false;if(m.boss===manager)return true;id=m.boss}
 return false
}
function scope(o,user){
 const m=o.members.find(x=>x.id===user&&x.active);need(m)
 const tasks=o.tasks.filter(t=>t.to===user||t.from===user||above(o,user,t.to)||(t.state>=4&&above(o,user,t.to,true)))
 const members=o.members.filter(x=>x.id===user||m.role===0||above(o,user,x.id)||above(o,x.id,user)||tasks.some(t=>[t.from,t.to].includes(x.id)))
 return {id:o.id,name:o.name,version:o.version,days:D.visible(o,m,above),overtime:C.visible(o,m),members,tasks:tasks.map(t=>({...t,blocked:S.blocked(o,t)})),incoming:m.role<4?S.shared(o,user,tasks,above):[],projects:Projects.visible(o,user,above,tasks),reportSchedule:o.reportSchedules?.[user]||'off',periodicReports:m.role<4?Projects.reports(o,user,tasks):[],okrs:Objectives.visible(o,user,above),invites:m.role===0?o.invites.map(({digest,...i})=>i):[],domainSecurity:m.role===0?{active:o.domainPolicy||null,draft:o.domainDraft||null}:null,audit:m.role===0?o.audit.slice(-80):[]}
}
const weights=['Thông thường','Quan trọng','Rất quan trọng']
const enumIndex=(v,list)=>{if(typeof v==='string'&&/^\d+$/.test(v))v=Number(v);need(Number.isInteger(v)&&v>=0&&v<list.length,'Mức ưu tiên hoặc quan trọng không hợp lệ.');return v}
function score(t,day){
 const left=(Date.parse(t.due)-Date.parse(day))/86400000
 return t.priority*30+(t.importance??0)*25+(left<0?50:left===0?40:left===1?25:left<=3?10:0)+(t.state===3?5:0)
}
function rank(day){return (a,b)=>score(b,day)-score(a,day)||a.due.localeCompare(b.due)||b.priority-a.priority||a.num-b.num}
function agenda(o,id){
 const weight=C.path(o),shift=C.policy(o.members.find(m=>m.id===id)),calendar=(o.days||[]).filter(x=>x.by===id).map(x=>({day:x.day,shift:x.shift,events:x.events.filter(e=>!e.canceled).map(e=>[e.start,e.end])})),tasks=scope(o,id).tasks,waiting=new Set(tasks.filter(t=>t.state<4).map(t=>t.parent))
 return tasks.filter(t=>!waiting.has(t.id)&&!t.blocked&&((t.to===id&&[0,1,3].includes(t.state))||(t.from===id&&t.state===2))).map(t=>({org:o.id,name:o.name,id:t.id,num:t.num,title:t.title,priority:t.priority,importance:t.importance??0,state:t.state,due:t.due,start:t.start,shift,calendar,otToday:(o.overtime||[]).some(r=>r.by===id&&r.day===C.clock(Date.now()).day),hard:t.hard,minutes:t.state===2?30:Math.ceil(C.duration(t)*(100-t.percent)/100),splittable:t.safety?false:t.splittable,...weight(t)}))
}
function apply(o,u,b,now=Date.now()){
 let action=b.action
 if(action==='create')return {id:uid(),name:str(b.name,80),version:1,members:[{...u,unit:'Ban quản trị',role:0,boss:'',active:true}],tasks:[],invites:[],audit:[{at:now,by:u.id,note:'Tạo tổ chức'}]}
 need(o,'Không tìm thấy tổ chức.')
 const by=u.id,member=id=>o.members.find(x=>x.id===id&&x.active),me=member(by),audit=note=>o.audit.push({at:now,by,note})
 if(action==='join'){
 const inv=o.invites.find(i=>i.digest===b.digest&&i.until>now)
 need(inv&&inv.handle===u.handle&&!me&&member(inv.boss),'Mã mời hết hạn, không đúng tài khoản hoặc đã được dùng.')
 o.invites=o.invites.filter(i=>i!==inv)
 const entry={...u,role:inv.role,unit:inv.unit,boss:inv.boss,active:true}
 const past=o.members.find(x=>x.id===by)
 need(!past,'Tài khoản đã có lịch sử tại tổ chức này. Quản trị viên có thể mở lại quyền.')
 o.members.push(entry);audit(u.handle+' tham gia · '+roles[entry.role])
 }else{
 need(me);need(o.version===b.version,'Có thay đổi mới. Hãy làm mới trước khi thao tác.')
 if(D.actions.includes(action))return D.apply(o,me,b,now,uid,above)
 if(action==='offerOT'||action==='rebalanceOT'){
 const ctx=D.context(o,me,now)
 need(!ctx.p.off&&!ctx.r.shift,'Ca ngoại lệ hoặc ngày nghỉ không tự đề xuất OT.')
 const d=D.plan(o,me,now)
 need(d.atRisk.length||d.free<0,'Chưa có việc cần xử lý gấp trong ca.')
 }
 if(C.actions.includes(action))return C.apply(o,me,b,now,uid,above)
 if(S.actions.includes(action))return S.apply(o,me,b,above,now,uid,scope)
 if(['projectCreate','projectUpdate','projectClose','projectLink','reportConfig','reportClose'].includes(action))return Projects.apply(o,me,b,above,now,uid,scope)
 if(['okrCreate','okrUpdate','okrClose'].includes(action))return Objectives.apply(o,me,b,above,now,uid)
 if(['invite','revoke','suspend','restore','transfer'].includes(action)){
 need(me.role===0)
 if(action==='invite'){
 const handle=str(b.handle,24).toLowerCase(),boss=member(b.boss),role=Number(b.role)
 need(/^[a-z0-9_]{3,24}$/.test(handle)&&!o.members.some(x=>x.handle===handle),'Tên tài khoản không hợp lệ hoặc đã là thành viên.')
 need(boss&&boss.role<4&&Number.isInteger(role)&&role>boss.role&&role<=5,'Chọn người quản lý ở cấp cao hơn.')
 o.invites=o.invites.filter(i=>i.until>now&&i.handle!==handle)
 o.invites.push({id:uid(),handle,unit:str(b.unit,60),role,boss:boss.id,digest:b.digest,until:now+172800000})
 audit('Tạo lời mời @'+handle+' · '+roles[role])
 }else if(action==='revoke'){
 const i=o.invites.find(x=>x.id===b.target);need(i);o.invites=o.invites.filter(x=>x!==i);audit('Thu hồi lời mời @'+i.handle)
 }else{
 const x=o.members.find(x=>x.id===b.target);need(x&&x.role!==0)
 const busy=(o.overtime||[]).some(r=>r.by===x.id&&(r.state==='rebalanced'||r.day===C.clock(now).day&&['pending_approval','approved'].includes(r.state)))||(o.periodicReports||[]).some(r=>r.review?.state==='waiting'&&(r.by===x.id||r.review.chain.includes(x.id)||o.tasks.some(t=>t.to===x.id&&r.taskIds.includes(t.id))))||o.tasks.some(t=>(t.to===x.id||t.from===x.id)&&t.state<4)||(o.okrs||[]).some(k=>!k.closed&&(k.owner===x.id||k.by===x.id))||(o.projects||[]).some(p=>!p.closed&&(p.owner===x.id||p.by===x.id))||o.members.some(y=>y.active&&y.boss===x.id)
 if(action==='restore'){need(!x.active&&member(x.boss)&&member(x.boss).role<x.role,'Kiểm tra quản lý trực tiếp trước khi khôi phục.');x.active=true}
 else{
 need(x.active&&!busy,'Cần xử lý việc còn mở và chuyển cấp dưới sang quản lý khác trước.')
 if(action==='suspend')x.active=false
 else{const boss=member(b.boss),role=Number(b.role);need(boss&&boss.id!==x.id&&boss.role<4&&role>boss.role&&Number.isInteger(role)&&role<=5);Object.assign(x,{role,boss:boss.id,unit:str(b.unit,60)})}
 o.invites=o.invites.filter(i=>i.boss!==x.id)
 }
 audit((action==='transfer'?'Đổi phân công':x.active?'Khôi phục':'Tạm ngừng')+' @'+x.handle+' · '+roles[x.role])
 }
 }else{
 need(me.role<5)
 const task=o.tasks.find(t=>t.id===b.target),to=member(b.to)
 const date=(v)=>{need(typeof v==='string'&&/^20\d\d-\d\d-\d\d$/.test(v)&&isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v,'Hạn không hợp lệ.');return v}
 const create=action==='assign'
 let t=task
 if(create){
 need(me.role<4&&to&&to.role<5&&above(o,by,to.id),'Chỉ được giao cho nhân viên thuộc nhánh cấp dưới.')
 if(b.target)need(task&&task.to===by&&[1,3].includes(task.state)&&b.due<=task.due,'Hãy nhận việc trước, hạn việc con không được vượt hạn việc cha.')
 const priority=enumIndex(b.priority,levels),importance=enumIndex(b.importance??0,weights)
 const project=Projects.assignment(o,me,b,task,above)
 const estimate_minutes=C.integer(b.estimate_minutes??30,1,120000)
 need([true,false,'yes','no',undefined].includes(b.splittable))
 if(b.byTime)D.hm(b.byTime)
 t={byTime:b.byTime||'',safety:b.safety==='yes',skill:str(b.skill||'',50,true),factor:C.factor(o,to.id),estimate_minutes,hours:b.estimate_minutes==null?undefined:estimate_minutes/60,splittable:b.splittable!==false&&b.splittable!=='no',hard:b.hard==='yes'||b.hard===true,project,id:uid(),num:o.tasks.length+1,title:str(b.title,120),detail:str(b.detail||'',1600,true),due:date(b.due),priority,importance,from:by,to:to.id,parent:task?.id||'',state:0,percent:0,history:[],created:now}
 o.tasks.push(t)
 }else need(t&&(t.from===by||t.to===by||above(o,by,t.to)))
 const owner=t.from===by,worker=t.to===by,children=o.tasks.filter(x=>x.parent===t.id&&x.state!==5),active=children.some(x=>x.state!==4)
 let note=str(b.note||'',1200,true),label=''
 switch(action){
 case 'assign':label='Giao cho @'+to.handle+' · hạn '+t.due;break
 case 'classify':need(owner&&t.state<4);const priorityNew=enumIndex(b.priority,levels),importanceNew=enumIndex(b.importance,weights);t.priority=priorityNew;t.importance=importanceNew;label='Ưu tiên '+levels[t.priority]+' · '+weights[t.importance];break
 case 'take':need(!S.blocked(o,t),'Cần nghiệm thu việc trước.');need(worker&&t.state===0);t.state=1;label='Nhận việc';break
 case 'update':need(worker&&[1,3].includes(t.state));need(Number.isInteger(+b.percent)&&+b.percent>=0&&+b.percent<100,'Tiến độ từ 0 đến 99%.');t.percent=+b.percent;t.state=1;label='Cập nhật '+t.percent+'%';break
 case 'submit':need(worker&&[1,3].includes(t.state));need(!active,'Cần duyệt xong việc con trước khi trình cấp trên.');need(note,'Nhập kết quả thực hiện.');if(b.actualMinutes!=null&&b.actualMinutes!=='')t.actualMinutes=C.integer(b.actualMinutes,1,120000);t.state=2;t.percent=99;label='Trình kết quả';break
 case 'approve':need(owner&&t.state===2&&!active);t.state=4;t.percent=100;t.completed=now;label='Nghiệm thu';break
 case 'revise':need(owner&&t.state===2&&note,'Người giao cần ghi rõ yêu cầu bổ sung.');t.state=3;label='Yêu cầu bổ sung';break
 case 'cancel':need(!o.tasks.some(x=>x.after===t.id&&x.state<4),'Gỡ phụ thuộc trước khi hủy.');need(owner&&t.state<4&&!active&&note,'Cần lý do và phải xử lý hết việc con.');t.state=5;label='Hủy việc';break
 case 'move':need(owner&&t.state<4&&note);need(!children.some(x=>x.due>b.due)&&(!t.parent||o.tasks.find(x=>x.id===t.parent).due>=b.due),'Hạn không khớp với việc cha hoặc con.');S.bounds(o,t,b.due);Projects.validateDue(o,t.project,b.due);t.changes=[...(t.changes||[]),{at:now,by,reason:note,from:t.due,to:b.due}];label='Đổi hạn '+t.due+' → '+date(b.due);t.due=b.due;break
 case 'comment':need(note&&t.state<4,'Nhập nội dung vào việc còn mở.');label='Trao đổi';break
 default:need(false)
 }
 if(['submit','cancel'].includes(action))D.finish(o,t.id,now)
 t.history.push({by,at:now,label,note});t.updated=now
 }
 }
 o.version++;return o
}
return {agenda,weights,rank,roles,states,levels,scope,apply,above}
})()
if(typeof module!=='undefined')module.exports=Workflow
