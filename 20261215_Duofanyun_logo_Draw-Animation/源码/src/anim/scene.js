// 多帆云三帆。参考工程中的网格展开、起笔缓动、描线、填色、退线时刻在这里映射到原始 SVG 坐标。
import {sails,circles,mark,defs,at,f,baseline,height,moduleSize} from '../model.js'
import {EASE,prog,mixColor} from './easing.js'
export const W=1920
export const H=1080
export const DURATION=10
const S=496/height
const X=x=>960+(x-90)*S
const Y=y=>540+(y-90)*S
const transform='translate(960 540) scale('+S+') translate(-90 -90)'
const bg='#F5F7F8'
const ink='#1B272E'
const rounded='stroke-linecap="round" stroke-linejoin="round"'
const all=(arr,fn)=>arr.map(fn).join('')
const opacity=(a,s)=>a<=0?'':a>=1?s:'<g opacity="'+f(a,5)+'">'+s+'</g>'
const local=s=>'<g transform="'+transform+'" fill="none">'+s+'</g>'
const path=(d,color,w,other='')=>'<path d="'+d+'" stroke="'+color+'" stroke-width="'+w+'" '+rounded+' '+other+'/>'
const line=(a,b,color,w)=>path('M'+a.join(' ')+'L'+b.join(' '),color,w)
const pair=([x,y])=>[X(x),Y(y)]
const cross=(q,s,col)=>'<g transform="translate('+q+') scale('+f(s,5)+')" fill="'+col+'">'+path('M-6 0H6M0 -6V6',col,1.35)+'<circle r="2.1"/></g>'
function reveal(t,t0,len,ease=EASE.draw){return prog(t,t0,len,ease)}
function settle(t,end,a,b){return mixColor(a,b,reveal(t,end+.10,.8,EASE.fade))}
function behind(t,end){return 1-.38*reveal(t,end+.6,1.2,EASE.fade)}
function drawLine(t,o,dir,t0,dur,type='key',limits){
 const k=reveal(t,t0,dur,EASE.shoot)
 if(!k)return ''
 const [x,y]=o, [dx,dy]=dir
 let lo=-Infinity,hi=Infinity
 for(const [p,d,n] of [[x,dx,W],[y,dy,H]])if(Math.abs(d)>1e-8){
   const a=-p/d,b=(n-p)/d
   lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b))
 }
 if(limits)[lo,hi]=limits
 const p=u=>[f(x+dx*u*k),f(y+dy*u*k)]
 const [start,end,w]={grid:['#BCC6CD','#DCE2E6',1.1],axis:['#7D8C97','#B4BFC6',1.5],key:['#6C7C88','#B3BEC6',1.2],handle:['#324456','#768E9E',1.4]}[type]
 return opacity(type==='grid'?1:behind(t,t0+dur),line(p(lo),p(hi),settle(t,t0+dur,start,end),w))
}
function grid(t){
 let b=''
 for(let i=-14;i<=14;i++)b+=drawLine(t,[X(90+i*moduleSize),540],[0,1],.05+Math.abs(i)*.02,.7,'grid')
 for(let i=-8;i<=8;i++)b+=drawLine(t,[960,Y(90+i*moduleSize)],[1,0],.08+Math.abs(i)*.028,.75,'grid')
 b+=drawLine(t,[960,Y(baseline)],[0,1],.28,.8,'axis')
 b+=drawLine(t,[960,Y(baseline)],[1,0],.34,.8,'axis')
 return opacity(1-.25*reveal(t,4.1,.6,EASE.fade),b)
}
function timeAt(start,dur,ease,progress){
 let a=0,b=1
 for(let i=0;i<26;i++){
   const m=(a+b)/2
   if(ease(m)<progress)a=m;else b=m
 }
 return start+dur*(a+b)/2
}
const cues=circles.map(c=>{
 const start=(c.k?1.64:.62)+c.i*(c.k?.30:.32)
 const dur=(c.k?1.12:1.08)-c.i*.06
 const first=c.k?c.s.a:c.s.b
 const angle=p=>Math.atan2(p[1]-c.y,p[0]-c.x)
 const a=angle(first)
 const dir=c.k?-1:1
 const fraction=((angle(sails[c.i].right)-a)*dir+Math.PI*2)%(2*Math.PI)/(2*Math.PI)
 return {...c,start,dur,first,dir,a,rightTime:timeAt(start,dur,EASE.draw,fraction)}
})
function drawCircle(t,c){
 const {x,y,r,start,dur,a,dir,k}=c, p=reveal(t,start,dur)
 if(p<=0)return ''
 const q=[X(x),Y(y)],rad=S*r, end=start+dur
 const point=angle=>[f(q[0]+rad*Math.cos(angle)),f(q[1]+rad*Math.sin(angle))]
 const sweep=dir===1?1:0
 const chunk=z=>'A'+f(rad)+' '+f(rad)+' 0 0 '+sweep+' '+point(z)
 const d='M'+point(a)+chunk(a+dir*p*Math.PI)+chunk(a+dir*p*2*Math.PI)
 const col=settle(t,end,'#26353F','#8796A1')
 const center=cross(q,reveal(t,start,.32,EASE.pop),settle(t,start+.7,'#26353F','#7A8994'))
 const arc=path(d,col,f(2-.55*reveal(t,end+.1,.8,EASE.fade)),k?'stroke-dasharray="7 6"':'')
 return opacity(behind(t,end),arc+center)
}
function guides(t){
 let b=''
 for(const c of cues){
   const where=pair(c.first)
   if(!c.k){
    b+=drawLine(t,where,[1,0],c.start,.75)
    b+=drawLine(t,pair(sails[c.i].right),[0,1],c.rightTime,.78)
    b+=drawLine(t,pair([c.x,c.y]),[0,1],c.start+.14,.74)
   }else{
    b+=drawLine(t,pair([c.x,c.y]),[1,0],c.start+.04,.72)
   }
 }
 for(const s of sails){
   const start=2.35+s.i*.28,ang=s.angle*Math.PI/180
   b+=drawLine(t,pair(s.edge.a),[Math.cos(ang),Math.sin(ang)],start,.76)
   b+=drawLine(t,pair(s.tip),[0,1],start+.21,.65)
 }
 b+=all(cues,c=>drawCircle(t,c))
 for(const s of sails){
   const start=3.05+s.i*.25
   for(const [j,seg] of [s.upper,s.lower,s.segs[0]].entries()){
     for(const [m,[p,q]] of [[seg.a,seg.c],[seg.b,seg.d]].entries()){
       const o=pair(p), end=pair(q), t0=start+j*.14+m*.06
       const k=reveal(t,t0,.42,EASE.shoot)
       if(k<=0)continue
       const dir=[end[0]-o[0],end[1]-o[1]]
       b+=drawLine(t,o,dir,t0,.42,'handle',[0,1])
       b+=opacity(.83*behind(t,t0+.42),'<rect x="'+f(o[0]+dir[0]*k-2.4)+'" y="'+f(o[1]+dir[1]*k-2.4)+'" width="4.8" height="4.8" fill="#516875"/>')
     }
   }
 }
 return opacity(1-.44*reveal(t,4.1,.6,EASE.fade),b)
}
// 按 SVG 实际弧长匀速推进虚线端点。锚点的出现时刻由同一条缓动曲线反求。
const traces=sails.map(s=>{
 const [start,dur]=[[4.2,1.7],[4.43,1.42],[4.66,1.27]][s.i]
 let pos=0
 const pts=s.segs.map(seg=>{
   const t=timeAt(start,dur,EASE.trace,pos/s.perim)
   pos+=seg.len
   return {q:pair(seg.a),t}
 })
 return {...s,start,dur,pts}
})
function trace(t,s){
 const k=reveal(t,s.start,s.dur,EASE.trace)
 if(!k)return ''
 const attr=k===1?'':'pathLength="1" stroke-dasharray="'+f(k,7)+' 2"'
 const outline=local(path(s.d,ink,2.4/S,attr))
 return outline+all(s.pts,({q,t:t0})=>{
   const scale=reveal(t,t0,.27,EASE.pop)
   if(!scale)return ''
   return '<g transform="translate('+q+') scale('+f(scale,4)+')"><circle r="3.9" stroke="'+ink+'" stroke-width="1.6" fill="'+bg+'"/></g>'
 })
}
// 每片 D 始终采用完整的闭合外形。以有下限的透明度渐变使色彩从帆尖向右弧推进。
// 后帆在 6.12 至 6.42 秒独立呈色，再由中帆、前帆依次覆盖。
const fills=[[5.78,.34],[6.42,.37],[6.84,.38]]
function paintSail(t,s,i){
 const k=reveal(t,...fills[i],EASE.fade)
 if(k<=0)return ''
 if(k>=1)return local(s.tag)
 const id='wash'+i
 // 0<k<1 时渐变两端都大于 0，颜色整片生长，不会切出临时缺口。
 const spread=.88*k*(1-k)
 const vector='<linearGradient id="'+id+'-flow" gradientUnits="userSpaceOnUse" x1="'+s.tip[0]+'" y1="'+s.tip[1]+'" x2="'+s.right[0]+'" y2="'+s.right[1]+'">'+
  '<stop stop-color="white" stop-opacity="'+(k+spread)+'"/><stop offset="1" stop-color="white" stop-opacity="'+(k-spread)+'"/></linearGradient>'
 const wash='<mask id="'+id+'" maskUnits="userSpaceOnUse" x="0" y="0" width="180" height="180"><rect width="180" height="180" fill="url(#'+id+'-flow)"/></mask>'
 return local('<defs>'+vector+wash+'</defs><g mask="url(#'+id+')">'+s.tag+'</g>')
}
function content(t){
 const base='<rect width="1920" height="1080" fill="'+bg+'"/>'
 if(t>=7.95)return base+local(mark('lock'))
 const alpha=1-reveal(t,7.25,.7,EASE.fade)
 // 按后、中、前的次序绘制，后层描线随前层填色被遮住。
 const painted=all(traces,(s,i)=>paintSail(t,s,i)+opacity(alpha,trace(t,s)))
 return base+defs+opacity(alpha,grid(t)+guides(t))+painted
}
export function frameSVG(t,{width=W,height=H}={}){
 return '<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'" viewBox="0 0 1920 1080" fill="none">'+content(t)+'</svg>'
}
export function mountScene(svg){
 svg.setAttribute('viewBox','0 0 1920 1080')
 svg.setAttribute('fill','none')
 let last=-1
 return t=>{
   const now=Math.min(7.95,Math.max(0,t))
   if(now!==last){svg.innerHTML=content(now);last=now}
 }
}
