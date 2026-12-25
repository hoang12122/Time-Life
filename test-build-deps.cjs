const assert=require('node:assert/strict'),{ensure,missingDependencies}=require('./scripts/ensure-build-deps.cjs')
let installed=true,calls=0,args
const resolve=name=>{if(name==='@electric-sql/pglite'&&!installed)throw Error('not installed');return '/fake/'+name}
const install=(cmd,params,options)=>{calls++;args={cmd,params,options};installed=true;return {status:0}}
ensure({resolve,install});assert.equal(calls,0)
installed=false;assert.deepEqual(missingDependencies(resolve),['@electric-sql/pglite'])
ensure({resolve,install});assert.equal(calls,1);assert.deepEqual(args.params,['ci','--include=dev','--no-audit','--no-fund']);assert.equal(args.options.cwd,__dirname)
installed=false;assert.throws(()=>ensure({resolve,install:()=>({status:1})}),/Cannot install/)
assert.throws(()=>ensure({resolve,install:()=>({status:0})}),/still missing/)
console.log('PASS build dependency preflight: no-op, install missing dependency and fail safely')
