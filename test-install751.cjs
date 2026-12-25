const assert=require('node:assert/strict'),fs=require('fs'),M=require('./public/install.js')
assert.equal(M.platform('iPhone'), 'ios');assert.equal(M.platform('Macintosh',5),'ios');assert.equal(M.platform('Android'),'android');assert.equal(M.platform('Macintosh',0),'desktop')
const manifest=JSON.parse(fs.readFileSync('public/manifest.webmanifest'))
assert.equal(manifest.id,'/');assert.equal(manifest.scope,'/');assert.equal(manifest.display,'standalone')
for(const icon of manifest.icons){const b=fs.readFileSync('public'+icon.src),[w,h]=icon.sizes.split('x').map(Number);assert.equal(b.readUInt32BE(16),w);assert.equal(b.readUInt32BE(20),h)}
const page=fs.readFileSync('public/index.html','utf8'),sw=fs.readFileSync('public/sw.js','utf8')
for(const item of ['installApp','installDialog','install.js','apple-touch.png'])assert(page.includes(item))
assert(sw.includes("'/install.js'")&&sw.includes("'/maskable.png'")&&sw.includes("'/apple-touch.png'")&&sw.includes("!new URL(e.request.url).pathname.startsWith('/api/')"))
console.log('PASS installation: Android, iOS/iPadOS, desktop, manifest icons, service worker and API exclusion')
