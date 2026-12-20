import {chromium} from 'playwright-core'
import {preview} from 'vite'
const server=await preview({preview:{host:'127.0.0.1',port:5572,strictPort:true}})
const browser=await chromium.launch({channel:"msedge",headless:true})
let page;try{
page=await browser.newPage({viewport:{width:360,height:820},hasTouch:true,reducedMotion:'reduce'})
page.setDefaultTimeout(15000)
page.on("pageerror",e=>{console.log('ERROR',e.message);process.exitCode=1})
await page.route('https://**/*',route=>route.abort())
const widths=[360,390,430,768,1024,1280]
async function inspect(name){
 let issues=[]
 for(const width of widths){
 await page.setViewportSize({width,height:820})
 await page.waitForTimeout(100)
 const result=await page.evaluate(()=>{
 const $=s=>document.querySelector(s)
 const over=[...document.querySelectorAll('#root *')].filter(e=>{
 const r=e.getBoundingClientRect()
 if(!r.width||r.right<=innerWidth+1||getComputedStyle(e).visibility==='hidden')return false
 for(let p=e.parentElement;p&&p!==document.body;p=p.parentElement)if(getComputedStyle(p).overflowX!=='visible'||getComputedStyle(p).position==='fixed'&&!p.classList.contains('active'))return false
 return true
 }).slice(0,4).map(e=>e.className||e.tagName)
 const grid=$('.product-grid')
 return [document.documentElement.scrollWidth-innerWidth,over,grid?getComputedStyle(grid).gridTemplateColumns:'',document.querySelector('main')?.innerText.slice(0,32)]
 })
 if(result[0]||!result[3]) process.exitCode=1
 if(result[0]||result[1].length||width===360)issues.push([width,...result])
 }
 console.log(name,JSON.stringify(issues))
 await page.setViewportSize({width:360,height:820})
 await page.waitForTimeout(150)
}
async function go(path){
 await page.goto('http://127.0.0.1:5572'+path,{waitUntil:'domcontentloaded'})
 await page.waitForTimeout(800)
}
page.on('response',r=>{if(r.url().includes('/api/')&&r.status()>=400)console.log(r.status(),r.url())})
await page.route('**/media/**',r=>r.abort())
await page.route('**/inventory/stream/**',r=>r.abort())
await go('/')
if(!process.env.PUBLIC_ONLY){
await page.waitForSelector('.product-card')
await inspect('home')
await page.locator('.mobile-toggle').tap()
await page.waitForTimeout(350)
await page.touchscreen.tap(354,300)
await page.waitForSelector('.mobile-menu.active',{state:'hidden'})
await page.locator('.banners button').first().tap()
await page.waitForSelector('.product-card')
await inspect('shop')
await page.locator('.filters').tap()
await page.locator('.apply').tap()
await page.getByText('Load more',{exact:true}).tap()
await page.locator('.product-card').nth(12).waitFor()
await page.locator('.product-card:has(>button:not(.wishlist-btn):enabled) img').first().tap()
await page.waitForTimeout(900)
console.log("product tap",page.url(),(await page.locator("main").innerText()).slice(0,80))
await page.waitForSelector('.purchase')

await page.waitForSelector('.purchase')
await inspect('product')
await page.getByRole('button',{name:'Wishlist',exact:true}).tap()
await page.locator('.saved-icon').tap()
await page.waitForSelector('.saved-gift')
await inspect('wishlist')
await page.locator('.saved-info .shop-text').first().tap()
await page.locator('.purchase button').tap()
await page.locator('.cart-icon').tap()
await page.waitForSelector('.quantity-stepper')
await inspect('cart')
const plus=page.locator('.quantity-stepper button').last()
const item=await page.evaluate(()=>JSON.parse(localStorage.getItem('magix-cart'))[0])
if(item.quantity>=item.stockLimit && await plus.isEnabled()) throw Error("Stock limit missing")
if(await plus.isEnabled()) await plus.tap()
console.log('stock',item.stockLimit,'stepper enabled',await plus.isEnabled())
await page.locator('.checkout-link').tap()
await page.waitForTimeout(500)
await inspect('checkout')
console.log('pay',await page.locator('.pay').boundingBox())
if(await page.locator('.pay').evaluate(e=>e.getBoundingClientRect().bottom>innerHeight+1))throw Error('Checkout off screen')
await page.locator('.checkout-close').tap()
}
for(const path of ['/gift-finder','/contact','/offers','/login','/register','/compare','/forgot-password','/reset-password','/account']){
 await page.evaluate(p=>{history.pushState({},'',p);dispatchEvent(new PopStateEvent('popstate'))},path)
 await page.waitForTimeout(500)
 await inspect(path)
}
}catch(e){console.log(page.url(),(await page.locator("body").innerText()).slice(0,140));throw e}finally{await browser.close();server.httpServer.closeAllConnections();server.httpServer.close()}