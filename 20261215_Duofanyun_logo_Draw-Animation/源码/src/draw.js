import {sails,circles,colors,names,f,ns,defs,mark,at,left,width,baseline,height,moduleSize,logoSVG} from './model.js'
const ink='#24364A', muted='#556C86', red='#E64950', blue='#306AF7'
const layers={grid:true,base:true,circles:true,points:true,labels:true,dims:true,detail:true,overlay:false,handles:false}
export const VIEWS=[
 {id:'grid',name:'网格法',file:'网格法',layers:{...layers,circles:false,points:false,detail:false,base:false}},
 {id:'circle',name:'曲线构建',file:'曲线构建',layers},
 {id:'light',name:'浅底展示',file:'浅底展示',layers:{...layers,detail:false,dims:false,labels:false,base:false,points:false,circles:false,grid:false}},
 {id:'board',name:'展示板',file:'展示板',board:true},
 {id:'logo',name:'纯净 Logo',file:'纯净Logo',pure:true}
]
export const LAYERS=Object.entries({grid:'网格与基线',base:'斜边与切线',circles:'辅助圆',points:'圆心与锚点',handles:'贝塞尔控制柄',labels:'标注',dims:'尺寸链',detail:'细节放大',overlay:'原稿对照'}).map(([id,name])=>({id,name}))
export const STEPS=[
 ['网格与基线','以 15 个原稿单位为一格，按 10 格宽定位图形。'],
 ['三层帆顶','从共用底线向上定位三条水平帆顶。'],
 ['斜边与帆尖','后帆斜边直达底线，保留上方帆尖的圆润转角。'],
 ['右弧与辅助圆','每段右弧取首点、参数中点、末点确定辅助圆。'],
 ['曲线与控制柄','按原始控制柄复现弧线，三帆在底部逐层交叠。'],
 ['渐变与高光','从后往前叠放三帆，保留中帆与前帆的白色高光。']
].map(([title,text],i)=>({n:i+1,title,text}))
const all=(a,fn)=>a.map(fn).join('')
const doc=(w,h,body,vb='0 0 '+w+' '+h)=>'<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="'+vb+'" font-family="Inter, Arial, PingFang SC, Microsoft YaHei, Noto Sans CJK SC, sans-serif" fill="none">'+body+'</svg>'
const g=(a,b)=>'<g '+a+'>'+b+'</g>'
const group=(name,b)=>g('data-layer="'+name+'"',b)
const place=(x,y,s,b)=>g('transform="translate('+x+' '+y+') scale('+s+')"',b)
const rect=(x,y,w,h,col,r=0,extra='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+col+'" rx="'+r+'" '+extra+'/>'
const path=(d,c=ink,w=.22,more='')=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" '+more+'/>'
const line=(a,b,...attrs)=>path('M'+a+'L'+b,...attrs)
const ring=(p,r,c,w=.22,fill='none',more='')=>'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+r+'" stroke="'+c+'" stroke-width="'+w+'" fill="'+fill+'" '+more+'/>'
const txt=(x,y,str,size=3,c=ink,weight=500,anchor='start',halo=false)=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+c+'" font-weight="'+weight+'" text-anchor="'+anchor+'" '+(halo?'stroke="white" stroke-width="'+size*.26+'" stroke-linejoin="round" paint-order="stroke"':'')+'>'+str+'</text>'
const label=(x,y,s,c=ink,align='middle',size=3.05)=>txt(x,y,s,size,c,600,align,true)
const dot=(p,c=red,r=.64)=>ring(p,r,c,.23,'white')
const dash='stroke-dasharray="1.2 1.15"'
const frame=(x,y,w,h,c)=>rect(x,y,w,h,'none',0,'stroke="'+c+'" stroke-width=".2" '+dash)
function grid(){
 let minor='',major=''
 for(let i=-35;i<=35;i++){
  const n=90+i*moduleSize/4
  let d='M'+n+' 0V180'
  if(n>=0&&n<=180)d+='M-45 '+n+'H225'
  if(i%4===0)major+=d;else minor+=d
 }
 return path(minor,'#EAF0F6',.11)+path(major,'#CFDBE8',.16)+path('M90 0V180M-45 '+baseline+'H225','#8398AD',.22,'stroke-dasharray="4 1 1 1"')
}
function measure(a,b,off,vertical,text){
 const [start,end]=[a,b].map(p=>vertical?[off,p[1]]:[p[0],off])
 const tick=([x,y])=>path('M'+(x-1)+' '+(y+1)+'l2 -2',red,.24)
 const mid=[(start[0]+end[0])/2,(start[1]+end[1])/2]
 return line(a,start,'#EB9199',.14)+line(b,end,'#EB9199',.14)+line(start,end,red,.19)+tick(start)+tick(end)+label(mid[0]+(vertical?1.65:0),mid[1]+(vertical?1.05:-1.65),text,red,vertical?'start':'middle')
}
function dimensions(){
 const y=sails.map(s=>s.tip[1]).concat(baseline)
 return measure([15,93],[165,90],163,false,f(width)+'  ·  10u')+measure(sails[0].shoulder,sails[0].foot,172,true,f(height))+
 all(sails,(s,i)=>measure(s.tip,i<2?sails[i+1].tip:[45.05,baseline],1,true,f(y[i+1]-y[i])))+
 all(sails,(s,i)=>measure(s.tip,s.shoulder,[21,52,80][i],false,f(s.shoulder[0]-s.tip[0])))+
 path('M-30 165h15m-15 -1v2m15 -2v2',ink,.34)+label(-22.5,162,'1u = 15',ink,'middle',2.7)
}
function helper(s,color='#667D97'){
 const {a,b}=s.edge
 const dy=19,dx=dy*(b[0]-a[0])/(b[1]-a[1])
 return path('M'+[a[0]-dx,a[1]-dy]+'L'+[b[0]+dx,b[1]+dy]+'M'+[s.right[0],s.right[1]-22]+'v44M'+[s.tip[0]-7,s.tip[1]]+'H'+(s.shoulder[0]+18),color,.21,dash)
}
function pen(s,c=blue){
 return all(s.segs,t=>t.c?line(t.a,t.c,c,.2)+line(t.b,t.d,c,.2)+all([t.c,t.d],([x,y])=>rect(x-.48,y-.48,.96,.96,c,0,'stroke="#fff" stroke-width=".12"')):'')
}
function guide(c,col,center,focus=false){
 const {x,y,r}=c
 return ring([x,y],r,col,focus?.27:.18,'none',c.k?'stroke-dasharray="1.75 1.05"':'')+
 (center?path('M'+[x-1.4,y]+'h2.8M'+[x,y-1.4]+'v2.8',col,.24)+ring([x,y],.33,col,.09,col):'')
}
function annotate(showCircles){
 const ends=[[124,13],[151,21],[151,40],[154,55],[153,129],[143,143]]
 const ang=[-75,-54,-53,-45,12,35]
 return all(sails,(s,i)=>label(s.tip[0]-2,s.tip[1]-3,'ABC'[i]+'   '+f(s.angle,1)+'°',ink,'end',2.8))+
 (showCircles?all(circles,(c,i)=>{
   const rad=ang[i]*Math.PI/180, q=[c.x+c.r*Math.cos(rad),c.y+c.r*Math.sin(rad)],p=ends[i]
   return line(q,p,'#5E748B',.17)+ring(q,.34,ink,.1,ink)+label(p[0]+1,p[1]+.8,c.id+'  R'+f(c.r),ink,'start',2.65)
 }):'')+label(90,6.6,'中轴',muted,'middle',2.45)+label(205,152.5,'共用底线',muted,'middle',2.65)
}
// 按原稿叠放各帆。线稿只在第 4 步显示全部隐边，填色时由后续帆片遮盖。
function layered(id,mono=false,outline=false,thickness=.22){
 if(!mono&&!outline)return mark(id)
 const shapes=all(sails,(s,i)=>{
  const body=mono?'<path d="'+s.d+'" fill="'+['#99A9B9','#BBC7D2','#DBE1E8'][i]+'"/>':ns(s.tag,id)
  return body+(outline?path(s.d,ink,thickness,'opacity=".78"'):'')
 })
 return (mono?'':ns(defs,id))+shapes
}
function details(id){
 return all([[sails[0].edge.a,-23,42,6,'后帆起角'],[sails[2].segs[2].b,-23,118,3.1,'前帆转角'],[sails[1].right,204,62,3.35,'中帆弧顶'],[sails[2].foot,204,116,3.2,'前帆收口']],([p,x,y,k,title],i)=>{
   const cid=id+'-detail'+i,pr=15.4
   const scene=place(x-p[0]*k,y-p[1]*k,k,layered(cid,false,true,.12)+dot(p,red,.26))
   return ring(p,pr/k,red,.22,'none',dash)+line(p,[x,y],red,.14,dash)+
   '<clipPath id="'+cid+'"><circle cx="'+x+'" cy="'+y+'" r="'+pr+'"/></clipPath>'+
   ring([x,y],pr,'#B3C6DC',.26,'white')+g('clip-path="url(#'+cid+')"',scene)+ring([x,y],pr,ink,.18)+label(x,y+20,title+'  ×'+k,ink,'middle',2.55)
 })
}
export const heatColors=['#19886A','#4680FF','#FC9A2D','#DF3C53']
function overlay(id,opacity,heat){
 let b=g('opacity="'+opacity+'"',mark(id+'-ref'))
 if(heat) for(const c of circles)for(let j=0;j<100;j++){
   const d=c.dev((j+.5)/100)
   b+=line(at(c.s,j/100),at(c.s,(j+1)/100),heatColors[+(d>.05)+ +(d>.2)+ +(d>.5)],.85,'data-heat="'+f(d,4)+'"')
 }
 return b
}
function construction(id,o={}){
 const {stage=0,mode='circle',overlayOpacity=.55,heat=false,mini=false}=o
 const opts=o.layers||layers,gray=mode==='grid'||mode==='board'
 const active=l=>stage?({grid:1,dims:stage===1,labels:false,circles:stage>=4,points:stage>=3,handles:stage===5,base:stage>=3,detail:false})[l]:opts[l]
 let b=rect(-45,0,270,180,mode==='light'?'#F5F7F8':'white')
 if(active('grid'))b+=group('grid',grid())
 if(stage===6)return place(45,0,1,b+group('sails',mark(id)))
 if(stage===1||stage===2||mode==='grid')b+=frame(left,sails[0].tip[1],width,height,stage?red:muted)
 if(!stage||stage>=5){
  const mono=gray||stage===5
  if(active('base'))b+=group('base',all(sails,s=>helper(s)))
  b+=group('sails',layered(id,mono,active('base')||active('points'),mini?.33:.21))
 }else if(active('base'))b+=group('base',all(sails,s=>helper(s,stage===3?red:muted)))
 if(active('circles'))b+=group('circles',all(circles,c=>guide(c,stage===4?red:ink,active('points'),stage===4)))
 if(stage===2||stage===3)b+=all(sails,s=>line(s.tip,s.shoulder,stage===2?red:ink,.55)+dot(s.tip)+dot(s.shoulder)+dot(s.foot))
 if(stage===2)b+=all(sails,s=>line([2,s.tip[1]],[169,s.tip[1]],red,.18,dash)+label(s.shoulder[0]+6,s.tip[1]-2,'y = '+s.tip[1],red,'start',4))
 if(stage===3)b+=all(sails,s=>path(s.d.split('H')[0],red,.44))
 if(stage===4){
   b+=group('outlines',all(sails,s=>path(s.d,ink,mini?.34:.24,'opacity=".86"')))
 }
 if(active('handles'))b+=group('handles',all(sails,s=>pen(s,'#1641B3')))
 if(active('points'))b+=group('points',all(sails,s=>all(s.segs.filter((t,j)=>stage===3?t.a[0]<=s.foot[0]:stage===4||active('handles')||s.i===2||j<2||t===s.upper||t===s.lower||t===s.segs.at(-1)),t=>dot(t.a,red,mini?.89:.64))))
 if(active('labels'))b+=group('labels',annotate(active('circles')))
 if(active('dims'))b+=group('dims',dimensions())
 if(active('detail'))b+=group('detail',details(id))
 if(!stage&&opts.overlay)b+=group('overlay',overlay(id,overlayOpacity,heat))
 return place(45,0,1,b)
}
export function viewSVG(mode,{layers:opts,overlayOpacity,heat}={}){
 if(mode==='board')return boardSVG()
 if(mode==='logo')return logoSVG()
 return doc(1620,1080,place(0,0,6,construction('main-'+mode,{mode,layers:opts||VIEWS.find(v=>v.id===mode).layers,overlayOpacity,heat})))
}
export const stepSVG=n=>doc(1620,1080,place(0,0,6,construction('st'+n,{stage:n})))
export function stepsSheetSVG(){
 return doc(2400,1560,rect(0,0,2400,1560,'#F2F5F8')+
 txt(48,82,'分步构建',48,ink,700)+txt(50,132,'多帆云  /  浅色标志     ·     1u = 15 个原稿单位',23,muted)+
 all(STEPS,({n,title,text},i)=>{
   const x=42+i%3*780,y=180+Math.floor(i/3)*684
   return place(x,y,1,rect(0,0,756,652,'white',20,'stroke="#D9E2EB" stroke-width="1.6"')+
    place(7,10,742/270,construction('tile'+n,{stage:n,mini:true}))+
    ring([46,551],21,red,0,red)+txt(46,560,n,25,'white',700,'middle')+txt(82,562,title,30,ink,700)+txt(26,614,text,22,muted))
 }))
}
export function boardSVG(){
 const notes=['三帆共用底线，后帆左边一线到底。','右侧六段曲线各有一个三点辅助圆。','轮廓沿用原稿的三次贝塞尔曲线。','从后帆到前帆叠放，保留两道高光。']
 const specs=[['画板','180 × 180'],['图形宽高','150 × 116.08'],['建议最小宽度','24 CSS px'],['网格','1u = 15'],['后帆顶线','y = 31.96'],['中帆顶线','y = 62.2695'],['前帆顶线','y = 90'],['共用底线','y = 148.04']]
 return doc(2400,1350,rect(0,0,2400,1350,'#FFFFFF')+rect(0,0,1200,1350,'#F2F5F8')+
 txt(74,108,'多帆云标志 · 构建规范',46,ink,700)+txt(76,158,'星轨蓝   /   浅色版      ·      网格、辅助圆与贝塞尔曲线',22,muted)+
 place(48,209,1104/270,construction('boa',{mini:true,mode:'board',layers:{...layers,detail:false,labels:true}}))+
 txt(76,1020,'构建要点',26,ink,700)+all(notes,(s,i)=>{
 const x=90+(i%2)*542,y=1081+Math.floor(i/2)*65
 return ring([x,y],13,red,0,red)+txt(x,y+6,i+1,17,'#fff',700,'middle')+txt(x+26,y+7,s,20,muted)
 })+txt(76,1264,'实线圆对应上半弧，虚线圆对应下半弧。圆与曲线只在取样点处要求重合。',19,muted)+
 place(1323,-75,5.3,mark('final'))+
 all(colors,(c,i)=>{
 const x=1274+i*356,fg=i===0?'white':'#102B52'
 return rect(x,774,336,182,c,18)+txt(x+24,823,names[i]+(i?'  ·  辅助色':'  ·  主色'),23,fg,600)+txt(x+24,914,c,38,fg,700)
 })+txt(1275,1002,'标准色供品牌应用取用。标志本体沿用原稿径向渐变。',20,muted)+
 all(specs,([k,v],i)=>{
 const x=1276+(i%4)*274,y=1088+Math.floor(i/4)*114
 return txt(x,y,k,19,muted)+txt(x,y+43,v,25,ink,600)
 }))
}
