const assert=require('node:assert/strict'),{spawnSync}=require('node:child_process')
for(const [value,expected] of [['preview',1],['production',0],['',0]]){
 const r=spawnSync(process.execPath,['scripts/ignore-alpha-production.cjs'],{env:{...process.env,VERCEL_ENV:value}})
 assert.equal(r.status,expected,'VERCEL_ENV='+value)
}
console.log('PASS alpha release gate: preview continues, production and unknown targets skip')
