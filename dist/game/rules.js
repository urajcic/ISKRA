import {profile,levelOf,tier,gates,names} from './progress.js'
// Simulation runs at 120 Hz. The same timing and priority rules apply on both sides.
export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
export const beats={quick:'heavy',heavy:'block',block:'quick'}
export const heroes=[
 {name:'VUK',hp:330,speed:2.65,color:'#ff6728',light:'#ffee72',special:'Ognjeni očnjaci',
 quick:{wind:.205,back:.29,reach:2.08,step:1.02,power:9,push:.23},
 heavy:{wind:.57,back:.52,reach:2.06,step:1.55,power:21,push:1.05}},
 {name:'GAVRAN',hp:288,speed:3.38,color:'#38baff',light:'#96feff',special:'Polarna oluja',
 quick:{wind:.17,back:.237,reach:2.08,step:1.04,power:7,push:.18},
 heavy:{wind:.475,back:.45,reach:2.18,step:1.58,power:17,push:.87}}
]
// After a valid opening the next step has a short, visible window.
export const arts=[
 [
  {name:'Ognjeni očnjaci',seq:['quick','quick','heavy'],text:'Dva direkta otvaraju put vatrenom aperkatu koji baca rivala uvis.',style:'upper',power:21,wind:.295,reach:2.08,step:.82,push:1.25,back:.46},
  {name:'Vučji nalet',seq:['block','in','heavy'],text:'Podigni gard, uleti napred i udari ramenom. Uz zid nanosiš još 6 štete.',style:'ram',power:22,wind:.25,reach:2.14,step:1.62,push:1.92,back:.51},
  {name:'Žar',seq:['heavy','in','quick'],text:'Kreni jakim udarcem, sustigni rivala i pogodi ga kolenom. Vatra nanosi još 6 štete tokom dve sekunde.',style:'knee',power:11,wind:.178,reach:1.97,step:1.17,push:.74,back:.38}
 ],
 [
  {name:'Polarna oluja',seq:['quick','heavy','quick'],text:'Posle direkta zadaj niski rez, pa udarac nogom. Led nakratko zadržava rivala u mestu.',style:'kick',power:16,wind:.225,reach:2.2,step:.96,push:.18,back:.36},
  {name:'Ledeni odraz',seq:['block','out','quick'],text:'Podigni gard, odskoči unazad i pošalji ledeno sečivo preko arene. Rival može da ga blokira.',style:'shard',power:18,wind:.335,reach:11,step:0,push:.26,back:.32},
  {name:'Kandže',seq:['heavy','in','quick'],text:'Kreni jakim udarcem, uleti napred i udari kolenom. Automatski odskočiš van dometa kratkog udarca.',style:'knee',power:14,wind:.167,reach:2.01,step:1.22,push:.46,back:.34}
 ]
]
const branches=[
 [['Plameni udarac','Kroše koji pali rivala.','cross',19,'fire'],['Vučji skok','Obori ga iz skoka.','kick',20,'down'],['Lom garda','Probij gard laktom.','elbow',23,'break'],['Vatreni tornado','Završi okretom u plamenu.','spin',20,'fire'],['Ugriz vuka','Baci rivala na pod.','throw',25,'down'],['Vatreni talas','Pošalji plamen preko arene.','shard',22,'fire'],['Pakleni uspon','Lansiraj rivala iz skoka.','upper',24,'air']],
 [['Ledena kandža','Uspori rivala na tri sekunde.','cut',18,'slow'],['Senka gavrana','Udari i odskoči van dometa.','kick',17,'retreat'],['Ledeno koplje','Zamrzni rivala projektilom.','shard',17,'ice'],['Smrznuto tlo','Počisti noge i zaledi rivala.','sweep',17,'ice'],['Ledeni dvojnik','Prvi napad u naredne dve sekunde pogađa iluziju.','cut',15,'decoy'],['Ledena kiša','Uspori rivala rafalom leda.','shard',20,'slow'],['Smrtonosni let','Odbaci protivnika uvis.','kick',22,'air']]]
