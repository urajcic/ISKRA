import assert from 'node:assert/strict'
import {Duel,arts} from '../dist/game/rules.js'
import {Swipes,strength,FightKeys} from '../dist/game/gestures.js'
import {profile} from '../dist/game/progress.js'
const step=(d,t)=>{for(let i=0;i<Math.round(t*120);i++)d.tick(1/120)}
function setup(id,advanced=false){
 const log=[]
 const d=new Duel(id,1,(type,i)=>{if(!i)log.push(type)},Math.random,profile({xp:advanced?1e6:0}))
 d.aiStep=()=>{}
 const [f,g]=d.f
 f.x=-4.9;g.x=4.9
 const s=new Swipes({
  walk:v=>d.cmd[0].walk=v,press(){},revision:()=>f.revision,
  tap:(key,ms)=>d.queue(0,key,key==='heavy'?strength(ms):0),
  charge:v=>f.charge=v,hold:v=>d.cmd[0].guard=v,
  dash:sign=>d.dash(0,sign),vertical:sign=>d.vertical(0,sign)
 })
 const swipe=(dir,origin=null)=>{
  const [x,y]={in:[80,2],out:[-80,2],up:[1,-80],down:[1,80]}[dir]
  s.down(1,150,180,0,origin);s.move(1,150+x,180+y,80);s.up(1,150+x,180+y,100)
 }
 return {d,f,g,log,s,swipe}
}
for(const id of [0,1]){
 for(const origin of [null,'heavy','quick','block','pad','pause','special'])for(const dir of ['up','down','in','out']){
  const {d,f,log,swipe}=setup(id)
  swipe(dir,origin);step(d,.05)
  assert.equal(f.modifier,dir);assert.equal(f.ep,10)
  assert.deepEqual(log,['dash']);assert.ok(!f.attack&&!f.input)
 }
 for(let slot=0;slot<4;slot++){
  const {d,f,g,log,swipe}=setup(id)
  f.deck.heavy=slot
  swipe('down','heavy');step(d,.15);swipe('in','block')
  step(d,.01);assert.equal(f.attack.variant,'spell');assert.equal(f.ep,7)
  step(d,.55);assert.ok(f.attack.shot!=null);assert.equal(f.hits,0)
  step(d,.61);assert.equal(f.hits,1);assert.ok(id?g.ice:g.scorch)
  assert.equal(f.deck.heavy,slot);assert.equal(f.x,-4.9)
  assert.equal(log.filter(x=>x==='release').length,1)
 }
 const dry=setup(id);dry.f.ep=2;dry.swipe('down');dry.swipe('in');step(dry.d,.25)
 assert.ok(!dry.f.attack&&!dry.f.dashTime&&dry.f.notice.includes('3 EP'))
 const late=setup(id);late.swipe('down');step(late.d,1);late.swipe('in');step(late.d,.12)
 assert.ok(late.f.dashTime&&!late.f.attack)
 for(const [index,art] of arts[id].entries()){
  const {d,f,g,log,swipe}=setup(id,true)
  f.deck.heavy=1
  for(const key of art.seq){
   if(key==='in'||key==='out')swipe(key)
   else if(key.endsWith('Q')||key.endsWith('H')){
    swipe(key.slice(0,-1),'heavy');step(d,.07);d.queue(0,key.endsWith('Q')?'quick':'heavy')
   }else d.queue(0,key)
   step(d,.05)
  }
  step(d,2.5)
  assert.equal(log.filter(t=>t==='attack').length,art.seq.filter(k=>!['block','out','in'].includes(k)).length,art.name)
  const shot=art.style==='shard'
  assert.equal(f.hits,+shot,art.name);assert.equal(f.maxCombo,+shot)
  assert.equal(f.used[index],+shot);assert.equal(f.parries,0)
  if(!shot){assert.equal(f.spark,0);assert.equal(g.hp,g.h.hp)}
 }
 for(const ms of [300,660,1100,1600]){
  const {d,f,g,s}=setup(id);f.x=-1.2;g.x=1.2
  s.down(1,100,200,0,'heavy');s.check(ms)
  assert.equal(f.charge,strength(ms));assert.ok(!f.attack&&!f.input)
  s.up(1,100,200,ms);assert.equal(f.charge,0);step(d,.01);assert.equal(f.ep,6)
  step(d,.55);assert.equal(f.damage,20+Math.round(10*strength(ms)))
 }
 for(const mode of ['cancel','swipe','interrupted']){
  const {d,s,f}=setup(id)
  s.down(1,100,200,0,'heavy');s.check(700)
  if(mode==='interrupted')f.revision++
  s.up(1,100,mode==='swipe'?120:200,701,mode==='cancel')
  step(d,.5);assert.ok(!f.attack&&!f.input&&!f.charge);assert.equal(f.ep,10)
 }
 const grab=setup(id);grab.d.queue(0,'block');step(grab.d,.13);grab.d.queue(0,'heavy');step(grab.d,.03)
 assert.equal(grab.f.attack.variant,'throw')
}
console.log('56 directional swipes, 20 ranged chains, 8 deck-independent spells, EP, timeout, single-finger throws, partial/full charge and cancellation passed.')

