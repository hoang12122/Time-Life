// Defense in depth if a Vercel project bypasses or misconfigures the ignore step.
const path=require('node:path')
function check({env=process.env,projectRoot=path.resolve(__dirname,'..')}={}){
 const root=path.resolve(projectRoot)
 const hosted=Boolean(env.VERCEL||env.VERCEL_ENV||env.VERCEL_URL||env.VERCEL_GIT_COMMIT_SHA)||root==='/vercel/build'||root.startsWith('/vercel/build/')
 if(hosted&&env.VERCEL_ENV!=='preview')throw Error('V8 alpha is restricted to Vercel Preview until release acceptance. Check VERCEL_ENV and the Ignored Build Step.')
}
if(require.main===module){try{check()}catch(e){console.error(e.message);process.exit(1)}}
module.exports={check}
