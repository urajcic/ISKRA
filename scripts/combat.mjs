import assert from 'node:assert/strict'
import {Duel} from '../dist/game/rules.js'
import {Warrior} from '../dist/game/armor.js'
import * as T from 'three'

const step=(d,t)=>{for(let i=0;i<Math.round(t*120);i++)d.tick(1/120)}
function trial(id,distance=2.6){
 const d=new Duel(id,2)
 d.aiStep=()=>{}
 d.f[0].x=-distance/2;d.f[1].x=distance/2
 return d
}
for(const id of [0,1]){
 const deck=trial(id),f=deck.f[0],names=new Set()
 for(const key of ['quick','heavy','block']){
  for(let k=0;k<4;k++){
   const [name,,,cost]=deck.card(0,key),next=deck.card(0,key,1)
   assert.equal(cost,deck.cost(0,key));names.add(name)
   deck.rotate(f,key)
   assert.deepEqual(next,deck.card(0,key))
  }
  assert.equal(f.deck[key],0)
 }
 assert.equal(names.size,12)
 assert.equal(deck.habit(),'')
 for(let i=0;i<6;i++)deck.rotate(f,'quick')
 assert.equal(deck.habit(),'quick')
 for(let i=0;i<6;i++)deck.rotate(f,'block')
 assert.equal(deck.habit(),'block');assert.equal(deck.history.length,8)
 const chain=trial(id),[me,other]=chain.f
 me.deck.quick=2
 chain.queue(0,'quick');step(chain,.36)
 assert.equal(me.follow?.variant,'lift')
 chain.queue(0,'heavy');step(chain,.36)
 assert.equal(me.follow?.variant,'volley')
 assert.ok(other.air>0)
 chain.queue(0,'quick');step(chain,.38)
 assert.equal(me.combo,3);assert.ok(other.knock>0);assert.equal(me.follow,null)
 const stop=trial(id),[defender,attacker]=stop.f
 defender.stun=.45;defender.spark=49;attacker.combo=3
 assert.equal(stop.power(0,'burst'),false)
 defender.spark=75;assert.ok(stop.power(0,'burst'))
 assert.equal(defender.spark,25);assert.equal(attacker.combo,0)
 const parry=trial(id,2.02)
 parry.queue(1,'quick');step(parry,.33);parry.queue(0,'block');step(parry,.21)
 assert.equal(parry.f[0].perfect,1);assert.ok(parry.slowMo>0)
 assert.equal(parry.f[0].follow?.variant,'lift')
 for(const correct of [true,false]){
  const dodge=trial(id,4.8)
  dodge.queue(0,'heavy');step(dodge,.58)
  const sign=id?1:-1
  dodge.vertical(1,correct?sign:-sign);step(dodge,.55)
  assert.equal(dodge.f[0].damage===0,correct)
 }
 for(const mode of [1,2,3]){
  const d=trial(id);d.setPractice(10);d.spar=mode
  step(d,1.92);assert.ok(d.f[1].hits)
 }
 const d=trial(id,4.8),scene=new T.Scene(),model=new Warrior(scene,id)
 d.f[0].spark=100;d.power(0,'special')
 let elapsed=0
 while(d.f[0].attack&&elapsed<4){
  d.tick(1/120);elapsed+=1/120
  model.pose(d.f[0],elapsed,0,false);scene.updateMatrixWorld()
  scene.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)))
 }
 assert.ok(elapsed>=2&&elapsed<=3,elapsed)
 assert.equal(d.f[0].damage,42)
}
const ice=trial(1)
for(const key of ['quick','heavy','quick']){
 ice.queue(0,key);step(ice,.43)
}
assert.equal(ice.f[0].follow?.variant,'shatter')
ice.queue(0,'heavy');step(ice,.48)
assert.equal(ice.f[1].ice,0);assert.ok(ice.f[1].knock)
console.log('24 card faces, preview and cost, rolling AI history, sweep-launch-volley, shatter, 50% burst, slow parry, both dodge heights, three sparring modes, cinematic duration and poses passed.')
