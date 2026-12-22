import assert from 'node:assert/strict'
import {Duel} from '../dist/game/rules.js'
import {physicalKey,FightKeys,Swipes} from '../dist/game/gestures.js'
import {Warrior} from '../dist/game/armor.js'
import * as T from 'three'

const nav=['Insert','End','ArrowDown','PageDown','ArrowLeft','Clear','ArrowRight','Home','ArrowUp','PageUp']
for(let n=0;n<10;n++){
 const code='Numpad'+n
 for(const event of [{code,key:nav[n]},{location:3,key:nav[n]},{code:'Unidentified',keyCode:96+n},{location:3,key:String(n)}]){
  assert.equal(physicalKey(event),code)
 }
}
assert.equal(physicalKey({code:'ArrowLeft',key:'ArrowLeft'}),'ArrowLeft')
function trial(id,distance=4.8){
 const hits=[],d=new Duel(id,1,(kind,i,e)=>{if(kind==='hit')hits.push(e)})
 d.aiStep=()=>{}
 const [f,g]=d.f
 f.x=-distance/2;g.x=distance/2
 const step=t=>{for(let j=0;j<Math.round(120*t);j++)d.tick(1/120)}
 const keys=new FightKeys({
  revision:()=>f.revision,press(){},guard:v=>d.guard(v),queue:(k,c)=>d.press(k,c),
  charge:v=>f.charge=v,spell:n=>d.cast(0,n),special:n=>{f.superIndex=n;d.power(0,'special')},
  power:k=>d.power(0,k)
 })
 const tap=n=>{keys.down('Numpad'+n,0);keys.up('Numpad'+n,75)}
 return {d,f,g,hits,step,tap,keys}
}
for(const id of [0,1]){
 for(let n=0;n<10;n++){
  const {d,f,g,hits,step,tap}=trial(id)
  if(n===0||n>=7)f.spark=100
  tap(n);step(.02)
  if(n===1||n===2){assert.equal(f.attack.key,n===1?'quick':'heavy');continue}
  if(n===3){assert.ok(f.blocking);continue}
  if(n>=4&&n<=6){
   assert.equal(f.attack.move.spell,n-4)
   assert.ok(Math.abs(10-f.ep-[3,2,4][n-4])<.02)
   step(1.15);assert.equal(f.hits,1)
   assert.ok(n===4?id?g.ice:g.scorch:n===5?g.slow:g.knock)
   assert.equal(f.deck.heavy+f.deck.quick,0)
  }else{
   const kind=n?n-7:0
   assert.equal(f.attack.move.kind,kind)
   const scene=new T.Scene(),model=new Warrior(scene,id)
   for(let j=0;j<190;j++){
    model.pose(f,j/60,0,false);scene.updateMatrixWorld()
    scene.traverse(obj=>assert.ok(obj.matrixWorld.elements.every(Number.isFinite)))
    step(1/60)
   }
   assert.equal(f.attack,null)
   assert.equal(hits.length,1)
   assert.equal(hits[0].points,[42,39,50][kind])
   assert.equal(f.spark,0)
  }
 }
 for(const gap of [0,80,170,240,305]){
  const {d,f,g,hits,step}=trial(id,2.1)
  for(let j=0;j<3;j++){d.press('quick',0,j*gap);step(gap/1000)}
  step(1.13-3*gap/1000)
  assert.equal(f.hits,3);assert.ok(hits[2].stagger);assert.ok(g.dizzy>0)
  assert.equal(f.used.length,10);assert.ok(f.spark>=f.damage*.98)
  step(2);assert.equal(g.dizzy,0)
 }
 for(let slot=0;slot<4;slot++){
  const {d,f,g,step}=trial(id,2.1)
  f.deck.quick=slot;d.dash(0,1)
  for(let j=0;j<3;j++){d.press('quick',0,110*j);step(.11)}
  step(1.06);assert.equal(f.hits,3);assert.ok(g.dizzy)
 }
 const miss=trial(id,9)
 for(let i=0;i<3;i++)miss.d.press('quick',0,i*115)
 miss.step(1.4);assert.equal(miss.g.dizzy,0);assert.equal(miss.f.damage,0)
 for(const mode of ['tap','hold','cancel','dry','touch']){
  const {d,f,g,keys,step}=trial(id)
  const touch=new Swipes({press(){},hold:(on,cancel)=>{d.guard(on,cancel);if(on)d.press('block')}})
  if(mode==='dry')f.ep=2
  if(mode==='touch'){touch.down(1,100,100,0,'block');touch.check(170)}
  else keys.down('Numpad3',0)
  step(mode==='tap'?.2:1.28)
  assert.ok(f.blocking&&!f.attack)
  if(mode==='touch')touch.up(1,100,100,1500)
  else if(mode==='cancel')d.guard(false,true)
  else keys.up('Numpad3',1350)
  if(mode!=='hold'&&mode!=='touch'){assert.ok(!f.input);continue}
  step(.03);assert.equal(f.attack.variant,'wave');assert.equal(f.deck.heavy,0)
  step(.75);assert.equal(f.hits,1);assert.ok(id?g.ice:g.scorch)
 }
 const duck=trial(id)
 duck.f.spark=100;duck.tap(9);duck.step(1.45);duck.d.dash(1,1);duck.step(.6)
 assert.equal(duck.g.hp,duck.g.h.hp)
}
console.log('Numpad 0–9, Num Lock fallback, all spells and specials, storm dodge, rapid taps, stagger and guard waves passed for both fighters.')
