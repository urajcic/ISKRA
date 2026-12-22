import * as T from '../three.js'
import {Warrior} from './armor.js'
import {clamp} from './rules.js'
const {cos,sin,PI,random}=Math
const mix=(a,b,t)=>a+(b-a)*t
const color=(v)=>'#'+v.toString(16).padStart(6,'0')
const ctxCanvas=(c,w,h,d)=>{c.width=Math.round(w*d);c.height=Math.round(h*d);const ctx=c.getContext('2d');ctx.setTransform(d,0,0,d,0,0);return ctx}
function glow(ctx,x,y,r,col){
 const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col+'00')
 ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)
}
function streak(ctx,x,y,u,v,w,col){
 const d=Math.hypot(v-y,u-x)||1,a=(v-y)*w/d,b=(u-x)*w/d
 ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(x-a,y+b);ctx.lineTo(u,v);ctx.lineTo(x+a,y-b);ctx.fill()
}
const vector=new T.Vector3()
// A software backend keeps the same skinned Three.js scene playable on WebViews without WebGL.
class Software{
 constructor(el){this.el=el;this.items=[]}
 size(w,h,d){this.ctx=ctxCanvas(this.el,w,h,d);this.w=w;this.h=h}
 render(scene,cam){
  const g=this.ctx,w=this.w,h=this.h,pm=new T.Matrix4(),mm=new T.Matrix4(),nm=new T.Matrix3()
  const items=this.items;let count=0
  scene.updateMatrixWorld()
  scene.traverse(o=>{
   if(!o.isMesh||!o.visible)return
   const a=o.geometry.attributes,xyz=a.position.array,n=a.normal.array,co=a.ink.array,gl=a.glow.array
   mm.multiplyMatrices(cam.matrixWorldInverse,o.matrixWorld);nm.getNormalMatrix(mm);pm.multiplyMatrices(cam.projectionMatrix,mm)
   const flash=o.material.uniforms.flash.value
   for(let k=0;k<xyz.length;k+=9){
    vector.fromArray(n,k).applyMatrix3(nm).normalize()
    const nx=vector.x,ny=vector.y,nz=vector.z
    if(nz<-.22)continue
    const dot=-.32*nx+.84*ny+.435*nz,light=gl[k/3]?1:dot>.62?1.18:dot>.28?1:dot>-.17?.82:.56
    const rim=gl[k/3]?0:Math.max(ny,0)*.25+(nz<.38&&ny>.04?.18:0)+.43*Math.pow(Math.max(0,-.24*nx+.57*ny+.785*nz),24)
    const a1=items[count]||(items[count]=new Float32Array(8));let depth=0
    for(let j=0;j<3;j++){
     vector.fromArray(xyz,k+j*3).applyMatrix4(pm)
     a1[j*2]=(1+vector.x)*w*.5;a1[j*2+1]=(1-vector.y)*h*.5;depth+=vector.z
    }
    a1[6]=depth
    const ch=(index,r)=>Math.floor(clamp(mix(co[k+index]*light+rim*r,1,flash))*255)
    a1[7]=ch(0,1)*65536+ch(1,.65)*256+ch(2,.47);count++
   }
  })
  const draw=items.slice(0,count).sort((a,b)=>b[6]-a[6])
  g.clearRect(0,0,w,h);g.lineJoin='round';g.lineWidth=.65
  for(const t of draw){
   g.fillStyle=g.strokeStyle=color(t[7]);g.beginPath();g.moveTo(t[0],t[1]);g.lineTo(t[2],t[3]);g.lineTo(t[4],t[5]);g.closePath();g.fill();g.stroke()
  }
 }
}
export class Arena{
 constructor(){
  this.canvas=document.querySelector('#view');this.sky=document.querySelector('#sky')
  this.under=document.createElement('canvas');this.canvas.before(this.under)
  this.overlay=document.querySelector('#fx')
  this.scene=new T.Scene();this.cam=new T.PerspectiveCamera(37,1,.1,80)
  const gl=this.canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'})
  if(gl){this.renderer=new T.WebGLRenderer({canvas:this.canvas,context:gl,alpha:true,antialias:true});this.renderer.setClearColor(0,0)}
  else this.renderer=new Software(this.canvas)
  this.models=[new Warrior(this.scene,0),new Warrior(this.scene,1)]
  this.resize()
 }
 resize(){
  const w=this.w=innerWidth,h=this.h=innerHeight
  this.tall=w<=h;const d=Math.min(1.85,devicePixelRatio||1,Math.sqrt(2500000/(w*h)))
  this.g=ctxCanvas(this.under,w,h,d);this.fx=ctxCanvas(this.overlay,w,h,d)
  if(this.renderer.size)this.renderer.size(w,h,d)
  else{this.renderer.setPixelRatio(d);this.renderer.setSize(w,h,false)}
  this.cam.aspect=w/h
  this.cam.updateProjectionMatrix()
 }
 start(duel){
  this.d=duel;this.mid=0;this.H=0;this.shake=0;this.white=0;this.inks=[];this.captions=[];this.shards=[];this.ambient=0;this.finish=0;this.kickback=0
  this.blast=null;this.cine=0;this.dust=[];this.trails=[[],[]];this.punch=0;this.spot=0
 }
 point(x,y,z=0){
  vector.set(x,y,z).project(this.cam);return [(1+vector.x)*this.w/2,(1-vector.y)*this.h/2]
 }
 event(type,i,arg){
  if(type==='end'){this.shake=.115;this.white=.32;return}
  const f=this.d.f[i],g=this.d.f[1-i],h=f.h
  if(type==='release'&&f.attack?.variant==='special'){this.shake=.17;this.white=.17}
  if(type==='floor'){
   this.dustAt(f.x-f.dir*.42,-f.dir);this.shake=Math.max(this.shake,.072)
   return
  }
  if(type==='burn'){this.label(f.x,.98,'−'+arg,'#ff833b',.36);return}
  if(type==='hit'||type==='clash'){
   const hit=type==='hit',hard=hit&&(arg.key!=='quick'||arg.special),target=hit?g:f
   // Parry sparks belong to the raised guard. Ranged clashes can be far from centre.
   const shield=arg?.guard?g:arg?.key==='block'?f:null
   const air=g.air?.84*g.airMax*4*(g.air/g.airMax)*(1-g.air/g.airMax):0
   const x=shield?shield.x+shield.dir*.49:hit?g.x+g.dir*(arg.region==='leg'?.48:.34):f.attack?.shot??(f.x+g.x)/2
   const y=shield?1.64:!hit?1.52:air+(arg.style==='shard'?(arg.height==='high'?1.78:.64):
    arg.style==='cut'?.86:arg.region==='leg'?.38:arg.region==='head'?1.76:1.22)
   this.kickback=f.dir*(hard?.102:.044)
   this.shake=hard?.115:hit?.066:.034;this.white=hard?.126:.044
   const col=!hit||arg.key==='block'?'#95f6ff':h.light
   this.inks.push({x,y,t:0,col,hard})
   for(let j=0;j<(hard?35:18);j++){
    const a=2*PI*random(),speed=(hard?9:6)*(.25+random())
    this.shards.push({x,y,dx:cos(a)*speed,dy:sin(a)*speed,col:j%3?col:'#fff',age:0,life:.15+.25*random()})
   }
   if(hit){
    this.punch=arg.perfect?.16:hard?.074:.042
    if(arg.perfect)this.cine=.64
    if(arg.variant==='special'){this.shake=.21;this.white=.22}
    if(hard)this.dustAt(g.x,f.dir)
    this.label(target.x-target.dir*.73,1.99,'−'+arg.points,'#fff',.55)
    if(arg.special){this.cine=.84;this.blast={x:target.x,age:0,dir:f.dir,id:f.id,kind:arg.kind}}
    if(arg.stagger)this.label(target.x,2.44,'OMAMLJEN','#ffe164',.94,'stagger'+i)
    const feedback=arg.perfect?'PARIRANJE!':arg.wall?'UZ ZID!':({break:'PROBOJ!',counter:'KONTRA!',interrupt:'PREKID!'})[arg.reason]
    if(feedback)this.label(f.x,2.5,feedback,col,.61,'chain'+i)
    else if(arg.combo>=2)this.label(f.x,2.52,arg.combo+'× KOMBO','#ffdd32',.52,'chain'+i)
   }else this.label((g.x+f.x)/2,1.74,'SUDAR','#fff',.36,'clash')
  }else if(type==='dash'||type==='miss'&&arg==='heavy'){
   const x=f.x;this.dustAt(x,-f.dir)
   for(let j=0;j<12;j++)this.shards.push({x,y:.11,dx:random()*6-3,dy:random()*2,col:'#a5bbc9',age:0,life:.23})
  }
 }
 dustAt(x,dir){
  for(let j=0;j<10;j++)this.dust.push({x,dx:dir*(random()*3-.6),age:0,life:.27+random()*.24})
 }
 label(x,y,text,col,life,key){
  if(key)this.captions=this.captions.filter(v=>v.key!==key)
  this.captions.push({x,y,text,col,life,key,t:0})
 }
 draw(dt,time,finish=0){
  this.finish=finish;this.ambient+=dt
  const {w,h,tall,cam,d}=this,[p,b]=d.f,dist=d.distance
  this.shake*=Math.exp(-dt*16);this.white*=Math.exp(-dt*21);this.cine=Math.max(0,this.cine-dt)
  const mid=(p.x+b.x)/2
  this.mid=mix(this.mid,mid,Math.min(1,dt*8));this.mid=clamp(this.mid,mid-.38,mid+.38)
  const liftExtra=Math.max(p.jump,b.jump,p.knock?0:p.air,b.knock?0:b.air)*.84
  const close=clamp((4.9-dist)/3)
  const framing=close*close*(3-2*close)
  this.kickback*=Math.exp(-dt*9)
  const caster=d.f.find(f=>f.attack?.variant==='special'&&!f.attack.resolved)
  if(caster)this.cine=Math.max(this.cine,.85*clamp(caster.attack.t*2))
  const target=Math.max((tall?5.7:5.45)-(tall?.19:.64)*framing+liftExtra,(dist+(tall?2.35:3.25))*h/w)*(1-.08*Math.min(1,finish)-(tall?.045:.13)*this.cine)
  this.H=this.H?Math.max(mix(this.H,target,Math.min(1,dt*8)),target*.94):target
  // Close on the caster, then restore the full lane before the shot becomes live.
  const progress=caster?clamp(caster.attack.t/caster.attack.wind):0
  const cinematic=caster?.attack.move.kind
  this.spot=Math.sin(PI*clamp(progress/(cinematic===1?.73:1)))**2
  this.punch*=Math.exp(-dt*7)
  // Maintain side margins on a fast retreat, even during an impact zoom.
  const spread=Math.max(p.knock,b.knock)
  const margin=2.45+1.48*clamp(Math.min(spread*5,(.82-spread)*6))
  const safe=Math.max((dist+margin)*h/w,4.34+liftExtra*.68)
  const visible=mix(Math.max(safe,this.H*(1-this.punch*(tall?.46:1))),Math.max(3.68,2.67*h/w),this.spot)
  const slack=Math.max(0,(visible*w/h-dist-margin)/2)
  const centre=mid+clamp(this.mid+this.kickback-mid,-slack,slack)
  const focus=caster?mix(centre,caster.x+.37*caster.dir,this.spot):centre
  const z=visible/2/Math.tan(PI*37/360),lift=mix(visible*(tall?.136:.225),1.2,this.spot),cy=lift+visible*(.17-.29*this.spot)
  this.u=h/visible
  cam.position.set(focus+(caster?.dir||0)*this.spot*z*(cinematic===2?-.31:.23)+this.shake*(random()-.5),cy+this.shake*(random()-.5),z)
  cam.lookAt(focus,lift,0);cam.updateMatrixWorld()
  this.sky.style.transform='translateX('+(-this.mid*.36)+'%)'
  for(let i=0;i<2;i++){
   const f=d.f[i]
   this.models[f.id].pose(f,time,finish,d.winner===i||d.winner===-1,dist)
  }
  this.platform(time)
  this.renderer.render(this.scene,cam)
  this.effects(dt,time)
 }
 platform(t){
  const {w,h,g,mid,u}=this
  g.clearRect(0,0,w,h)
  const [,edge]=this.point(0,0,-3),[,feet]=this.point(0,0)
  const rect=(x,y,a,b,col)=>{g.fillStyle=col;g.fillRect(x,y,a,b)}
  const rail=(y,d,col)=>{const yy=this.point(0,y,-3)[1];rect(0,yy,w,d*u,col)}
  // Layered parallax parapet, signal lights and a deck in perspective.
  rail(.455,.034,'#21233d');rail(.45,.01,'#b792b3')
  rail(.25,.018,'#39304b')
  for(let i=-12;i<=12;i++){
   const [x,y]=this.point(i*1.31,.48,-3)
   rect(x,y,.042*u,edge-y,'#282746');rect(x,y,.009*u,edge-y,'#9795bd')
   if(i%2===0){rect(x-.018*u,y-.04*u,.08*u,.046*u,'#ff9254');glow(g,x,y,u*.2,'#ff5c33')}
  }
  rail(.118,.118,'#141730');rail(.115,.021,'#8084ac')
  const floor=g.createLinearGradient(0,edge,0,h);floor.addColorStop(0,'#755c76');floor.addColorStop(.25,'#4c4865');floor.addColorStop(.64,'#242b4b');floor.addColorStop(1,'#0c0f22');rect(0,edge,w,h-edge,floor)
  g.save();g.beginPath();g.rect(0,edge,w,h-edge);g.clip()
  function line(a,b,c,s){g.strokeStyle=c;g.lineWidth=s;g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke()}
  const end=Math.min(this.cam.position.z*.84,9)
  for(let x=-16;x<=16;x+=1.25){
   const r=this.point(x,0,-3),v=this.point(x,0,end)
   line(r,v,'#1e1d39',1.4);line([r[0]+2,r[1]],[v[0]+2,v[1]],'#afa5c144',1)
  }
  for(let z=-2.6;z<end;z+=1.2){
   const y=this.point(0,0,z)[1]
   rect(0,y,w,1.8,'#28283e');rect(0,y+2,w,1,'#debaba55')
  }
  for(const z of [-2.31,.87,1]){
   const y=this.point(0,0,z)[1]
   rect(0,y,w,(z<0?.024:.014)*u,z<0?'#deaff0':'#f8bf6677')
  }
  for(let i=-33;i<33;i++){
   const a=this.point(i*.47,0,-2.78),b=this.point(i*.47+.32,0,-2.78)
   rect(a[0],a[1],b[0]-a[0],u*.017,i%6?'#a7cbf9':'#ff8137')
   const [x,y]=this.point(i*.47,0,1.34)
   if(i%3)streak(g,x,y,x+u*.14,y-u*.053,.012*u,'#ffbe6977')
  }
  g.save();g.translate(w/2-mid*u*.96,feet);g.scale(1,.24)
  for(const r of [2.08,2.21,2.65]){
   g.strokeStyle=r>2.1?'#cec3e448':'#ffbe829b';g.lineWidth=u*(r>2.1?.023:.05)
   g.beginPath();g.arc(0,0,u*r,0,2*PI);g.stroke()
  }
  g.restore()
  for(const f of this.d.f){
   const [x,y]=this.point(this.models[f.id].root.position.x,0,0)
   g.save();g.translate(x,y);g.scale(1,.19)
   glow(g,0,0,u*1.22,'#0a0a20');g.fillStyle='#0c0b2299';g.beginPath();g.ellipse(0,0,u*.914,u*.56,0,0,2*PI);g.fill()
   g.restore()
   // Project each sole, so contact shadows follow the planted foot through kicks.
   for(const leg of this.models[f.id].limbs){
    const boot=leg.boot.getWorldPosition(vector),lift=boot.y
    const [bx,by]=this.point(boot.x,0,boot.z)
    g.save();g.translate(bx,by);g.scale(1,.23);g.globalAlpha=.94*clamp(1.28-lift*2)
    glow(g,0,0,u*.41,'#030311');g.restore()
   }
   const a=f.attack
   if(a?.shot!=null&&!a.resolved){
    const [px,py]=this.point(a.shot,0)
    g.save();g.translate(px,py);g.scale(1,.22);g.globalCompositeOperation='lighter'
    g.globalAlpha=a.move.height==='low'?.65:.24;glow(g,0,0,u*1.29,f.h.color);g.restore()
   }
   if(f.streak===2||f.burst>0||f.form>0){
    if(f.form){
     g.save();g.translate(x,y)
     for(let j=0;j<32;j++){
      const q=(j/32+t*.86)%1,rad=u*(.66+.14*sin(j*243))
      const dx=rad*cos(j*103+q*2)
      g.globalAlpha=.93*(1-q)
      streak(g,dx,-u*.2-q*u*2.5,dx+u*.12*sin(5*q+j),-u*.77-q*u*2.5,u*.093,j%3?f.h.color:f.h.light)
     }
     g.restore()
    }
    g.save();g.globalAlpha=.43;glow(g,x,y-u,u*1.54,f.h.color);g.restore()
    for(let j=0;j<11;j++){
     const k=(j*.217+t*1.3)%1,xx=x+sin(67*j+t)*u*.81
     streak(g,xx,y-u*k*.76,xx+u*.07,y-u*(k*.76+.22),u*.021,f.h.light)
    }
   }
  }
  if(this.cine>0)rect(0,0,w,h,'rgba(6,4,30,'+this.cine*.7+')')
  if(this.spot>.001){
   const caster=this.d.f.find(f=>f.attack?.variant==='special'&&!f.attack.resolved)
   const [px,py]=this.point(caster.x,1.31)
   g.globalAlpha=this.spot
   glow(g,px,py,u*2.5,caster.h.color)
   g.translate(px,py)
   for(let j=0;j<52;j++){
    const q=(t*1.6+j*.37)%1,r=u*(.8+q*3.36)
    const a=PI*2*j/52
    streak(g,cos(a)*r,sin(a)*r,cos(a)*r*.55,sin(a)*r*.55,.016*u,caster.h.light)
   }
  }
  g.restore()
 }
 trail(f,i,dt){
  const pts=this.trails[i],a=f.attack,g=this.fx,u=this.u
  for(const p of pts)p.age+=dt
  while(pts.length&&pts[0].age>.145)pts.shift()
  if(a&&!['shard','storm'].includes(a.move.style)&&a.t/a.wind>.42&&a.t<=a.wind+.12){
   const m=this.models[f.id],kind=a.move.style,leg=['kick','spin','sweep','knee'].includes(kind)
   const end=kind==='knee'?m.limbs[0].shin:kind==='elbow'?m.limbs[1].fore:leg?m.limbs[0].boot:m.limbs[kind==='upper'||a.key==='heavy'?1:f.chain%2].hand
   const p=end.getWorldPosition(vector)
   if(pts.length&&pts[0].a!==a)pts.length=0
   pts.push({x:p.x,y:p.y,z:p.z,age:0,a})
  }
  g.save();g.globalCompositeOperation='lighter';g.lineCap='round'
  for(let j=1;j<pts.length;j++){
   const b=pts[j],c=pts[j-1],fade=clamp(1-b.age/.145)
   g.beginPath();g.moveTo(...this.point(c.x,c.y,c.z));g.lineTo(...this.point(b.x,b.y,b.z))
   g.strokeStyle=f.h.color;g.lineWidth=u*.145*fade;g.globalAlpha=.41*fade;g.stroke()
   g.strokeStyle=f.h.light;g.lineWidth=.034*u*fade;g.globalAlpha=.92*fade;g.stroke()
  }
  g.restore()
 }
 effects(dt,t){
  const {fx:g,h,w,u}=this
  g.clearRect(0,0,w,h)
  this.d.f.forEach((f,i)=>this.trail(f,i,dt))
  for(const v of this.dust){
   v.age+=dt;const q=clamp(v.age/v.life),[x,y]=this.point(v.x+v.dx*q*.56,.06+q*.29)
   g.globalAlpha=(1-q)*.48;glow(g,x,y,u*(.12+q*.4),'#ddd5cf')
  }
  this.dust=this.dust.filter(v=>v.age<v.life);g.globalAlpha=1
  if(this.spot>.01){
   const caster=this.d.f.find(f=>f.attack?.variant==='special'&&!f.attack.resolved)
   g.save();g.globalAlpha=clamp(this.spot*2)
   g.fillStyle='#080917';g.fillRect(0,0,w,h*.077);g.fillRect(0,h*.923,w,h*.077)
   const titleY=this.tall?h*.785:h*.872,sz=Math.min(h*.076,w*.073)
   g.translate(w*.5,titleY)
   g.transform(1,0,-.22,1,0,0)
   g.fillStyle='#080919f5';g.fillRect(-sz*4.8,-sz,9.6*sz,sz*1.35)
   g.fillStyle=caster.h.color;g.fillRect(-4.8*sz,.35*sz,9.6*sz,.086*sz)
   this.print(caster.attack.move.name.toUpperCase(),0,0,sz,caster.h.light)
   g.restore()
  }
  for(let i=0;i<32;i++){
   const x=(w*(i*71.56%1)+t*(13+i%32))%w,y=h*(.18+.57*((i*.913+t*.07)%1))
   g.fillStyle=['#ffd392aa','#fff8b199','#eff8ffac'][i%3];g.fillRect(x,y,1.1+i%3,1+i%2)
  }
  for(const f of this.d.f){
   const a=f.attack,dir=f.dir,[x,y]=this.point(f.x,1.49,.08)
   if(f.dizzy>0&&!f.knock){
    const head=this.models[f.id].head.getWorldPosition(vector)
    const [cx,cy]=this.point(head.x,head.y+.39,head.z)
    g.save();g.translate(cx,cy);g.globalAlpha=clamp(f.dizzy*6)
    g.strokeStyle='#ffeb8890';g.lineWidth=1.3
    g.beginPath();g.ellipse(0,0,u*.39,u*.092,-.09,0,PI*2);g.stroke()
    for(let j=0;j<3;j++){
     const r=t*9+j*2*PI/3,dx=cos(r)*u*.39,dy=sin(r)*u*.095
     glow(g,dx,dy,u*.11,'#ffb225');streak(g,dx,dy,dx+u*.04,dy-u*.11,u*.055,'#fff8b6')
    }
    g.restore()
   }
   if(f.charge){
    const hand=this.models[f.id].limbs[1].hand.getWorldPosition(vector)
    const [cx,cy]=this.point(hand.x,hand.y,hand.z)
    g.save();g.translate(cx,cy)
    const radius=u*(.12+.26*f.charge)
    glow(g,0,0,radius*1.9,f.h.color)
    g.lineWidth=2;g.strokeStyle=f.charge===1?'white':f.h.light
    g.beginPath();g.arc(0,0,radius,-PI/2,PI*(2*f.charge-.5));g.stroke()
    g.restore()
   }
   if(f.decoy>0||f.slow>0||f.form>0){
    g.save();g.translate(x,y)
    const c=f.form?f.h.light:'#71e7ff'
    g.strokeStyle=c;g.lineWidth=2;g.shadowBlur=9;g.shadowColor=c
    for(let j=0;j<3;j++){
     g.beginPath();g.ellipse(0,u*(f.form?.66:1.18)+u*.16*j,u*.84,u*.15,j*.14,t*6+j,t*6+j+3.71);g.stroke()
    }
    if(f.decoy>0){g.globalAlpha=.55;glow(g,-dir*u*.87,0,.94*u,c)}
    g.restore()
   }
   if(f.blocking){
    g.save();g.translate(x+dir*u*.54,y);g.scale(.49*dir,1)
    if(f.wave){
     g.globalCompositeOperation='lighter'
     for(let j=0;j<14;j++){
      const p=PI*2*j/14+t*4,r=u*(.86-.32*f.wave)
      glow(g,r*cos(p),r*sin(p),u*.17*f.wave,j%3?f.h.color:f.h.light)
     }
     g.beginPath();g.arc(0,0,u*.86,-PI/2,PI*(f.wave*2-.5));g.lineWidth=u*.066
     g.strokeStyle=f.wave===1?'white':f.h.color;g.stroke()
    }
    g.beginPath();g.arc(0,0,u*.697,0,2*PI);g.fillStyle=dir<0?'#ffffff50':'#69eaff33';g.fill();g.lineWidth=dir<0?5:3;g.strokeStyle=dir<0?'#ffffff':'#acfaff';g.stroke()
    g.beginPath();g.arc(0,0,u*.776,-1.18,1.18);g.strokeStyle=dir<0?'#ffffff':'#51d6ff';g.stroke();g.restore()
   }
   if(f.ice>0){
    const [cx,cy]=this.point(f.x,.05)
    g.save();g.translate(cx,cy)
    g.globalAlpha=clamp(f.ice*6)
    glow(g,0,-.27*u,.79*u,'#45e4ff')
    for(let i=-4;i<5;i++){
     const dx=i*.141*u,dy=-u*(.32+.11*((i+4)*7%5))
     g.beginPath();g.moveTo(dx-.168*u,0);g.lineTo(dx*1.28,dy);g.lineTo(dx+.106*u,.044*u)
     g.fillStyle='#5be5ffb0';g.fill();g.strokeStyle='#d8ffff';g.lineWidth=1.5;g.stroke()
     streak(g,dx,.05*u,dx*1.28,dy,.072*u,'#326afcaa')
    }
    g.restore()
   }
   if(f.scorch>0){
    const [cx,cy]=this.point(f.x,.82)
    for(let i=0;i<12;i++){
     const q=(t*2+i/12)%1
     const u0=u*sin(i*83+q*.5)*.4
     g.globalAlpha=1-q
     glow(g,cx+u0,cy-u*q*.51,u*.188,'#ff5018')
     streak(g,cx+u0,cy-u*q*.51,cx+u0+.071*u,cy-u*q*.51-u*.25,u*.046,'#ffdb64')
    }
    g.globalAlpha=1
   }
   if(!a)continue
   const style=a.move.style
   if(a.variant==='special'&&!a.resolved&&a.move.kind===1){
    const p=clamp((a.t/a.wind-.38)/.62),energy=sin(PI*p)
    const boot=this.models[f.id].limbs[0].boot.getWorldPosition(vector)
    const [kx,ky]=this.point(boot.x,boot.y,boot.z)
    g.save();g.globalCompositeOperation='lighter';g.globalAlpha=energy
    glow(g,kx,ky,.73*u,f.h.color)
    for(let j=0;j<20;j++){
     const spread=(j-10)/10,len=(1.1+1.4*cos(spread))*u*energy
     streak(g,x,y+spread*.72*u,x-dir*len,y+spread*u*1.21,u*.042,j%4?f.h.color:f.h.light)
    }
    for(let j=0;j<4;j++){
     g.beginPath();g.ellipse(kx,ky,u*(.59+j*.086),u*(.32+j*.08),dir*(p-.5)*1.85,p*4+j*.2,p*4+j*.2+PI*1.41)
     g.lineWidth=.027*u;g.strokeStyle=j%2?f.h.light:f.h.color;g.stroke()
    }
    g.restore()
   }
   if(style==='storm'&&!a.resolved){
    const p=clamp(a.t/a.wind),drop=a.delay==null?0:1-a.delay/.46
    const [tx,ty]=this.point(a.target,.04)
    g.save();g.globalCompositeOperation='lighter';g.globalAlpha=clamp(p*2)
    for(let j=0;j<3;j++){
     const radius=u*(1.08-.18*j+.06*sin(t*10))
     g.strokeStyle=j===1?f.h.light:f.h.color;g.lineWidth=u*.034
     g.beginPath();g.ellipse(tx,ty,radius,.21*radius,0,0,PI*2);g.stroke()
    }
    if(!drop){
     const [cx,cy]=this.point(f.x,2.32)
     glow(g,cx,cy,u*.72,f.h.color)
     for(let j=0;j<22;j++){
      const phase=(p*2+j*.373)%1,theta=j*7+phase*5
      const xx=cx+cos(theta)*u*(1.18-phase),yy=cy+u*(1.9-phase*2.4)
      streak(g,xx,yy,xx+u*.08*sin(theta),yy+u*.52,u*.038,j%3?f.h.color:f.h.light)
     }
    }else for(let j=0;j<11;j++){
     const offset=(j-5)/5,k=clamp(drop*(1+.14*Math.abs(offset)))
     const xx=tx+offset*u*.97+dir*(k-1)*u*1.8,yy=mix(-u,ty-u*(j===5?1:.06),k*k)
     const size=j===5?.32:.08+j%3*.04
     streak(g,xx,yy,xx-dir*u*.92,yy-u*2.76,u*size,f.h.color)
     streak(g,xx,yy,xx-dir*u*.43,yy-u*1.29,u*size*.49,f.h.light)
     glow(g,xx,yy,u*size*1.85,f.h.color)
    }
    g.restore()
   }
   if(style==='shard'&&!a.resolved){
    const q=clamp(a.t/a.wind),superMove=a.variant==='special'
    const shotY=a.move.height==='high'?1.78:.64
    const hand=!superMove&&a.shot==null?this.models[f.id].limbs[f.id?0:1].hand.getWorldPosition(vector):null
    const [sx,sy]=hand?this.point(hand.x,hand.y,hand.z):this.point(a.shot??f.x+dir*(.55+.58*q**3),mix(superMove&&f.id?2.09:1.36,shotY,q**5),.42)
    g.save();g.translate(sx,sy);g.scale(dir,1)
    if(superMove||a.variant==='ultimate'){
     g.scale(1.91,1.91);g.globalCompositeOperation='lighter'
     g.save();g.rotate(t*3)
     for(let j=0;j<12;j++){
      g.rotate(PI/6)
      const rad=u*(a.shot==null?1.02-.51*q:.5)
      streak(g,rad,0,rad*.68,u*.13,u*.034,f.h.light)
      g.beginPath();g.arc(0,0,rad*.83,.02,.42);g.lineWidth=.019*u;g.strokeStyle=f.h.color;g.stroke()
     }
     g.restore()
    }
    if(a.shot==null)g.scale(.19+.81*q,.19+.81*q)
    else for(let k=0;k<14;k++){
     const y0=sin(k*23+t*14)*u*.19
     streak(g,0,y0,-u*(.77+(k%5)*.28),y0*1.52,u*.063,k%2?f.h.color:f.h.light)
    }
    if(a.move.wave){
     const pressure=a.shot==null?q:1
     g.save();g.globalCompositeOperation='lighter'
     for(let j=0;j<12;j++){
      const phase=j/12,base=-u*phase*1.84,peak=u*(.91-phase*.9)*pressure
      const rise=peak*(.85+.22*sin(j*9+t*19))
      streak(g,base,u*.53,base+u*.4,-rise,u*.19,f.h.color)
      streak(g,base,u*.49,base+u*.24,-rise*.71,u*.08,f.h.light)
     }
     g.beginPath();g.arc(0,0,u*.69,-1.29,1.22);g.strokeStyle=f.h.light;g.lineWidth=.064*u;g.stroke()
     g.restore()
    }else if(a.move.spell===2){
     for(let j=0;j<6;j++){
      const x0=-u*.19*j
      streak(g,x0,u*.52,x0+u*.27,-u*(.35+.3*sin(j*8+t*21)),u*.19,f.h.color)
      streak(g,x0,u*.46,x0+u*.23,-u*.32,u*.064,f.h.light)
     }
    }else if(a.move.spell===1){
     for(let j=-1;j<2;j++)streak(g,0,u*j*.16,.62*u,u*j*.16,.086*u,f.h.light)
    }else if(f.id){
     for(let j=-1;j<=1;j++)streak(g,-u*.17,j*u*.18,u*(j?.41:.67),j*u*.18,u*.111,'#ceffff')
    }else{
     g.fillStyle='#ff861b';g.beginPath();g.arc(0,0,.26*u,0,PI*2);g.fill()
    }
    glow(g,0,0,.59*u,f.h.color)
    for(let j=-1;j<=1;j++){
     streak(g,0,j*u*.104,-u*(.9+.48*q),j*.08*u,.085*u,f.h.color+'ac')
     streak(g,0,j*u*.104,.416*u,0,.087*u,f.h.light)
    }
    glow(g,0,0,.25*u,'#ffffff');g.restore()
    if(dir<0&&a.shot!=null){
     // The elemental core keeps its own colour. A contrasting rim carries attack priority.
     const radius=Math.max(14,u*(superMove?.71:.44))
     g.save();g.beginPath();g.arc(sx,sy,radius,0,2*PI)
     g.lineWidth=7;g.strokeStyle='#130f20';g.stroke()
     g.lineWidth=4;g.strokeStyle=a.key==='quick'?'#ffdf21':'#ff3727';g.stroke();g.restore()
    }
   }
   if(style==='upper'||style==='ram'){
    const q=clamp(a.t/a.wind)
    const [hx,hy]=this.point(f.x+dir*(.27+q*.69),style==='upper'?1.16+q**4*.69:1.39,.26)
    g.save();g.globalAlpha=clamp((a.wind+.19-a.t)*6)
    glow(g,hx,hy,.43*u,f.h.color)
    for(let j=0;j<7;j++){
     const dx=cos(41*j+t*25)*.14*u
     streak(g,hx+dx,hy+sin(j*4)*u*.098,hx+dx*.76-dir*u*(style==='ram'?.72:.28),hy+u*(style==='ram'?.04:.45)*q,u*.048,j%2?f.h.light:f.h.color)
    }
    g.restore()
   }
   if(!a.resolved){
    const heavy=a.key==='heavy',p=a.t/a.wind
    g.save();g.globalAlpha=.47;glow(g,x-dir*.3*u,y-.237*u,u*(.15+p*.5),heavy?'#ff5b28':'#ffc92a');g.restore()
    if(dir<0&&this.spot<.08){
     const sz=clamp(.14*u,11,22),xx=clamp(x,sz*1.5,w-sz*1.5),yy=Math.max(.26*h,y-u*.98)
     g.save();g.translate(xx,yy)
     g.beginPath();g.moveTo(-sz,-sz*.6);g.lineTo(sz,-sz*.6);g.lineTo(0,sz*.38);g.closePath()
     g.lineWidth=3;g.strokeStyle='#0a0b14';g.stroke();g.fillStyle=heavy?'#ff382c':'#ffe031';g.fill();g.restore()
    }
   }
   if(style==='shard')continue
   const hitTime=a.wind
   const phase=(a.t-hitTime+.097)/.30
   if(phase<=0||phase>1)continue
   const slash=f.id||a.key==='heavy'||f.burst>0
   g.save();g.translate(x,y+(style==='sweep'?.87:style==='cut'?.42:0)*u);g.scale(dir,1)
   g.globalAlpha=sin(PI*phase)
   const c=f.h.color
   if(slash){
    const r=u*(f.burst>0?1.81:1.5)
    g.scale(1,((f.chain+1)%2?1:-1)*.74)
    for(let j=0;j<3;j++){
     g.beginPath();g.arc(0,0,r*(1-.091*j),-1.64+phase,-.61+phase*1.84);g.lineWidth=(.075-.014*j)*u;g.strokeStyle=j===0?f.h.light:j===1?'#fff':c;g.stroke()
    }
   }else for(let i=0;i<6;i++)streak(g,u*1.5,(i-3)*.065*u,u*(.13+i%2*.52),u*(i-4)*.092,u*.037,i%2?c:f.h.light)
   g.restore()
  }
  // Finishers follow a confirmed technique.
  if(this.blast){
   const v=this.blast
   v.age+=dt
   const p=clamp(v.age/.69),q=1-(1-p)**3
   const [x,y]=this.point(v.x,1.28,.15)
   g.save();g.translate(x,y);g.scale(v.dir,1)
   g.globalAlpha=clamp((1-p)*1.4)
   g.strokeStyle=v.id?'#8cffff':'#ffe269';g.lineWidth=u*(1-p)*.053
   g.beginPath();g.ellipse(0,u,2.4*q*u,.43*u*q,0,0,PI*2);g.stroke()
   g.globalCompositeOperation='lighter'
   if(v.kind===2){
    for(let j=-6;j<=6;j++){
     const dx=j*.23*u*q
     streak(g,dx,u*1.23,dx*1.67,-u*q*(3.01-Math.abs(j)*.33),u*.19,v.id?'#338aff':'#ff6225')
     streak(g,dx,u*1.24,dx*1.38,-u*q*(1.9-Math.abs(j)*.32),u*.065,v.id?'#baffff':'#fff5aa')
    }
   }else if(v.id===0){
    glow(g,0,0,u*(.49+q),'#ff5116')
    for(let j=-1;j<=1;j++){
     const y0=u*(j*.27+.61),dx=u*(q*1.87+.34)
     g.beginPath();g.moveTo(-u*.99,y0-.13*u);g.quadraticCurveTo(u*.14,-.06*u+j*.22*u,dx,-1.32*u+j*.21*u)
     g.quadraticCurveTo(u*.3,.16*u+j*.24*u,-u*.99,y0)
     g.fillStyle='#ff6a09';g.fill()
     streak(g,.14*u,j*.23*u,dx,-1.32*u+j*.21*u,(1-p)*u*.053,'#ffdf48')
    }
   }else{
    glow(g,0,0,u*(.51+q),'#1276ff')
    for(let j=0;j<19;j++){
     const angle=2*PI*j/19+.36
     const dist=u*(.24+q*(.7+j%4*.19)),k=u*(.28+j%4*.103)
     g.save();g.rotate(angle);g.translate(dist,0)
     streak(g,0,0,k,0,.075*u,'#4fbaff')
     streak(g,0,0,-k*.395,0,.075*u,'#318dfc')
     streak(g,0,-u*.043,k,0,.019*u,'#befbff')
     g.restore()
    }
   }
   g.restore()
   if(p>=1)this.blast=null
  }
  for(const v of this.inks){
   v.t+=dt
   const [x,y]=this.point(v.x,v.y,.21),p=clamp(v.t/.224),r=u*(v.hard?1.26:.88)*(.4+p)
   g.globalAlpha=1-p;glow(g,x,y,r*.93,v.col)
   for(let j=0;j<14;j++){
    const a=j*2*PI/14+.18,r1=r*(j%3?.63:1)
    streak(g,x,y,x+cos(a)*r1,y+sin(a)*r1,u*.095,j%2?'#fff':v.col)
   }
   g.beginPath();g.arc(x,y,r*.7,0,2*PI);g.strokeStyle='#fff';g.lineWidth=u*.032;g.stroke()
  }
  this.inks=this.inks.filter(v=>v.t<.224)
  for(const v of this.shards){
   v.age+=dt;v.x+=v.dx*dt;v.y+=v.dy*dt;v.dy-=13*dt
   const [x,y]=this.point(v.x,v.y,.18)
   g.globalAlpha=clamp(1-v.age/v.life);streak(g,x,y,x-v.dx*u*.057,y+v.dy*u*.057,u*.028,v.col)
  }
  this.shards=this.shards.filter(v=>v.age<v.life)
  g.globalAlpha=1
  if(this.white>.006){g.fillStyle='rgba(255,242,211,'+this.white+')';g.fillRect(0,0,w,h)}
  for(const v of this.captions){
   v.t+=dt
   const p=clamp(v.t/v.life),[x,y]=this.point(v.x,v.y+.39*p)
   g.globalAlpha=clamp(4-4*p)
   const sz=clamp(u*(v.key?.25:.30),18,48)*(1+.16*sin(p*PI))
   const edge=Math.min(w/2,sz*.246*v.text.length)
   this.print(v.text,clamp(x,edge,w-edge),Math.max(.215*h,y),sz,v.col)
  }
  this.captions=this.captions.filter(v=>v.t<v.life)
  g.globalAlpha=1
 }
 print(str,x,y,sz,co){
  const g=this.fx
  g.save();g.translate(x,y);g.transform(1,0,-.17,1,0,0)
  g.font='800 '+sz+'px barlow-condensed, sans-serif';g.textAlign='center';g.lineJoin='round';g.lineWidth=sz*.16;g.strokeStyle='#0b0a15';g.strokeText(str,0,0);g.fillStyle=co;g.fillText(str,0,0);g.restore()
 }
}
