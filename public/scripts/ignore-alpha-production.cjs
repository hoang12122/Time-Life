// Vercel Ignored Build Step: 0 skips, 1 proceeds. An unknown target skips.
const target=process.env.VERCEL_ENV
if(target==='preview'){
 console.log('Preview: build the alpha release for testing.')
 process.exit(1)
}
console.log(target==='production'?'Production: alpha release is not yet approved.':'Unknown deployment target: skipping the alpha release.')
process.exit(0)
