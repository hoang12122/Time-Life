let feedSpace=''
const feedOptions=()=>[['friends','Cá nhân · Bạn bè'],['private','Chỉ mình tôi'],...social.groups.map(g=>['group:'+g.id,'Nhóm · '+g.name]),...(social.companies||[]).map(o=>['org:'+o.id,'Nội bộ · '+o.name])]
async function feedPhoto(f){
 if(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>12582912)throw Error('Chọn JPEG, PNG hoặc WebP tối đa 12 MB.')
 const pic=await createImageBitmap(f),canvas=document.createElement('canvas'),scale=Math.min(1,1500/Math.max(pic.width,pic.height))
 canvas.width=Math.max(1,Math.round(pic.width*scale));canvas.height=Math.max(1,Math.round(pic.height*scale))
 const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(pic,0,0,canvas.width,canvas.height);pic.close()
 const data=canvas.toDataURL('image/jpeg',.8)
 return data.length<1800000?data:canvas.toDataURL('image/jpeg',.55)
}
function feedView(){
 const choices=feedOptions(),uid=social.me.id
 if(feedSpace&&!choices.some(([v])=>v===feedSpace)){feedSpace='';return '<p>Phạm vi này không còn khả dụng. Hãy làm mới bảng tin.</p>'}
 const hidden=(key,value)=>'<input type="hidden" name="'+key+'" value="'+esc(value)+'">'
 return '<section class="card">'+sendForm('post','<label>Đăng tới<select name="space">'+opts(choices,feedSpace||'friends')+'</select></label><textarea name="text" maxlength="800" aria-label="Trạng thái" placeholder="Bạn muốn chia sẻ điều gì?"></textarea><label>Đính kèm một ảnh<input id="feedPhoto" name="image" type="file" accept="image/jpeg,image/png,image/webp"></label><div id="feedPreview"></div>','Đăng bài')+'</section><label>Xem bài đăng<select id="feedFilter">'+opts([['','Tất cả phạm vi'],...choices],feedSpace)+'</select></label>'+
 (social.posts.filter(p=>!feedSpace||(p.space||'friends')===feedSpace).map(p=>{
 const dest=choices.find(([v])=>v===(p.space||'friends'))?.[1],target=hidden('target',p.id)
 return '<article class="card"><div class="line">'+face({...person(p.by),name:p.author||person(p.by).name},stamp(p.at)+' · '+dest)+(p.by===uid?sb('Xóa','remove',p.id):'')+'</div><p class="copy">'+esc(p.text)+'</p>'+(p.shared?'<blockquote><b>'+esc(p.shared.author)+'</b><p class="copy">'+esc(p.shared.text)+'</p></blockquote>':'')+(p.picture?'<img class="feedPic" alt="Ảnh bài đăng" data-picture="'+esc(p.id)+'">':'')+'<div class="reactions">'+icons.map((icon,i)=>sb(icon+' '+p.emoji.filter(x=>x===icon).length,'react'+i,p.id,p.mine===icon?'active':'')).join('')+'</div><details><summary>Bình luận ('+p.comments.length+')</summary>'+p.comments.map(c=>'<div class="smNote"><b>'+esc(c.author)+'</b> · '+stamp(c.at)+'<p class="copy">'+esc(c.text)+'</p>'+([p.by,c.by].includes(uid)?sendForm('uncomment',target+hidden('comment',c.id),'Xóa bình luận'):'')+'</div>').join('')+sendForm('comment',target+words('Viết bình luận…',500),'Gửi')+'</details>'+(p.space==='private'?'':'<details><summary>Chia sẻ</summary><p>Chỉ người có quyền xem bài gốc trong phạm vi này mới đọc được.</p>'+sendForm('share',target+'<textarea name="text" maxlength="800" aria-label="Lời chia sẻ" placeholder="Thêm lời nhắn nếu muốn"></textarea>','Chia sẻ lại')+'</details>')+'</article>'
 }).join('')||'<p>Chưa có bài đăng trong phạm vi này.</p>')
}
function feedImages(){
 const load=async img=>{
  try{
   const r=await fetch('/api/community',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'picture',target:img.dataset.picture}),cache:'no-store'})
   if(!r.ok||!r.headers.get('content-type')?.startsWith('image/jpeg'))throw Error()
   const file=await r.blob();if(!img.isConnected)return
   const url=URL.createObjectURL(file);img.onload=img.onerror=()=>URL.revokeObjectURL(url);img.src=url
  }catch{img.alt='Ảnh chưa tải được. Hãy làm mới bảng tin.'}
 }
 const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(rows=>rows.forEach(x=>{if(x.isIntersecting){observer.unobserve(x.target);load(x.target)}})):null
 for(const img of document.querySelectorAll?.('[data-picture]')||[])observer?observer.observe(img):load(img)
}
document.addEventListener('change',async e=>{
 const el=e.target
 if(el.id==='feedFilter'){feedSpace=el.value;render()}
 if(el.id==='feedPhoto'){
  const box=$('#feedPreview'),file=el.files[0];box.innerHTML=''
  if(file)try{const src=await feedPhoto(file);if(file===el.files[0])box.innerHTML='<img class="feedPic" alt="Ảnh xem trước" src="'+src+'"><button type="button" id="clearFeed">Bỏ ảnh</button>'}catch{el.value='';box.textContent='Hãy chọn ảnh JPEG, PNG hoặc WebP tối đa 12 MB.'}
 }
})
document.addEventListener('click',e=>{if(e.target.id==='clearFeed'){$('#feedPhoto').value='';$('#feedPreview').innerHTML=''}})
