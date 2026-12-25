// Some Vercel projects skip their install step. Install the locked dependencies only when missing.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process')
const root=path.resolve(__dirname,'..')
function missingDependencies(resolve=require.resolve){
 const p=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'))
 return Object.keys({...p.dependencies,...p.devDependencies}).filter(name=>{
  try{resolve(name,{paths:[root]});return false}catch{return true}
 })
}
function ensure({resolve=require.resolve,install=cp.spawnSync}={}){
 let missing=missingDependencies(resolve)
 if(!missing.length){console.log('Build dependencies are present.');return}
 console.log('Missing build dependencies: '+missing.join(', ')+'. Installing from package-lock.json.')
 if(!fs.existsSync(path.join(root,'package-lock.json')))throw Error('package-lock.json is required for reproducible installation.')
 const command=process.platform==='win32'?'npm.cmd':'npm'
 const r=install(command,['ci','--include=dev','--no-audit','--no-fund'],{cwd:root,stdio:'inherit',shell:process.platform==='win32'})
 if(r.error||r.status!==0)throw Error('Cannot install build dependencies. Check the npm install log.')
 missing=missingDependencies(resolve)
 if(missing.length)throw Error('Dependencies are still missing after installation: '+missing.join(', '))
}
if(require.main===module){try{ensure()}catch(e){console.error(e.message);process.exit(1)}}
module.exports={ensure,missingDependencies}
