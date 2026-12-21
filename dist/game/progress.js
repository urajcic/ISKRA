export const attributes=[
 ['Zdravlje','+1,5% zdravlja'],['Snaga','+1,2% fizičke štete'],['Brzina','1% kraći zamah'],['Odbrana','−1% primljene štete'],['Okretnost','+2% brzine i duži izmak'],['Tehnika','+2% vremena za nastavak'],['Moć','+1,5% štete specijala'],['Oporavak','1,5% kraći oporavak'],['Kondicija','+2% obnove energije'],['Kritični udarac','+1% šanse za jači udarac']]
export const talents=[['Borilačke veštine','+4% štete vezanih udaraca'],['Odbrana','+0,02 s za savršeni blok'],['Okretnost','+0,5 EP posle uspešnog izbegavanja'],['Element','+0,12 s leda ili dodatni plamen'],['Iskra','+5% brže punjenje Iskre']]
export const evolutions=['Element','Visina','Proboj'],limits=[0,20,50,100,200],gates=[1,1,1,3,5,8,12,16,25,30]
export const tier=count=>limits.filter(x=>x<=count).length
export const minXP=lv=>(lv-1)*100+(lv-1)*(lv-2)*3
export function levelOf(p){let lv=1;while(lv<50&&p.xp>=minXP(lv+1))lv++;return lv}
const num=(v,hi)=>Math.max(0,Math.min(hi,Math.floor(Number(v)||0)))
const fill=(a,length,max)=>Array.from({length},(_,k)=>num(a?.[k],max))
export function spare(p,key){return (key==='stat'?2*(levelOf(p)-1):Math.floor(levelOf(p)/3))-p[key].reduce((a,b)=>a+b,0)}
export function profile(d={}){
 const p={xp:num(d?.xp,minXP(50)),wins:num(d?.wins,1e7),games:num(d?.games,1e7),best:num(d?.best,8),stat:fill(d?.stat,10,12),talent:fill(d?.talent,5,5),uses:fill(d?.uses,10,1e7),evo:fill(d?.evo,10,2),stance:num(d?.stance,1)}
 for(const k of ['stat','talent'])if(spare(p,k)<0)p[k].fill(0)
 return p
}
export function invest(p,key,i){
 if(!['stat','talent'].includes(key)||!spare(p,key)||!(p[key][i]<(key==='stat'?12:5)))return false
 p[key][i]++;return true
}
export function reward(p,d){
 if(d.practice>=0||!d.done||d.paid)return null
 d.paid=true
 const f=d.f[0],lv=levelOf(p),start=p.xp,win=d.winner===0
 const gains=[['Meč',25],['Pobeda',win?50:0],['Pariranja',5*Math.min(5,f.perfect)],['Serije',10*Math.min(f.specials,5)],['Bez primljene štete',win&&f.hp===f.h.hp?100:0],['Jači rival',win&&d.minLevel>2?30:0]]
 let learned=0;const ranks=[]
 f.used.forEach((n,i)=>{
  if(!n)return
  if(!p.uses[i])learned++
  const before=tier(p.uses[i]);p.uses[i]+=n
  if(tier(p.uses[i])>before)ranks.push(i)
 })
 gains.push(['Prva primena',learned*50])
 p.games++;p.wins+=+win;p.best=Math.max(p.best,f.maxCombo)
 p.xp=Math.min(minXP(50),p.xp+gains.reduce((n,t)=>n+t[1],0))
 return {xp:p.xp-start,lv,next:levelOf(p),ranks,gains:gains.filter(g=>g[1])}
}
export const names=[['Bes čopora','Ognjeni gospodar','Pomračenje sunca'],['Polarna forma','Apsolutna nula','Večna zima']]
export const passive=[
 ['Žeravica · Treći pogodak vraća 0,5 EP.','Prkos · Ispod 30% zdravlja udarci su 8% jači.','Lov · Udarac uz zid puni još 8% Iskre.'],
 ['Strpljenje · Savršen blok vraća 1 EP.','Inje · +8% štete zaleđenom rivalu.','Krila · Izmak štiti 0,04 s duže.']]
