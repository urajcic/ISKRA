// Bespoke articulated fighters. Each armor piece is lofted between polygonal sections.
// X points towards opponent, Y up, Z out of the screen.
import * as T from '../three.js'
import {clamp} from './rules.js'
const {sin,cos,hypot,atan2,sqrt,PI}=Math
const black=0x0b0b17,under=0x171a2c,rubber=0x262941,steel=0x7985a5,bright=0xe0ebff
import motion from './motion.js'
const mat=new T.ShaderMaterial({
 uniforms:{flash:{value:0},charge:{value:0},accent:{value:new T.Color(0xff6316)}},
 vertexShader:`
 attribute vec3 ink;
 attribute vec3 bary;
 attribute vec3 seam;
 attribute float glow;
 varying vec3 tint, N, b, crease, v;
 varying float emitLight;
 void main(){
   vec4 p=modelViewMatrix*vec4(position,1.);
   tint=ink;emitLight=glow;b=bary;crease=seam;
   N=normalize(normalMatrix*normal);
   v=-p.xyz;
   gl_Position=projectionMatrix*p;
 }`,
 fragmentShader:`
 varying vec3 tint,N,b,crease,v;
 varying float emitLight;
 uniform float flash,charge;
 uniform vec3 accent;
 void main(){
   vec3 n=normalize(N),eye=normalize(v);
   vec3 light=normalize(vec3(-.45,.79,.45));
   float top=dot(n,light);
   float lit=.40+.44*max(0.,top)+.23*smoothstep(-.54,.78,top);
   vec3 c=tint*lit*vec3(1.04,.98,1.02);
   vec3 R=reflect(-eye,n);
   float sky=smoothstep(.0,.6,R.y);
   c+=vec3(.063,.083,.16)*sky;
   c+=vec3(.094,.058,.062)*smoothstep(.25,.49,-R.y);
   float spec=pow(max(0.,dot(n,normalize(eye+light))),28.);
   c+=vec3(.76,.62,.48)*spec+vec3(.19,.14,.13)*pow(spec,0.24);
   c+=vec3(.24,.16,.19)*smoothstep(.85,.97,R.y);
   float rim=1.-max(dot(n,eye),0.);
   c+=pow(rim,2.)*mix(vec3(.20,.47,.83),vec3(1.,.49,.20),smoothstep(-.35,.25,n.y));
   vec3 edge=b/max(fwidth(b),vec3(.0001))+6.*(1.-crease);
   float d=min(edge.x,min(edge.y,edge.z));
   float k=clamp(.007*v.z+.45,.4,.78);
   float highlight=1.-smoothstep(k-.16,k+.94,d);
   float inkLine=1.-smoothstep(.02,k,d);
   c+=highlight*(.14+.52*max(0.,top))*vec3(1.,.88,.72);
   c=mix(c,vec3(.026,.024,.074),inkLine*.55);
   c=mix(c,tint,emitLight);
   c+=accent*charge*(.18+rim*rim+.35*emitLight);
   c+=vec3(.22,.3,.4)*pow(max(0.,dot(n,normalize(vec3(.91,.32,-.16)))),8.);
   gl_FragColor=vec4(mix(c,vec3(1.,.92,.77),flash),1.);
 }`
})
// Suppress tessellation lines inside each plate. Only bevel genuine ridges.
function edges(g,p,n){
 const edgeMap=new Map(),bary=[],seam=[]
 const keys=Array.from({length:p.length/3},(_,i)=>p.slice(i*3,i*3+3).map(t=>Math.round(t*2000)).join('/'))
 for(let j=0;j<p.length;j+=9){
  bary.push(1,0,0,0,1,0,0,0,1);seam.push(1,1,1,1,1,1,1,1,1)
  for(let i=0;i<3;i++){
   const key=[keys[j/3+(i+1)%3],keys[j/3+(i+2)%3]].sort().join('|'),old=edgeMap.get(key)
   if(old){
    const [a,b]=old,dot=n[j]*n[a]+n[j+1]*n[a+1]+n[j+2]*n[a+2]
    if(dot>.83)for(let k=0;k<9;k+=3)seam[j+i+k]=seam[a+b+k]=0
   }else edgeMap.set(key,[j,i])
  }
 }
 g.setAttribute('bary',new T.Float32BufferAttribute(bary,3))
 g.setAttribute('seam',new T.Float32BufferAttribute(seam,3))
}
const mix=(a,b,k)=>a+(b-a)*k
function sample(clip,index){
 const v=motion[clip],u=clamp(index,0,v.length-1),lo=v[Math.floor(u)],hi=v[Math.ceil(u)]
 return lo.map((p,i)=>p.map((x,j)=>mix(x,hi[i][j],u%1)))
}
// Read relative joints so animation root motion cannot move the hitbox.
function stateMotion(f,progress,back,squat){
 const a=f.attack,style=a?.move.style
 if(f.stun||f.ice||f.knock||f.air)return null
 if(a){
  const weight=smooth(progress*3.5)*(1-smooth(back))
  if(style==='shard'&&a.variant!=='special'&&!a.move.wave){
   if(!f.id)return ['cast',progress*11+back*28,weight]
   if(progress<1)return ['channel',progress*15,weight]
   if(back<.48)return ['shoot',back/.48*14,weight]
   return ['relax',(back-.48)/.52*12,weight]
  }
  if(a.variant==='charge')return ['coil',5*a.charge+(9-5*a.charge)*progress+4*back,Math.max(weight,a.charge*(1-back))]
  if(style==='ram')return ['rush',(progress+back)*16,weight]
  if(['upper','knee','kick'].includes(style)){
   const peak=style==='kick'?14:9
   return [style,progress*peak+back*(motion[style].length-1-peak),weight]
  }
  return null
 }
 if(f.charge)return ['coil',5*f.charge,smooth(f.charge)]
 if(f.blocking)return ['guard',Math.min(16,40*f.guardTime),smooth(f.guardTime*10)]
 if(f.jump>.47)return ['takeoff',(.69-f.jump)*42,smooth((f.jump-.47)*9)]
 if(f.landing)return ['land',26*(1-f.landing/.24),smooth(f.landing*9)]
 if(squat)return ['duck',87*(1-f.crouch/.59),squat]
 if(f.dashTime>.34){
  const t=clamp((.58-f.dashTime)/.24)
  return ['sprint',18*(f.dash*f.dir>0?t:1-t),sin(t*PI)]
 }
 return null
}
class Piece{
 constructor(){this.p=[];this.n=[];this.c=[];this.g=[]}
 tri(a,b,c,color,o,glow){
  const u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i])
  let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
  const len=hypot(...n)
  if(len<.0000002)return
  if(n.reduce((s,x,i)=>s+x*(a[i]-o[i]),0)<0){[b,c]=[c,b];n=n.map(x=>-x)}
  n=n.map(x=>x/len)
  this.p.push(...a,...b,...c)
  for(let i=0;i<3;i++){
   this.n.push(...n);this.c.push((color>>16&255)/255,(color>>8&255)/255,(color&255)/255)
   this.g.push(glow?1:0)
  }
 }
 // Section = [y, radius x, radius z, shift x, shift z]
 loft(co,sections,N=8,glow=false){
  let last
  sections.forEach(([y,w,r,x=0,z=0],idx)=>{
   const ring=Array.from({length:N},(_,i)=>{const a=(i+.5)*PI*2/N;return [x+w*cos(a),y,z+r*sin(a)]})
   if(last){
    const mid=last[0].map((v,k)=>(v+ring[0][k]+last[N/2][k]+ring[N/2][k])*.25)
    for(let i=0;i<N;i++){
     const j=(i+1)%N,col=typeof co==='number'?co:co[idx-1]
     this.tri(last[i],ring[i],last[j],col,mid,glow);this.tri(ring[i],ring[j],last[j],col,mid,glow)
    }
   }
   if(idx===0||idx===sections.length-1){
    const col=typeof co==='number'?co:co[idx?idx-1:0]
    for(let i=1;i<N-1;i++)this.tri(ring[0],ring[i],ring[i+1],col,[x,(sections[0][0]+sections.at(-1)[0])*.5,z],glow)
   }
   last=ring
  });return this
 }
 // Raised crested panel or spike. Points are counterclockwise or clockwise in XY.
 plate(co,xy,z,depth=.03,glow=false){
  const pts=xy.map(p=>[p[0],p[1],p[2]??z]),n=pts.length
  const mid=pts.reduce((s,p)=>s.map((v,i)=>v+p[i]/n),[0,0,0])
  const f=[mid[0],mid[1],mid[2]+depth],b=[mid[0],mid[1],mid[2]-depth]
  for(let i=0;i<n;i++){
   const a=pts[i],v=pts[(i+1)%n]
   this.tri(a,v,f,co,mid,glow);this.tri(a,v,b,co,mid,glow)
  }
  return this
 }
 mesh(parent,material){
  const g=new T.BufferGeometry()
  for(const [name,data,k] of [['position',this.p,3],['normal',this.n,3],['ink',this.c,3],['glow',this.g,1]])g.setAttribute(name,new T.Float32BufferAttribute(data,k))
  edges(g,this.p,this.n);const obj=new T.Mesh(g,material);parent.add(obj);return obj
 }
}
function joint(p,x=0,y=0,z=0){const g=new T.Group();p.add(g);g.position.set(x,y,z);return g}
const smooth=t=>(t=clamp(t))*t*(3-2*t)
// Remaining distance from the front of each striking surface to the opponent's centre.
// Apply a short sliding step before contact, then recover without extending combat range.
const plantDistance={knee:1.48,throw:1.57,elbow:1.67,ram:1.53,upper:1.78,kick:1.91,spin:1.91,sweep:2.07,cut:1.8}
export class Warrior {
 constructor(scene,id){
  this.id=id;const wolf=!id
  const paint=wolf?0xd62319:0x2542ce,dark=wolf?0x7c0c18:0x1d216f,hi=wolf?0xff4825:0x476dff
  const light=wolf?0xffa213:0x12d9ff,core=wolf?0xfffb87:0xbfffff
  this.mat=mat.clone();this.mat.uniforms.accent.value.setHex(light)
  const add=(p,draw)=>{const a=new Piece();draw(a);return a.mesh(p,this.mat)}
  this.root=joint(scene);this.body=joint(this.root);this.torso=joint(this.body)
  // Breastplate with reinforced floating abdominal bands.
  add(this.torso,m=>{
   const w=wolf?.385:.333
   m.loft([black,rubber,under,black,under,black],[
    [-.135,.156,.184],[.023,.19,.285],[.17,.14,.2],[.29,.165,.233],[.49,.245,w],[.625,.213,w],[.704,.126,.19]])
   for(let i=0;i<3;i++){
    const y=.084+i*.097;m.loft(i===0?black:rubber,[[y,.18+i*.018,.228+i*.014,.012],[y+.065,.184+i*.018,.232+i*.016,.026]],8)
    m.plate(i?steel:paint,[[.125,y],[.21+i*.016,y+.031],[.19+i*.016,y+.081],[.12,y+.062]],.117,.031)
   }
   m.loft([dark,paint,hi],[[.338,.22,.236,.041],[.465,.288,w,.023],[.614,.261,w+.012,.018],[.685,.151,.266,.0]])
   m.loft(black,[[.65,.125,.12],[.814,.125,.11,.04]])
   m.loft([under,steel,under],[[-.024,.199,.283],[.015,.218,.3],[.056,.216,.294],[.095,.195,.273]])
   m.plate(light,[[.172,.045],[.205,.094],[.224,.04],[.198,.004]],.113,.04,true)
   for(const side of [-1,1]){
    const z=side*(w-.057)
    m.plate(under,[[.04,.426,z],[.21,.35,z*.64],[.31,.55,z*.54],[.17,.49,z*.98]],z,.04)
    m.plate(light,[[.185,.46,z],[.29,.546,z*.65],[.2,.512,z],[.13,.55,z*1.03]],z,.034,true)
    m.plate(hi,[[.03,.57,z],[.155,.53,z],[.27,.621,z*.5],[.12,.688,z*.76]],z,.047)
   }
   m.loft(wolf?paint:under,[[.644,.197,.196],[.698,.235,.237],[.77,.194,.188,.034]],10)
  })
  // Raised collar and a segmented spine that follows the chest rather than the hips.
  add(this.torso,m=>{
   for(const s of [-1,1]){
    const z=s*(wolf?.252:.228)
    m.plate(dark,[[-.14,.55],[-.33,.63],[-.27,.81],[-.06,.71]],z,.052)
    m.plate(steel,[[-.29,.74],[-.27,.81],[-.06,.71]],z*1.13,.024)
    for(let k=0;k<3;k++){
     const y=.3+k*.098
     m.plate(under,[[-.16,y],[-.32,y+.056],[-.39,y+.18],[-.18,y+.111]],z*.79,.06)
     m.plate(k===2?core:light,[[-.25,y+.059],[-.332,y+.105],[-.267,y+.089]],z*.96,.014,true)
    }
   }
  })
  this.head=joint(this.body,.105,.935,0);this.head.scale.setScalar(1.033)
  add(this.head,m=>{
   m.loft([under,black,rubber,paint,dark],[[-.194,.111,.111,.056],[-.11,.206,.174],[.013,.235,.202],[.126,.222,.196,-.01],[.208,.155,.149,-.031],[.24,.09,.086,-.045]],10)
   for(const s of [-1,1]){
    const z=s*.177
    if(wolf){
     m.plate(black,[[-.186,.104,z*.69],[-.152,.468,z*.84],[.032,.19,z*.76],[.035,.09,z]],z,.058)
     m.plate(paint,[[-.18,.127,z*.99],[-.151,.456,z*.87],[-.041,.144,z*1.18]],z,.033)
     m.plate(steel,[[-.146,.235,z*1.14],[-.15,.41,z*.92],[-.08,.18,z*1.2]],z,.014)
     m.plate(black,[[-.222,-.101,z*.7],[-.095,.134,z],[.149,.023,z],[.28,-.071,z*.57],[.12,-.173,z*.74]],z,.042)
     m.plate(steel,[[-.192,.033,z],[-.093,.078,z*1.2],[.033,-.072,z*1.23],[.17,-.141,z*.76],[-.07,-.107,z*1.08]],z,.032)
     m.plate(rubber,[[-.193,.006,z*1.18],[-.124,.105,z*1.1],[-.027,-.083,z*1.24]],z,.028)
     for(let j=0;j<3;j++){
      const x=.165+j*.065,zz=z*(.79-j*.15)
      m.plate(bright,[[x,-.063,zz],[x+.055,-.083,zz*.9],[x+.025,-.173+j*.008,zz]],zz,.017)
     }
     m.plate(dark,[[-.23,.11,z*.72],[-.059,.218,z*.89],[.066,.112,z*1.05],[-.082,.067,z*1.19]],z,.03)
     m.plate(hi,[[-.19,.125,z],[-.052,.222,z*.84],[.081,.141,z*1.03]],z,.019)
    }else{
     for(let j=0;j<4;j++){
      const y=.209-j*.078,x=-.48+j*.034,zz=z*(.7+j*.135)
      m.plate(black,[[x-.047,y+.111,zz*.56],[-.13,y-.11,zz],[.138,y-.101,zz*.88],[-.14,y+.047,zz]],zz,.046)
      m.plate(j%2?dark:paint,[[x-.05,y+.105,zz*.6],[-.134,y-.067,zz*1.13],[.073,y-.078,zz*1.08],[-.105,y+.033,zz*1.16]],zz,.037)
      m.plate(hi,[[x-.03,y+.103,zz*.6],[-.081,y+.034,zz*1.14],[-.017,y-.008,zz*1.25]],zz,.012)
     }
     m.plate(steel,[[-.03,.001,z],[.09,-.157,z*.83],[.17,-.035,z*.92]],z,.038)
     m.plate(light,[[-.18,-.021,z*1.24],[.023,-.128,z*1.11],[-.045,-.067,z*1.29]],z,.014,true)
    }
    // Eye recess, phosphor eye, crescent brow.
    m.plate(black,[[-.061,.144,z*1.16],[.192,.105,z*.84],[.26,-.008,z*.59],[.094,-.049,z*1.15]],z,.04)
    m.plate(light,[[.005,.102,z*1.26],[.17,.054,z*1.09],[.23,-.013,z*.84],[.092,.012,z*1.21]],z,.028,true)
    m.plate(core,[[.047,.074,z*1.33],[.153,.047,z*1.2],[.211,-.004,z*.98]],z,.011,true)
    m.plate(paint,[[-.072,.18,z*1.1],[.059,.225,z*.77],[.244,.073,z*.72],[.267,.017,z*.58],[.104,.085,z*1.27]],z,.028)
    m.plate(hi,[[-.06,.174,z*1.16],[.069,.175,z*1.07],[.227,.052,z*.96]],z,.014)
   }
   if(wolf){
    m.loft([steel,black,paint,hi],[[-.167,.079,.062,.196],[-.108,.158,.126,.19],[-.045,.163,.142,.203],[.024,.123,.099,.181],[.141,.085,.069,.128]],8)
    m.loft(black,[[-.099,.041,.072,.345],[-.031,.054,.092,.344],[-.012,.022,.061,.353]],6)
    m.plate(hi,[[.05,.19],[.279,.014],[.224,.133]],0,.075)
   }else{
    m.plate(black,[[.11,.114],[.302,.006],[.419,-.248],[.168,-.123]],0,.152)
    m.plate(steel,[[.19,.072,.09],[.303,.004,.066],[.414,-.235,0],[.261,-.066,.114]],.06,.022)
    m.plate(hi,[[-.134,.233],[.249,.077],[.069,.223]],0,.078)
   }
  })
  this.tail=[]
  let tail=this.body
  if(wolf)for(let j=0;j<5;j++){
   tail=joint(tail,j?-.224:-.127,j?0:.722,.036)
   this.tail.push(tail)
   add(tail,m=>{const w=.099-j*.013;m.plate(j%2?0xc2131c:paint,[[.016,w],[-.23,j===4?0:w*.9],[-.246,-w*.87],[.012,-w]],0,.048);m.plate(hi,[[0,w],[-.23,j===4?0:w*.8],[-.12,w*.44]],.033,.013)})
  }
  this.limbs=[]
  for(let j=0;j<2;j++){
   const s=j?1:-1
   const pieces={}
   const part=(name,draw)=>{pieces[name]=joint(this.root);add(pieces[name],draw)}
   part('thigh',m=>{
    m.loft([rubber,under,black,under],[[.02,.103,.116],[-.108,.163,.169],[-.302,.146,.14],[-.463,.105,.11],[-.57,.1,.104]])
    m.plate(dark,[[-.139,-.125],[.092,-.076],[.101,-.277],[-.075,-.403]],s*.105,.055)
    m.plate(paint,[[.1,-.1],[.139,-.18],[.069,-.356],[-.004,-.268]],s*.113,.05)
    m.plate(steel,[[-.136,-.26],[.058,-.318],[.029,-.357],[-.112,-.331]],s*.102,.032)
   })
   part('shin',m=>{
    m.loft([under,black,rubber,paint,dark,black],[[.09,.081,.081],[.01,.132,.13],[-.12,.113,.11],[-.18,.166,.14],[-.29,.16,.14],[-.475,.112,.108],[-.56,.12,.127]])
    m.plate(paint,[[.185,-.025],[.108,.097],[-.033,.042],[.025,-.113],[.109,-.147]],s*.055,.11)
    m.plate(steel,[[.118,-.086],[.172,-.21],[.097,-.488],[-.003,-.327]],s*.093,.044)
    m.plate(light,[[.122,-.168],[.12,-.324],[.079,-.266]],s*.14,.015,true)
    m.plate(wolf?under:hi,[[-.097,-.201],[-.224,-.089],[-.135,-.362]],s*.087,.032)
   })
   part('boot',m=>{
    m.loft([black,under,paint,dark],[[-.103,.235,.139,.084],[-.05,.244,.15,.088],[.022,.231,.147,.075],[.085,.141,.12],[.139,.096,.086]],8)
    m.loft(steel,[[-.04,.091,.127,.212],[.016,.084,.134,.212],[.048,.049,.094,.211]],6)
   })
   part('arm',m=>{
    m.loft([black,rubber,under,black],[[.045,.126,.128],[-.1,.138,.138],[-.235,.135,.122],[-.322,.099,.095],[-.44,.101,.106]])
    m.loft([dark,paint,hi],[[-.189,.164,.164],[-.111,.209,.208],[.048,.192,.182],[.134,.107,.099]],8)
    m.plate(under,[[-.209,-.071],[-.15,.101],[.088,.142],[.194,-.088],[.018,-.19]],s*.137,.07)
    m.plate(paint,[[-.211,-.052],[-.11,.118],[.091,.137],[.16,-.046],[.017,-.14]],s*.175,.053)
    if(wolf){
     for(let i=0;i<3;i++)m.plate(i===1?light:steel,[[-.102+i*.056,.065],[-.033+i*.052,.037],[-.083+i*.049,-.08]],s*.224,.012,true)
    }else for(let i=0;i<4;i++){
     const y=.125-i*.081,z=s*(.108+i*.036)
     m.plate(i%2?dark:paint,[[.072,y],[-.09,y-.072],[-.48+i*.039,y+.237],[-.156,y+.134]],z,.036)
     m.plate(i%2?light:bright,[[-.081,y+.078],[-.452+i*.039,y+.227],[-.151,y+.122]],z+s*.021,.015,true)
    }
   })
   part('fore',m=>{
    const r=wolf?.175:.136
    m.loft([rubber,black,paint,dark,under],[[.036,.078,.082],[-.072,.117,.114],[-.105,r,r],[-.24,r,r*.87],[-.35,.121,.11],[-.442,.099,.105]])
    m.plate(paint,[[-r,-.071],[.125,-.097],[.083,-.305],[-.089,-.367]],s*r*.75,.045)
    m.plate(light,[[-.06,-.118],[.051,-.154],[-.018,-.297]],s*(r+.01),.014,true)
    if(!wolf){
     m.plate(steel,[[-.12,-.342],[-.175,.197],[.032,-.026],[.023,-.291]],s*.092,.047)
     m.plate(light,[[-.12,-.283],[-.169,.174],[-.067,-.069]],s*.139,.022,true)
    }
   })
   part('hand',m=>{
    const r=wolf?.154:.12
    m.loft([black,rubber,under,dark],[[-r,r*.56,r*.77],[-r*.7,r,r],[.029,r*1.07,r],[r*.83,r*.87,r*.96],[r,r*.48,r*.6]])
    m.plate(paint,[[-r,-r*.54],[.06,-r*.76],[r,.06],[.018,r],[-r*1.08,.073]],s*r*.86,.041)
    for(let i=0;i<3;i++){
     const x=(i-1)*r*.5
     m.loft([dark,paint],[[-.026,.049,.055,x,s*r*.86],[.087,.048,.054,x,s*r*.9],[r+.018,.039,.047,x,s*r*.64]],6)
     m.plate(light,[[x-.018,.111],[x+.022,.084],[x+.016,.014],[x-.018,.031]],s*(r+.043),.009,true)
    }
   })
   // Engraved greaves, secondary knuckle rails and a split luminous pectoral crest.
   add(pieces.shin,m=>{
    for(let i=0;i<3;i++){
     const y=-.22-i*.069,z=s*(.124-i*.006)
     m.plate(i===0?black:dark,[[-.112,y],[.057,y-.031],[.065,y-.083],[-.064,y-.049]],z,.025)
     m.plate(i===1?light:hi,[[-.077,y-.021],[.053,y-.042],[.047,y-.059]],z+s*.025,.007,true)
    }
   })
   add(pieces.thigh,m=>{
    m.plate(black,[[-.117,-.082],[.074,-.055],[.123,-.148],[-.076,-.213]],s*.153,.026)
    m.plate(steel,[[-.109,-.091],[.081,-.069],[.096,-.109]],s*.169,.024)
    m.plate(light,[[-.061,-.162],[.079,-.123],[.029,-.155]],s*.178,.007,true)
   })
   add(pieces.fore,m=>{
    m.loft([steel,black,paint],[[-.292,.131,.131],[-.32,.149,.148],[-.357,.15,.15],[-.381,.134,.134]],10)
    m.loft(light,[[-.328,.151,.151],[-.344,.151,.151]],10,true)
    if(wolf){
     for(let i=0;i<2;i++){
      const y=-.103-i*.08
      m.plate(dark,[[-.091,y],[-.171,y+.097],[-.195,y+.07],[-.108,y-.079]],s*.12,.036)
      m.plate(light,[[-.186,y+.073],[-.169,y+.097],[-.102,y-.025]],s*.156,.005,true)
     }
    }
   })
   add(this.torso,m=>{
    const z=s*(wolf?.338:.308)
    m.plate(black,[[.257,.566,z*.67],[.055,.605,z],[.146,.426,z],[.235,.412,z*.73]],z,.044)
    m.plate(light,[[.275,.568,z*.79],[.081,.574,z*1.13],[.187,.501,z]],z,.026,true)
    m.plate(hi,[[.089,.534,z*1.13],[.169,.441,z],[.26,.456,z*.8]],z,.027)
    for(let k=0;k<3;k++){
     const y=.36-k*.078
     m.plate(under,[[-.021,y+.046],[.151,y],[.087,y-.064],[-.085,y-.027]],s*(.247-k*.015),.03)
     m.plate(steel,[[-.011,y+.037],[.163,y],[.089,y-.009]],s*(.269-k*.015),.015)
    }
   })
   add(pieces.boot,m=>{
    m.loft([under,steel,black],[[-.105,.233,.139,.085],[-.091,.25,.155,.09],[-.074,.25,.155,.09],[-.053,.235,.152,.086]],10)
    m.plate(light,[[-.12,.005],[.125,-.012],[.19,.021],[.008,.012]],s*.151,.012,true)
   })
   this.limbs.push(pieces)
  }
 }
 pose(f,time,finish,won,distance=1.92){
  const a=f.attack,wolf=!f.id,kind=a?.move.style,style=kind==='spin'||kind==='sweep'?'kick':kind
  const flight=Math.max(0,4*(f.jump/.69)*(1-f.jump/.69))
  const squat=Math.min(1,Math.max(0,Math.sin(PI*f.crouch/.59)*1.65))
  // Recoil hits the ground at frame 10. Roll over the near shoulder before the get-up.
  const fallen=.82-f.knock,topple=f.knock?smooth(Math.min(fallen*7,f.knock*6)):0
  const roll=topple*sin(PI*clamp((fallen-.28)/.29))**2
  const onFloor=topple>0?(fallen<.28?sample('recoil',2+8*fallen/.28):
   fallen<.4?sample('recoil',10+13*(fallen-.28)/.12):sample('rise',44*(1-f.knock/.42))):null
  const progress=a?clamp(a.t/a.wind):0,returning=a?smooth((a.t-a.wind)/a.move.back):0
  const casting=a?.variant==='special',dive=casting&&kind==='kick',storm=casting&&kind==='storm'
  const jumpPhase=dive?clamp((progress-.42)/.58):0,arc=4*jumpPhase*(1-jumpPhase)
  const contact=smooth(casting?(progress-.74)/.26:(progress-.37)/.63)*(1-returning)
  const [clipName,frame,blend]=(!finish&&stateMotion(f,progress,returning,squat))||['',0,0]
  const pose=blend?sample(clipName,frame):null
  const coil=sin(PI*progress)
  const knee=style==='knee'?contact:0,kick=style==='kick'?contact:0
  const ram=style==='ram'?contact:0,raise=style==='upper'?contact:0
  const leap=f.knock?0:f.air>0?4*(f.air/f.airMax)*(1-f.air/f.airMax):0
  const toss=f.knock&&f.air?sin(PI*clamp(fallen/.28)):0
  this.root.position.y=.36*toss+.84*flight+f.airMax*.84*leap+.97*arc
  this.root.rotation.z=f.dir*(.18*leap-.055*flight+arc*(.23-.48*jumpPhase))
  const range=plantDistance[kind]
  const plant=range?clamp((a.contactDistance??distance)-range,0,.49)*smooth((progress-.26)/.7)*(1-smooth(returning)):0
  this.root.scale.x=f.dir;this.root.position.x=f.x+f.dir*plant
  const breath=sin(4.75*time+f.id)*(f.ice>0?0:1),run=clamp(Math.abs(f.run)),step=f.stepPhase
  const stunned=f.stun>0,guard=f.blocking
  const brace=smooth(f.brace/.265),cover=smooth(f.guardBlend)*(a?1-smooth(progress*3):1)
  const shock=clamp(1-f.impact/f.impactMax)
  const snap=(.18+.82*smooth(shock*4.5))*(1-smooth((shock-.24)/.76))*(1-topple)
  const headHit=f.region==='head'?snap:0,lowHit=f.region==='leg'?snap:0
  const gut=f.region==='body'?snap:0
  const down=stunned?clamp(f.stun*4)*(.26+.74*smooth(shock*4)):0,ko=finish&&!won?smooth(finish*1.65):0,victory=won?smooth(finish*1.4):0
  let hx=-.053+breath*.027,hy=.956+.021*breath-.056*run*Math.abs(cos(step)),tilt=-.103+.021*breath
  const stride=run>.01?sample('walk',((step/(2*PI)%1+1)%1)*38):null
  const tuck=flight?sample('jump',74*clamp(1-f.jump/.69)):null
  const recoil=f.impact>0&&!topple?sample(f.reaction,shock*(motion[f.reaction].length-1)):null
  const hitBlend=clamp(f.impact*6)*(.25+.75*smooth(shock*4))*(1-ko)
  const idle=!stunned&&!finish?(1-cover)*(1-run)*(1-flight)*(1-squat)*(a?1-smooth(progress*4)+smooth((returning-.6)/.4):1):0
  // A low boxing guard for Vuk and a longer, bladed lead for Gavran.
  hy+=idle*(wolf?-.047:.019)+.031*idle*sin(time*(wolf?5:7))
  hx+=idle*(wolf?.046:-.055)+idle*.049*sin(time*3.6)
  tilt-=idle*(wolf?.12:-.075)
  if(stride)hy+=run*(stride[0][1]-.91)*.8
  let load=0,punch=0,which=0,heavy=false,tracking=0,track=null,turn=0
  if(a&&!['storm','knee','kick','ram','upper','shard','cut','throw','elbow'].includes(style)){
   heavy=a.key==='heavy'
   which=heavy?1:f.chain%2
   const clip=heavy?'hook':which?'cross':'jab'
   const impact=heavy?8:which?9:5,t=a.t,travel=clamp(t/a.wind),back=clamp((t-a.wind)/a.move.back)
   const prep=heavy?.7:.32
   const progress=travel<prep?travel/prep*.38:.38+.62*smooth((travel-prep)/(1-prep))
   const strikeFrame=impact*progress+back*(motion[clip].length-1-impact)
   track=sample(clip,strikeFrame)
   punch=smooth((travel-prep)/(1-prep))*(1-smooth(back*1.36))
   load=sin(PI*clamp(travel*1.045))
   tracking=smooth(travel*3)*(1-smooth(back))
   turn=atan2(track[7][0]-track[3][0],track[7][2]-track[3][2])
   hx+=punch*(heavy?.293:.204)-load*(heavy?.132:.038)
   hy+=tracking*clamp((track[0][1]-.879)*.4,-.114,.024)-.051*load
   tilt+=load*(heavy?.351:.074)-punch*(heavy?.365:.188)
  }
  if(a&&style){
   if(style==='upper'){
    hy+=.093*raise-.234*coil;hx+=.32*raise-.062*coil
    tilt+=.21*raise-.35*coil
   }else if(style==='ram'){
    tilt-=.34*ram+.26*coil;hx+=.37*ram-.12*coil;hy-=.16*ram+.12*coil
   }else if(style==='shard'){
    tilt+=.155*coil-.18*contact;hx+=.1*contact
    if(casting){hy-=coil*(wolf?.23:.08);hx-=.15*coil;tilt+=.14*coil}
   }else if(style==='cut'){
    hy-=.17*contact+.07*coil;tilt-=.31*contact;hx+=.19*contact
   }else if(style==='knee'||style==='kick'){
    hx+=.229*kick+.31*knee
    hy+=.091*kick+.105*knee-.129*coil
    tilt+=.49*kick+.16*knee-.18*coil
   }
  }
  if(dive){
   const compress=sin(PI*clamp(progress/.42))
   hy-=.3*compress+.17*sin(PI*returning);tilt-=.38*compress;hx+=.12*arc
  }
  if(storm){hy-=.21*contact;tilt+=.25*coil-.41*contact;hx+=.23*contact}
  if(f.dizzy&&!topple&&!f.ice){
   const daze=smooth(f.dizzy*4)*(1-leap)
   tilt+=daze*(sin(f.dizzy*9)*.22-.12);hy-=.09*daze;hx+=.13*daze*sin(f.dizzy*8)
  }
  hy-=squat*.325+.067*flight
  tilt-=squat*.18+.08*flight
  if(kind==='sweep'){hy-=contact*.356;tilt-=.42*contact}
  if(kind==='throw'||kind==='elbow'){
   hx+=.31*contact;hy-=.17*coil;tilt-=.29*contact
  }
  if(f.lv>=40&&f.p.stance){hy-=.045;tilt-=.091}
  // Hips start the strike before the hands or foot extend. Keep weight over the support boot.
  const legMove=style==='kick'||style==='knee'
  const thrust=style==='ram'||style==='upper'||style==='elbow'||style==='throw'
  const drive=legMove||thrust||track?smooth((progress-.24)/.63)*(1-smooth(returning*1.21)):0
  const pivot=legMove?drive:0
  const shift=(heavy?.091:.046)*punch+.119*pivot+.142*drive*Number(thrust)-.062*coil*Number(legMove)
  hx+=shift-.052*cover-.11*brace-.092*gut
  hy-=.093*cover+.066*brace+.058*gut+.046*lowHit
  tilt=mix(tilt,-.19,cover)+.17*brace+.12*headHit-.21*gut-.19*lowHit
  if(f.dashTime>.43){hy-=.111;tilt-=.225*Math.sign(f.dash*f.dir)}
  hx-=.157*down;hy-=down*(f.region==='leg'?.29:.088);tilt+=down*(f.region==='body'?-.29:.46)
  if(recoil){
   tilt+=clamp((recoil[0][0]-recoil[1][0])*2,-.22,.24)*hitBlend
   hx-=.09*hitBlend
  }
  if(onFloor){
   const [pelvis,neck]=onFloor
   hx=mix(hx,-.18,topple);hy=mix(hy,Math.max(.229,pelvis[1]*1.04),topple)
   tilt=mix(tilt,clamp(atan2(pelvis[0]-neck[0],neck[1]-pelvis[1]),-.36,1.61),topple)
  }
  if(roll){
   // Tuck the chin, raise the hips and rock forward into a staggered stance.
   hx-=.14*roll;hy+=.23*roll;tilt+=.36*roll
  }
  const fall=ko?sample('collapse',clamp(finish*54,0,62)):null
  if(fall){
   const root=fall[0],neck=fall[1]
   hx=mix(hx,root[0]*1.13,ko);hy=mix(hy,root[1]*1.1+.124*ko,ko)
   tilt=mix(tilt,atan2(root[0]-neck[0],neck[1]-root[1]),ko)
  }
  if(pose){
   const [root,neck]=pose,lean=atan2(root[0]-neck[0],neck[1]-root[1])
   const amount=blend*(a?.42:guard?.46:.62)
   hy=mix(hy,clamp(root[1]+.066,.50,1.05),amount)
   tilt=mix(tilt,clamp(lean,-.68,.66),amount)
   if(clipName==='coil')hx-=.14*blend*(1-progress)
  }
  hy+=.042*victory;tilt+=(wolf?.21:.075)*victory
  this.mat.uniforms.charge.value=f.charge|| (casting?clamp(coil+.4*contact):f.form?.42:victory*.54)
  this.mat.uniforms.flash.value=finish?0:clamp(f.flash*6+(f.form?.103+.075*sin(13*time):0))
  this.body.position.set(hx,hy,0);this.body.rotation.z=tilt
  this.body.rotation.x=-.46*roll
  const twist=(which?1:-1)*(.33*punch-.13*load)+.33*pivot-.18*brace+.21*headHit-.31*lowHit-.78*roll
  const yaw=twist+(kind==='elbow'?contact*1.27:0)+idle*(wolf?.19:-.27)+victory*.9+mix(-.54,clamp(turn,-.98,.95),tracking)+raise*1.22+ram*.86+kick*.84-knee*.38+(style==='cut'?contact*1.24:0)
  this.torso.rotation.y=yaw+(kind==='spin'?PI*2*smooth(progress):0)
  this.head.rotation.set(.052+(f.dizzy?.13*sin(f.dizzy*14):0),-.311+sin(time*2)*.03+.32*headHit-.18*pivot,-tilt*.57-.18*cover+down*.11+.48*headHit-.23*gut-.62*roll+ko*.78)
  this.tail.forEach((p,j)=>{p.rotation.z=-(j===0?ko*1.34:0)+.12*sin(time*7-j*.9)+.056*cos(time*5-j*.73)+(j===0?.164-run*.31:-.053)})
  for(let j=0;j<2;j++){
   const s=j?1:-1,L=this.limbs[j]
   const front=-s,leg=j?14:11,arm=j?7:3
   const advance=tracking*clamp(track?track[leg+2][0]-(j?-.26:.07):0,-.125,.09)
   let footX=front*(.47+(wolf?0:.032)+.243*run*sin(step))+advance
   let footY=.107+run*.18*Math.max(0,front*cos(step))
   if(stride){
    // Move the planted foot backwards at travel speed for half a stride.
    const phase=((step/(2*PI)+(j?.5:0))%1+1)%1
    const swing=phase>=.5,cycle=swing?smooth(phase*2-1):1-phase*2
    footX=mix(footX,front*.35+(cycle-.5)*PI/5.2,run)
    footY=.107+(swing?sin(PI*(phase*2-1))*(.112+.19*Math.max(0,stride[leg+2][1]-.1)):0)*run
   }
   // The rear foot pivots with the hip, and the knee chambers before extension.
   if(j)footX+=punch*(heavy?.22:.09)+load*.06
   else if(style==='kick'){footY+=coil*(1-kick)*.42;footX-=coil*.19}
   if(track)footY+=tracking*clamp((track[leg+2][1]-.105)*.97,0,.102)
   if(pose&&clipName==='sprint'){
    const dx=pose[leg+2][0]-pose[0][0]
    footX=mix(footX,hx+dx*Math.sign(f.dash*f.dir),blend*.77)
    footY=mix(footY,clamp(pose[leg+2][1],.11,.67),blend)
   }
   if(fall){footX=mix(footX,fall[leg+2][0]*1.09,ko);footY=mix(footY,Math.max(.106,fall[leg+2][1]*1.15),ko)}
   if(j===0){
    footX=mix(footX,hx+1.003,kick);footY=mix(footY,hy+(kind==='sweep'?-.354:.395),kick)
    footX=mix(footX,hx+.348,knee);footY=mix(footY,hy-.127,knee)
    footX+=.089*ram
   }else{
    footX+=.53*kick+.571*knee+.29*ram+.215*raise+.176*drive
    footY+=.078*sin(PI*drive)
    footY+=.048*(kick+knee+raise)
   }
   if(pose&&(clipName==='knee'||clipName==='kick')){
    // Mirror the rear strike onto the lead leg and plant the supporting foot.
    if(!j){
     const w=blend*(.87-.5*contact)
     footX=mix(footX,hx+pose[16][0]-pose[0][0],w)
     footY=mix(footY,Math.max(.108,hy+pose[16][1]-pose[0][1]),w)
    }else footY=mix(footY,.11,blend)
   }
   if(onFloor){
    footX=mix(footX,hx+onFloor[leg+2][0]-onFloor[0][0],topple)
    footY=mix(footY,Math.max(.114,onFloor[leg+2][1]),topple)
   }
   if(!j&&legMove){
    const extend=smooth((progress-.64)/.36)*(1-smooth(returning*1.64))
    if(style==='kick'){
     footX=mix(footX,hx+1.035,extend)
     footY=mix(footY,kind==='sweep'?.32:1.64,extend)
    }
   }
   if(!j){footX-=.32*lowHit;footY+=.19*lowHit}
   if(roll){
    footX=mix(footX,hx+(j?.24:.03),roll)
    footY=mix(footY,j?.62:1.05,roll)
   }
   if(tuck){footY+=flight*(1-kick)*(tuck[leg+2][1]-.046);footX+=flight*(.18+tuck[leg+2][0])}
   footY+=leap*(j?.31:.16)+arc*(j?.46:.24)
   footX-=arc*(j?.44:.24)
   footX+=leap*(j?.17:.32)
   const az=s*.167,bz=s*.24+(j?0:.17*pivot)+.24*roll
   const hipX=hx+front*(.091-.122*punch-.076*raise+.081*pivot)
   const span=hypot(footX-hipX,footY-hy)
   if(span>1.10&&!fall){footX=hipX+(footX-hipX)*1.10/span;footY=hy+(footY-hy)*1.10/span}
   let [kx,ky]=bend(hipX,hy,footX,footY,.545,.554,1)
   if(j===0){kx=mix(kx,hx+.607,knee);ky=mix(ky,hy+.196,knee)}
   if(fall){kx=mix(kx,fall[leg+1][0]*1.1,ko);ky=mix(ky,fall[leg+1][1]*1.05+.064,ko)}
   link(L.thigh,hipX,hy,az,kx,ky,bz,.55)
   link(L.shin,kx,ky,bz,footX,footY,bz,.55)
   L.boot.position.set(footX,footY,bz);L.boot.rotation.y=-.09-s*.181+(j?.7*punch+1.17*pivot:.38*pivot)
   L.boot.rotation.z=ko*1.18-(j?.172:.035)*punch+(j?0:.64*kick-.89*knee)
   const sx=hx+s*.342*sin(yaw)*cos(tilt)-.577*sin(tilt),sy=hy+.577*cos(tilt)+s*.342*sin(yaw)*sin(tilt),sz=s*.342*cos(yaw)
   let tx=j?.422:.879,ty=j?1.498:1.42,tz=s*.206
   tx+=breath*.043+sin(step)*run*.084*s;ty+=breath*.037-run*.072
   tx+=idle*(wolf?(j?-.065:-.21):(j?-.18:.17))
   ty+=idle*(wolf?(j?.2:.21):(j?-.29:.046))
   if(cover){
    tx=mix(tx,j?.441:.539,cover);ty=mix(ty,j?1.64:1.78,cover);tz=mix(tz,s*.151,cover)
   }
   tx-=.14*brace;ty+=.052*brace
   let pole=[sx+.037,sy-.51,sz+s*.226]
   if(track){
    const sh=track[arm],el=track[arm+1],hand=track[arm+3]
    const dx=hand[0]-sh[0],dy=hand[1]-sh[1],dz=hand[2]-sh[2]
    const active=j===which
    const adapt=tracking*(active?1:.63)
    const hit=active?punch:0
    const wx=sx+1.52*dx,wy=sy+1.26*dy,wz=sz+1.26*dz
    tx=mix(tx,mix(wx,sx+.928,hit*.85),adapt)
    ty=mix(ty,mix(wy,heavy?1.364:1.606,hit*.98),adapt)
    tz=mix(tz,mix(wz,s*.058,hit*.86),adapt)
    pole=pole.map((v,k)=>mix(v,[sx,sy,sz][k]+(el[k]-sh[k])*1.57,adapt))
   }
   if(style==='upper'){
    if(j===1){
     tx=mix(tx,.079,coil);ty=mix(ty,1.021,coil)
     tx=mix(tx,1.054,raise);ty=mix(ty,1.946,raise)
     pole=[sx+.23,sy-.42,sz+.17]
    }else{tx-=.406*raise;ty-=.162*raise}
   }
   if(style==='ram'){
    tx=mix(tx,j?.85:.08,ram);ty=mix(ty,j?1.21:1.03,ram)
    pole=[sx-.34,sy-.27,sz+.093*s]
   }
   if(style==='shard'){
    tx=mix(tx,j?.37:.57,coil);ty=mix(ty,j?1.89:1.238,coil)
    if(a.move.wave){
     tx=mix(tx,.23,coil);ty=mix(ty,j?1.27:1.56,coil)
    }
    if(casting){
     tx=mix(tx,wolf?.38:(j?-.59:.76),coil)
     ty=mix(ty,wolf?(j?1.49:1.06):(j?2.07:1.87),coil)
    }
    tx=mix(tx,j?1.146:1.23,contact);ty=mix(ty,(j?1.48:1.34)+(a.move.height==='high'?.27:a.move.height==='low'?-.46:0),contact)
   }
   if(storm){
    const summon=smooth(progress*2)*(1-contact)*(1-returning)
    tx=mix(tx,j?-.14:.46,summon);ty=mix(ty,2.47,summon);tz+=s*.26*summon
    tx=mix(tx,j?.59:.95,contact);ty=mix(ty,.77,contact)
   }
   if(style==='cut'){
    tx=mix(tx,j?1.276:.16,contact);ty=mix(ty,j?.96:1.41,contact)
    if(j){ty+=.37*coil;tx-=.32*coil}
   }
   if(kick+knee>0){
    tx=mix(tx,j?-.48:.62,kick+knee);ty=mix(ty,j?1.177:1.641,kick+knee)
   }
   if(kind==='throw'){
    tx=mix(tx,.97+sin(progress*PI)*.26,contact);ty=mix(ty,1.25+(j?.18:-.05)+.4*coil,contact)
   }
   if(pose&&!guard){
    const mirror=clipName==='upper'||clipName==='kick'||clipName==='knee'
    const k=mirror?(j?3:7):arm
    const sh=pose[k],el=pose[k+1],hand=pose[k+3]
    const relative=(joint,n)=>[sx,sy,sz][n]+(joint[n]-sh[n])*(mirror&&n===2?-1:1)*1.23
    const power=style==='shard'?((wolf?j:!j)?.93:.32):a||f.charge?.71:.32
    const influence=blend*power
    tx=mix(tx,relative(hand,0),influence)
    ty=mix(ty,relative(hand,1),influence)
    tz=mix(tz,relative(hand,2),influence)
    pole=pole.map((v,n)=>mix(v,relative(el,n),influence))
    if(style==='shard'&&(wolf?j:!j)){
     const release=smooth((progress-.79)/.21)*(1-smooth(returning*3))
     tx=mix(tx,1.12,release);ty=mix(ty,a.move.height==='high'?1.78:.72,release)
     tz=mix(tz,0,release)
    }
   }
   // Follow the elbow through the plate, then retract the forearm.
   if(style==='upper'&&j){
    const finishPunch=smooth((progress-.66)/.34)*(1-smooth(returning*1.66))
    tx=mix(tx,1.48,finishPunch);ty=mix(ty,1.82,finishPunch);tz=mix(tz,0,finishPunch)
   }
   if(kind==='elbow'&&j){
    tx=mix(tx,sx+.29,contact);ty=mix(ty,sy+.23,contact);tz=mix(tz,sz-.29,contact)
    pole=[sx+.8,sy-.36,sz+.12]
   }
   tx-=down*.65;ty-=down*.266+(f.dizzy?.29*smooth(f.dizzy*5):0)
   if(f.lv>=40&&f.p.stance&&!a&&!guard){tx+=j?-.12:.17;ty+=j?.26:-.25}
   if(recoil||onFloor){
    const track=onFloor||recoil,influence=onFloor?topple:hitBlend*.63
    tx=mix(tx,hx+track[arm+3][0]-track[0][0],influence)
    ty=mix(ty,Math.max(.14,track[arm+3][1]),influence)
    tz=mix(tz,track[arm+3][2],influence)
   }
   if(roll){
    tx=mix(tx,hx+(j?-.45:.12),roll);ty=mix(ty,j?.16:.83,roll);tz+=.23*roll
   }
   if(onFloor)ty=Math.max(.16,ty)
   if(fall){
    const armEnd=fall[arm+3]
    tx=mix(tx,armEnd[0]*1.08,ko);ty=mix(ty,armEnd[1]+.14,ko);tz=mix(tz,armEnd[2],ko)
    pole=pole.map((v,k)=>mix(v,fall[arm+1][k]+(k===1?.1:0),ko))
   }
   tx=mix(tx,wolf?(j?.18:.31):(j?-.95:.94),victory)
   ty=mix(ty,wolf?(j?1.25:2.58):(1.9+.11*sin(finish*5)),victory)
   tz=mix(tz,s*.45,victory)
   const shoulder=new T.Vector3(sx,sy,sz),wrist=new T.Vector3(tx,ty,tz)
   const axis=wrist.clone().sub(shoulder)
   const reach=clamp(axis.length(),.194,.919)
   axis.normalize();wrist.copy(shoulder).addScaledVector(axis,reach)
   // The motion clip provides the elbow plane. IK keeps upper-arm and forearm lengths constant.
   const n=new T.Vector3(...pole).sub(shoulder)
   n.addScaledVector(axis,-axis.dot(n)).normalize()
   const proj=(.442**2-.482**2+reach*reach)/(2*reach)
   const elbow=shoulder.clone().addScaledVector(axis,proj).addScaledVector(n,sqrt(Math.max(.0,.442**2-proj*proj)))
   const {x:ex,y:ey,z:ez}=elbow
   link(L.arm,sx,sy,sz,ex,ey,ez,.442)
   link(L.fore,ex,ey,ez,wrist.x,wrist.y,wrist.z,.482)
   L.hand.position.copy(wrist);L.hand.rotation.z=-.13-(which===j?punch*1.31:.0)+.09*breath-(j?1.34*ram:0)
  }
 }
}
function bend(x,y,u,v,a,b,side){
 const dx=u-x,dy=v-y,d=Math.max(.0001,hypot(dx,dy)),k=clamp((a*a-b*b+d*d)/2/d,0,a)
 const h=side*sqrt(Math.max(0,a*a-k*k))
 return [x+(dx*k-dy*h)/d,y+(dy*k+dx*h)/d]
}
function link(p,x,y,z,u,v,w,size){
 p.position.set(x,y,z);p.rotation.set(-atan2(w-z,hypot(u-x,v-y)),0,atan2(u-x,y-v),'ZXY')
 p.scale.y=hypot(u-x,v-y,w-z)/size
}
