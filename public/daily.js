let timer=LocalState.clock(localStorage.getItem('focusClock')),toastTimeout,filters='',taskView='Tất cả'
const timeNow=()=>new Date(Date.now()+25200000).toISOString().slice(11,16)
const labels=['Ngủ đủ giấc','Ăn uống','Vận động','Công việc','Học trên trường','Tự học và bài tập','Nghỉ ngơi','Chuẩn bị ngày mai']
function todayPanel(){
 const count=log?.filter(x=>x===states[1]).length||0,goal=log?.filter(x=>x!==states[3]).length||0,rate=goal?Math.round(count*100/goal):0
 const selected=day===today
 const weekbar=days.map((name,i)=>{let d=week+i;return '<button class="'+(day===d?'picked':'')+(d===today?' real':'')+'" data-a="date'+d+'" aria-label="'+name+' '+date(d)+'" aria-pressed="'+(d===day)+'"><small>'+['T2','T3','T4','T5','T6','T7','CN'][i]+'</small><b>'+Number(fmt(d).slice(-2))+'</b></button>'}).join('')
 const agenda=(blocks[day-week]||[]).map(b=>{const [time,...rest]=String(b.label).split('\n'),[start,end]=time.split(/\s*[–-]\s*/),now=timeNow(),live=selected&&end&&(end<start?now>=start||now<end:now>=start&&now<end)
 return '<div class="slot '+(live?'live':'')+'" style="--tint:'+b.color+'"><time>'+esc(start)+'<small>'+esc(end)+'</small></time><div class="track"></div><div class="what">'+(live?'<small>ĐANG DIỄN RA</small>':'')+esc(rest.join('\n')||time)+(b.r===6&&day-week<5?'<div data-mixday="'+day+'"></div>':'')+'</div></div>'}).join('')
 const checks=log?log.map((x,i)=>'<div class="habit '+(x===states[1]?'checked':'')+'"><button data-a="tick'+i+'" aria-pressed="'+(x===states[1])+'"><span>'+(x===states[1]?'✓':x===states[3]?'–':'')+'</span>'+labels[i]+'</button><label class="more">'+esc(x===states[3]?'Bỏ qua':x===states[2]?'Chưa xong':'•••')+'<select aria-label="Trạng thái '+labels[i]+'" data-i="'+i+'">'+options(states,x)+'</select></label></div>').join(''):'<p>Checklist áp dụng cho năm 2027–2028.</p>'
 const heading=(!goal?'Ngày nghỉ':count===goal?'Trọn vẹn một ngày!':count===0?'Bắt đầu từ một việc nhỏ':rate>=75?'Sắp đến đích rồi!':rate>=50?'Đã qua nửa chặng đường':'Bạn đang tiến bộ')
 return '<div class="line daytop"><h1>'+(selected?'Hôm nay':days[day-week])+'<small>'+ (selected?days[day-week]+', ':'')+date(day)+'</small></h1><div class="line">'+(selected?'':btn('Về hôm nay','now'))+calendar()+btn('＋ Thêm việc','add','primary')+'</div></div>'+
 '<div class="weekbar">'+btn('‹','prev')+weekbar+btn('›','next')+'</div><div id="v8Timeline"></div><div id="workdayPanel"></div><details class="card"><summary>Chi tiết chuyển tiếp và kết thúc ca</summary><div id="bridgePanel"></div></details><div id="otPrompt"></div><div id="guide"></div><section class="hero"><div class="land" aria-hidden="true"><div class="sun"></div><div class="hill"></div><div class="ridge"></div><div class="forest"></div></div><div class="ring" style="--p:'+rate+'%"><div><strong>'+count+'<em> / '+goal+'</em></strong><span>thói quen</span></div></div><div class="phrase"><h2>'+heading+'</h2><div>'+(goal?rate+'% mục tiêu ngày':'Không có mục cần thực hiện')+' &nbsp; · &nbsp; '+count*10+' điểm</div></div></section>'+
 planToday()+
 '<div class="todaygrid v8todaygrid"><section class="card habits"><div class="line"><h2>Thói quen</h2>'+btn('Chi tiết','t2')+'</div>'+checks+'</section><section class="card focus"><div class="line"><h2>Tập trung</h2>'+btn('Cài đặt','prefs')+'</div><div id="timer"></div></section></div>'
}
function showToast(message,action='',label='Hoàn tác',reward=false){
 const box=$('#notice');clearTimeout(toastTimeout);box.hidden=false;box.innerHTML=esc(message)+(action?btn(label,action):'')
 if(reward&&localStorage.calm!=='1'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
 for(let i=0;i<18;i++){let bit=document.createElement('span');bit.className='spark';bit.style.cssText='--x:'+((Math.random()-.5)*310)+'px;--y:'+(-45-Math.random()*150)+'px;background:'+['#ffaf61','#6ddcb8','#ffdf74','#b1b4ff'][i%4];box.append(bit);setTimeout(()=>bit.remove(),1150)}
 }
 toastTimeout=setTimeout(()=>box.hidden=true,5000)
}
async function setHabit(index,value,undo=false){
 const prior=log?.[index],d=day
 if(!log||!Number.isInteger(index)||index<0||index>=8||!states.includes(value)||prior===value)return
 if(file)await write(check,letter(index+3)+(day-46388+6),[[prior]],[[value]])
 log[index]=value
 if(!file){demo.logs[day]=log;save()}
 render()
 const count=log.filter(x=>x===states[1]).length
 showToast(undo?'Đã hoàn tác':value===states[1]?labels[index]+'  ·  '+count*10+' điểm trong ngày':'Đã cập nhật '+labels[index].toLowerCase(),undo?'':'undo:'+d+':'+index+':'+states.indexOf(prior)+':'+states.indexOf(value),'Hoàn tác',!undo&&value===states[1])
}
const secs=()=>timer?.until?Math.max(0,Math.ceil((timer.until-Date.now())/1000)):timer?.left||0
function tickClock(){
 const s=secs(),time=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')
 if(timer&&!s){timer=null;localStorage.removeItem('focusClock');showToast('Xong một phiên tập trung. Nghỉ một chút nhé!','','',true)}
 const box=$('#timer'),chip=$('#clockChip')
 chip.hidden=!timer||!!box;chip.textContent=time
 if(!box)return
 if(!timer){if(!box.querySelector('.durations'))box.innerHTML='<p>Chọn thời lượng để bắt đầu.</p><div class="durations">'+[5,15,25,45].map(m=>btn(m+' phút','focus'+m,m===25?'primary':'')).join('')+'</div>';return}
 if(!box.querySelector('output'))box.innerHTML='<output></output><div>'+btn(timer.until?'Tạm dừng':'Tiếp tục','pause','primary')+btn('Kết thúc','stop')+'</div>'
 box.querySelector('output').textContent=time
}
function clockAction(a){
 if(a==='pause'){if(!timer)return;timer=timer.until?{left:secs()}:{until:Date.now()+timer.left*1000}}
 else if(a==='stop'){timer=null}else timer={until:Date.now()+Number(a.slice(5))*60000}
 localStorage.focusClock=JSON.stringify(timer);if(window.NH_NATIVE_NOTIFY)window.NH_NATIVE_NOTIFY(timer?.until||null);if($('#timer'))$('#timer').innerHTML='';tickClock()
}
setInterval(tickClock,1000)
function taskPanel(){
 const list=tasks.map((x,i)=>({x,i})).filter(({x})=>(!school||x[3]!==types[1])&&x[0].toLowerCase().includes(filters.toLowerCase())&&(taskView==='Tất cả'||taskView===x[3])).sort((a,b)=>Number(!!a.x[5])-Number(!!b.x[5])||(a.x[1]||Infinity)-(b.x[1]||Infinity))
 return list.map(({x:[name,d,m,type,id,done],i})=>'<div class="row '+(done?'finished':'')+'"><span><b>'+esc(name)+'</b><br><small>'+esc(type)+(id?' · '+esc(id):'')+' · '+esc(m)+' phút</small></span><div class="line"><span class="'+(d&&d<today&&!done?'late':'')+'">'+(d&&Number.isFinite(+d)?(d===today?'Hôm nay':date(+d)):'Chưa có hạn')+'</span>'+(file?'':btn(done?'Mở lại':'Hoàn thành','task'+i))+'</div></div>').join('')||'<p class="empty">'+(tasks.length?'Không tìm thấy nhiệm vụ.':'Bạn chưa có nhiệm vụ. Thêm một việc để bắt đầu.')+'</p>'
}
document.addEventListener('input',e=>{if(e.target.id==='queryTask'){filters=e.target.value;$('#listTasks').innerHTML=taskPanel()}})
document.addEventListener('change',e=>{if(e.target.id==='typeTask'){taskView=e.target.value;$('#listTasks').innerHTML=taskPanel()}})
