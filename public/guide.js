let guideSlots=null,guideSeq=0,guideManual=null,guideChoice='',guideLast='',guideMode='',guideQueue=false
function inShift(p,i,time,slots){
 if(p.mode==='off'||i<0||i>6)return false
 const [h,m]=time.split(':').map(Number)
 const slot=2*h+Math.floor(m/30),first=i<5?12:14
 // Calendars start at 06:00 weekdays, 07:00 weekends. Early hours belong to the preceding schedule day.
 const previousStart=i-1<5?12:14,prev=i-1,idx=slot>=first?i*48+slot-first:prev<0?-1:prev*48+slot+48-previousStart
 const work=slots?idx>=0&&idx<336&&(slot>=first||idx<(prev+1)*48)&&slots[idx]==='Công việc':i<5&&time>='06:30'&&time<'18:30'
 if(p.mode==='calendar')return work
 const window=time>=p.start&&time<p.end&&!(p.pause<p.resume&&time>=p.pause&&time<p.resume)
 return window&&(p.mode==='custom'?p.days.includes(String(i)):work)
}
const guideUser=()=>preview?staffId:social.me?.id
function guidePrefs(){
 const key='nh-shift:'+guideUser()
 return {mode:'auto',start:'08:00',end:'17:00',pause:'12:00',resume:'13:00',days:['0','1','2','3','4'],...LocalState.shift(localStorage.getItem(key)),key}
}
function guideSettings(){
 const p=guidePrefs()
 modal('Gợi ý công việc','<label>Khi nào hiện việc?<select name="mode">'+opts([['auto','Theo lịch, trong giờ bên dưới'],['calendar','Toàn bộ ô Công việc trong lịch'],['custom','Theo giờ và ngày tự chọn'],['off','Chỉ khi tôi mở']],p.mode)+'</select></label><div id="hours"><div class="grid">'+[['start','Bắt đầu'],['end','Kết thúc'],['pause','Nghỉ từ'],['resume','Làm lại lúc']].map(([k,v])=>input(k,v,'time',p[k])).join('')+'</div><small>Đặt hai giờ nghỉ giống nhau nếu làm liên tục.</small><div id="shiftDays" class="line">'+days.map((d,i)=>'<label><input type="checkbox" name="d'+i+'" '+(p.days.includes(String(i))?'checked':'')+'>'+d+'</label>').join('')+'</div></div><p>Giờ Việt Nam · Chỉ lưu trên thiết bị này. Gợi ý không thay đổi lịch, hạn hay trạng thái việc.</p>',async data=>{
 const days=Array.from({length:7},(_,i)=>String(i)).filter(i=>data['d'+i])
 if(['auto','custom'].includes(data.mode)&&(data.start>=data.end||data.pause>data.resume||data.mode==='custom'&&!days.length))throw Error('Kiểm tra giờ bắt đầu, kết thúc, giờ nghỉ và ngày làm việc.')
 localStorage.setItem(p.key,JSON.stringify({...data,days}));localStorage.removeItem(p.key+'-hide');guideManual=null
 })
 const select=form.elements.mode
 select.onchange=()=>{$('#hours').hidden=['calendar','off'].includes(select.value);$('#shiftDays').style.display=select.value==='custom'?'flex':'none'}
 select.onchange()
}
function guideButton(k,s,c=''){return '<button type="button" class="'+c+'" data-guide="'+k+'">'+s+'</button>'}
async function refreshGuide(){
 const seq=++guideSeq,el=$('#guide'),id=guideUser(),now=businessDay()
 if(!el||tab!==0||document.hidden||!id||fmt(day)!==now){guideManual=null;if(el)el.innerHTML='';return}
 const p=guidePrefs(),auto=inShift(p,day-week,timeNow(),guideSlots)&&localStorage.getItem(p.key+'-hide')!==now
 const key=[id,now,auto,p.mode,preview].join('/')
 if(guideMode!==key){guideManual=null;guideChoice='';guideQueue=false;guideMode=key}
 const settings=guideButton('settings','Tùy chỉnh'),draw=html=>{if(el.innerHTML!==html&&el._html!==html||!el.innerHTML){el.innerHTML=html;el._html=html}}
 const bar=s=>'<div class="line gbar">'+s+settings+'</div>'
 if(!auto&&!guideManual){el._items=[];guideLast='';draw(bar(guideButton('show',preview?'Xem việc mẫu':'Xem việc cơ quan')));return}
 if(!el.innerHTML)draw(bar('Đang xem việc cần xử lý…'))
 let items
 try{
 if(preview)items=W.agenda(sandboxOrg,id).sort(W.rank(now))
 else{
 const r=await fetch('/api/work',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'agenda'}),cache:'no-store',signal:AbortSignal.timeout(12000)})
 const data=await r.json();if(!r.ok||data.uid!==id)throw Error()
 items=data.items
 }
 }catch{if(seq===guideSeq){el._items=[];guideLast='';draw(bar(guideButton('show','Chưa tải được việc · Thử lại')))};return}
 if(seq!==guideSeq||id!==guideUser()||!el.isConnected||document.hidden)return
 lifeCacheAgenda(items)
 const minute=planNow().nowMinute
 items=items.filter(t=>(!t.start||t.start<=now)&&(!auto||!t.shift||day-week<5&&Coord.on(t.shift,minute))).sort(Coord.compare)
 const hide=guideButton('hide',auto?'Ẩn hôm nay':'Thu gọn')
 if(!items.length){el._items=[];guideLast='';draw(bar('Chưa có việc cần xử lý. '+hide));return}
 const queue=guideQueue?'<div class="guideQueue"><p><small>Thứ tự gợi ý dựa trên ưu tiên, mức quan trọng, hạn và việc cần bổ sung. Bạn có thể chọn việc khác.</small></p>'+items.slice(0,10).map((x,i)=>'<button type="button" data-guide="pick:'+i+'"><span><b>'+esc(x.title)+'</b><small>'+esc(x.name)+' · '+W.levels[x.priority]+' · '+W.weights[x.importance]+'</small></span><small>'+localDay(x.due)+'</small></button>').join('')+(items.length>10?'<small>Hiện 10 việc đầu; dùng Việc khác để xem thêm.</small>':'')+'</div>':''
 const index=Math.max(0,items.findIndex(x=>x.id===guideChoice)),t=items[index]
 guideLast=t.id
 const due=t.due<now?'Quá hạn từ '+localDay(t.due):t.due===now?'Hạn hôm nay':t.due===fmt(day+1)?'Hạn ngày mai':'Hạn '+localDay(t.due)
 draw('<section class="card guideCard"><div class="line"><b>'+(preview?'MẪU · ':'')+(index?'Việc khác':'Gợi ý lúc này')+' · '+(index+1)+'/'+items.length+'</b>'+settings+'</div><small>'+esc(t.name)+' · '+['Chờ bạn nhận','Đang làm','Chờ bạn duyệt','Cần bổ sung'][t.state]+'</small><h2>'+esc(t.title)+'</h2><p>'+due+' · Ưu tiên '+W.levels[t.priority].toLowerCase()+' · '+W.weights[t.importance]+'</p><div class="line">'+guideButton('open','Mở việc','primary')+(items.length>1?guideButton('next','Việc khác')+guideButton('queue',guideQueue?'Thu gọn danh sách':'Danh sách ưu tiên'):'')+hide+'</div>'+queue+'</section>')
 el._items=items
}
if(typeof module!=='undefined')module.exports=inShift
else{
 document.addEventListener('click',e=>{
 const k=e.target.closest('[data-guide]')?.dataset.guide
 if(!k||busy)return
 const items=$('#guide')._items||[],i=items.findIndex(t=>t.id===guideLast),t=items[i]
 if(k==='settings')return guideSettings()
 if(k==='open'&&t)return run(async()=>{await workApi('read',{org:t.org});workReset();workPage=t.state===2?'Chờ tôi duyệt':'Việc của tôi';selectedWork=t.id;tab=7;guideManual=null;render()})
 if(k==='next'&&t)guideChoice=items[(i+1)%items.length].id
 if(k==='queue')guideQueue=!guideQueue
 if(k.startsWith('pick:')&&items[+k.slice(5)]){guideChoice=items[+k.slice(5)].id;guideQueue=false}
 if(k==='show')guideManual=true
 if(k==='hide'){guideManual=null;guideChoice='';guideQueue=false;localStorage.setItem(guidePrefs().key+'-hide',businessDay())}
 refreshGuide()
 })
 function guideTick(){
 if(document.hidden){refreshGuide();return}
 if(busy||dlg.open||tab!==0)return
 if(syncToday())return run(reload)
 otPrompt()
 refreshGuide()
 }
 setInterval(guideTick,30000)
 document.addEventListener('visibilitychange',guideTick)
}