function keyboardTrial(id=0){
 const {d,f}=setup(id)
 const keys=new FightKeys({
  revision:()=>f.revision,spellReady:()=>f.modifier==='down'&&f.modTime>0,
  vertical:sign=>d.vertical(0,sign),dash:sign=>d.dash(0,sign),
  walk:v=>d.cmd[0].walk=v,guard:on=>d.cmd[0].guard=on,
  charge:value=>f.charge=value,press(){},queue:(key,amount)=>d.queue(0,key,amount),
  power:key=>d.power(0,key)
 })
 const tap=code=>{keys.down(code,0);keys.up(code,80)}
 return {d,f,keys,tap}
}
for(const id of [0,1]){
 for(const [q,h,b,p] of [['Digit1','Digit2','Digit3','Digit0'],['Numpad1','Numpad2','Numpad3','Numpad0'],['KeyJ','KeyK','Space','KeyQ']]){
  const fast=keyboardTrial(id);fast.tap(q);assert.equal(fast.f.input.key,'quick')
  const hit=keyboardTrial(id);hit.tap(h);assert.equal(hit.f.input.key,'heavy');assert.ok(!hit.f.input.variant)
  const hold=keyboardTrial(id)
  hold.keys.down(h,0);hold.keys.check(660);assert.equal(hold.f.charge,.5)
  hold.keys.down(h,720,true);hold.keys.up(h,1100);assert.equal(hold.f.input.charge,1);assert.equal(hold.f.charge,0)
  const guard=keyboardTrial(id);guard.tap(b);step(guard.d,.04);assert.ok(guard.f.blocking)
  guard.tap(h);assert.equal(guard.f.input.variant,'throw')
  const superMove=keyboardTrial(id);superMove.f.spark=100;superMove.tap(p);assert.equal(superMove.f.attack.variant,'special')
 }
 const magic=keyboardTrial(id);magic.tap('KeyS');magic.tap('KeyD')
 assert.equal(magic.f.input.variant,'spell');assert.equal(magic.d.cmd[0].walk,0)
 const jump=keyboardTrial(id);jump.tap('KeyW');jump.tap('Digit2');assert.equal(jump.f.input.variant,'upH')
 for(const [code,sign] of [['KeyA',-1],['KeyD',1]]){
  const move=keyboardTrial(id);move.keys.down(code,0);move.keys.check(200)
  assert.equal(move.d.cmd[0].walk,sign);move.keys.up(code,420)
  assert.equal(move.d.cmd[0].walk,0);assert.equal(move.f.dashTime,0)
  move.tap(code);assert.equal(Math.sign(move.f.dash),sign)
 }
 const alias=keyboardTrial(id)
 alias.keys.down('Digit3',1);alias.keys.down('Space',5);alias.keys.up('Digit3',12)
 assert.ok(alias.d.cmd[0].guard);alias.keys.up('Space',25);assert.ok(!alias.d.cmd[0].guard)
 alias.keys.down('Digit2',50);alias.keys.clear();alias.keys.up('Digit2',1300);assert.ok(!alias.f.input)
}
console.log('WASD, tap/hold, S then D, 1230, numpad, legacy keys, repeat and reset passed.')
for(const [code,variant] of [['KeyD','inQ'],['ArrowRight','inQ'],['KeyA','outQ'],['ArrowLeft','outQ']]){
 const {f,keys}=keyboardTrial()
 keys.down(code,0);keys.down('Digit1',70);keys.up('Digit1',95);keys.up(code,125)
 assert.equal(f.input.variant,variant,code)
}
for(const index of [0,1,2]){
 const {d,f}=setup(0)
 for(const r of [0,.999]){
  f.superIndex=index;d.rollSpecial(()=>r)
  assert.equal(f.superIndex,(index+1+Math.floor(2*r))%3)
 }
}
console.log('Overlapping direction and attack keys and non-repeating specials passed.')
