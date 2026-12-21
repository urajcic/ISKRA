import assert from 'node:assert/strict'
import {Duel} from '../dist/game/rules.js'
import {Swipes} from '../dist/game/gestures.js'
const step=(d,t)=>{for(let k=0;k<Math.round(t*120);k++)d.tick(1/120)}
for(const id of [0,1]){
 const duel=()=>{const d=new Duel(id);d.aiStep=()=>{};return d}
 const d=duel(),[f,g]=d.f
 assert.equal(d.distance,4.8)
 assert.equal(d.power(0,'special'),false)
 d.queue(0,'heavy');step(d,.62)
 assert.ok(f.attack.shot!=null);assert.equal(g.hp,g.h.hp)
 assert.deepEqual(f.deck,{quick:0,block:0,heavy:1})
 step(d,.55);assert.ok(f.damage>=14&&f.spark>0&&g.spark>0)
 step(d,.6);f.spark=100
 assert.ok(d.power(0,'special'));step(d,.75)
 assert.equal(f.spark,0);assert.equal(f.specials,0)
 step(d,1.3);assert.equal(f.specials,1);assert.equal(f.spark,0)
 const h=duel();h.queue(0,'block');step(h,1.04);assert.ok(h.f[0].blocking)
 step(h,.15);assert.ok(!h.f[0].blocking);assert.equal(h.card(0,'block')[0],'Kontra')
 const w=duel();w.setPractice(4)
 const s=new Swipes({press(){},tap(){assert.fail('duplicate')},vertical:sign=>assert.ok(w.vertical(0,sign))})
 s.down(1,144,330,0,'heavy');s.move(1,146,291,120);s.up(1,146,267,190)
 step(w,.13);assert.ok(w.f[0].jump);assert.ok(!w.f[0].attack);w.queue(0,"heavy");step(w,.52);assert.equal(w.f[0].link.route,4)
 for(let j=0;j<2;j++){w.queue(0,'quick');step(w,.5)}
 assert.equal(w.f[0].used[4],1)
 const q=duel();q.queue(0,'quick');step(q,.7)
 assert.equal(q.f[0].damage,0);assert.equal(q.card(0,'quick')[0],'Direkt')
 const bad=duel();bad.f[0].ep=0;bad.queue(0,'heavy');step(bad,.1);assert.equal(bad.f[0].deck.heavy,0)
}
console.log('Both heroes: spacing, projectile travel, charge, special, block, card rotation, insufficient EP and swipe then tap jump combo passed.')
