// Apply versioned app assets to CLI-generated projects; no signing configuration.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp')
const d=path.join(__dirname,'mobile-v8'),icon=path.join(__dirname,'public','icon.png')
;(async()=>{
 const android=path.join(d,'android/app'),ios=path.join(d,'ios/App')
 if(fs.existsSync(android)){
  const gradle=path.join(android,'build.gradle')
  fs.writeFileSync(gradle,fs.readFileSync(gradle,'utf8').replace(/versionCode \d+/,'versionCode 80002').replace(/versionName "[^"]+"/,'versionName "8.0.0-alpha.2"'))
  const res=path.join(android,'src/main/res')
  for(const [density,size] of Object.entries({mdpi:48,hdpi:72,xhdpi:96,xxhdpi:144,xxxhdpi:192})){
   const dir=path.join(res,'mipmap-'+density)
   for(const name of ['ic_launcher.png','ic_launcher_round.png','ic_launcher_foreground.png']){
    const f=path.join(dir,name),m=await sharp(f).metadata()
    if(name.includes('foreground')){
     const inset=Math.round(m.width*.24),size=m.width-inset*2
     const b=await sharp(icon).resize(size,size).png().toBuffer()
     await sharp({create:{width:m.width,height:m.height,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite([{input:b,top:inset,left:inset}]).png().toFile(f)
    }else await sharp(icon).resize(size,size).png().toFile(f)
   }
  }
 }
 if(fs.existsSync(ios)){
  const asset=path.join(ios,'App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png')
  await sharp(icon).resize(1024,1024).flatten({background:'#164744'}).png().toFile(asset)
  const pbx=path.join(ios,'App.xcodeproj/project.pbxproj')
  fs.writeFileSync(pbx,fs.readFileSync(pbx,'utf8').replace(/MARKETING_VERSION = [^;]+;/g,'MARKETING_VERSION = 8.0.0;').replace(/CURRENT_PROJECT_VERSION = [^;]+;/g,'CURRENT_PROJECT_VERSION = 80002;'))
 }
 console.log('Applied Nhịp Ngày icons and alpha version metadata.')
})().catch(e=>{console.error(e);process.exit(1)})
