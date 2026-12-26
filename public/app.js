const $=s=>document.querySelector(s),body=$('#body'),msg=$('#msg'),dlg=$('dialog'),form=$('#form'),esc=v=>String(v??'').replace(/[&<>"']/g,x=>'&#'+x.charCodeAt(0)+';'),days=['Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy','Chủ nhật'],tabs=['Hôm nay','Lịch 7 ngày','Checklist','Nhiệm vụ','Môn học','Lưu trữ','Cộng đồng'],cats=['Ngủ','Sinh hoạt','Công việc','Học trên trường','Tự học','Thể thao','Nghỉ ngơi','Cá nhân','Bài tập'],colors=['#e0e4fa','#e8edf2','#dcebfa','#e9ddf8','#fff0c4','#ddf1d8','#d9f1eb','#f9e0ee','#fce3b9'],habits=['Ngủ đủ','Ăn uống','Vận động','Công việc','Học trường','Tự học / bài tập','Nghỉ ngơi','Chuẩn bị mai'],states=['','Hoàn thành','Chưa hoàn thành','Không áp dụng'],types=['Bài tập và lịch thi','Công việc và dự án','Kế hoạch tự học'],cfg='Cấu hình và hướng dẫn',check='Checklist hằng ngày',courses='Danh mục môn học',ex='Ngoại lệ lịch',fmt=n=>new Date((n-25569)*86400000).toISOString().slice(0,10),date=n=>fmt(n).split('-').reverse().join('/'),num=s=>Math.round(Date.parse(s)/86400000+25569);let today=Math.floor((Date.now()+7*3600000)/86400000)+25569,mon=n=>n-((n+5)%7),letter=i=>String.fromCharCode(65+i);
let auth,file,tab=0,day=today,week=mon(day),busy=false,mode='',blocks=[],log=[],tasks=[],subjects=[],health=[],status='',metrics=[],view=0,rows=[],demo=LocalState.sample(localStorage.getItem("sample3"));
const btn=(txt,a,cl='')=>'<button class="'+cl+'" data-a="'+a+'">'+esc(txt)+'</button>',options=(arr,val)=>arr.map(x=>'<option value="'+esc(x)+'" '+(x===val?'selected':'')+'>'+esc(x||'Chưa đánh giá')+'</option>').join(''),save=()=>{localStorage.setItem(sampleKey(),JSON.stringify(demo));queuePersonal()};
function tell(s,err=false){msg.className=err?'bad':'';msg.textContent=s}
function clearModalError(){const error=form.querySelector('#error');if(error?.textContent&&msg.textContent===error.textContent)tell('');if(error)error.textContent=''}
dlg.addEventListener('close',clearModalError)
async function run(fn){if(busy)return;busy=true;try{await fn()}catch(e){tell(e.message,true);if(dlg.open&&$('#error'))$('#error').textContent=e.message}finally{busy=false}}
async function graph(path,values){
 const token=await auth.token().catch(()=>{throw Error('Phiên Microsoft đã hết. Vào OneDrive và đăng nhập lại.')});
 const res=await fetch('https://graph.microsoft.com/v1.0/me/drive/'+path,{cache:'no-store',method:values?'PATCH':'GET',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:values?JSON.stringify({values}):undefined});
 const data=await res.json().catch(()=>({}));if(!res.ok)throw Error('OneDrive '+res.status+' · '+(data.error?.message||'Không thể đồng bộ. Hãy tải lại trước khi sửa.'));return data
}
function range(sheet,address,values){if(file?.google)return googleRange(sheet,address,values);return graph('items/'+encodeURIComponent(file.id)+'/workbook/worksheets/'+encodeURIComponent(sheet)+"/range(address='"+address+"')",values)}
const read=async(s,a)=>(await range(s,a)).values;
async function write(s,a,old,values){
 if(!file?.edit)throw Error('Chế độ chỉ đọc. Chọn Lưu trữ → Cho phép ghi vào tệp để chỉnh sửa.');
 const source=file,owner=lifeUid(),prev=await range(s,a);if(file.google)prev.formulas=(await googleRange(s,a,null,true)).values;
 if(prev.formulas?.flat().some(v=>typeof v==='string'&&v.startsWith('='))||JSON.stringify(prev.values)!==JSON.stringify(old))throw Error('Ô đã thay đổi hoặc chứa công thức. Tải lại để kiểm tra.');
 if(values.flat().some(v=>typeof v==='string'&&/^\s*[=+@-]/.test(v)))throw Error('Vui lòng nhập văn bản thông thường.');
 if(source!==file||!file.edit||owner!==lifeUid())throw Error('Nguồn đã đổi.');await range(s,a,values);const after=await read(s,a);if(after.flat().some((x,i)=>String(x)!==String(values.flat()[i])&&!(typeof x==='number'&&Math.abs(x-values.flat()[i])<1e-8)))throw Error('Chưa xác minh được kết quả ghi. Mở Excel kiểm tra trước khi thử lại.')
}
const wd=[[5,5,'06:00 – 06:30',1,'Vệ sinh, ăn sáng'],[6,11,'06:30 – 18:30',2,'Di chuyển, làm việc 8 giờ, nghỉ trưa'],[12,12,'18:30 – 19:00',1,'Ăn tối, chuẩn bị học'],[13,13,'19:00 – 21:30',3,'Học trên trường'],[14,14,'21:30 – 22:00',6,'Thư giãn'],[15,15,'22:00 – 06:00',0,'Ngủ']],we=[[5,5,'07:00 – 08:00',1,'Ăn sáng, vệ sinh'],[6,6,'08:00 – 09:00',5,'Gym / võ thuật hoặc đi bộ'],[7,7,'09:00 – 09:30',1,'Vệ sinh, nghỉ'],[8,8,'09:30 – 11:30',4,'Học bổ sung / bài tập'],[9,9,'11:30 – 14:00',6,'Ăn trưa, nghỉ'],[10,10,'14:00 – 16:00',4,'Bài tập / ôn tập'],[11,11,'16:00 – 18:00',6,'Giải trí, sinh hoạt cá nhân'],[12,12,'18:00 – 19:00',1,'Ăn tối'],[13,14,'19:00 – 22:00',6,'Giải trí, chuẩn bị ngày mai'],[15,15,'22:00 – 07:00',0,'Ngủ']];
function makeBlocks(data,groups){let offset=0;blocks=days.map((_,i)=>(i<5?wd:we).map(([r,end,time,c,title])=>{
 const len=(i<5?[1,24,1,5,1,16]:[2,2,1,4,5,4,4,2,6,18])[(i<5?wd:we).findIndex(x=>x[0]===r)];
 let label=time+'\n'+title,color=colors[c];
 if(data){label=data[r-5][i];let g=groups[offset][0];color=g==='Cảnh báo'?'#ffd9d4':colors[cats.indexOf(g)]||'#fff0cf'}
 else if(c===3){const off=demo.off[week+i];label=time+'\n'+(off?'Nghỉ ngơi / giải trí':demo.subjects[i]||title);if(off)color=colors[6]}
 offset+=len;return {r,end,label,color}
}))}
async function reload(){
 if([14,15,16,18].includes(tab))return render()
 if(tab===7)return openWork()
 if(tab===8||tab===10||tab===13)return render()
 if(tab===11||tab===12){await lifeNoticeLoad();return render()}
 if(tab===9){body.innerHTML='<h1>Kế hoạch tập trung</h1><p>Đang đọc lịch và nhiệm vụ…</p>';try{await loadPlanner()}finally{render()}return}
 if(tab===6){try{await api('read');return showSocial()}catch(e){showSocial();throw e}}if(tab===5)return render();
 if(!file){week=mon(day);log=Array.from({length:8},(_,i)=>states.includes(demo.logs[day]?.[i])?demo.logs[day][i]:'');subjects=demo.subjects;tasks=demo.tasks;guideSlots=null;makeBlocks();return render()}
 tell('Đang đọc bảng tính…');
 if(tab<2){
 const config=await read(cfg,'C6:C9');week=Number(config[1][0]);mode=config[2][0];view=config[0][0];if(!week)throw Error('Chọn ngày xem tuần trong Excel.');
 if(day<week||day>week+6)day=week;
 const data=await read('Lịch 7 ngày','C5:I15'),slots=await read('Lịch 7 ngày','D24:J359'),groups=slots.map(r=>[r[6]]);verifyTemplate(data,groups);makeBlocks(data,groups);guideSlots=slots.map(r=>r[0]);
 const dash=await read('Dashboard','C6:C13');status=dash[7][0];metrics=dash.flat()
 }
 if(tab===0||tab===2){const idx=day-46388+6;if(idx<6||idx>736){log=null}else{let row=(await read(check,'B'+idx+':K'+idx))[0];if(+row[0]!==day)throw Error('Ngày trong checklist không khớp.');log=row.slice(2)}}
 if(tab===3){tasks=[];rows=[];for(const name of types){const a=await read(name,'B6:I20');rows.push(a);a.forEach(v=>{if(v[1])tasks.push([v[1],v[3],v[4],name,v[0]])})}}
 if(tab===4)subjects=(await read(courses,'C6:C20')).map(r=>r[0]);render()
}
const calendar=()=>'<input aria-label="Chọn ngày" id="day" type="date" value="'+fmt(day)+'" >';
function render(){
 lifeNoticeHeader();$('#connect').textContent=file?(file.google?'Google Sheets':'Excel Online'):'Lưu trữ';spaces();
 tell(file?'Đã đọc '+file.name+' · '+new Date().toLocaleTimeString('vi-VN')+' · '+(file.edit?'Cho phép ghi':'Chỉ đọc')+' · '+status:social.me?(lifeMeta().enabled?'Lịch cá nhân · Đã bật đồng bộ':'Lịch cá nhân · Lưu trên thiết bị'):'Lịch cá nhân · Chỉ lưu trên thiết bị này (chưa đăng nhập)');
 $('#notice').hidden=true;$('#clockChip').hidden=!timer||tab===0
 if([14,15,16,18].includes(tab)){body.innerHTML=v8View();return}
 if(tab===7){tell(preview?'Bản mẫu · Chuyển vai trò để thử luồng giao việc. Dữ liệu chỉ tồn tại trong trang này.':social.me?'Không gian doanh nghiệp · '+(org?'Phiên bản '+org.version:'Chưa tham gia tổ chức'):'Đăng nhập để dùng dữ liệu thật hoặc thử với tổ chức mẫu.');body.innerHTML=workHome();return}
 if(tab===8){body.innerHTML=reportView('personal');return}
 if(tab===9){body.innerHTML=planView();return}
 if(tab===10){body.innerHTML=lifeGoalsView();return}
 if(tab===11){body.innerHTML=lifeNoticeView();return}
 if(tab===12){body.innerHTML=lifeAssistantView();return}
 if(tab===13){body.innerHTML=lifeSyncView();return}
 if(tab===0){body.innerHTML=todayPanel();v8Timeline([],!guideUser());refreshWorkday();tickClock();return}
 if(tab===6){body.innerHTML=community();feedImages();return}let h='<div class="line"><h1>'+[days[day-mon(day)]+', '+date(day),'Lịch 7 ngày','Checklist hằng ngày','Nhiệm vụ','Danh mục môn học','Lưu trữ'][tab]+'</h1><div class="line">'+(tab<3?calendar():'')+(tab<5?btn('Tải lại','refresh'):'')+'</div></div>';
 let answered=log?.filter(x=>states.slice(1,3).includes(x)).length||0,done=log?.filter(x=>x===states[1]).length||0,pct=answered?Math.round(done/answered*100)+'%':'—';
 if(tab===0||tab===2){h+='<div class="card"><h2>Thói quen · '+pct+'</h2>'+(log?'<progress value="'+done+'" max="'+(answered||1)+'"></progress>'+habits.map((v,i)=>'<div class="row"><span>'+v+'</span><select aria-label="'+v+'" data-i="'+i+'">'+options(states,log[i])+'</select></div>').join('')+'<small>Tỷ lệ chỉ tính các mục đã đánh giá và có áp dụng.</small>':'Ngày này nằm ngoài checklist 2027–2028.')+'</div>'+(tab===0?'</div>':'')}
 if(tab===1){
 const weekTimelines=!file?days.map((_,i)=>v8WeekTimeline(week+i)):[]
 h+='<div class="line">'+btn('‹ Tuần trước','prev')+'<b>'+date(week)+' – '+date(week+6)+'</b>'+btn('Tuần sau ›','next')+'</div><p class="v8week-hint">Vuốt ngang bảng để xem đủ 7 ngày.</p><div class="scroll v8week" role="region" aria-label="Bảng lịch 7 ngày, có thể cuộn ngang" tabindex="0"><table><tr><th>Buổi</th><th>Khung giờ tham chiếu</th>'+days.map((d,i)=>'<th style="background:'+['#426585','#43877F','#bc6f31','#9a7625','#b25057','#826a58','#6b7299'][i]+'">'+d+'</th>').join('')+'</tr>';
 ['06:00–08:00','08:00–09:00','09:00–09:30','09:30–11:30','11:30–14:00','14:00–16:00','16:00–18:00','18:00–19:00','19:00–21:30','21:30–22:00','22:00–sáng'].forEach((time,k)=>{let period={0:[4,'Sáng'],4:[1,'Trưa'],5:[2,'Chiều'],7:[3,'Tối'],10:[1,'Đêm']}[k];h+='<tr>'+(period?'<td rowspan="'+period[0]+'">'+period[1]+'</td>':'')+'<td>'+time+'</td>'+blocks.map((list,i)=>{const b=list.find(b=>b.r===k+5);if(!b)return '';const cell=file?{html:esc(b.label),color:b.color}:v8WeekCell(week+i,b,weekTimelines[i]);return '<td class="block" style="background:'+cell.color+'" rowspan="'+(b.end-b.r+1)+'">'+cell.html+(b.r===6&&i<5?'<div data-mixday="'+(week+i)+'"></div>':'')+'</td>'}).join('')+'</tr>'});h+='</table></div><div class="line">'+btn('Lịch tháng','t15')+btn('Điều chỉnh / thực tế',file?'change':'t18')+btn(file?'Đổi lịch':'Đổi lịch học tối','change')+(file?esc(mode)+' · '+esc(status)+btn('Xem đề xuất','propose')+btn('Xác nhận tuần','confirm','primary'):'')+'</div>'
 }
 if(tab===3)h+='<div class="card"><div class="line"><input type="search" id="queryTask" aria-label="Tìm nhiệm vụ" placeholder="Tìm nhiệm vụ…" value="'+esc(filters)+'"><select aria-label="Nhóm nhiệm vụ" id="typeTask">'+options(['Tất cả',...types.filter((_,i)=>!school||i!==1)],taskView)+'</select>'+btn('＋ Thêm nhiệm vụ','add','primary')+'</div><div id="listTasks">'+taskPanel()+'</div></div>'
 if(tab===4&&!file)h+=studyPanel();else if(tab===4)h+='<div class="card">'+btn('＋ Bài tập hoặc tự học','add','primary')+subjects.map((v,i)=>'<div class="row"><span>MH'+String(i+1).padStart(2,'0')+' &nbsp; '+esc(v||'Chưa đặt tên')+'</span>'+btn('Sửa','edit'+i)+'</div>').join('')+'</div>';
 if(tab===5)h+='<section class="card"><div class="line"><div><h2>Đồng bộ Nhịp ngày</h2><small>Lịch cá nhân, mục tiêu và phiên tập trung trên nhiều thiết bị</small></div>'+btn('Quản lý đồng bộ','t13','primary')+'</div></section>'+(window.NH_NATIVE?'<section class="card"><h2>Đồng bộ bảng tính</h2><p>Chưa nghiệm thu OAuth Google/Microsoft trên native. Sử dụng web/PWA để kết nối; lịch riêng native vẫn lưu cục bộ.</p></section>':storage());body.innerHTML=h+(tab===1?'<div id="bridgePanel"></div>'+mixPanel():'');if(tab===1){mixRefresh();bridgeWeek()}
}
async function openFile(){
 file=null;const path=cloudPath().split('/').filter(Boolean).map(encodeURIComponent).join('/');
 let item=await graph('root:/'+path+'?$select=id,name,webUrl');if(!item.name.endsWith('.xlsx'))throw Error('Hãy chọn tệp .xlsx');
 const list=(await graph('items/'+encodeURIComponent(item.id)+'/workbook/worksheets')).value;
 if(![cfg,ex,check,courses,...types,'Lịch 7 ngày','Dashboard'].every(n=>list.some(x=>x.name===n)))throw Error('Tệp không khớp mẫu V2.0.');
 file=item;tab=0;try{await reload();tab=5;render();tell("Đã đọc lịch thành công. Kiểm tra tệp trước khi bật ghi.")}catch(e){file=null;tab=5;render();throw e}
}
function modal(title,html,fn){form.innerHTML='<h2>'+title+'</h2>'+html+'<p id="error" role="alert" style="color:#982b23"></p><div class="line">'+btn('Hủy','close')+'<button class="primary" type="submit">Lưu</button></div>';form.querySelector('[data-a]').type='button';form.onsubmit=e=>{e.preventDefault();run(async()=>{await fn(Object.fromEntries(new FormData(form)));dlg.close();await reload()})};dlg.showModal()}
function input(name,label,type='text',value='',extra=''){return '<label>'+label+'<input name="'+name+'" type="'+type+'" value="'+esc(value)+'" required '+extra+'></label>'}
async function navigate(d){if(file&&tab!==2&&mon(d)!==week){if(!confirm('Thay đổi tuần đang xem trên mọi thiết bị?'))return render();await write(cfg,'C6',[[view]],[[d]])}day=d;await reload()}
function syncToday(){const next=num(businessDay());if(next===today)return false;const follow=day===today;today=next;if(follow&&(!file||mon(next)===week)){day=next;return true}return false}
async function act(a){
 if(/^t\d{1,2}$/.test(a)||a==='now'||a==='prev'||a==='next'||a.startsWith('date'))syncToday()
 if(a==='account'){tab=6;if(social.me)page='Hồ sơ';return reload()}
 if(a==='close')return dlg.close();
 if(a==='now')return navigate(today)
 if(a.startsWith('date'))return navigate(+a.slice(4))
 if(a.startsWith('tick')){let i=+a.slice(4);if(!log||!Number.isInteger(i)||i<0||i>=8)return;return setHabit(i,log[i]===states[1]?'':states[1])}
 if(a.startsWith('undo:')){let [,d,i,p,v]=a.split(':');if(log&&day===+d&&log[i]===states[v])return setHabit(+i,states[p],true);return}
 if(a.startsWith('focus')||a==='pause'||a==='stop')return clockAction(a)
 if(a.startsWith('task')&&!file){let t=tasks[+a.slice(4)];if(!t)return;t[5]=!t[5];save();render();showToast(t[5]?'Đã hoàn thành nhiệm vụ':'Đã mở lại nhiệm vụ',a,'Hoàn tác',t[5]);return}
 if(a==='prefs')return modal('Tùy chỉnh trải nghiệm','<label>Hiệu ứng hoàn thành<select name="effects">'+options(['Bật','Tắt'],localStorage.calm==='1'?'Tắt':'Bật')+'</select></label><p>Điểm cá nhân bằng số thói quen hoàn thành nhân 10. Bỏ qua mục không áp dụng để điều chỉnh mục tiêu ngày. Điểm này tách riêng với xếp hạng bạn bè.</p><small>Đồng hồ lưu trên thiết bị và thông báo trong ứng dụng khi bạn mở trang.</small>',v=>{localStorage.calm=v.effects==='Tắt'?'1':'0'})
 
 if(/^t\d{1,2}$/.test(a)){school=a==='t4'||(a==='t3'&&school);if(a==='t3'){taskView='Tất cả';filters=''}tab=+a.slice(1);return reload()}
 if(a==='refresh')return reload();
 if(a==='prev'||a==='next')return navigate(day+(a==='prev'?-7:7));
 if(a==='allowEdit'&&file){if(!file.edit&&!confirm('Cho phép các thay đổi trong Nhịp ngày cập nhật trực tiếp vào '+file.name+' trong phiên này?'))return;file.edit=!file.edit;render();return}
 if(a==='login'||a==='open'){if(!social.me)throw Error('Đăng nhập Nhịp ngày trước khi kết nối.');
 const path=$('#path').value.trim().replace(/^\//,'');if(!path.toLowerCase().endsWith('.xlsx')||path.includes('://')||path.split('/').some(p=>!p||p==='..'||p==='.'))throw Error('Nhập đường dẫn OneDrive, ví dụ Lịch/Personal_Management_System_V2.0.xlsx.');
 localStorage.setItem(cloudPref('path'),path)
 if(a==='open')return openFile()
 const id=oauth.microsoft||$('#client').value.trim(),tenant=oauth.microsoft?getTenant():$('#tenant').value.trim()||'organizations'
 if(!uuidRe.test(id)||!(uuidRe.test(tenant)||['common','organizations'].includes(tenant)))throw Error('Kiểm tra Client ID và Tenant ID trong phần Overview của Microsoft Entra.')
 if(!oauth.microsoft){localStorage.client=id;localStorage.tenant=tenant}
 sessionStorage.nhReturn=social.me.id;auth=await ms(id,tenant);return auth.login()
 }
 if(a==='logout'){file=null;return auth.logout()}
 if(a.startsWith('edit')){let i=+a.slice(4);return modal('Tên môn học',input('name','Tên môn','text',subjects[i],'maxlength=80'),async v=>{
 if(file)await write(courses,'C'+(i+6),[[subjects[i]]],[[v.name]]);else{demo.subjects[i]=v.name;save()}})}
 if(a==='add'&&file&&tab!==3){tab=3;await reload()}
 if(a==='add')return modal('Thêm nhiệm vụ','<label>Nhóm<select name="type">'+options(types.filter((_,i)=>!school||i!==1),types[0])+'</select></label>'+input('name','Tên nhiệm vụ','text','','maxlength=100')+input('due','Hạn hoàn thành','date',fmt(day))+input('minutes','Thời lượng (phút)','number',60,'min=1 max=10000')+input('priority','Quan trọng (1–5)','number',3,'min=1 max=5')+input('goal','Mục tiêu (1–5)','number',3,'min=1 max=5'),async v=>{
 v.name=v.name.trim();if(!v.name||!Number.isInteger(num(v.due))||!Number.isInteger(+v.minutes)||+v.minutes<1||+v.minutes>10000)throw Error('Kiểm tra tên, hạn và thời lượng nhiệm vụ.');const k=types.indexOf(v.type);if(k<0)throw Error('Nhóm nhiệm vụ không hợp lệ.');if(file){let data=rows[k],i=data.findIndex(r=>r.slice(1).every(x=>x===''));if(i<0)throw Error('Không còn dòng trống trong nhóm.');await write(v.type,'C'+(6+i)+':I'+(6+i),[data[i].slice(1)],[[v.name,'',num(v.due),+v.minutes,+v.priority,+v.goal,['Bài tập','Nhiệm vụ','Tự học'][k]]])}else{demo.tasks.push([v.name,num(v.due),+v.minutes,v.type,'',false,+v.priority,+v.goal]);save()}filters='';taskView='Tất cả';tab=3})
 if(a==='change'){
 const source=file,owner=lifeUid()
 modal(file?'Điều chỉnh lịch':'Lịch học buổi tối',input('date','Ngày','date',fmt(day))+(file?input('start','Bắt đầu','time','19:00','step=1800')+input('end','Kết thúc','time','21:30','step=1800')+'<label>Thay bằng<select name="code">'+options(['FREE','NN','TH','TT','CV','CN','BT',...Array.from({length:15},(_,i)=>'MH'+String(i+1).padStart(2,'0'))],'FREE')+'</select></label><small>FREE giải phóng giờ, NN nghỉ, TH tự học, TT thể thao, CV công việc, CN cá nhân, BT bài tập, MH mã môn.</small>'+input('reason','Lý do','text','Nghỉ học'):'<p id="schoolCurrent" aria-live="polite"></p><label>Buổi tối hôm đó<select name="school" required><option value="">Chọn một phương án</option><option value="school">Có học theo lịch</option><option value="rest">Không học · ưu tiên nghỉ ngơi</option></select></label><small>Áp dụng cho 19:00–21:30 từ thứ Hai đến thứ Sáu. Phiên đã xác nhận vẫn được giữ. Muốn thay bằng hoạt động khác, mở Điều chỉnh / thực tế.</small>'),async v=>{
 if(file!==source||lifeUid()!==owner)throw Error('Tài khoản hoặc nguồn lịch đã thay đổi. Hãy mở lại biểu mẫu.')
 const d=num(v.date);if(!Number.isInteger(d)||d<40000||d>80000)throw Error('Chọn ngày hợp lệ.');if(!file){
 if(d-mon(d)>4)throw Error('Chọn ngày từ thứ Hai đến thứ Sáu.')
 if(!['school','rest'].includes(v.school))throw Error('Chọn có học hoặc không học.')
 const evening={start:Coordinator.abs(d,1140),end:Coordinator.abs(d,1290)}
 if(academicDay(d,Coordinator.personal(d,v8Schedule(),demo.subjects,demo.off)).some(x=>x.source!=='base'&&Coordinator.over(x,evening)))throw Error('Buổi tối đã có lịch lặp, điều chỉnh hoặc lịch thi. Hãy xem Điều chỉnh / thực tế hoặc Môn học trước.')
 if(v.school==='rest')demo.off[d]=true;else delete demo.off[d]
 planReady=false;planDraft=[];save();day=d;return}
 const time=t=>{let [h,m]=t.split(':').map(Number);return (h*60+m)/1440},start=time(v.start),end=time(v.end);if(end<=start)throw Error('Giờ kết thúc phải sau giờ bắt đầu.');
 const config=await read(cfg,'C8:C9');if(config[0][0]==='Đã xác nhận')throw Error('Chuyển về Xem đề xuất ở Lịch 7 ngày trước khi sửa.');
 let data=await read(ex,'B6:F105');if(data.some(r=>r[0]===d&&r[1]<end&&r[2]>start))throw Error('Trùng ngoại lệ đã có. Kiểm tra trong Excel.');
 let i=data.findIndex(r=>r.every(x=>x===''));if(i<0)throw Error('Đã hết dòng trống.');await write(ex,'B'+(6+i)+':F'+(6+i),[data[i]],[[d,start,end,v.code,v.reason]])
 })
 if(!source&&form.elements?.date&&form.querySelector('#schoolCurrent')){
  const current=()=>{
   const d=num(form.elements.date.value),out=form.querySelector('#schoolCurrent')
   if(!out)return
   if(!Number.isInteger(d)||d<40000||d>80000){out.textContent='Chọn một ngày hợp lệ.';return}
   if(d-mon(d)>4){out.textContent='Lựa chọn này chỉ áp dụng từ thứ Hai đến thứ Sáu.';return}
   const evening={start:Coordinator.abs(d,1140),end:Coordinator.abs(d,1290)}
   const changed=academicDay(d,Coordinator.personal(d,v8Schedule(),demo.subjects,demo.off)).some(x=>x.source!=='base'&&Coordinator.over(x,evening))
   out.textContent=changed?'Ngày này có lịch điều chỉnh hoặc lịch thi; hãy xem chi tiết trước.':demo.off[d]?'Hiện tại: không học, ưu tiên nghỉ ngơi.':'Hiện tại: học theo lịch.'
  }
  form.elements.date.addEventListener('change',()=>{if(form.elements.school)form.elements.school.value='';clearModalError();current()})
  form.elements.school?.addEventListener('change',clearModalError);current()
 }
 return
 }
 if(a==='confirm'||a==='propose'){
 const old=await read(cfg,'C8:C9');if(a==='confirm'&&(mode!=='Đề xuất'||+metrics[5]!==0||+((await read(cfg,'C7'))[0][0])!==week))throw Error('Tải lại và xem đề xuất, xử lý cảnh báo trước khi xác nhận.');
 if(a==='confirm'&&!confirm('Xác nhận tuần '+date(week)+' trong Excel?'))return;
 await write(cfg,'C8:C9',old,a==='confirm'?[['Đã xác nhận'],[week]]:[['Đề xuất'],['']]);await reload()
 }
}
document.addEventListener('click',e=>{let a=e.target.closest('[data-a]')?.dataset.a;if(a)run(()=>act(a))});
$('#connect').onclick=()=>run(()=>act('t5'));
body.onchange=e=>{const el=e.target;if(el.id!=='day'&&el.dataset.i==null)return;if(busy){el.value=el.id==='day'?fmt(day):log?.[+el.dataset.i]||'';return}run(async()=>{if(el.id==='day'&&el.value)return navigate(num(el.value));if(el.dataset.i!=null){let i=+el.dataset.i;
 try{await setHabit(i,el.value)}catch(err){el.value=log[i];throw err}}})};
if(!window.NH_NATIVE&&'serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
run(async()=>{await reload();try{await api('read');if(social.me){await reload();if(lifeMeta().enabled)await lifeSync()}}catch{}refreshWorkday();if(!window.NH_NATIVE)await startMicrosoft();if(location.hash==='#identity-error'){tab=6;render();tell('Chưa đăng nhập được. Hãy kiểm tra cấu hình, quyền đồng ý và thử lại.',true)}});
setInterval(()=>{if(file&&!document.hidden&&!dlg.open&&!busy&&tab<5&&document.activeElement===document.body)run(reload)},90000);