const starts=['inQ','upH','downQ','downH','inH','outQ','upQ']
const ends=[['quick','heavy'],['quick','quick'],['heavy','heavy'],['quick','heavy'],['quick','heavy'],['heavy','quick'],['heavy','heavy']]
for(let id=0;id<2;id++)branches[id].forEach(([name,text,style,power,effect],i)=>{
 const shot=style==='shard'
 arts[id].push({name,text,seq:[starts[i],...ends[i]],style,power,effect,wind:shot?.34:.263,reach:shot?11:2.26,step:shot?0:1.27,push:effect==='down'?1.49:.48,back:.4})
})
const openers={inQ:['cross',11,.195,1.02],outQ:['cut',10,.23,2.16],upQ:['upper',11,.205,.91],downQ:['sweep',9,.21,.91],inH:['ram',22,.42,1.36],outH:['spin',25,.49,1.86],upH:['kick',23,.34,1.31],downH:['upper',22,.438,1.41],charge:['elbow',30,.41,1.47],throw:['throw',19,.38,1.04]}
// Rapid taps have their own route, separate from ranked career techniques.
export const blitz=['Gromoviti rafal','Ledeni rafal'].map((name,id)=>({
 name,seq:['quick','quick','quick'],style:id?'spin':'elbow',wind:.19,back:.43,
 power:15,push:.56,step:1.17,reach:2.24
}))
export const tailKeys=['in','quick','heavy','quick','quick','heavy']
export function pathway(id,route,extended=false){
 const seq=(route===10?blitz[id]:arts[id][route]).seq
 return extended?[...seq,...tailKeys]:seq
}
const directions=['in','out']
const followThrough=[
 {style:'cross',power:8,wind:.175,reach:1.94,step:.67,push:.145,back:.31},
 {style:'cut',power:12,wind:.218,reach:2.06,step:.85,push:.11,back:.34}
]
function fighter(id,dir,p=profile()){
 const base=heroes[id],h={...base,hp:Math.round(base.hp*(1+.015*p.stat[0])),speed:base.speed*(1+.02*p.stat[4])}
 return {id,h,dir,p,lv:levelOf(p),ep:10,spark:0,dizzy:0,wave:0,spell:0,superIndex:0,perfect:0,form:0,decoy:0,slow:0,knock:0,wake:0,jump:0,crouch:0,modifier:'',modTime:0,used:Array(10).fill(0),guardExhaust:false,region:'body',airMax:.64,
  follow:null,brace:0,guardBlend:0,impactMax:.39,impact:0,reaction:"chest",deck:{quick:0,heavy:0,block:0},guardKind:0,x:-2.4*dir,hp:h.hp,attack:null,stun:0,vx:0,blocking:false,guardTime:0,latch:0,
  run:0,walk:0,stepPhase:0,flash:0,combo:0,maxCombo:0,hits:0,chain:0,streak:0,burst:0,
  chainTime:0,buffer:[],input:null,charge:0,revision:0,landing:0,dash:0,dashTime:0,evade:0,damage:0,parries:0,lock:0,air:0,ice:0,scorch:0,burnClock:0,specials:0,noticeTime:0,notice:'',link:null,repeats:0,lastTime:0}
}
// Card order is deterministic. A confirmed chain or directional command overrides the face.
const packs=[0,1].map(ice=>({
 quick:[
  ['Šut','kickIcon','kick',2,'Visok udarac nogom otvara osnovni niz.'],
  ['Direkt','punch','',1,'Najjeftiniji prekid protivničkog zamaha.'],
  ['Metla','kickIcon','sweep',2,'Ruši ravnotežu. Nastavi jakim za lansiranje.'],
  ice?['Inje','ice','cut',3,'Nizak rez usporava protivnika.']:['Koleno','kickIcon','knee',3,'Iskorak kolenom otvara protivnika za aperkat.']
 ],
 heavy:[
  [ice?'Koplje':'Plamen',ice?'ice':'fire','shard',3,ice?'Visok projektil usporava rivala. Izbegava se čučnjem.':'Nizak projektil pali rivala. Preskoči ga.'],
  ['Bacanje','grip','throw',3,'Izbliza obara protivnika i prekida njegov napad.'],
  ice?['Krilo','ice','upper',4,'Ledeni aperkat otvara napad u vazduhu.']:['Kroše','smash','',2,'Kratak luk i jak udarac iz blizine.'],
  ice?['Vrtlog','kickIcon','spin',3,'Okret odbacuje rivala i otvara prostor.']:['Uspon','fire','upper',4,'Vatreni aperkat otvara napad u vazduhu.']
 ],
 block:[
  ['Gard','guard','',1,'Štiti 1,12 s. Tačan tajming otvara kontru.'],
  ['Kontra','grip','',2,'Uzvraća sa još 4 poena štete.'],
  ['Štit','guard','',2,'Produžena odbrana od 1,55 s.'],
  ice?['Odraz','ice','',1,'Uspešna odbrana vraća 2 EP.']:['Žar','fire','',1,'Uspešna odbrana puni još 12% Iskre.']
 ]
}))
const spells=[
 {name:['Vatrena kugla','Ledena strela'],price:3,wind:.36,speed:11,push:.9,back:.45},
 {name:['Žar','Inje'],price:2,wind:.21,speed:15,push:.32,back:.35},
 {name:['Lava','Glečer'],price:4,wind:.56,speed:8,push:1.55,back:.55}
]
const supers=[
 {name:['Solarni prasak','Ledena kometa'],style:'shard',wind:1.32,power:42,push:2.1},
 {name:['Vučji grom','Pad gavrana'],style:'kick',wind:1.18,power:39,push:1.3},
 {name:['Kiša meteora','Ledena oluja'],style:'storm',wind:1.42,power:50,push:.65}
]
// Use the technique and projectile lane, not the button colour, for contact.
function impactRegion(move,key){
 if(move?.style==='shard'&&move.height)return move.height==='low'?'leg':'head'
 switch(move?.style){
  case 'sweep':case 'cut':return 'leg'
  case 'kick':case 'spin':case 'upper':case 'cross':return 'head'
  case 'knee':case 'ram':case 'elbow':case 'throw':case 'storm':return 'body'
  default:return key==='quick'?'head':'body'
 }
}
const command=()=>({walk:0,guard:false})
export class Duel{
 constructor(id=0,level=1,emit=()=>{},random=Math.random,build=profile()){
  this.build=profile(build);this.minLevel=level
  this.f=[fighter(id,1,this.build),fighter(1-id,-1)];this.level=level;this.emit=emit;this.random=random
  this.cmd=[command(),command()];this.ai={next:.67,hold:0,seen:null,wait:0,plan:null}
  this.history=[];this.slowMo=0;this.spar=0;this.time=90;this.freeze=0;this.done=false;this.winner=null;this.practice=-1;this.practiceWait=0
 }
 get cards(){return this.practice<0||this.practice===10}
 card(i,key,offset=0){
  const f=this.f[i],slot=this.cards?(f.deck[key]+offset)%4:key==='quick'?1:key==='heavy'?2:0
  return packs[f.id][key][slot]
 }
 rotate(f,key){
  if(!this.cards)return
  f.deck[key]=(f.deck[key]+1)%4
  if(f===this.f[0]&&this.practice<0){
   this.history.push(key)
   if(this.history.length>8)this.history.shift()
  }
 }
 habit(){
  if(this.history.length<4)return ''
  return ['quick','heavy','block'].find(k=>this.history.filter(x=>x===k).length>=this.history.length*.625)||''
 }
 offer(f,key,variant,title,life){
  if(!this.cards||f.buffer.length||f.link?.route===10)return
  if(f.link?.next===key){
   // Never replace an active guided sequence or interrupt an eight-hit chain.
   if(variant!=='lift'||f.link.route!==0||f.link.index!==1)return
   f.link=null
  }
  f.follow={key,variant,title,life,max:life}
 }
 variant(i,key,charge=false){
  const f=this.f[i]
  if(key==='block')return ''
  if(charge)return 'charge'
  if(f.follow?.key===key)return f.follow.variant
  if(f.link?.next===key)return ''
  if(key==='heavy'&&f.blocking&&(this.cmd[i].guard||f.latch>0))return 'throw'
  return f.modTime>0?f.modifier+(key==='quick'?'Q':'H'):''
 }
 get distance(){return this.f[1].x-this.f[0].x}
 notice(i,text){this.f[i].notice=text;this.f[i].noticeTime=.66}
 lose(i,why){
  const f=this.f[i]
  f.follow=null;f.link=null;f.streak=0;f.combo=0;f.buffer.length=0
  if(why)this.notice(i,why)
 }
 // The input path depends only on the chosen moves. Damage and conditional
 // follow-ups still depend on contact, and stun clears all pending inputs.
 pathAfter(f,a){
  if(!a||a.branch||['spell','wave','special','ultimate'].includes(a.variant))return null
  if(a.fast||a.link?.route===10){
   const index=(a.link?.index||0)+1
   return index<3?{route:10,index}:null
  }
  if(a.link){
   const {route,index}=a.link
   if(index>=8||index===2&&this.practice>=0&&this.practice<10)return null
   return {route,index:index+1}
  }
  const start=starts.indexOf(a.variant)+3
  if(start>=3&&f.lv>=gates[start])return {route:start,index:1}
  if(a.key==='quick')return {route:0,index:1}
  if(!a.variant&&f===this.f[0])return {route:2,index:1}
  return null
 }
 bufferKey(f,key){
  const next=this.pathAfter(f,f.input||f.attack)
  if(!next||f.buffer.length>=2)return false
  const seq=pathway(f.id,next.route,true)
  if(seq[next.index+f.buffer.length]!==key)return false
  f.buffer.push(key);return true
 }
 miss(i,a){
  const f=this.f[i],next=i===0&&this.pathAfter(f,a)
  a.resolved=true;f.combo=0;f.follow=null
  if(next)this.open(i,next.route,next.index)
  else this.lose(i,'PROMAŠAJ')
  if(i===0&&((this.practice>=0&&this.practice<10&&a.link?.index===2)||(this.practice===11&&a.link?.index===8))){
   f.performed=true;this.practiceWait=2.1
  }
 }
 open(i,route,index){
  const f=this.f[i]
  if(i===0&&this.practice>=0&&this.practice!==10&&route!==(this.practice===11?0:this.practice)){this.lose(i,'POČNI ZADATIM POTEZOM');return}
  const next=pathway(f.id,route,true)[index]
  const direction=directions.includes(next)
  const seconds=i===0?(direction?1.2:.95):(direction?.87:.635)
  const life=seconds*(this.practice>=0?1.7:1)*(1+.02*f.p.stat[5])
  f.link={route,index,next,life,max:life};f.streak=index;f.noticeTime=0
 }
 rollSpecial(random=Math.random){
  const f=this.f[0]
  f.superIndex=(f.superIndex+1+Math.floor(random()*2))%3
  return f.superIndex
 }
 // Present only the opponent's committed move. Do not reveal AI plans or queued inputs.
 warning(){
  const rival=this.f[1],a=rival.attack
  if(this.done||this.practiceWait)return null
  if(rival.blocking)return {key:'block',label:'Blok',answer:'heavy',remaining:clamp(rival.latch/1.55)}
  if(!a||a.resolved)return null
  const key=a.key,shot=a.move.style==='shard',storm=a.move.style==='storm',dive=a.variant==='special'&&a.move.kind===1
  const label=key==='heavy'?'Jaki':'Brzi'
  let answer=key==='heavy'?'quick':'block'
  let remaining=clamp(1-a.t/a.wind)
  if(shot){
   answer=a.move.height==='high'?'down':'up'
   const travel=a.shot==null?Math.max(0,this.distance-1.63):Math.max(0,a.shot-this.f[0].x-.58)
   const eta=Math.max(0,a.wind-a.t)+travel/(a.move.speed||11)
   return {key,label:label+(answer==='up'?' · nizak':' · visok'),answer,wait:eta>.49,remaining:clamp(eta/(a.wind+Math.max(0,this.distance-1.63)/(a.move.speed||11)))}
  }
  if(storm){answer='out';remaining=a.delay>0?clamp(a.delay/.46):remaining}
  if(dive)answer=''
  return {key,label:storm?'Oluja':dive?'Let':label,answer,remaining}
 }
 spellName(i=0,index=this.f[i].spell){return spells[index].name[this.f[i].id]}
 superName(i=0,index=this.f[i].superIndex){return supers[index].name[this.f[i].id]}
 cast(i,index=this.f[i].spell){
  const f=this.f[i]
  if(!this.cards||!spells[index]||this.done||this.practiceWait||!f.hp)return false
  if(f.stun||f.ice||f.knock||f.input||f.attack||f.lock||this.cmd[i].guard||this.f.some(x=>x.attack?.variant==='special'&&!x.attack.resolved)){
   this.notice(i,'SAČEKAJ OPORAVAK');return false
  }
  f.spell=index
  const price=this.cost(i,'heavy',null,'spell')
  this.lose(i);f.modTime=f.latch=f.crouch=0;f.blocking=false
  if(f.ep+1e-6<price){this.notice(i,'TREBA '+price+' EP');return false}
  f.input={key:index===1?'quick':'heavy',variant:'spell',spell:index,life:.5}
  return true
 }
 cost(i,key,link,variant,spell=this.f[i].spell){
  if(this.practice>=0)return 0
  if(variant==='wave')return 3
  if(variant==='spell')return spells[spell].price
  if(link?.route===10)return link.index===2?2:1
  if(variant==='volley'||variant==='lift'||variant==='shatter')return 2
  if(link)return link.index===2?4:1
  return variant==='ultimate'?0:variant==='charge'?4:variant?key==='heavy'?3:2:this.card(i,key)[3]
 }
 vertical(i,sign){
  const f=this.f[i]
  if(!i&&f.attack?.resolved&&f.attack.t>=f.attack.wind+.10&&!f.input&&!f.jump)f.attack=null
  if(this.done||f.stun>0||f.attack||f.input||f.ice>0||this.practiceWait||f.jump>0){
   if(!i&&!this.done&&!this.practiceWait)this.notice(i,f.jump?'SAČEKAJ DOSKOK':'SAČEKAJ OPORAVAK')
   return false
  }
  this.lose(i);f.modifier=sign<0?'up':'down';f.modTime=this.practice>=0?1.1:.9;f.latch=0;f.blocking=false
  f.jump=sign<0?.69:0;f.crouch=sign>0?.59:0;f.noticeTime=0;this.emit('dash',i);return true
 }
 power(i,key){
  const f=this.f[i],g=this.f[1-i]
  if(this.f.some(x=>x.attack?.variant==='special'&&x.attack.t<x.attack.wind))return false
  if(!i&&key==='special'&&f.spark<100)this.notice(i,'ISKRA · '+Math.floor(f.spark)+'%')
  if(this.done||this.practiceWait||f.spark<(key==="burst"?50:100)||f.form>0)return false
  if(key==='burst'){
   if(!f.stun&&!f.ice&&!f.knock){this.notice(i,'KAD PRIMIŠ UDARAC');return false}
   f.dizzy=f.stun=f.air=f.ice=f.knock=f.scorch=0;f.evade=.49;g.vx=f.dir*18;g.stun=.32;g.attack=g.input=null
   this.lose(1-i);this.lose(i);this.notice(i,'PREKID SERIJE');this.emit('clash',i)
  }else{
   if(f.stun||f.attack||f.ice||f.input||f.knock||f.lock||f.dashTime>.43){this.notice(i,'SAČEKAJ OPORAVAK');return false}
   if(key==='special'&&this.cards){
    this.lose(i);f.blocking=false;f.modTime=f.latch=f.jump=f.crouch=0
    const kind=f.superIndex,def=supers[kind]
    const move={...def,name:this.superName(i),kind,back:.64,step:0,reach:11,
     effect:kind===1?'air':kind===2?'down':f.id?'ice':'fire',height:f.id?'high':'low',speed:Math.max(7,(this.distance-1.63)/.67)}
    f.attack={key:'heavy',move,wind:move.wind,t:0,duration:move.wind+move.back,variant:'special',fin:true,resolved:false,origin:f.x,target:g.x}
    this.emit('charge',i,move.name)
   }else if(key==='form'&&f.lv>=20){
    f.form=12;f.ep=10;this.emit('form',i,names[f.id][0])
   }else if(key==='ultimate'&&f.lv>=50){
    f.input={key:'heavy',variant:'ultimate',life:.45};f.latch=0;this.lose(i)
   }else return false
  }
  f.spark=key==='burst'?f.spark-50:0;return true
 }
 guard(on,cancel=false){
  const f=this.f[0],held=this.cmd[0].guard
  this.cmd[0].guard=on
  if(on)return
  const ready=held&&f.blocking&&f.wave>=1
  f.wave=0
  if(cancel||!ready||!this.cards||this.done||this.practiceWait||f.attack||f.input||f.stun)return
  const price=this.cost(0,'heavy',null,'wave')
  if(f.ep<price){this.notice(0,'TREBA 3 EP');return}
  this.lose(0);f.latch=f.modTime=0;f.blocking=false
  f.input={key:'heavy',variant:'wave',life:.45}
 }
 // Count real taps only. Buffered moves replay through queue(), never through press().
 press(key,charge=0,at=performance.now()){
  const f=this.f[0]
  if(key!=='quick'||!this.cards||f.stun||f.ice||this.done||this.practiceWait){
   this.taps=null;return this.queue(0,key,charge)
  }
  const last=this.taps,a=f.input||f.attack
  const opening=a?.key==='quick'&&!a.branch&&!a.fin&&a.variant!=='spell'&&(!a.link||a.link.index===1)
  if(last&&last.f===f&&last.revision===f.revision&&at-last.at<=390&&opening){
   last.at=at;last.count++
   // Vuk's normal 1,1,2 stays available until the third yellow tap.
   const next=this.pathAfter(f,a)
   if(last.count===3||!next||pathway(f.id,next.route,true)[next.index]!=='quick'){
    if(f.link&&f.link.index<=2){
     f.link.route=10;f.link.next='quick';f.follow=null
    }else if(!a.resolved)a.fast=true
    else if(!a.link&&f.follow)this.open(0,10,1)
   }
   if(last.count===3)this.taps=null
  }else{
   if(last?.count===2&&f.link?.route===10&&f.link.index===2)this.lose(0)
   this.taps={f,at,count:1,revision:f.revision}
  }
  this.queue(0,key)
  if(!f.input&&!opening&&!f.link)this.taps=null
 }
 queue(i,key,charge=false,replay=false){
  const f=this.f[i]
  if(this.done||this.practiceWait>0||!f.hp||!Object.hasOwn(beats,key))return
  if(this.f.some(x=>x.attack?.variant==='special'&&x.attack.t<x.attack.wind))return
  if(f.attack?.variant==='special'&&!f.attack.resolved)return
  if(f.stun>.115||f.ice>0){this.notice(i,'SAČEKAJ');return}
  if(!i&&!replay&&f.link&&f.buffer.length&&!charge){
   const seq=pathway(f.id,f.link.route,true)
   if(f.buffer.length<2&&seq[f.link.index+f.buffer.length]===key)f.buffer.push(key)
   else this.notice(0,'SAČEKAJ')
   return
  }
  if(!i&&!charge&&f.latch&&!f.blocking&&f.buffer.length===1&&f.buffer[0]===arts[f.id][1].seq[1]&&key===arts[f.id][1].seq[2]){
   f.buffer.push(key);return
  }
  if(f.input||f.attack&&!f.attack.resolved){
   if(!i&&(charge||!this.bufferKey(f,key)))this.notice(i,'SAČEKAJ')
   return
  }
  if(key==='block'){
   if(f.link||f.follow)this.lose(i)
   if(!f.blocking&&f.ep<this.cost(i,key)){this.notice(i,'NEMA ENERGIJE');return}
   f.modTime=0;f.latch=(f.blocking?f.guardKind:f.deck.block)===2?1.55:1.12;f.input=null;return
  }
  if(!f.link&&f.follow?.key!==key&&f.attack?.resolved&&f.attack.duration-f.attack.t>.14){this.notice(i,'OPORAVAK');return}
  const variant=this.variant(i,key,charge),branch=!charge&&f.follow?.key===key
  const link=!charge&&!branch&&f.link?.next===key?f.link:null
  const cost=this.cost(i,key,link,variant)
  if(f.ep+1e-6<cost){this.notice(i,'TREBA '+cost+' EP');return}
  if(f.link&&!link&&!branch)this.lose(i,'POGREŠAN POTEZ')
  if(link||branch)f.link=null
  f.follow=null
  f.input={key,charge:+charge,life:(link||branch)?.46:.23,link,variant,branch};f.modTime=0
 }
 expectsDirection(sign){
  const f=this.f[0],key=sign===f.dir?'in':'out'
  const next=this.pathAfter(f,f.input||(!f.attack?.resolved&&f.attack))
  if(next)return pathway(f.id,next.route,true)[next.index+f.buffer.length]===key
  if(f.link)return f.link.next===key
  if(f.latch&&!f.blocking)return pathway(f.id,1)[1]===key
  const opener=arts[f.id][this.practice]?.seq[0]
  return !!opener&&opener.startsWith(key)
 }
 dash(i,sign){
  const f=this.f[i],key=sign===f.dir?'in':'out'
  if(f.stun>0||f.ice>0||this.done||this.practiceWait>0){
   if(!i&&!this.done&&!this.practiceWait)this.notice(0,'SAČEKAJ OPORAVAK')
   return false
  }
  if(i===0&&this.cards&&key==='in'&&f.modifier==='down'&&f.modTime>0&&!f.attack&&!f.input){
   this.cast(i)
   return 'spell'
  }
  if(!i&&(f.input||f.attack&&!f.attack.resolved)&&this.bufferKey(f,key))return true
  if(f.input){if(!i)this.notice(0,'SAČEKAJ UDARAC');return false}
  // A tap on Block and a swipe may arrive between the same two simulation frames.
  if(!i&&f.latch&&!f.blocking&&!f.attack&&!f.buffer.length&&this.expectsDirection(sign)){
   f.buffer.push(key);return true
  }
  const follow=f.link?.next===key
  if(!follow&&f.dashTime>0){
   if(!i&&!f.attack){
    f.modifier=key;f.modTime=this.practice>=0?1.1:.9;f.noticeTime=0
    return true
   }
   return false
  }
  if(f.attack&&!f.attack.resolved){
   if(f.attack.t>f.attack.wind*.46||f.attack.fin){if(!i)this.notice(0,'SAČEKAJ UDARAC');return false}
   f.attack=null;this.lose(i,'VARKA')
  }
  if(follow){if(f.link.index===3&&f.link.life>=.43)f.ep=Math.min(10,f.ep+1)
   f.attack=null;this.open(i,f.link.route,f.link.index+1)}
  else{
   if(f.attack&&f.attack.t<f.attack.wind+.1){if(!i)this.notice(0,'SAČEKAJ OPORAVAK');return false}
   f.attack=null;if(f.link)this.lose(i,'PREKINUTA SERIJA')
  }
  f.follow=null;f.input=null;f.modifier=key;f.modTime=this.practice>=0?1.1:.9;f.crouch=0;if(!follow&&f.notice!=='VARKA')f.noticeTime=0
  f.dash=sign*9;f.dashTime=.58;f.evade=(sign!==f.dir?.145+(f.id?.04:0):.105)+.004*f.p.stat[4]
  f.blocking=false;f.latch=0
  this.emit('dash',i);return true
 }
 setPractice(route){
  this.practice=route;this.slowMo=0
  this.f=this.f.map(f=>Object.assign(fighter(f.id,f.dir,profile({xp:1e6})),{spell:f.spell,superIndex:f.superIndex}));if(route===10)this.f[0].spark=100
  this.f[0].x=route===10?-2.4:-1.30;this.f[1].x=-this.f[0].x;this.cmd[1]=command()
  this.time=90;this.freeze=0;this.practiceWait=0;this.drillClock=.79
 }
 drill(dt){
  const [you,cpu]=this.f,c=this.cmd[1]
  this.drillClock-=dt
  if(this.practice===10&&you.form<=0&&!you.input&&!you.attack)you.spark=100
  if(this.practice===10&&this.spar&&this.spar!==4&&this.drillClock<=0&&!cpu.attack&&!cpu.stun&&!cpu.ice){
   const move=['','quick','heavy','heavy'][this.spar]
   cpu.deck[move]=0;cpu.modTime=0;cpu.link=cpu.follow=null;cpu.repeats=0
   if(this.spar===1&&this.distance>2.87){c.walk=-1;return}
   c.walk=0;this.queue(1,move);this.drillClock=3.5
  }
  const busy=you.link||you.input?.link||you.attack?.link
  c.guard=this.practice===10?this.spar===4&&!cpu.stun:this.practice===2&&!busy&&!cpu.stun
  c.walk=this.practice!==10&&this.distance>2.64&&!busy?-1:0
  if(this.practice===1&&this.drillClock<=0&&!cpu.attack&&!busy&&!cpu.stun&&this.distance<2.78){
   this.queue(1,'quick');this.drillClock=1.7
  }
 }
 aiStep(dt){
  const [you,cpu]=this.f,a=this.ai,c=this.cmd[1],r=this.random,l=this.level,d=this.distance
  if(l>=3&&cpu.spark>=50&&cpu.stun>.3&&you.combo>=2&&r()<.035)this.power(1,'burst')
  if(l>=1&&you.repeats>=2&&you.lastKey==='quick'&&!cpu.attack&&!cpu.stun&&!cpu.link&&you.attack&&!you.attack.resolved&&a.read!==you.attack&&cpu.ep>=1&&d<2.75){
   a.read=you.attack
   if(r()<[0,.22,.63,.76,.87][l]){c.guard=true;a.hold=.45;a.next=.42;c.walk=0;return}
  }
  if(cpu.ep<1.95&&!cpu.link&&a.hold<=0){c.guard=false;c.walk=d<3?.67:0;a.hold=0;a.next=.15;return}
  a.next-=dt;a.hold-=dt;a.wait-=dt
  if(a.hold<=0)c.guard=false
  if(cpu.attack&&!cpu.attack.resolved||cpu.stun>0){c.walk=0;return}
  if(cpu.follow&&a.branch!==cpu.follow&&cpu.follow.max-cpu.follow.life>.13){
   a.branch=cpu.follow
   if(r()<.11+l*.17&&cpu.ep>=2){a.hold=0;c.guard=false;this.queue(1,cpu.follow.key);return}
  }
  if(cpu.link){
   if(!a.linkPlan||a.linkPlan.link!==cpu.link)a.linkPlan={link:cpu.link,delay:.18+r()*.15,attempt:r()<[.07,.21,.41,.58,.73][l]}
   a.linkPlan.delay-=dt
   if(a.linkPlan.delay<=0&&a.linkPlan.attempt){
    c.guard=false;a.hold=0;a.linkPlan.attempt=false
    if(directions.includes(cpu.link.next))this.dash(1,cpu.link.next==='in'?-1:1)
    else this.queue(1,cpu.link.next)
    a.next=.37;return
   }
   if(a.linkPlan.attempt)return
  }
  if(cpu.attack){c.walk=0;return}
  if(you.attack?.resolved&&!cpu.link&&you.attack.duration-you.attack.t>.2&&a.punish!==you.attack&&d<2.64){
   a.punish=you.attack
   if(r()<[.09,.27,.56,.78,.92][l]){
    a.next=.51;c.guard=false;a.hold=0;this.queue(1,'quick');return
   }
  }
  if(you.attack?.move.style==='shard'&&!you.attack.resolved&&you.attack.t>=you.attack.wind-.08&&a.dodge!==you.attack&&d>2.7){
   a.dodge=you.attack
   if(r()<[.01,.07,.18,.32,.49][l]+(this.habit()==='heavy'?l*.075:0)){
    a.hold=0;c.guard=false;c.walk=0;a.next=.68;this.vertical(1,you.attack.move.height==='high'?1:-1);return
   }
  }
  if(you.attack!==a.seen){
   a.seen=you.attack
   if(you.attack&&!you.attack.resolved&&r()<Math.min(.96,[.06,.16,.27,.43,.59][l]+Math.max(0,you.repeats-1)*[.06,.15,.29,.38,.45][l])){
    a.wait=[.18,.149,.123,.105,.085][l]+r()*.041
    a.plan=you.attack.key==='heavy'?'quick':'block'
   }else a.plan=null
  }
  if(a.plan&&a.wait<=0&&you.attack&&!you.attack.resolved&&d<3.22){
   if(a.plan==='quick'){this.queue(1,'quick');c.guard=false}
   else{c.guard=true;a.hold=.47}
   c.walk=0;a.next=.48;a.plan=null;return
  }
  if(a.hold>0||a.next>0)return
  const br=[1.5,1.15,.86,.7,.57][l];a.next=br*(.67+r()*.72)
  c.walk=0
  const habit=this.habit()
  if(cpu.spark>=100&&l>=2&&d>3.3&&r()<.32){cpu.superIndex=l>2?Math.floor(r()*3):0;if(this.power(1,'special'))return}
  if(habit&&d<3.04&&r()<[0,.1,.24,.38,.52][l]){
   if(habit==='quick'){c.guard=true;a.hold=.65}
   else this.queue(1,habit==='block'?'heavy':'quick')
   return
  }
  if(d>3.05){
   if(!cpu.modTime&&cpu.deck.heavy===0&&cpu.ep>=3&&r()<.68){this.queue(1,'heavy');return}
   if(d<3.5&&r()<.41)this.queue(1,'heavy')
   else{c.walk=-1;a.next=Math.min(.38,(d-2.9)/cpu.h.speed);if(d>4&&r()<.28)this.dash(1,-1)}
  }else if(you.blocking&&r()<[.25,.36,.57,.73,.88][l])this.queue(1,'heavy')
  else{
   const chance=r()
   if(l>=3&&chance<.08&&cpu.ep>=4){this.vertical(1,r()>.6?-1:1);this.queue(1,r()<.5?'quick':'heavy')}
   else if(chance<.11){c.walk=1;a.next=.25}
   else if(chance<.31){c.guard=true;a.hold=.52}
   else if(chance<.58)this.queue(1,'heavy')
   else this.queue(1,'quick')
  }
 }
 act(i,dt){
  const f=this.f[i],c=this.cmd[i],s=f.p.stat
  if(f.jump>0&&f.jump<=dt)f.landing=.24
  // The roll and the floor impact share one simulation clock, even in slow motion.
  if(f.knock>.54&&f.knock-dt<=.54)this.emit('floor',i)
  if(f.knock>0&&f.knock<=dt){f.wake=.33;f.evade=.18}
  if(!c.guard&&f.latch===0)f.guardExhaust=false
  if(this.practice>=0)f.ep=10
  else if(!f.blocking){
   const regen=f.attack?.5:Math.abs(c.walk)>.1||f.dashTime>0?1.5:2
   f.ep=Math.min(10,f.ep+dt*regen*(1+s[8]*.02)*(f.form?1.4:1))
  }
  for(const k of ['brace','impact','dizzy','stun','chainTime','flash','evade','dashTime','latch','burst','lock','noticeTime','air','ice','jump','landing','crouch','modTime','knock','wake','form','slow','decoy'])f[k]=Math.max(0,f[k]-dt)
  if(f.scorch>0){
   f.burnClock-=dt
   if(f.burnClock<=0){
    const points=Math.min(2,f.hp)
    f.scorch--;f.burnClock=.65;f.hp-=points;this.f[1-i].damage+=points
    this.emit('burn',i,points)
   }
  }
  if(f.follow&&((f.follow.life-=dt)<=0||f.follow.variant==='volley'&&!this.f[1-i].air||f.follow.variant==='shatter'&&!this.f[1-i].ice))f.follow=null
  if(f.link&&(f.link.life-=dt)<=0)this.lose(i,'PREKASNO')
  if(f.input&&(f.input.life-=dt)<0){this.lose(i);f.input=null}
  if(f.buffer.length&&!(f.latch&&!f.blocking&&!f.link)&&!f.input&&(!f.attack||f.attack.resolved)){
   const key=f.buffer.shift()
   if(f.link?.next!==key)f.buffer.length=0
   else if(directions.includes(key))this.dash(i,key==='in'?f.dir:-f.dir)
   else {this.queue(i,key,false,true);if(!f.input)f.buffer.length=0}
  }
  f.x+=f.vx*dt;f.vx*=Math.exp(-dt*10)
  if((f.input?.link||f.input?.branch)&&f.attack?.resolved&&f.attack.t>=f.attack.wind+.115)f.attack=null
  const free=this.practiceWait<=0&&!f.attack&&f.stun<=0&&f.ice<=0&&f.dashTime<.43&&f.lock<=0
  if(free&&f.input&&(!c.guard||f.input.link||['throw','ultimate'].includes(f.input.variant))){
   const {key,link,charge,variant,branch,spell,fast}=f.input
   const art=link?.route===10?blitz[f.id]:link?arts[f.id][link.route]:null
   const ultimate=variant==='ultimate',fin=link?.index===2||ultimate
   const cost=this.cost(i,key,link,variant,spell)
   f.input=null;f.latch=0
   if(cost>f.ep+1e-6){this.lose(i,'NEMA ENERGIJE');return}
   f.ep=Math.max(0,f.ep-cost)
   const rank=link&&link.route!==10?tier(f.p.uses[link.route]):0
   const styleCard=!variant&&!link&&this.card(i,key)[2]
   let move=fin?art:link?followThrough[f.id]:f.h[key]
   if(variant==='wave'){
    move={style:'shard',wave:true,name:f.id?'Ledeni talas':'Vatreni talas',height:'low',wind:.26,back:.51,speed:10,reach:11,power:21,step:0,push:1.1,effect:f.id?'ice':'fire'}
   }else if(variant==='spell'){
    move={...spells[spell],name:this.spellName(i,spell),spell,style:'shard',step:0,reach:11,
     height:spell===2?'low':!!f.id!==(spell===1)?'high':'low',
     power:spell===1?9:spell===2?22:f.id?14:16,effect:spell===1?'slow':spell===2?'down':f.id?'ice':'fire'}
   }else if(styleCard==='shard')move={style:'shard',height:f.id?'high':'low',wind:move.wind,step:0,reach:11,power:f.id?14:16,effect:f.id?'slow':'fire',push:.9,back:.45}
   else if(styleCard==='throw')move={style:'throw',wind:.46,step:1.14,reach:2.02,power:20,push:1.73,back:.5}
   else if(styleCard==='upper')move={style:'upper',wind:.49,step:1.27,reach:2.13,power:20,push:.37,back:.49}
   else if(styleCard==='cut'||styleCard==='knee')move={style:styleCard,wind:.23,step:1.39,reach:2.15,power:12,push:.23,back:.32,effect:f.id?'slow':''}
   else if(styleCard)move={...move,style:styleCard,reach:2.25,step:1.15,push:styleCard==='spin'?1.52:.21}
   if(!ultimate&&variant!=='spell'&&variant!=='wave')this.rotate(f,key)
   if(branch){
    const air=variant==='volley',lift=variant==='lift'
    move={style:air?'kick':lift?'upper':'elbow',wind:air?.16:.21,step:air?1.65:1.2,reach:2.24,power:air?15:lift?12:19,push:lift?.32:1.65,back:.43,effect:lift?'air':'down'}
    if(air)f.jump=.55
   }
   else if(ultimate)move={name:names[f.id][2],style:'shard',power:59,wind:.53,back:.8,reach:9.9,step:.35,push:1.75,effect:f.id?'ice':'fire'}
   else if(openers[variant]){
    const [style,power,wind,step]=openers[variant]
    move={style,power,wind,step,back:key==='heavy'?.48:.31,reach:variant==='throw'?1.94:2.08,push:style==='throw'?1.7:.24}
    if(variant==='charge'){
     move.power=20+Math.round(10*charge)
     move.step+=.75*charge;move.push=.6+1.1*charge;move.wind-=.14*charge
    }
   }else if(link?.index>=4){
    const last=link.index===8,style=['cross','upper','knee','cross','spin'][link.index-4]
    move={style,power:last?17:10,wind:last?.29:.172,step:1.28,back:.31,reach:2.26,push:last?1.58:.16}
   }
   move={...move,back:move.back*(1-s[7]*.015)*(rank>=3?.86:1)}
   if(move.style==='shard'){
    move.height??=f.id?'high':'low'
    if(this.practice===10&&i===1&&this.spar>=2)move.height=this.spar===2?'low':'high'
   }
   f.chain=key==='quick'&&f.chainTime>0?(f.chain+1)%3:0
   f.chainTime=key==='quick'?.88:0
   if(!link&&!branch){f.combo=0;f.streak=0}
   f.repeats=key===f.lastKey&&this.time>f.lastTime-2.05?f.repeats+1:1
   f.lastKey=key;f.lastTime=this.time
   const predictable=this.practice<0&&!link&&!branch&&f.repeats>=3
   if(predictable)this.notice(i,'PREDVIDLJIVO')
   const wind=move.wind*(1-s[2]*.01)*(f.form?.92:1)+(predictable?.126:0)+(i===1&&!link&&!branch?(key==='heavy'?[.35,.25,.17,.115,.055]:[.34,.26,.19,.13,.09])[this.level]:0)
   f.attack={key,move,variant,branch,rank,wind,t:0,resolved:false,duration:wind+move.back+(predictable?.27:0),link,fin,charge,fast}
   this.emit('attack',i,key)
  }
  let guard=free&&!f.attack&&(c.guard||f.latch>0)&&!f.guardExhaust
  if(guard&&!f.blocking){
   const cost=this.cost(i,'block')
   if(f.ep+1e-6<cost){guard=false;f.guardExhaust=true;f.latch=0}
   else {f.ep=Math.max(0,f.ep-cost);f.guardKind=f.deck.block;this.rotate(f,'block');if(!i&&(this.cards||this.practice===1))this.open(i,1,1)}
  }else if(guard&&f.guardTime>1.12&&this.practice<0){
   f.ep=Math.max(0,f.ep-dt*1.3)
   if(f.ep===0){guard=false;f.guardExhaust=true;f.latch=0;this.notice(i,'GARD JE PAO')}
  }
  f.wave=!i&&this.cards&&guard&&c.guard?Math.min(1,f.wave+dt/1.2):0
  f.guardBlend=clamp(f.guardBlend+dt*(guard?13:-9))
  f.guardTime=guard?f.guardTime+dt:0;f.blocking=guard
  let walk=0
  if(f.attack){
   const a=f.attack,m=a.move,prev=a.t;a.t+=dt
   if(m.style==='storm'&&!a.resolved){a.delay=Math.max(0,a.delay-dt);a.t=a.wind}
   const travel=t=>{const p=clamp((t/a.wind-.12)/.88);return p*p*(3-2*p)}
   const step=(travel(a.t)-travel(prev))*m.step
   f.x+=f.dir*Math.min(step,Math.max(0,this.distance-1.92))
   if(m.style==='shard'&&!a.resolved&&a.t>=a.wind){
    if(a.shot==null){a.shot=f.x+f.dir*1.05;this.emit('release',i)}
    a.shot+=f.dir*dt*(m.speed||11)
    a.t=a.wind
   }
   if(a.t>a.duration)f.attack=null
  }else if(f.stun<=0){
   if(f.dashTime>=.43)walk=f.dash
   else if(!guard&&this.practiceWait<=0)walk=c.walk*f.h.speed*(f.slow?.54:1)*(f.crouch?.35:1)
   if(walk*f.dir>0&&this.distance<=1.95)walk=0
   f.x+=walk*dt
  }
  f.walk=walk;f.run+=(walk/f.h.speed-f.run)*Math.min(1,dt*14)
  f.stepPhase+=dt*walk*f.dir*5.2
 }
 land(i,key,reason){
  const f=this.f[i],g=this.f[1-i],counter=key==='block'
  const a=counter?null:f.attack,m=a?.move,style=m?.style
  const special=!!a?.fin
  if(counter){f.brace=.265;f.guardBlend=1;f.parries++;f.latch=0;f.repeats=0}
  else {a.contactDistance=this.distance;a.resolved=true;a.t=Math.max(a.t,a.wind)}
  f.combo=a?.link||a?.branch?f.combo+1:1
  f.maxCombo=Math.max(f.combo,f.maxCombo)
  const wall=style==='ram'&&4.9-g.x*f.dir<1.6
  if(special){f.burst=.38;f.specials++;f.streak=3;f.link=null}
  const perfect=counter&&f.guardTime<=.128+.02*f.p.talent[1]
  const ultimate=['special','ultimate'].includes(a?.variant),route=a?.link?.route,evo=a?.rank>=5?f.p.evo[route]:-1
  if(counter&&f.guardKind===3){
   if(f.id)f.ep=Math.min(10,f.ep+2)
   else f.spark=Math.min(100,f.spark+12)
  }
  if(perfect){if(this.cards)this.slowMo=.32;f.perfect++;if(f.id)f.ep=Math.min(10,f.ep+1)}
  if(f.combo===3&&!f.id)f.ep=Math.min(10,f.ep+.5)
  if(special&&!ultimate&&route!==10)f.used[route]++
  const boost=f.p.stance&&f.lv>=40
  let dmg=counter?(perfect?12:8)+(f.guardKind===1?4:0):m.power+(wall?6:0)
  dmg*=1+f.p.stat[special?6:1]*(special?.015:.012)
  if(f.combo>1)dmg*=1+.04*f.p.talent[0]
  if(a?.rank>=2)dmg*=1.05
  if(boost)dmg*=special?1.23:.93
  if(f.form)dmg*=1.22
  if(f.id?g.ice>0:f.hp<f.h.hp*.3)dmg*=1.08
  if(f.p.stat[9]&&this.random()<f.p.stat[9]*.01)dmg*=1.25
  if(evo===2&&special)dmg*=reason==='break'?1.6:1.13
  if(f.combo>3)dmg*=Math.max(.44,1-(f.combo-3)*.115)
  const points=Math.min(g.hp,Math.max(1,Math.round(dmg*(1-.01*g.p.stat[3]))))
  for(const x of [f,g])if(!x.form&&!(ultimate&&x===f))x.spark=Math.min(100,x.spark+(x===f?points*.99+(perfect?12:0)+(special?6:0)+(wall&&!x.id?8:0):points*.86)*(1+.05*x.p.talent[4]))
  g.region=impactRegion(m,key)
  g.guardBlend=g.brace=0
  g.reaction=reason==='break'?'broken':g.region==='head'?'head':'chest';g.impact=g.impactMax=key==='heavy'?.39:.29
  g.jump=g.crouch=g.modTime=0
  if(a?.variant==='shatter')g.ice=0
  g.wave=g.charge=0;g.revision++;g.hp-=points;g.flash=.11;f.hits++;f.damage+=points
  this.lose(1-i);g.attack=null;g.blocking=false;g.latch=0;g.dashTime=0;g.input=null
  g.stun=special?.5:reason==='break'?.62:counter?.54:reason==='interrupt'?.34:key==='heavy'?.39:.28
  g.vx=f.dir*(counter?4.7:m.push*10)
  const effect=m?.effect
  if(style==='upper'||effect==='air'||special&&evo===1){
   g.airMax=g.air=evo===1?.91:.67;g.stun=g.air+.04
  }
  if(effect==='down'||style==='throw'||a?.link?.index===8){g.knock=.82;g.stun=.83;g.air=0;if(style==='throw')g.air=g.airMax=.62}
  if(effect==='slow')g.slow=3
  if(effect==='decoy')f.decoy=2
  if(effect==='retreat'||style==='knee'&&f.id&&special)f.vx=-f.dir*11.6
  if(effect==='ice'||f.id&&special&&(route===0||route===1||evo===0)){g.ice=(style==='shard'?.97:.77)+.12*f.p.talent[3];g.stun=Math.max(g.stun,g.ice)}
  if(effect==='fire'||!f.id&&special&&(route===2||evo===0)){g.scorch=3+f.p.talent[3];g.burnClock=.65}
  const stagger=g.hp>0&&((a?.link?.index===2&&f.combo>=(route===1||route===2?2:3))||a?.branch&&f.combo===3)
  g.dizzy=stagger?.94:0
  if(stagger){g.stun=Math.max(g.stun,g.dizzy);g.reaction='broken'}
  if(wall)g.vx=-f.dir*5
  if(a?.branch){
   f.link=null;this.notice(i,({lift:'LANSIRANJE',volley:'VAZDUŠNI UDAR',shatter:'LOM LEDA'})[a.variant])
  }else if(counter)this.open(i,1,1)
  else{
   const next=this.pathAfter(f,a)
   if(next)this.open(i,next.route,next.index)
   else if(a.link?.index===8){f.link=null;f.streak=0;this.notice(i,'KRAJ SERIJE')}
   else if(reason==='break'&&!a.variant&&!a.link)this.open(i,2,1)
   else if(!special)this.lose(i)
  }
  if(f.combo>=3&&a?.rank>=4&&a.link.index===2&&f.link){f.link.next='quick';f.link.index=4;f.ep=Math.min(10,f.ep+1)}
  if(g.hp>0&&!ultimate){
   if(g.air>.45&&this.distance<3.5&&!g.knock&&g.airMax===g.air)this.offer(f,'quick','volley','U VAZDUHU',g.air-.19)
   else if(g.ice>.4&&this.distance<3.15&&!ultimate)this.offer(f,'heavy','shatter','LOM LEDA',g.ice-.17)
   else if(perfect||(!a?.link&&!a?.branch&&(style==='sweep'||style==='knee'||style==='cut'||reason==='interrupt')))this.offer(f,'heavy','lift','LANSIRAJ',i?.49:.72)
  }
  this.freeze=a?.variant==='special'?.27:special?.196:key==='heavy'?.096:counter?.106:.061
  // Keep regular quick chains snappy. Only committed physical impacts get a short accent.
  if(this.cards&&!special&&key==='heavy'&&style!=='shard'&&g.hp>0)
   this.slowMo=Math.max(this.slowMo,reason==='break'||a.variant==='charge'?.15:.085)
  this.emit('hit',i,{points,key,region:g.region,height:m?.height,reason,stagger,kind:m?.kind,perfect,special,style,wall,variant:a?.variant,name:m?.name,combo:f.combo})
  if(this.practice>=0&&((special&&this.practice<10)||this.practice===11&&a?.link?.index===8||!f.hp||!g.hp))this.practiceWait=2.1
 }
 strike(i){
  const f=this.f[i],g=this.f[1-i],a=f.attack,r=g.attack
  if(!a||a.resolved||a.t+1e-6<a.wind)return
  if(a.delay>0)return
  const shot=a.move.style==='shard'
  if(shot&&(a.shot==null||(g.x-a.shot)*f.dir>.58))return
  const evade=a.move.style==='storm'&&Math.abs(g.x-a.target)>1.08||shot&&(a.move.height==='high'?g.crouch>.08&&g.crouch<.54:g.jump>.16&&g.jump<.54)||a.variant==='volley'&&!g.air||a.variant==='shatter'&&!g.ice||g.decoy>0||g.wake>0||g.evade>0&&(g.dash*g.dir<0||a.move.style==='shard')||g.jump>.1&&['sweep','cut'].includes(a.move.style)||g.crouch>.08&&a.key==='quick'&&!a.move.style
  if(evade){g.ep=Math.min(10,g.ep+g.p.talent[2]*.5);g.decoy=0;this.notice(1-i,'IZMAK')}
  if(this.distance>a.move.reach||evade){a.duration+=.21;this.miss(i,a);this.emit('miss',i,a.key);return}
  if(shot&&g.blocking&&a.key==='quick'){
   g.brace=.265;this.miss(i,a);this.emit('clash',i,{guard:true});this.freeze=.06;return
  }
  if(a.variant==='special'){this.land(i,a.key,'hit');return}
  if(shot&&r?.move.style==='shard'&&r.shot!=null&&!r.resolved&&a.variant!=='ultimate'&&r.variant!=='special'){
   this.miss(i,a);this.miss(1-i,r);this.emit('clash',i);this.freeze=.075;return
  }
  const defense=g.blocking?'block':r&&!r.resolved&&this.distance<=Math.min(2.4,r.move.reach+.16)&&r.variant!=='special'?r.key:null
  if(!defense){this.land(i,a.key,'hit');return}
  if(defense===a.key){
   // Equally committed attacks clash without trading life. A late mirror loses on timing.
   if(r.wind-r.t>.11){this.land(i,a.key,'hit');return}
   for(const side of this.f){side.brace=.19;side.attack=null;side.vx=-side.dir*4;side.lock=.215;side.input=null}
   this.lose(0);this.lose(1);this.emit('clash',i);this.freeze=.075;return
  }
  const win=beats[a.key]===defense?i:1-i
  const key=win===i?a.key:defense
  this.land(win,key,({block:'counter',quick:'interrupt',heavy:'break'})[key])
 }
 tick(dt){
  if(this.done)return
  if(this.freeze>0){this.freeze-=dt;return}
  if(this.slowMo>0){this.slowMo=Math.max(0,this.slowMo-dt);dt*=.36}
  const cast=this.f.find(f=>f.attack?.variant==='special'&&f.attack.t<f.attack.wind)
  if(cast){
   cast.attack.t=Math.min(cast.attack.wind,cast.attack.t+dt)
   const a=cast.attack
   if(a.move.kind===1){
    const p=clamp((a.t/a.wind-.42)/.58)
    cast.x=a.origin+(a.target-cast.dir*1.93-a.origin)*p*p*(3-2*p)
   }
   if(a.t===a.wind){
    if(a.move.kind===0)a.shot=cast.x+cast.dir*1.05
    if(a.move.kind===2)a.delay=.46
    this.emit('release',this.f.indexOf(cast),a.move.kind)
    if(a.move.kind===1)this.strike(this.f.indexOf(cast))
   }
   return
  }
  if(this.practice>=0){
   if(this.practiceWait>0){
    this.practiceWait-=dt
    if(this.practiceWait<=0){this.setPractice(this.practice);return}
    this.cmd[1].guard=false
    for(const f of this.f){f.input=null;f.latch=0}
    for(let i=0;i<2;i++){this.act(i,dt);this.f[i].x=clamp(this.f[i].x,-4.9,4.9)}
    return
   }
   this.drill(dt)
  }else{this.time=Math.max(0,this.time-dt);this.aiStep(dt)}
  this.act(0,dt);this.act(1,dt)
  const [a,b]=this.f
  a.x=clamp(a.x,-4.9,3.22);b.x=clamp(b.x,-3.22,4.9)
  const rest=this.cards&&this.f.every(f=>!f.attack&&!f.link&&!f.stun&&!f.walk&&!f.dashTime)
  const gap=Math.max(1.91,rest?Math.min(2.83,this.distance+dt*2.55):0)
  if(this.distance<gap){const mid=clamp((b.x+a.x)*.5,-4.9+gap/2,4.9-gap/2);a.x=mid-gap/2;b.x=mid+gap/2}
  const left=a.attack,right=b.attack
  if(left?.shot!=null&&right?.shot!=null&&!left.resolved&&!right.resolved&&left.shot>=right.shot&&!left.fin&&!right.fin){
   this.miss(0,left);this.miss(1,right);this.freeze=.075;this.emit('clash',0)
  }
  if(a.hp*b.hp>0)this.strike(0)
  if(a.hp*b.hp>0)this.strike(1)
  if(this.practice>=0){if(a.hp*b.hp===0&&!this.practiceWait)this.practiceWait=1.2;return}
  if(!this.time||!a.hp||!b.hp){
   this.done=true;const diff=a.hp/a.h.hp-b.hp/b.h.hp
   this.winner=Math.abs(diff)<.0001?-1:diff>0?0:1
   for(const f of this.f){f.attack=null;f.walk=0;f.blocking=false;f.run=0}
   this.emit('end',this.winner)
  }
 }
}
