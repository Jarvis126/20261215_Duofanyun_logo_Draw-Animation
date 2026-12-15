import assert from 'node:assert/strict'
import fs from 'node:fs'
import {launch} from '../scripts/browser.mjs'
const url=new URL('../../生长动画/多帆云-Logo生长动画.html',import.meta.url)
assert(fs.existsSync(url),'播放器待生成')
const {frameSVG,DURATION}=await import('../src/anim/scene.js')
assert.equal(DURATION,10)
assert.equal(frameSVG(8),frameSVG(10))
for(let j=0;j<=600;j++){
 const frame=frameSVG(j/60)
 assert(!/NaN|undefined|Infinity|<text|<image/.test(frame))
}
const b=await launch()
try{
 const p=await b.newPage({viewport:{width:1280,height:720},offline:true})
 let errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(url.href+'?autoplay=0&controls=0&t=6.45')
 await p.waitForSelector('#scene path',{state:'attached',timeout:3000})
 const first=await p.screenshot()
 await p.evaluate(()=>window.__anim.seek(3))
 assert(!(await p.screenshot()).equals(first))
 await p.evaluate(()=>window.__anim.seek(6.45))
 assert(first.equals(await p.screenshot()))
 // 后帆斜线在 (87.52,120) 穿过前帆，着色后应当被前帆遮盖。
 await p.evaluate(()=>window.__anim.seek(7.22))
 const pixel=await p.evaluate(async()=>{
  const image=new Image()
  const svg=document.querySelector('#scene').cloneNode(true)
  svg.setAttribute('width',1920);svg.setAttribute('height',1080)
  image.src='data:image/svg+xml,'+encodeURIComponent(new XMLSerializer().serializeToString(svg))
  await image.decode()
  const c=document.createElement('canvas');c.width=1920;c.height=1080
  const ctx=c.getContext('2d');ctx.drawImage(image,0,0)
  const rgba=ctx.getImageData(946,665,8,7).data
  return Math.min(...rgba.filter((v,i)=>i%4===2))
 })
 assert(pixel>210,'叠帆着色后不能透出后帆描线，实际蓝通道 '+pixel)
 await p.evaluate(()=>window.__anim.seek(8))
 const last=await p.screenshot()
 await p.evaluate(()=>window.__anim.seek(10))
 assert(last.equals(await p.screenshot()))
 const raw=fs.readFileSync(new URL('../assets/logo.svg',import.meta.url),'utf8')
 await p.evaluate(s=>{document.querySelector('#scene').innerHTML='<rect width="1920" height="1080" fill="#F5F7F8"/><g transform="translate(960 540) scale('+(496/116.08)+') translate(-90 -90)" fill="none">'+s.trim().replace(/^<svg[^>]*>|<\/svg>$/g,'')+'</g>'},raw)
 assert(last.equals(await p.screenshot()),'定格须和等比例原始 SVG 逐像素一致')
 await p.goto(url.href+'?autoplay=0&t=3')
 await p.keyboard.press('ArrowRight')
 assert.match(await p.innerText('#time'),/03.1/)
 await p.keyboard.press('l')
 assert.equal(await p.getAttribute('#loop','aria-pressed'),'true')
 await p.click('#export')
 assert.equal(await p.locator('#opt-fps button').count(),3)
 assert.equal(await p.locator('#opt-res button').count(),2)
 await p.click('#dlg-close')
 assert.deepEqual(errors,[])
 console.log('PASS · 601 个时间点、重定位、定格像素、播放器控制')
}finally{await b.close()}
