// Keep the stricter enterprise policy isolated from older preview code.
module.exports=()=>process.env.VERCEL_ENV==='preview'?'preview-v8-auth2/':''
