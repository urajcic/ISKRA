import assert from 'node:assert/strict'
import {Duel,arts,heroes,tailKeys} from '../dist/game/rules.js'
import {profile,reward,minXP,levelOf,tier,invest,spare,gates} from '../dist/game/progress.js'
import {Swipes} from '../dist/game/gestures.js'
import {Warrior} from '../dist/game/armor.js'
import * as T from 'three'
const sc=new T.Scene(),models=[new Warrior(sc,0),new Warrior(sc,1)]
function step(d,t){
 for(let j=0;j<Math.round(t*120);j++){
  d.tick(1/120)
  if(j%10===0){
   for(const f of d.f){
    models[f.id].pose(f,90-d.time+j/120,0,false)
    assert.ok(f.ep>=0&&f.ep<=10)
   }
   sc.updateMatrixWorld();sc.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)))
  }
 }
}
function trial(id=0,p=profile()){
 const d=new Duel(id,2,()=>{},()=>.5,p)
 d.aiStep=()=>{};d.f[0].x=-.98;d.f[1].x=.98;return d
}
function chain(d,i,time=.45){
 const f=d.f[0],k=arts[f.id][i].seq[0]
 if(i===1){step(d,1.01);d.queue(0,'block');step(d,.38)}
 else {
  if(k.endsWith('Q')||k.endsWith('H')){
   if(k.startsWith('up')||k.startsWith('down'))d.vertical(0,k.startsWith('up')?-1:1)
   else d.dash(0,k.startsWith('in')?1:-1)
   step(d,.17)
  }
  d.queue(0,k==='quick'||k.endsWith('Q')?'quick':'heavy')
  step(d,k==='heavy'||k.endsWith('H')?.77:.41)
 }
 for(let j=1;j<=2;j++){
  const m=arts[f.id][i].seq[j]
  assert.equal(f.link?.next,m,[f.id,i,j,f.notice,d.distance].join('/'))
  if(m==='in'||m==='out')d.dash(0,m==='in'?1:-1);else d.queue(0,m)
  step(d,j===1?time:i===1&&f.id?.7:.48)
 }
 assert.equal(f.specials,1,'art '+i+' for '+f.id)
}
for(let id=0;id<2;id++){
 for(let i=0;i<10;i++){
  const d=new Duel(id,2);d.setPractice(i)
  chain(d,i)
  assert.equal(d.f[0].used[i],1);assert.equal(reward(profile(),d),null)
 }
 const d=trial(id);chain(d,0)
 for(const k of tailKeys){
  const f=d.f[0]
  assert.equal(f.link?.next,k,[id,f.ep,f.combo,k,f.notice].join('/'))
  if(k==='in')d.dash(0,1);else d.queue(0,k)
  step(d,k==='in'?.23:.53)
 }
 assert.equal(d.f[0].maxCombo,8)
 assert.equal(d.f[0].link,null)
 step(d,.7)
 const p=profile();d.time=.01;step(d,.02)
 assert.ok(reward(p,d).xp>=135);assert.equal(reward(p,d),null)
 assert.equal(p.uses[0],1);assert.equal(p.best,8)
 const x=trial(id,profile({xp:minXP(50)}))
 x.f[0].spark=100;assert.equal(x.power(0,'form'),true);assert.equal(x.power(0,'ultimate'),false)
 step(x,12.1);x.f[0].spark=100
 assert.equal(x.power(0,'ultimate'),true);step(x,.9)
 assert.equal(x.f[0].specials,1);assert.ok(x.f[0].damage>=59)
 const z=trial(id);z.f[0].spark=100;assert.ok(!z.power(0,'form'));assert.ok(!z.power(0,'ultimate'))
 z.f[0].stun=.54;assert.ok(z.power(0,'burst'));assert.equal(z.f[0].stun,0)
 const h=trial(id);h.cmd[0].guard=true;step(h,6.3);assert.ok(h.f[0].blocking);step(h,2.1);assert.ok(!h.f[0].blocking)
 h.cmd[0].guard=false;step(h,6);assert.equal(h.f[0].ep,10)
 h.f[0].ep=0;h.queue(0,'heavy');step(h,.14);assert.equal(h.f[0].attack,null)
 const low=trial(id);low.vertical(0,1);low.queue(0,'quick');step(low,.42);assert.notEqual(low.f[0].link?.route,5)
 const rank=trial(id,profile({uses:[100]}));chain(rank,0);assert.equal(rank.f[0].link.next,'quick')
}
const p=profile({xp:minXP(3)})
assert.equal(levelOf(p),3);assert.equal(spare(p,'stat'),4);assert.equal(spare(p,'talent'),1)
assert.ok(invest(p,'talent',1));assert.ok(!invest(p,'talent',2));assert.ok(invest(p,'stat',1))
assert.deepEqual(p,profile(JSON.parse(JSON.stringify(p))))
assert.deepEqual([0,19,20,50,100,200].map(tier),[1,1,2,3,4,5])
for(const i of [-1,1])for(const key of ['quick','heavy','block','pause',null]){
 let v=0,count=0
 const sw=new Swipes({tap(){count++},vertical(x){v+=x},hold(){},press(){}})
 sw.down(1,140,180,0,key);sw.move(1,144,180+i*48,130);sw.up(1,144,180+i*60,162)
 assert.equal(v,i);assert.equal(count,0)
}
console.log('20 routes, 2 eight-hit strings, poses, EP, rank IV, powers, XP, attribute & talent spending, profile round-trip and 10 vertical gestures OK.')

// Combat, progression gates and interruptions in real duels.
for(const id of [0,1]){
 const d=trial(id);d.setPractice(11);chain(d,0)
 for(const k of tailKeys){if(k==='in')d.dash(0,1);else d.queue(0,k);step(d,k==='in'?.23:.53)}
 assert.equal(d.f[0].maxCombo,8);assert.ok(d.practiceWait>0)
 const real=trial(id,profile({xp:minXP(3)}));chain(real,3)
 const novice=trial(id);novice.dash(0,1);step(novice,.16);novice.queue(0,'quick');step(novice,.33)
 assert.notEqual(novice.f[0].link?.route,3)
 const launch=trial(id,profile({uses:[200],evo:[1]}));chain(launch,0)
 assert.ok(launch.f[1].air>0)
 const wake=trial(id);wake.cmd[0].guard=true;step(wake,.25);wake.queue(0,'heavy');step(wake,.54)
 assert.ok(wake.f[1].knock>0);wake.cmd[1].guard=true;step(wake,1);assert.ok(wake.f[1].blocking)
 const charge=trial(id);charge.queue(0,'heavy',true);step(charge,.5)
 assert.equal(charge.f[0].damage,30)
 const feint=trial(id);feint.queue(0,'heavy');step(feint,.13);feint.dash(0,-1);step(feint,.55)
 assert.equal(feint.f[0].damage,0);assert.ok(feint.distance>3)
 const dodge=trial(id);dodge.f[1].spark=100;dodge.f[1].lv=50;assert.ok(dodge.power(1,'ultimate'));step(dodge,.64);dodge.dash(0,1);step(dodge,.11)
 assert.equal(dodge.f[1].damage,0)
 const guard=trial(id);guard.queue(1,'quick');step(guard,.32);guard.queue(0,'block');step(guard,.24)
 assert.equal(guard.f[0].perfect,1)
 const p=profile();const normal=trial(id);normal.time=.1;step(normal,.12);reward(p,normal)
 assert.equal(p.xp,25)
}
console.log('Guided 8, career move gates, evolution, throw, recovery, charged hit, feint, dash through projectile, perfect parry and draw XP passed.')
