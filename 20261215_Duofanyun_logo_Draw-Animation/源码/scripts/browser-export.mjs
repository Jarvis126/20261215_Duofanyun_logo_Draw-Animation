import {launch} from './browser.mjs'
import {fileURLToPath} from 'node:url'
import fs from 'node:fs'
const dir=new URL('../../生长动画/成片/',import.meta.url)
fs.mkdirSync(dir,{recursive:true})
const b=await launch()
try {
 const p=await b.newPage({offline:true,acceptDownloads:true})
 p.on('pageerror',e=>console.error(e))
 await p.goto(new URL('../../生长动画/多帆云-Logo生长动画.html?autoplay=0',import.meta.url).href)
 await p.click('#export')
 await p.click('[data-v="25"]')
 if(await p.isDisabled('#go'))throw Error(await p.innerText('#est'))
 const file=p.waitForEvent('download',{timeout:300000})
 await p.click('#go')
 await p.waitForFunction(()=>/已完成|失败|取消/.test(document.querySelector('#prog-txt').textContent),null,{timeout:300000})
 const result=await p.innerText('#prog-txt')
 console.log(result)
 if(!result.includes('已完成'))throw Error(result)
 const dl=await file
 await dl.saveAs(fileURLToPath(new URL(dl.suggestedFilename(),dir)))
}finally{await b.close()}
