const assert=require('node:assert/strict'),{spawnSync}=require('node:child_process'),path=require('node:path')
const command=require('./vercel.json').ignoreCommand
for(const cwd of [__dirname,path.join(__dirname,'public')])for(const [value,expected] of [['preview',1],['production',0],['',0]]){
 const r=spawnSync(command,{cwd,shell:true,env:{...process.env,VERCEL_ENV:value}})
 assert.equal(r.status,expected,'cwd='+cwd+' VERCEL_ENV='+value+' stderr='+r.stderr)
}
console.log('PASS Vercel ignore command in repository root and public: preview continues, production and unknown targets skip')
