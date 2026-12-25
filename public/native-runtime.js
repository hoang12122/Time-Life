/* Executed only in a packaged Capacitor build. No browser redirect or stored OAuth token. */
(()=>{
 const C=window.Capacitor
 if(!C?.isNativePlatform?.())return
 window.NH_NATIVE=true
 const origin=window.NH_NATIVE_API,original=window.fetch.bind(window)
 window.fetch=async(url,options={})=>{
  if(!['/api/work','/api/community'].includes(url))return original(url,options)
  if(!origin)throw Error('Bản native ngoại tuyến chưa cấu hình API.')
  if(options.method!=='POST')throw Error('Phương thức không hợp lệ.')
  const r=await C.Plugins.CapacitorHttp.request({url:origin+url,method:'POST',headers:{'Content-Type':'application/json',Origin:origin},data:JSON.parse(options.body||'{}'),connectTimeout:15000,readTimeout:15000})
  return new Response(typeof r.data==='string'?r.data:JSON.stringify(r.data||{}),{status:r.status,headers:{'Content-Type':'application/json'}})
 }
 window.NH_NATIVE_NOTIFY=async(until)=>{
  const p=C.Plugins.LocalNotifications;if(!p)return
  try{
   await p.cancel({notifications:[{id:8701}]})
   if(!until)return
   let perm=await p.checkPermissions();if(perm.display==='prompt'||perm.display==='prompt-with-rationale')perm=await p.requestPermissions()
   if(perm.display==='granted')await p.schedule({notifications:[{id:8701,title:'Nhịp Ngày',body:'Phiên tập trung đã kết thúc. Hãy nghỉ một chút.',schedule:{at:new Date(until)}}]})
  }catch(e){console.warn('Thông báo local không khả dụng')}
 }
})()
