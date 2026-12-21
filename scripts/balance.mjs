import {Duel} from '../dist/game/rules.js'
function rng(seed){return ()=>((seed=seed*48271%2147483647)/2147483647)}
function test(n,mode){
 const r=rng(13285+n)
 const d=new Duel(n%2,2,()=>{},rng(863873+n)),f=d.f[0],g=d.f[1]
 for(let j=0;j<16000&&!d.done;j++){
  if(mode==='random'&&j%18===0)d.queue(0,['quick','heavy','block'][Math.floor(r()*3)])
  if(mode==='quick'&&j%18===0)d.queue(0,'quick')
  if(mode==='timed'&&j%26===0&&!f.stun&&!f.input&&(!f.attack||f.attack.resolved)){
   if(f.link){
    const k=f.link.next
    if(k==='in'||k==='out')d.dash(0,k==='in'?1:-1);else d.queue(0,k)
   }else if(!f.attack){
    if(g.attack&&!g.attack.resolved)d.queue(0,g.attack.key==='quick'?'block':'quick')
    else if(g.blocking)d.queue(0,'heavy')
    else if(d.distance<2.65)d.queue(0,'quick')
    else d.dash(0,1)
   }
  }
  d.tick(1/120)
 }
 if(!d.done)throw Error("Incomplete duel")
 return [d.winner===0?1:0,f.specials,f.damage,90-d.time]
}
for(const mode of ['random','quick','timed']){
 const times=[];let wins=0,specials=0,damage=0
 for(let i=0;i<120;i++){const [a,b,c,t]=test(i,mode);times.push(t);wins+=a;specials+=b;damage+=c}
 times.sort((a,b)=>a-b);console.log({mode,wins,specials,damage,median:(times[59]+times[60])/2,timeouts:times.filter(t=>t>=90).length})
}
