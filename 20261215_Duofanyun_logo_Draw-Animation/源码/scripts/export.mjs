import {launch} from './browser.mjs'
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
execFileSync(process.execPath,[fileURLToPath(new URL('build.mjs',import.meta.url)),'draw'])
const to=new URL('../../规范制图/',import.meta.url)
fs.mkdirSync(to,{recursive:true})
const b=await launch()
try{
 const p=await b.newPage({offline:true})
 await p.goto(new URL('../../规范制图/多帆云-Logo规范制图.html',import.meta.url).href)
 await p.evaluate(()=>document.fonts.ready)
 for(const [kind,label] of Object.entries({logo:'纯净Logo',grid:'网格法',circle:'曲线构建',light:'浅底展示',board:'展示板',steps:'分步合集'})){
   const files=await p.evaluate(([kind,name])=>window.__exports.files([{kind,name}]),[kind,'多帆云-'+label])
   for(const [name,file] of Object.entries(files)){
     fs.writeFileSync(new URL(name,to),file.type==='png'?Buffer.from(file.data,'base64'):file.data)
     console.log(name)
   }
 }
}finally{await b.close()}
