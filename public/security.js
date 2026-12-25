function securityCard(){
 if(social.me.federated)return '<section class="card">Quản lý xác thực hai bước tại nhà cung cấp đăng nhập của bạn.</section>'
 const on=social.me.twoStep
 return '<div class="card"><h2>Xác thực hai bước</h2><p>'+(on?'Đã bật · Còn '+social.me.remaining+' mã dự phòng.':'Chưa bật. Quét QR một lần bằng Google Authenticator hoặc Microsoft Authenticator, sau đó dùng mã 6 số để đăng nhập.')+'</p><div class="line">'+(on?securityBtn('renew','Tạo lại mã dự phòng')+securityBtn('disable','Tắt xác thực'):securityBtn('enroll','Thiết lập bằng QR'))+'</div></div>'
}
function securityBtn(a,t){return '<button type="button" data-security="'+a+'">'+t+'</button>'}
function codeField(simple){
 return '<label>'+(simple?'Mã 6 số từ Authenticator':'Mã Authenticator hoặc mã dự phòng')+'<input required autocomplete="one-time-code" name="code" '+(simple?'inputmode="numeric" maxlength="6" pattern="[0-9]{6}"':'maxlength="23"')+' placeholder="000000"></label>'
}
function askCode(){
 const f=$('form[data-social="login"]')
 if(!f)return
 if(!f.elements.code){
 f.querySelectorAll('label,.line').forEach(x=>x.hidden=true)
 f.querySelectorAll('button').forEach(x=>x.disabled=true)
 f.insertAdjacentHTML('beforeend','<h2>Xác minh đăng nhập</h2><p>Mở Authenticator và nhập mã của Nhịp Ngày. Nếu mã vừa được sử dụng, hãy chờ mã mới.</p>'+codeField(false)+'<div class="line"><button class="primary" value="login">Xác minh</button>'+securityBtn('back','Quay lại')+'</div>')
 }
 f.elements.code.value='';f.elements.code.focus()
}
async function securityRequest(action,data={}){
 const r=await fetch('/api/community',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...data}),cache:'no-store'})
 const result=await r.json()
 if(result.error)throw Error(result.error)
 if(result.me===null)throw Error('Phiên đăng nhập đã hết. Hãy đăng nhập lại.')
 return result
}
let expireQR
function secureBox(title,html,action,submit){
 clearTimeout(expireQR)
 form.innerHTML='<h2>'+title+'</h2>'+html+'<p class="bad" role="alert" id="secError" hidden></p><div class="line">'+securityBtn('dismiss',action?'Hủy':'Đóng')+(action?'<button class="primary">'+submit+'</button>':'')+'</div>'
 if(!dlg.open)dlg.showModal()
 form.onsubmit=async e=>{
 e.preventDefault();if(!action||form.dataset.wait)return
 form.dataset.wait='1';const data=Object.fromEntries(new FormData(form))
 const buttons=[...form.querySelectorAll('button')];buttons.forEach(x=>x.disabled=true)
 try{
 const out=await securityRequest(action,data)
 if(action==='enroll'){
 secureBox('Quét mã QR','<p>Trong Authenticator, nhấn dấu + và chọn quét QR. Với Microsoft, chọn Tài khoản khác.</p><img class="qr" alt="Mã QR riêng để thêm Nhịp Ngày" src="'+out.image+'"><details><summary>Đang dùng cùng điện thoại?</summary><p>Trong ứng dụng xác thực, chọn nhập khóa thủ công theo thời gian. Giữ kín khóa này.</p><code>'+esc(out.secret)+'</code></details>'+codeField(true)+'<small>QR hết hạn sau 5 phút. Không chia sẻ QR hoặc mã xác thực.</small>','enable','Xác nhận và bật')
 expireQR=setTimeout(()=>{if(dlg.open&&form.querySelector('.qr')){dlg.close();tell('QR đã hết hạn, hãy tạo lại.',true)}},300000)
 }else{
 if(out.codes)secureBox('Lưu mã dự phòng','<p>Mỗi mã dùng được một lần thay cho mã 6 số. Lưu ở nơi riêng tư trước khi đóng. Các mã cũ đã mất hiệu lực.</p><div class="codes">'+out.codes.map(c=>'<code>'+esc(c)+'</code>').join('')+'</div><p>Các thiết bị khác đã đăng xuất. Lần đăng nhập tiếp theo hãy dùng mã mới trong Authenticator.</p>')
 else secureBox('Đã tắt xác thực hai bước','<p>Đã hủy các mã dự phòng và đăng xuất thiết bị khác.</p>')
 await api('read');showSocial()
 }
 }catch(error){if($('#secError')){$('#secError').hidden=false;$('#secError').textContent=error.message}if(form.elements.code)form.elements.code.value=''}
 finally{delete form.dataset.wait;buttons.forEach(x=>x.disabled=false)}
 }
}
dlg.addEventListener('cancel',e=>{if(form.dataset.wait)e.preventDefault()})
dlg.addEventListener('close',()=>{clearTimeout(expireQR);if(form.querySelector('.qr'))securityRequest('cancelEnroll').catch(()=>{});if(form.querySelector('#secError')){form.innerHTML='';form.onsubmit=null}})
document.addEventListener('click',e=>{
 const a=e.target.closest('[data-security]')?.dataset.security
 if(!a)return
 if(a==='back')return showSocial()
 if(a==='dismiss')return dlg.close()
 const setup=a==='enroll'
 secureBox(setup?'Thiết lập Authenticator':a==='renew'?'Thay mã dự phòng':'Tắt xác thực hai bước','<p>'+(setup?'Xác minh mật khẩu Nhịp Ngày trước khi tạo mã QR.':'Thay đổi này sẽ đăng xuất các thiết bị khác và hủy bộ mã dự phòng hiện tại.')+'</p>'+input('pass','Mật khẩu Nhịp Ngày','password','','autocomplete="current-password" maxlength="150"')+(setup?'':codeField(false)),a,setup?'Tạo mã QR':a==='renew'?'Tạo bộ mã mới':'Xác nhận tắt')
})
