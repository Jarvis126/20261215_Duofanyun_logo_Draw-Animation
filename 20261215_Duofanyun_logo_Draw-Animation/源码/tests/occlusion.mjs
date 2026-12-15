import {stepSVG,viewSVG} from '../src/draw.js'
import {launch} from '../scripts/browser.mjs'
import assert from 'node:assert/strict'
const b=await launch()
try{
 const page=await b.newPage({offline:true})
 const failures=[]
 for(const [name,svg] of [['曲线构建关闭图层',viewSVG('circle',{layers:{}})],['第六步',stepSVG(6)]]){
  const rgb=await page.evaluate(async markup=>{
    const image=new Image()
    image.src='data:image/svg+xml,'+encodeURIComponent(markup)
    await image.decode()
    const c=document.createElement('canvas')
    c.width=1620;c.height=1080
    const ctx=c.getContext('2d')
    ctx.drawImage(image,0,0)
    // (87.52,120) 位于前帆内部。原稿的前帆蓝色分量应恒为 255。
    const rgba=ctx.getImageData(792,716,8,8).data
    return Math.min(...rgba.filter((v,i)=>i%4===2))
  },svg)
  if(rgb<254)failures.push([name,rgb])
 }
 const pair=viewSVG('circle')+viewSVG('light')
 const ids=[...pair.matchAll(/ id="([^"]+)"/g)].map(m=>m[1])
 if(new Set(ids).size!==ids.length)failures.push(['两图共用渐变 ID',ids.length-new Set(ids).size])
 const handle=await page.evaluate(markup=>{
   const doc=new DOMParser().parseFromString(markup,'image/svg+xml')
   const rect=doc.querySelector('[data-layer="handles"] rect')
   return rect.getAttribute('fill')
 },stepSVG(5))
 if(parseInt(handle.slice(1,3),16)>=parseInt(handle.slice(-2),16)) failures.push(['控制柄与图例蓝色不符',handle])
 assert.deepEqual(failures,[])
 console.log('PASS · 关闭图层与上色完成后，前帆完整覆盖后帆斜线')
}finally{await b.close()}
