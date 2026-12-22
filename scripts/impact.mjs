import assert from 'node:assert/strict'
import * as T from '../dist/three.js'
import {Duel} from '../dist/game/rules.js'
import {Warrior} from '../dist/game/armor.js'
import {Arena} from '../dist/game/arena.js'

const scene=new T.Scene()
const models=[0,1].map(id=>new Warrior(scene,id))
function trial(id,distance=2.6){
 const events=[]
 const arena=Object.assign(Object.create(Arena.prototype),{models})
 const d=new Duel(id,2,(type,i,arg)=>{
  events.push({type,i,arg})
  arena.event(type,i,arg)
 })
 arena.start(d)
 d.aiStep=()=>{}
 d.f[0].x=-distance/2;d.f[1].x=distance/2
 return {d,events,arena}
}
const step=(d,n)=>{for(let i=0;i<n;i++)d.tick(1/120)}
const untilHit=d=>{
 for(let i=0;i<180&&!d.freeze;i++)step(d,1)
 assert.ok(d.freeze>0)
}
function pose(d){
 for(const f of d.f)models[f.id].pose(f,90-d.time,0,false,d.distance)
 scene.updateMatrixWorld()
 scene.traverse(o=>assert(o.matrixWorld.elements.every(Number.isFinite)))
}
for(const id of [0,1]){
 for(const [key,n,region] of [
  ['quick',0,'head'],['quick',1,'head'],['quick',2,'leg'],['quick',3,id?'leg':'body'],
  ['heavy',0,id?'head':'leg'],['heavy',1,'body'],['heavy',2,id?'head':'body'],['heavy',3,'head']
 ]){
  const {d,events,arena}=trial(id)
  const [f,g]=d.f
  f.deck[key]=n
  d.queue(0,key);untilHit(d);pose(d)
  assert.equal(g.region,region)
  assert.equal(events.find(e=>e.type==='hit').arg.region,region)
  const y=arena.inks.at(-1).y
  assert.ok(region==='leg'?y<1:region==='head'?y>1.55:y>1&&y<1.5)
  assert.equal(d.slowMo>0,key==='heavy'&&n!==0)
  if(key==='quick'&&!n){
   const [lead,rear]=models[id].limbs
   assert(lead.boot.position.y>1.5&&rear.boot.position.y<.15)
   assert(rear.boot.rotation.y>.7)
  }
  if(g.knock){
   d.cmd[1].guard=true
   let rolled=false
   for(let t=0;t<155;t++){
    step(d,1);pose(d)
    if(models[g.id].body.rotation.x<-.33)rolled=true
   }
   assert(rolled&&g.blocking&&!g.knock)
   assert.equal(events.filter(e=>e.type==='floor').length,1)
  }
 }
 const {d,arena}=trial(id)
 d.queue(0,'quick');d.cmd[1].guard=true;untilHit(d)
 assert(d.f[1].brace>0&&d.f[1].hp===d.f[1].h.hp)
 assert(Math.abs(arena.inks.at(-1).x-(d.f[1].x-.49))<.01)
 step(d,100);assert.equal(d.f[1].brace,0)
 const far=trial(id,8)
 far.d.queue(0,'heavy',1);step(far.d,140)
 assert.equal(far.d.slowMo,0)
 assert.equal(far.arena.inks.length,0)
 const charge=trial(id)
 charge.d.queue(0,'heavy',1);untilHit(charge.d)
 assert.equal(charge.d.slowMo,.15)
 assert.equal(charge.d.f[0].damage,30)
}
console.log('Both heroes: contact zones, guard recoil, planted kick, fall/roll/wake, charge and miss timing passed.')
// Exercise the real Three.js camera without a display or a GPU.
for(const [w,h] of [[844,390],[390,844],[1365,936]]){
 const {arena,d}=trial(0)
 Object.assign(arena,{w,h,tall:w<=h,scene,cam:new T.PerspectiveCamera(37,w/h,.1,80),
  sky:{style:{}},platform(){},renderer:{render(){scene.updateMatrixWorld()}},effects(){}})
 d.f[1].knock=.82;d.f[1].stun=.83
 for(let n=0;n<65;n++){
  d.f[1].knock=Math.max(0,.82-n/60)
  d.f[1].x=1.3+3.6*Math.min(1,n/9)
  arena.draw(1/60,n/60)
  for(const model of models){
   const head=model.head.getWorldPosition(new T.Vector3())
   const [x,y]=arena.point(head.x,head.y,head.z)
   assert.ok(x>.025*w&&x<.975*w&&y>0&&y<h,`head off screen at ${w}x${h} frame ${n}`)
  }
 }
}
console.log('Camera framing through knockback passed at 844x390, 390x844 and 1365x936.')
