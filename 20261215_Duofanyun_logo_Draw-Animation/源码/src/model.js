// 数据来自 assets/logo.svg。画板原点在左上，所有坐标保持原精度。
import { original } from './original.js'
export const inner=original.trim().replace(/^<svg[^>]*>|<\/svg>$/g,'').trim()
export const logoSVG=()=>original.trim()
export const ns=(s,id)=>s.replaceAll('paint',id+'-paint')
export const mark=id=>ns(inner,id)
export const defs=inner.slice(inner.indexOf('<defs>'))
export const names=['后帆','中帆','前帆']
export const colors=['#306AF7','#4CA8FF','#75D6FF']
export const f=(a,n=2)=>String(+a.toFixed(n))
export const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
export function at(s,t){
  const u=1-t
  return s.a.map((a,i)=>s.c ? a*u**3+3*s.c[i]*t*u*u+3*s.d[i]*t*t*u+s.b[i]*t**3 : a*u+s.b[i]*t)
}
// 只接受本原稿使用的绝对指令。若设计源更换成其他结构，停止并报告。
function decode(d){
  let p,initial
  const segs=[]
  for(const [,op,values] of d.matchAll(/([a-z])([^a-z]*)/gi)){
    const v=values.trim().split(/[ ,]+/).map(Number)
    if(op==='M'){p=initial=v;continue}
    if(!'HLCZ'.includes(op)) throw Error('源路径指令发生变化 '+op)
    const b=op==='H'?[v[0],p[1]]:op==='Z'?initial:v.slice(-2)
    const seg={a:p,b}
    if(op==='C'){seg.c=v.slice(0,2);seg.d=v.slice(2,4)}
    if(gap(p,b)>0){
      let prev=p
      seg.len=0
      for(let i=1;i<=128;i++){const q=at(seg,i/128);seg.len+=gap(prev,q);prev=q}
      segs.push(seg)
    }
    p=b
  }
  return segs
}
export const sails=[...inner.matchAll(/<path d="([^"]+)"[^>]*\/>/g)].map(([tag,d],i)=>{
  const segs=decode(d), upper=segs.at(-2), lower=segs.at(-3)
  if(!upper.c||!lower.c||!d.endsWith('Z'))throw Error('请检查曲线结构')
  const tip=segs[0].a, edge=segs[1], right=upper.a, foot=lower.a, shoulder=upper.b
  const angle=Math.atan2(edge.b[1]-edge.a[1],edge.b[0]-edge.a[0])*180/Math.PI
  return {i,tag,d,segs,tip,upper,lower,right,foot,shoulder,edge,angle,name:names[i],perim:segs.reduce((a,s)=>a+s.len,0)}
})
// 每个辅助圆通过一条三次曲线的首点、参数中点、末点。偏差用等参数采样测量。
function circle(s,i,k){
  const samples=[s.a,at(s,.5),s.b]
  const [[a,b],[c,d],[e,g]]=samples
  const A=c-a,B=d-b,C=e-a,D=g-b,E=(c*c+d*d-a*a-b*b)/2,F=(e*e+g*g-a*a-b*b)/2
  const x=(D*E-B*F)/(A*D-B*C), y=(A*F-C*E)/(A*D-B*C), r=gap([x,y],s.a)
  const dev=t=>Math.abs(gap([x,y],at(s,t))-r)
  const errs=Array.from({length:1001},(_,j)=>dev(j/1000))
  return {x,y,r,s,samples,i,k,dev,id:'ABC'[i]+(k+1),err:Math.max(...errs)}
}
export const circles=sails.flatMap(s=>[s.upper,s.lower].map((seg,k)=>circle(seg,s.i,k)))
export const baseline=sails[0].foot[1]
export const height=baseline-sails[0].tip[1]
export const left=Math.min(...Array.from({length:10001},(_,j)=>at(sails[2].segs[0],j/10000)[0]))
export const width=sails[0].right[0]-left
export const moduleSize=15

