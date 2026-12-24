const fs=require('node:fs')
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i
function read(k,re){const v=(process.env[k]||'').trim();if(v&&!re.test(v))throw Error('Invalid public ID: '+k);return v}
const config={signIn:['google','microsoft'].filter(k=>process.env[k.toUpperCase()+'_CLIENT_ID']&&process.env[k.toUpperCase()+'_CLIENT_SECRET']),google:read('GOOGLE_CLIENT_ID',/^\d+-[\w-]+\.apps\.googleusercontent\.com$/),microsoft:read('MICROSOFT_CLIENT_ID',uuid),tenant:read('MICROSOFT_TENANT_ID',/^(?:common|organizations|[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})$/i)}
fs.writeFileSync('public/providers.js','window.providers='+JSON.stringify(config)+';')
