const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const dir=path.join(__dirname,'mobile-v8'),root=path.join(dir,'www'),cfg=require('./mobile-v8/capacitor.config.json')
assert.equal(cfg.webDir,'www');assert(!cfg.server.url)
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');assert(html.includes('<head>'));assert(!html.includes('accounts.google.com/gsi/client'));assert(html.includes('native-runtime.js'))
for(const match of html.matchAll(/(?:src|href)="\/([^"]+)"/g))assert(fs.existsSync(path.join(root,match[1])),match[1])
assert(fs.readFileSync(path.join(root,'coordinator-core.js'),'utf8').includes('function merge'))
for(const p of ['android/app/src/main/assets/public','ios/App/App/public']){
 const dest=path.join(dir,p);if(!fs.existsSync(dest))continue
 for(const f of ['index.html','app.js','coordinator-core.js','v8.css','v8.js','native-config.js'])assert.equal(fs.readFileSync(path.join(root,f),'utf8'),fs.readFileSync(path.join(dest,f),'utf8'),f)
}
console.log('PASS native asset contract: local UI, coordinator, scripts, no remote launcher or embedded provider login')
