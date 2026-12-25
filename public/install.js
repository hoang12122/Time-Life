/* Installation uses the browser's trusted UI, not a fake download. */
const MobileInstall=(()=>{
 const platform=(ua,touch=0)=>/iPad|iPhone|iPod/i.test(ua)||/Macintosh/i.test(ua)&&touch>1?'ios':/Android/i.test(ua)?'android':'desktop'
 const instructions={
  ios:['Mở Nhịp Ngày bằng Safari.','Chạm Chia sẻ, chọn Thêm vào MH chính.','Bật Mở dưới dạng ứng dụng web nếu có, rồi chạm Thêm.'],
  android:['Mở Nhịp Ngày bằng Chrome.','Mở menu ⋮ → Cài đặt ứng dụng hoặc Thêm vào màn hình chính.','Xác nhận cài đặt và mở biểu tượng Nhịp Ngày.'],
  desktop:['Mở Nhịp Ngày bằng Chrome hoặc Edge.','Dùng biểu tượng cài ứng dụng trên thanh địa chỉ hoặc menu Cài đặt ứng dụng.','Mở Nhịp Ngày từ menu Start hoặc biểu tượng ứng dụng.']
 }
 return {platform,instructions}
})()
if(typeof module!=='undefined')module.exports=MobileInstall
if(typeof document!=='undefined'){
 let deferred=null,installed=false
 const button=document.querySelector('#installApp'),dialog=document.querySelector('#installDialog')
 const display=()=>installed||navigator.standalone===true||matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches
 const sync=()=>{if(button)button.textContent=display()?'Đã cài':'Cài ứng dụng'}
 const render=()=>{
  const platform=MobileInstall.platform(navigator.userAgent||'',navigator.maxTouchPoints||0)
  const guide=document.querySelector('#installSteps'),native=document.querySelector('#installNative'),status=document.querySelector('#installStatus')
  if(!guide||!native||!status)return
  native.hidden=!deferred||display()
  status.textContent=display()?'Bạn đang mở Nhịp Ngày dưới dạng ứng dụng.':'Cài trực tiếp từ trình duyệt, không cần tải tệp APK hoặc IPA.'
  const names={ios:'iPhone / iPad',android:'Android',desktop:'Máy tính'}
  guide.innerHTML=[platform,...Object.keys(names).filter(p=>p!==platform)].map((p,i)=>'<details'+(!i?' open':'')+'><summary>'+names[p]+'</summary><ol>'+MobileInstall.instructions[p].map(t=>'<li>'+t+'</li>').join('')+'</ol></details>').join('')
 }
 addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;sync();if(dialog?.open)render()})
 addEventListener('appinstalled',()=>{installed=true;deferred=null;sync();if(dialog?.open)render()})
 if(button)button.addEventListener('click',()=>{render();if(dialog&&!dialog.open&&typeof dialog.showModal==='function')dialog.showModal()})
 const native=document.querySelector('#installNative')
 if(native)native.addEventListener('click',async()=>{
  if(!deferred)return
  const prompt=deferred;deferred=null;native.disabled=true
  try{await prompt.prompt();const result=await prompt.userChoice;if(result?.outcome==='accepted')document.querySelector('#installStatus').textContent='Đã gửi yêu cầu cài đặt. Hoàn tất tại hộp thoại của trình duyệt.'}
  catch{document.querySelector('#installStatus').textContent='Không thể mở hộp thoại tự động. Hãy làm theo hướng dẫn bên dưới.'}
  finally{native.disabled=false;native.hidden=true}
 })
 const close=document.querySelector('#installClose')
 if(close)close.addEventListener('click',()=>dialog?.close())
 sync()
}
