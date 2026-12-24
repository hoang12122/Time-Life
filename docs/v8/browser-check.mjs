import bin from '@sparticuz/chromium'
import {chromium} from 'playwright-core'
import fs from 'node:fs'
import path from 'node:path'
const root=process.env.NH_WEB_DIR||path.resolve('public'), shots=process.env.NH_SHOTS||'/tmp/nh-v8-browser'
fs.mkdirSync(shots,{recursive:true})
const browser=await chromium.launch({executablePath:await bin.executablePath(),args:bin.args,headless:true})
for(const width of [360,1280]){
 const ctx=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block'})
 const page=await ctx.newPage();const errors=[]
 await page.route('http://127.0.0.1:8765/**',async r=>{const u=new URL(r.request().url()),p=root+(u.pathname==='/'?'/index.html':u.pathname);if(!fs.existsSync(p))return r.fulfill({status:404,body:'not found'});return r.fulfill({path:p})})
 page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/api/**',r=>r.fulfill({status:200,contentType:'application/json',body:'{"me":null}'}))
 await page.route('https://accounts.google.com/**',r=>r.abort())
 await page.goto('http://127.0.0.1:8765/',{waitUntil:'domcontentloaded'})
 await page.waitForSelector('.v8slot')
 const check=async(name)=>{
  const s=await page.evaluate(()=>({viewport:innerWidth,doc:document.documentElement.scrollWidth,main:document.querySelector('main').getBoundingClientRect().width,nav:document.querySelector('#spaces').getBoundingClientRect().width}))
  if(s.doc>s.viewport+2)throw Error(name+' horizontal overflow '+JSON.stringify(s))
  await page.screenshot({path:shots+'/'+width+'-'+name+'.png',fullPage:true})
  console.log('PASS',width,name,s)
 }
 await check('today')
 await page.locator('#spaces [data-a=t1]').click();await page.waitForSelector('table')
 if(await page.locator('table tr').first().locator('th').count()!==9)throw Error('weekly grid lost columns')
 await check('week')
 await page.locator('main>nav [data-a=t15]').click();await page.waitForSelector('.monthgrid')
 await check('month')
 await page.locator('main>nav [data-a=t18]').click();await page.getByRole('heading',{name:'Lịch cơ sở, điều chỉnh và thực tế'}).waitFor()
 await page.locator('[data-v8=exceptions]').click();await page.locator('[name=title]').fill('Hủy lớp - ôn Toán');await page.locator('[name=kind]').selectOption('free');await page.locator('dialog button[type=submit]').click()
 await page.getByText('Hủy lớp - ôn Toán',{exact:true}).waitFor();await check('adjust')
 await page.locator('#spaces [data-a=t0]').click();await page.waitForSelector('.v8slot')
 if(!(await page.locator('#v8Timeline').innerText()).includes('Hủy lớp - ôn Toán'))throw Error('exception not reflected in timeline')
 await page.locator('#spaces [data-a=t14]').click();await page.getByRole('heading',{name:'Cá nhân',exact:true}).waitFor();await check('personal')
 if(errors.length)throw Error(JSON.stringify(errors))
 await ctx.close()
}
await browser.close()
