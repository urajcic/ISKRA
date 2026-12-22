let a,master,noise
export function unlock(){
 try{
  if(!a){
   a=new (window.AudioContext||window.webkitAudioContext)()
   master=a.createGain();master.gain.value=.36;master.connect(a.destination)
   noise=a.createBuffer(1,a.sampleRate*.66,a.sampleRate)
   const data=noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  }
  if(a.state==='suspended')a.resume().catch(()=>{})
 }catch{}
}
function ping(hz,end,duration,vol,type='sine',delay=0){
 if(!a||!master)return
 const now=a.currentTime+delay,o=a.createOscillator(),g=a.createGain()
 o.type=type;o.frequency.setValueAtTime(hz,now);o.frequency.exponentialRampToValueAtTime(end,now+duration)
 g.gain.setValueAtTime(.0001,now);g.gain.linearRampToValueAtTime(vol,now+.006);g.gain.exponentialRampToValueAtTime(.0001,now+duration)
 o.connect(g);g.connect(master);o.start(now);o.stop(now+duration+.01)
}
function hiss(hz,end,duration,vol){
 if(!a||!master)return
 const now=a.currentTime,o=a.createBufferSource(),g=a.createGain(),f=a.createBiquadFilter()
 o.buffer=noise;f.type='bandpass';f.Q.value=.87;f.frequency.setValueAtTime(hz,now);f.frequency.exponentialRampToValueAtTime(end,now+duration)
 g.gain.setValueAtTime(.0001,now);g.gain.linearRampToValueAtTime(vol,now+.017);g.gain.exponentialRampToValueAtTime(.001,now+duration)
 o.connect(f);f.connect(g);g.connect(master);o.start(now);o.stop(now+duration+.01)
}
export function play(k,arg){
 switch(k){
  case 'ui':ping(620,825,.105,.24,'triangle');break
  case 'choose':hiss(350,2300,.2,.58);ping(arg?660:392,arg?1370:880,.28,.34,'triangle');break
  case 'fight':ping(180,45,.52,.9);hiss(2100,300,.34,.91);ping(330,330,.7,.16,'square');ping(495,495,.71,.14,'triangle');break
  case 'charge':ping(48,195,1.28,.43);ping(284,1110,1.12,.12,'sine',.15);ping(76,580,1.3,.49,'triangle');hiss(260,2600,.74,.65);break
  case 'release':
   if(arg===1){hiss(550,4400,.26,.76);ping(182,31,.39,1.2);break}
   if(arg===2){for(let i=0;i<5;i++)ping(790+i*75,63,.35,.21,'triangle',i*.055);hiss(4200,170,.55,.84);break}
   ping(325,53,.38,.68);hiss(3300,300,.41,.65);break
  case 'special':ping(140,890,.46,.35,'sawtooth');hiss(330,5000,.49,.82);ping(75,27,.66,1.1);break
  case 'attack':hiss(550,3200,arg==='heavy'?.39:.22,.59);break
  case 'hit':{
   const hard=arg.key==='heavy'||arg.special
   const high=arg.region==='head',low=arg.region==='leg'
   // A short transient on the helmet, a deeper thud on the chest and a scrape on the greave.
   ping(high?265:low?124:162,hard?34:51,hard?.32:.18,hard?1.03:.78)
   hiss(high?5300:low?2150:1270,145,high?.105:.19,hard?1.25:.91)
   if(hard)ping(105,38,.36,.72,'triangle',.012)
   if(high||arg.reason==='break'){
    ping(1185,865,.108,.18,'triangle')
    ping(2083,1914,.16,.087,'sine',.016)
   }
   if(low)hiss(360,1800,.095,.36)
   break
  }
  case 'floor':
   ping(98,31,.33,.94);hiss(430,92,.28,1.16)
   ping(679,425,.14,.17,'triangle',.04);ping(913,672,.12,.12,'triangle',.086);break
  case 'fire':
   hiss(150,1240,arg?.55:.35,1.08);ping(127,42,.35,.82,'triangle');hiss(2700,385,.38,.56);break
  case 'ice':
   hiss(4900,1400,arg?.51:.28,.78)
   for(const [i,hz] of [1240,1860,2810].entries())ping(hz,hz*.91,.23,.16,'sine',i*.033)
   ping(220,60,.26,.46);break
  case 'dash':hiss(1600,540,.24,.56);break
  case 'parry':case 'block':ping(930,559,.34,.42,'triangle');ping(1670,1180,.28,.4);hiss(4500,1400,.21,.53);break
  case 'end':for(const [i,hz] of (arg===0?[293,370,440,587,880]:[293,261,220,147]).entries())ping(hz,hz,.78,.48,'triangle',i*.114)
 }
}
