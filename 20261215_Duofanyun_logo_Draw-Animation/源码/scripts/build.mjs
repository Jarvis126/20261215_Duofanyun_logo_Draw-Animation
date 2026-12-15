import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import './sync.mjs'
const base=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')
for (const dir of ['Logo','规范制图','生长动画']) fs.mkdirSync(path.join(base,'..',dir),{recursive:true})
for(const [key,name] of [['logo.svg','多帆云-浅色Logo.svg'],['logo-dark.svg','多帆云-深色Logo.svg']]){
 fs.copyFileSync(path.join(base,'assets',key),path.join(base,'..','Logo',name))
}
const read=name=>fs.readFileSync(path.join(base,name),'utf8')
// 将小型 ES 模块图按依赖顺序内联。仅处理本项目使用的具名导入/导出。
function bundle(entry){
 const modules=new Map(), result=[]
 function visit(id){
  if(modules.has(id))return modules.get(id)
  const name='M'+modules.size
  modules.set(id,name)
  const exports=[]
  const source=read(id)
    .replace(/^import\s*\{([^}]+)\}\s*from\s*['"](.+?)['"];?/gm,(_,bindings,url)=>'const {'+bindings+'}='+visit(path.join(path.dirname(id),url))+';')
    .replace(/^export\s+((?:async\s+)?(?:function|const|let|class)\s+(\w+))/gm,(_,decl,key)=>{exports.push(key);return decl})
    .replace(/^export\s*\{([^}]+)\};?/gm,(_,keys)=>{exports.push(keys);return ''})
  result.push('const '+name+'=(()=>{\n'+source+'\nreturn {'+exports.join(',')+'};})();')
  return name
 }
 visit(entry)
 return '(()=>{\n"use strict";\n'+result.join('\n')+'\n})();'
}
const fav='data:image/svg+xml,'+encodeURIComponent(read('assets/logo.svg'))
for(const [key,file,entry] of [['draw','多帆云-Logo规范制图','app'],['anim','多帆云-Logo生长动画','anim/player']]){
 if(process.argv[2]&&key!==process.argv[2])continue
 const prefix=key==='draw'?'src/':'src/anim/'
 const code=(key==='anim'?'/* '+read('vendor/LICENSE.txt')+' */\n':'')+bundle('src/'+entry+'.js')
 const data={prebuilt:['4K-30fps','1080p-60fps','1080p-25fps'].map(tag=>({name:file+'-'+tag+'.mp4',file:'成片/'+file+'-'+tag+'.mp4',label:tag}))}
 const html=read(prefix+'index.html').replace('__FAVICON__',()=>fav).replace('__CSS__',()=>read('src/'+entry+'.css')).replace('__DATA__',()=>JSON.stringify(data)).replace('__JS__',()=>code.replace(/<\/script/gi,'<\\/script'))
 if(/__(CSS|JS|DATA|FAVICON)__/.test(html))throw Error('模板未填充')
 fs.writeFileSync(path.join(base,'..',key==='draw'?'规范制图':'生长动画',file+'.html'),html)
 console.log(file+'.html',Buffer.byteLength(html))
}
