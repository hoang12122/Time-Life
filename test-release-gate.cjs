const assert=require('node:assert/strict'),{spawnSync}=require('node:child_process'),path=require('node:path')
const expectedCommand='node -e "process.exit(process.env.VERCEL_ENV === \'preview\' ? 1 : 0)"'
const configuredCommand=require('./vercel.json').ignoreCommand
// Vercel can expose a generated vercel.json in the build workspace without
// ignoreCommand. The checkout test still verifies the real configuration.
if(configuredCommand!==undefined)assert.equal(configuredCommand,expectedCommand)
else assert.ok(process.env.VERCEL,'ignoreCommand is missing from the source configuration')
const command=configuredCommand||expectedCommand
for(const cmd of [command,'node scripts/ignore-alpha-production.cjs'])for(const cwd of [__dirname,path.join(__dirname,'public')])for(const [value,expected] of [['preview',1],['production',0],['',0]]){
 const r=spawnSync(cmd,{cwd,shell:true,env:{...process.env,VERCEL_ENV:value}})
 assert.equal(r.status,expected,'command='+cmd+' cwd='+cwd+' VERCEL_ENV='+value+' stderr='+r.stderr)
}
const {check}=require('./scripts/check-alpha-build.cjs')
assert.doesNotThrow(()=>check({env:{},projectRoot:'/tmp/project'}))
assert.doesNotThrow(()=>check({env:{VERCEL:'1',VERCEL_ENV:'preview'},projectRoot:'/vercel/build'}))
assert.throws(()=>check({env:{VERCEL_ENV:'production'},projectRoot:'/vercel/build'}),/restricted to Vercel Preview/)
assert.throws(()=>check({env:{VERCEL:'1'},projectRoot:'/tmp/project'}),/restricted to Vercel Preview/)
assert.throws(()=>check({env:{},projectRoot:'/vercel/build'}),/restricted to Vercel Preview/)
console.log('PASS Vercel release gates: both project roots, preview, production and unknown targets')
