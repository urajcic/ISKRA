import assert from 'node:assert/strict'
import {Swipes} from '../dist/game/gestures.js'
import {Duel,beats,arts} from '../dist/game/rules.js'
import {Warrior} from '../dist/game/armor.js'
import * as T from 'three'
const simulate=(d,s)=>{for(let i=0;i<Math.round(120*s);i++)d.tick(1/120)}
const trial=(id,level)=>{
 const d=new Duel(id,level)
 d.aiStep=()=>{};d.f[0].x=-.88;d.f[1].x=.88;return d
}
let tests=0
for(const id of [0,1])for(const l of [0,1,2,3,4])for(const i of [0,1]){
 for(const [action,rival] of Object.entries(beats)){
  const d=trial(id,l)
  if(action==='block')d.cmd[i].guard=true
  if(rival==='block')d.cmd[1-i].guard=true
  d.queue(i,action);d.queue(1-i,rival)
  simulate(d,1.52)
  assert.equal(d.f[i].hp,d.f[i].h.hp)
  assert.ok(d.f[1-i].hp<d.f[1-i].h.hp,[id,l,i,action,rival].join(' '))
  tests++
 }
 const d=trial(id,l)
 d.queue(1-i,'heavy');simulate(d,d.f[1-i].h.heavy.wind-.05);d.queue(i,'quick');simulate(d,1.45)
 assert.equal(d.f[i].hp,d.f[i].h.hp)
 assert.ok(d.f[1-i].hp<d.f[1-i].h.hp);tests++
}
const scene=new T.Scene(),models=[new Warrior(scene,0),new Warrior(scene,1)]
for(let id=0;id<=1;id++){
 for(let route=0;route<3;route++){
  const d=new Duel(id,1)
  d.setPractice(route)
  const f=d.f[0],g=d.f[1]
  const step=t=>{
   for(let j=0;j<t*120;j++){
    d.tick(1/120)
    if(j%3===0){
     for(const k of d.f)models[k.id].pose(k,j/120,0,false)
     scene.updateMatrixWorld();scene.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)))
    }
   }
  }
  if(route===1){step(1.03);d.queue(0,'block');step(.36)}
  else{d.queue(0,arts[id][route].seq[0]);step(route===2?.85:.41)}
  for(let j=1;j<=2;j++){
   const k=arts[id][route].seq[j]
   assert.equal(f.link?.next,k)
   if(['in','out'].includes(k))d.dash(0,k==='in'?1:-1)
   else d.queue(0,k)
   step(j===1?.48:route===1&&id?.7:.4)
  }
  assert.equal(f.specials,1)
  if(!route)assert.ok(id?g.ice>0:g.air>0)
  if(route===2&&!id){const before=g.hp;step(2);assert.equal(before-g.hp,6)}
  step(2.55);assert.equal(d.f[1].hp,g.h.hp)
 }
 const d=trial(id,1)
 d.queue(0,'quick');simulate(d,.1);d.queue(0,id?'heavy':'quick');simulate(d,.65)
 assert.equal(d.f[0].hits,2,'early correct input continues the chain')
 simulate(d,.68);d.queue(0,'quick');simulate(d,.41)
 assert.ok(d.f[0].link)
 const left=d.f[0].link.life+Math.max(0,d.freeze)
 simulate(d,left-.04);assert.ok(d.f[0].link)
 simulate(d,.09);assert.equal(d.f[0].link,null)
 simulate(d,90);assert.equal(d.winner,0)
 const tie=trial(id,2);simulate(tie,91);assert.equal(tie.winner,-1)
}
for(const action of [null,'heavy','quick','block','pad','pause'])for(const sign of [-1,1]){
 const taps=[],dashes=[];let axis=0,held=false
 const s=new Swipes({tap:k=>taps.push(k),hold:v=>held=v,dash:d=>dashes.push(d),walk:x=>axis=x,press:()=>{}})
 s.down(10,170,240,0,action)
 s.check(68);s.move(10,170+90*sign,249,112)
 assert.equal(axis,sign);assert.equal(held,false)
 s.down(12,603,302,143,'quick');s.up(12,603,302,165)
 assert.equal(axis,sign)
 s.up(10,170+90*sign,249,299)
 assert.deepEqual(taps,['quick']);assert.deepEqual(dashes,[sign]);assert.equal(axis,0)
 s.down(2,90,4,350,action);s.up(2,90,4,352,true)
 assert.equal(taps.length,1)
 s.down(5,210,80,1100,action);s.move(5,210+90*sign,80,1600);assert.equal(axis,sign)
 s.clear();assert.equal(axis,0);assert.equal(dashes.length,1)
}
let rng=88991
const rand=()=>{rng=48271*rng%2147483647;return rng/2147483647}
const outcomes=[0,0,0]
for(let n=0;n<120;n++){
 const d=new Duel(n%2,n%5,()=>{},rand)
 for(let i=0;!d.done&&i<14800;i++){
  if(i%42===0)d.queue(0,['quick','heavy','block'][Math.floor(rand()*3)])
  d.tick(1/120)
  assert.ok(d.distance>1.67)
  for(const f of d.f)assert.ok(f.hp>=0&&f.hp<=f.h.hp)
  if(n<3&&i%4===0){
   for(const f of d.f)models[f.id].pose(f,i/120,0,false)
   scene.updateMatrixWorld();scene.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)))
  }
 }
 assert.ok(d.done);outcomes[d.winner+1]++
}
console.log(tests+' priority checks, six combo drills, 12 two-pointer swipe cases, normalised score, ties, pose integrity and 120 matches passed.',{draws:outcomes[0],player:outcomes[1],cpu:outcomes[2]})
