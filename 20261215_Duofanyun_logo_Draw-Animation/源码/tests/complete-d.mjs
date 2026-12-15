import assert from 'node:assert/strict'
import fs from 'node:fs'
import {launch} from '../scripts/browser.mjs'
import {frameSVG} from '../src/anim/scene.js'
const issues=[]
for(const [name,bottom,end,arc] of [['logo.svg',148.04,84.7653,111.152],['logo-dark.svg',229.096,131.9635,172.47]]){
 const src=fs.readFileSync(new URL('../assets/'+name,import.meta.url),'utf8')
 const published=name==='logo.svg'?'多帆云-浅色Logo.svg':'多帆云-深色Logo.svg'
 assert.equal(fs.readFileSync(new URL('../../Logo/'+published,import.meta.url),'utf8'),src,published+' 应与母版一致')
 const paths=[...src.matchAll(/<path [^>]*?d="([^"]+)"/g)].map(m=>m[1])
 assert.equal(paths.length,3)
 assert(paths.every(d=>d.endsWith('Z')))
 const edge=paths[0].split('H')[0].split('L')
 if(edge.length!==2||!paths[0].includes('L'+end+' '+bottom+'H'+arc+'C'))issues.push(name+' 的最大 D 左边应直达共用底线')
 if(name==='logo-dark.svg'){
  assert.equal((src.match(/opacity="0.76"/g)||[]).length,2)
  assert.equal((src.match(/fill="white"/g)||[]).length,3)
 }
}
const b=await launch()
try{
 const page=await b.newPage({offline:true})
 const samples=await page.evaluate(async frames=>{
  const canvas=document.createElement('canvas')
  canvas.width=1920;canvas.height=1080
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  const out=[]
  for(const frame of frames){
   const img=new Image()
   img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(frame)
   await img.decode();ctx.drawImage(img,0,0)
   const sample=(x,y)=>Array.from(ctx.getImageData(Math.round(960+(x-90)*496/116.08),Math.round(540+(y-90)*496/116.08),1,1).data)
   out.push([[88,143],[160,88],[127,48],[73,139],[41,75],[34,100]].map(([x,y])=>sample(x,y)))
  }
  return out
 },[6.12,6.2,6.32,6.4].map(t=>frameSVG(t)))
 for(const [i,row] of samples.entries()){
  if(!row.slice(0,3).every(([r,g,b])=>b-r>50&&b>208))issues.push('后 D 未完整显色 '+i+': '+JSON.stringify(row.slice(0,3)))
  if(!row.slice(3).every(([r,g,b])=>b-r<14))issues.push('后 D 外出现填色 '+i)
 }
}finally{await b.close()}
assert.deepEqual(issues,[])
console.log('PASS · 浅色和反白后 D 直抵底线，6.12–6.40 秒左下角、顶部和右弧完整显色，另外两层仍为线框')
