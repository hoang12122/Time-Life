const key='nhip-v26';
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll(['/','/install.js','/providers.js','/project-core.js','/smart-core.js','/smart.js','/feed.js','/coord.js','/coord-core.js','/workday-core.js','/coordinator-core.js','/upgrade.js','/v8.js','/v8.css','/bridge-core.js','/bridge.js','/workday.js','/workflow.js','/guide.js','/report-core.js','/xlsx-export.js','/reports.js','/projects.js','/planner-core.js','/planner.js','/life-core.js','/life.js','/okr-core.js','/okr.js','/business.js','/business.css','/connect.js','/storage-state.js','/security.js','/social.js','/daily.js','/daily.css','/style.css','/app.js','/login.js','/icon.png','/small.png','/apple-touch.png','/maskable.png','/manifest.webmanifest'])).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(Promise.all([self.clients.claim(),...['n1','n3','nhip-v4','nhip-v5','nhip-v6','nhip-v7','nhip-v8','nhip-v9','nhip-v10','nhip-v11','nhip-v12','nhip-v13','nhip-v14','nhip-v15','nhip-v16','nhip-v17','nhip-v18','nhip-v19','nhip-v20','nhip-v21','nhip-v22','nhip-v23','nhip-v24','nhip-v25'].map(k=>caches.delete(k))])));
self.addEventListener('fetch',e=>{if(new URL(e.request.url).origin===location.origin&&e.request.method==='GET'&&!new URL(e.request.url).pathname.startsWith('/api/'))e.respondWith(fetch(e.request).catch(()=>caches.open(key).then(c=>c.match(e.request,{ignoreSearch:true}).then(r=>r||(e.request.mode==='navigate'?c.match('/'):Response.error())))))})
async function flushPersonal(){
 const cache=await caches.open('nh-private-outbox')
 const send=async body=>{
  const r=await fetch('/api/work',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
  if(r.status>=500||r.status===429)throw Error('Retry later')
  return r.ok?r.json():null
 }
 for(const key of await cache.keys()){
  const cached=await cache.match(key);if(!cached)continue
  const raw=await cached.text(),x=JSON.parse(raw)
  if(x.expires>Date.now()){
   const remote=await send({action:'personalRead'})
   if(remote?.uid===x.uid&&JSON.stringify(remote.data)===x.base){
    const fresh=await cache.match(key)
    if(!fresh||await fresh.text()!==raw)continue
    await send({action:'personalSave',expectedUid:x.uid,revision:remote.revision,data:x.data})
   }
  }
  const latest=await cache.match(key)
  if(latest&&await latest.text()===raw)await cache.delete(key)
 }
}
self.addEventListener('sync',e=>{if(e.tag==='nh-personal')e.waitUntil(flushPersonal())})
