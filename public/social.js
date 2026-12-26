let social={},page='Bảng tin',room='',query='',storageMode='Microsoft',gt='',gid='',pending=false,avatarDraft,accountMode='login'
const panes=['Bảng tin','Bạn bè','Ghép cặp','Nhóm','Tin nhắn','Xếp hạng','Hồ sơ'],icons=['❤️','👍','🔥','👏','😂','😮']
const person=id=>social.people?.find(p=>p.id===id)||{},who=()=>person(social.me?.id),friends=()=>social.me.friends.map(person)
const photo=p=>p.avatar?'<img class="av" alt="" src="'+esc(p.avatar)+'">':'<i class="av">'+esc(p.name?.[0]?.toUpperCase()||'•')+'</i>'
const face=(p,caption)=>'<div class="person">'+photo(p)+'<div><b>'+esc(p.name)+'</b><small>'+esc(caption??('@'+p.handle+' · '+p.goal))+'</small></div></div>'
const sb=(txt,op,target='',cls='')=>'<button type="button" class="'+cls+'" data-op="'+op+'" data-target="'+esc(target)+'">'+esc(txt)+'</button>'
const stamp=at=>new Date(at).toLocaleString('vi-VN',{hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit'})
const sendForm=(op,html,title)=>'<form data-social="'+op+'">'+html+'<button class="primary">'+title+'</button></form>'
const words=(hint,max=800)=>'<textarea required name="text" maxlength="'+max+'" placeholder="'+hint+'" aria-label="'+hint+'"></textarea>'
async function api(action,data={}){
 if(window.NH_NATIVE&&!window.NH_NATIVE_API)throw Error('Bản cài đặt này chưa kết nối máy chủ tài khoản. Hãy dùng bản web hoặc chờ bản cài được cấu hình.')
 let r
 try{r=await fetch('/api/community',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,action,search:data.search??query})})}catch{throw Error('Không kết nối được máy chủ tài khoản. Hãy kiểm tra mạng và thử lại.')}
 const result=await r.json().catch(()=>({error:'Máy chủ chưa phản hồi.'}))
 if(result.error)throw Error(result.error);if(!r.ok)throw Error('Dịch vụ tài khoản chưa sẵn sàng. Hãy thử lại sau.');if(result.needCode){askCode();return 'needCode'}
 const prev=social.me?.id;social=result
 if(prev!==social.me?.id){feedSpace='';lifeAccount();storageMode=social.me?.provider||'Microsoft';room='';query='';page='Bảng tin';if(prev){file=null;gt='';auth=null;sessionStorage.clear();location.replace('/')}}
 $('#account').textContent=social.me?'Tài khoản':'Đăng nhập'
 $('#account').setAttribute('aria-label',social.me?'Tài khoản '+who().handle:'Đăng nhập hoặc tạo tài khoản')
}
function accountForm(){
 const creating=accountMode==='signup',mode=(id,title)=>'<button type="button" data-op="account-mode" data-target="'+id+'" aria-pressed="'+(accountMode===id)+'" class="'+(accountMode===id?'active':'')+'">'+title+'</button>'
 const fields=input('handle','Tên đăng nhập','text','','autocomplete="username" pattern="[a-zA-Z0-9_]{3,24}"')+input('pass','Mật khẩu từ 10 ký tự','password','','minlength=10 maxlength=150 autocomplete="'+(creating?'new-password':'current-password')+'"')+(creating?input('confirmPass','Nhập lại mật khẩu','password','','minlength=10 maxlength=150 autocomplete="new-password"'):'')
 return '<div class="grid"><section class="card account-card"><h1>Tài khoản Nhịp Ngày</h1><p>Đăng nhập để dùng tài khoản và đồng bộ dữ liệu trên các thiết bị.</p>'+(window.NH_NATIVE&&!window.NH_NATIVE_API?'<p class="v8alert">Bản cài đặt này chưa kết nối máy chủ tài khoản. Hãy dùng bản web hoặc chờ bản cài được cấu hình.</p>':'')+identityPanel()+'<div class="account-modes" role="group" aria-label="Chọn thao tác tài khoản">'+mode('login','Đăng nhập')+mode('signup','Tạo tài khoản')+'</div><form data-social="'+accountMode+'">'+fields+'<p id="accountError" class="bad" role="alert" hidden></p><div class="line"><button type="submit" class="primary" value="'+accountMode+'">'+(creating?'Tạo tài khoản':'Đăng nhập')+'</button></div></form><small>Tên đăng nhập gồm 3–24 ký tự không dấu, số hoặc dấu gạch dưới. Tài khoản này riêng với Google và Microsoft.</small></section><section class="card intro"><h2>Mỗi ngày một chút</h2><p>Quản lý lịch cá nhân, học tập và công việc theo cách phù hợp với bạn.</p><p>Sau khi đăng nhập, chọn Tài khoản để xem hồ sơ, bật xác thực hai bước hoặc đăng xuất.</p></section></div>'
}
function community(){
 if(!social.me)return accountForm()
 const m=social.me,u=who(),fs=friends()
 let bar='<div class="line">'+face(u)+'<div>'+sb('Làm mới','read')+' '+sb('Đăng xuất','logout')+'</div></div><nav class="sub">'+panes.map(n=>sb(n+(n==='Bạn bè'&&m.requests.length?' ('+m.requests.length+')':''),'pane',n,n===page?'active':'')).join('')+'</nav>'
 let h=''
 if(page==='Hồ sơ')h=securityCard()+'<div class="card">'+sendForm('profile','<div id="preview">'+photo(u)+'</div><label>Ảnh đại diện<input type="file" accept="image/*" id="avatar"></label>'+sb('Bỏ ảnh','clearPic')+input('name','Tên hiển thị','text',u.name,'maxlength=40')+'<label>Giới thiệu<textarea name="bio" maxlength="160">'+esc(u.bio)+'</textarea></label><label>Muốn ghép cặp<select name="goal">'+options(['Học cùng','Làm cùng'],u.goal)+'</select></label><label>Nơi lưu lịch ưu tiên<select name="provider">'+options(['Google','Microsoft'],m.provider)+'</select></label><p><small>Hồ sơ hiển thị khi tìm đúng tên đăng nhập. Đổi nơi lưu không di chuyển tệp. Kết nối riêng tại mục Lưu trữ.</small></p>','Lưu hồ sơ')+'</div>'
 if(page==='Bảng tin')h=feedView()
 if(page==='Bạn bè'){
 h='<div class="card">'+sendForm('search',input('search','Tìm đúng tên đăng nhập','text',query,'maxlength=24'),'Tìm bạn')+'</div>'
 const found=social.people.filter(p=>p.id!==m.id&&(p.handle===query||p.pending||m.requests.includes(p.id)||m.friends.includes(p.id)))
 if(query&&!found.some(p=>p.handle===query))h+='<p>Không tìm thấy người dùng khác có tên này.</p>'
 h+='<div class="card"><h2>Bạn bè · '+fs.length+'</h2>'+found.map(p=>'<div class="row"><div>'+face(p)+'<small>'+esc(p.bio)+'</small></div><div>'+(m.friends.includes(p.id)?sb('Nhắn tin','chat',p.id):m.requests.includes(p.id)?sb('Đồng ý','accept',p.id,'primary')+sb('Từ chối','decline',p.id):p.pending?'Đã gửi lời mời':sb('Kết bạn','add',p.id))+'</div></div>').join('')+'</div>'
 }
 if(page==='Ghép cặp'){
 h=fs.length?'<div class="card">'+sendForm('pair','<label>Chọn bạn<select name="target">'+fs.map(p=>'<option value="'+p.id+'">'+esc(p.name+' · '+p.goal)+'</option>').join('')+'</select></label><label>Hoạt động<select name="kind">'+options(['Học cùng','Làm cùng'],u.goal)+'</select></label>'+words('Chủ đề và giờ hẹn',100),'Mời ghép cặp')+'</div>':sb('Tìm bạn để ghép cặp','pane','Bạn bè')
 for(const p of social.pairs.slice().reverse())h+='<div class="card">'+face(person(p.ids.find(x=>x!==m.id)),p.kind+' · '+p.state)+'<p class="copy">'+esc(p.topic)+'</p>'+(p.state==='Chờ nhận'&&p.ids[1]===m.id?sb('Đồng ý','yes',p.id)+sb('Từ chối','no',p.id):p.state==='Đang thực hiện'?p.done.includes(m.id)?'Đang chờ bạn xác nhận':sb('Tôi đã hoàn thành','finish',p.id):'')+'</div>'
 }
 if(page==='Xếp hạng')h='<div class="card"><h2>Bảng xếp hạng tuần</h2><p>Mỗi ngày có phiên được cả hai xác nhận hoàn thành được 10 điểm, tối đa 70 điểm mỗi tuần. Tuần bắt đầu từ thứ Hai, giờ Việt Nam.</p>'+[u,...fs].sort((a,b)=>b.score-a.score).map((p,i)=>'<div class="row">'+face(p,'Hạng '+(i+1))+'<b>'+p.score+' điểm</b></div>').join('')+'</div>'
 if(page==='Nhóm')h='<div class="card">'+(fs.length?sendForm('group',input('text','Tên nhóm','text','','maxlength=50')+fs.map(p=>'<label class="member"><input type="checkbox" name="members" value="'+p.id+'">'+esc(p.name)+'</label>').join(''),'Tạo nhóm'):sb('Kết bạn trước khi lập nhóm','pane','Bạn bè'))+'</div>'+social.groups.map(g=>'<div class="card line"><b>'+esc(g.name)+' · '+g.members.length+' thành viên</b>'+sb('Bảng tin','feed','group:'+g.id)+sb('Trò chuyện','chat',g.id)+'</div>').join('')
 if(page==='Tin nhắn'){
 const rooms=[...fs,...social.groups],r=rooms.find(p=>p.id===room)||rooms[0];room=r?.id||''
 h='<nav class="sub">'+rooms.map(p=>sb((p.members?'Nhóm · ':'')+p.name,'chat',p.id,room===p.id?'active':'')).join('')+'</nav>'
 if(r)h+='<div class="card"><h2>'+esc(r.name)+'</h2><div id="thread">'+social.messages.filter(x=>x.to===room||x.by===room&&x.to===m.id).map(x=>'<div class="bubble '+(x.by===m.id?'mine':'')+'"><small>'+esc(person(x.by).name)+' · '+stamp(x.at)+'</small><div>'+esc(x.text)+'</div></div>').join('')+'</div>'+sendForm('message',words('Nhập tin nhắn…'),'Gửi')+'</div>'
 else h+='<p>Kết bạn hoặc tham gia nhóm để nhắn tin.</p>'
 }
 return '<div class="social">'+bar+h+'</div>'
}
function showSocial(){tab=6;render();tell(social.me?'Cộng đồng · '+page:'Tài khoản cá nhân');const t=$('#thread');if(t)t.scrollTop=t.scrollHeight}
async function changeSocial(op,d={}){
 if(pending)return;pending=true
 if(['login','signup'].includes(op)){const error=$('#accountError');if(error){error.hidden=true;error.textContent=''}}
 try{
 if(op==='account-mode'){if(!social.me&&['login','signup'].includes(d.target)){accountMode=d.target;showSocial()}return}
 if(op==='google'||op==='microsoft'){storageMode=op==='google'?'Google':'Microsoft';render();return}
 if(op==='copyUri'){await navigator.clipboard.writeText(setupAddress(storageMode==='Google'));tell('Đã sao chép địa chỉ đăng ký.');return}
 if(op==='glink')return googleLogin()
 if(op==='disconnect'){file=null;gt='';sessionStorage.clear();location.replace('/');return}
 if(op==='feed'){feedSpace=d.target;page='Bảng tin';await api('read')}
 else if(op==='pane'){if(d.target==='Bảng tin')await api('read');page=d.target;avatarDraft=undefined}
 else if(op==='chat'){room=d.target;page='Tin nhắn'}
 else if(op==='clearPic'){avatarDraft='';$('#preview').innerHTML='Đã chọn bỏ ảnh';return}
 else{
 if(op==='remove'&&!confirm('Xóa bài đăng này?'))return
 if(op.startsWith('react')){d.icon=icons[+op.slice(-1)];op='react'}
 if(op==='search'){query=d.search.trim().toLowerCase();op='read'}
 if(op==='message')d.target=room
 if(op==='post'&&d.image?.size)d.image=await feedPhoto(d.image);else delete d.image
 if(op==='profile')d.avatar=avatarDraft
 if(op==='signup'){if(d.pass!==d.confirmPass)throw Error('Mật khẩu nhập lại chưa khớp.');delete d.confirmPass}
 if(await api(op,d)==='needCode')return
 if(op==='profile'){storageMode=social.me.provider;avatarDraft=undefined}
 if(['login','signup'].includes(op)&&social.me)page='Hồ sơ'
 }
 showSocial();if(op==='profile')tell('Đã lưu hồ sơ. Chọn Lưu trữ để kết nối bảng tính.')
 }catch(e){const error=['login','signup'].includes(op)&&$('#accountError');if(error){error.hidden=false;error.textContent=e.message;error.scrollIntoView({block:'nearest'})}else{tell(e.message,true);msg.scrollIntoView()}}finally{pending=false}
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-op]');if(b)changeSocial(b.dataset.op,{target:b.dataset.target})})
document.addEventListener('submit',e=>{const op=e.target.dataset.social;if(!op)return;e.preventDefault();let data=new FormData(e.target),d=Object.fromEntries(data);if(op==='group')d.members=data.getAll('members');changeSocial(e.submitter?.value||op,d)})
document.addEventListener('change',async e=>{if(e.target.id!=='avatar'||!e.target.files[0])return;try{const pic=await createImageBitmap(e.target.files[0]),s=Math.min(pic.width,pic.height),c=document.createElement('canvas');c.width=c.height=96;c.getContext('2d').drawImage(pic,(pic.width-s)/2,(pic.height-s)/2,s,s,0,0,96,96);avatarDraft=c.toDataURL('image/jpeg',.75);$('#preview').innerHTML=photo({avatar:avatarDraft})}catch{tell('Không đọc được ảnh. Hãy chọn JPEG hoặc PNG.',true)}})
setInterval(()=>{if(tab===6&&social.me&&page==='Tin nhắn'&&!document.hidden&&!pending&&!$('textarea')?.value&&document.activeElement===document.body)changeSocial('read')},30000)
async function googleRange(sheet,address,values,formula=false){
 const url='https://sheets.googleapis.com/v4/spreadsheets/'+gid+'/values/'+encodeURIComponent("'"+sheet+"'!"+address)
 const res=await fetch(url+(values?'?valueInputOption=RAW':'?valueRenderOption='+(formula?'FORMULA':'UNFORMATTED_VALUE')),{method:values?'PUT':'GET',headers:{Authorization:'Bearer '+gt,'Content-Type':'application/json'},body:values?JSON.stringify({values}):undefined})
 if(res.status===401)throw Error('Phiên Google đã hết hạn. Ngắt kết nối rồi kết nối lại trong Lưu trữ.');if(!res.ok)throw Error('Google Sheets '+res.status+' · Kiểm tra quyền, kết nối và tên trang.')
 if(values)return
 const data=await res.json(),[,l,n,r,z]=address.match(/^([A-Z])(\d+)(?::([A-Z])(\d+))?$/)
 return {values:Array.from({length:+(z||n)-n+1},(_,y)=>Array.from({length:(r||l).charCodeAt(0)-l.charCodeAt(0)+1},(_,x)=>data.values?.[y]?.[x]??''))}
}
function googleLogin(){
 if(!social.me||file||busy)throw Error('Đăng nhập Nhịp ngày và ngắt kết nối tệp cũ trước khi tiếp tục.');const key=oauth.google||$('#gclient').value.trim(),ref=$('#gfile').value.trim(),id=ref.match(/\/spreadsheets\/d\/([\w-]+)/)?.[1]||ref
 if(!googleRe.test(key)||!/^[-\w]{15,}$/.test(id))throw Error('Kiểm tra Client ID và địa chỉ bảng tính.')
 if(!window.google?.accounts)throw Error('Chưa tải được Google Identity. Hãy thử lại.')
 google.accounts.oauth2.initTokenClient({client_id:key,scope:'https://www.googleapis.com/auth/spreadsheets',error_callback:()=>tell('Không mở được cửa sổ Google hoặc bạn đã đóng cửa sổ. Hãy thử lại.',true),callback:async r=>{
 if(!r.access_token)return tell('Chưa cấp quyền Google.',true)
 gt=r.access_token;gid=id;localStorage.setItem(cloudPref('gfile'),id);if(!oauth.google)localStorage.gclient=key
 try{const response=await fetch('https://sheets.googleapis.com/v4/spreadsheets/'+gid+'?fields=properties(title),sheets(properties(title))',{headers:{Authorization:'Bearer '+gt}})
 const data=await response.json();if(![cfg,check,courses,ex,...types,'Dashboard','Lịch 7 ngày'].every(n=>data.sheets?.some(s=>s.properties.title===n)))throw Error('Kiểm tra quyền và cấu trúc bản V2.0 trên Google Sheets.')
 file={google:true,id:gid,name:data.properties.title,webUrl:'https://docs.google.com/spreadsheets/d/'+gid+'/edit'};tab=0;await reload();tab=5;render();tell('Đã đọc lịch thành công. Kiểm tra tệp trước khi bật ghi.')
 }catch(e){file=null;gt='';tab=5;render();tell(e.message,true)}
 }}).requestAccessToken()
}
