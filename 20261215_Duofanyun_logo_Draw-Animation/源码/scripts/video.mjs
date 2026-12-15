// 可在运行过 node scripts/build.mjs 后单独使用 --master 或 --gif。
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
import {launch} from './browser.mjs'
const root=new URL('../../生长动画/',import.meta.url)
const dir=fileURLToPath(new URL('成片/',root))
const out=tag=>path.join(dir,'多帆云-Logo生长动画-'+tag)
const opt=process.argv[2]
fs.mkdirSync(dir,{recursive:true})
if(!opt){
 execFileSync(process.execPath,[fileURLToPath(new URL('build.mjs',import.meta.url)),'anim'],{stdio:'inherit'})
 await import('./browser-export.mjs')
}
const ff=(...args)=>execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y',...args],{stdio:'inherit'})
if(!opt||opt==='--gif'){
 ff('-i',out('1080p-25fps.mp4'),'-vf','fps=25,scale=960:540:flags=lanczos,split[a][b];[a]palettegen=max_colors=256:stats_mode=full[p];[b][p]paletteuse=dither=sierra2_4a:diff_mode=rectangle','-loop','0',out('预览.gif'))
 console.log('960 × 540 GIF')
}
if(!opt||opt==='--master'){
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'duofan-render-'))
 const filename=n=>path.join(tmp,'f'+String(n).padStart(4,'0')+'.png')
 try{
  const b=await launch()
  let i=0
  const errors=[]
  try{
   const worker=async()=>{
    const p=await b.newPage({offline:true,viewport:{width:3840,height:2160},deviceScaleFactor:1})
    p.on('pageerror',e=>errors.push(e.message))
    await p.goto(new URL('多帆云-Logo生长动画.html?autoplay=0&controls=0',root).href)
    const session=await p.context().newCDPSession(p)
    while(i<=480){
     const n=i++
     await p.evaluate(t=>window.__anim.seek(t),n/60)
     const {data}=await session.send('Page.captureScreenshot',{format:'png',fromSurface:true,optimizeForSpeed:true})
     const bytes=Buffer.from(data,'base64')
     if(bytes.readUInt32BE(16)!==3840||bytes.readUInt32BE(20)!==2160)throw Error('帧尺寸不符')
     fs.writeFileSync(filename(n),bytes)
     if(n%60===0)console.log('渲染至 '+(n/60)+' s')
    }
   }
   await Promise.all(Array.from({length:Math.min(4,Math.max(1,Math.floor(os.cpus().length/3)))},worker))
   if(errors.length)throw Error(errors.join(' / '))
  }finally{await b.close()}
  // 定格两秒，复用同一张无损帧。
  for(let j=481;j<600;j++)fs.linkSync(filename(480),filename(j))
  for(const [fps,w,h,tag] of [[30,3840,2160,'4K'],[60,1920,1080,'1080p']]){
   const vf=(fps===30?"select='not(mod(n,2))',setpts=N/(30*TB),":'')+
       'scale='+w+':'+h+':flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p'
   ff('-framerate','60','-i',path.join(tmp,'f%04d.png'),'-vf',vf,'-r',String(fps),'-frames:v',String(fps*10),'-c:v','libx264','-preset','slow','-tune','animation','-crf','13','-g',String(fps),'-profile:v','high','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv','-an','-movflags','+faststart',out(tag+'-'+fps+'fps.mp4'))
   console.log(tag,fps,'fps')
  }
 }finally{fs.rmSync(tmp,{recursive:true,force:true})}
}
