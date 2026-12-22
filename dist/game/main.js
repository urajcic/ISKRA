import {Swipes,strength,FightKeys,physicalKey} from './gestures.js'
import {profile,levelOf,minXP,attributes,talents,tier,limits,spare,invest,evolutions,names,gates,passive,reward} from './progress.js'
import {Duel,heroes,clamp,arts,blitz,tailKeys} from './rules.js'
import {Arena} from './arena.js'
import {unlock,play} from './sound.js'
const $=q=>document.querySelector(q),all=q=>[...document.querySelectorAll(q)]
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
function get(k,d){try{return Number(localStorage.getItem('iskra.'+k)??d)}catch{return d}}
function save(k,v){try{localStorage.setItem('iskra.'+k,String(v))}catch{}}
const app=$('#app'),ann=$('#announcement'),picker=$('#picker'),match=$('#match'),overlay=$('#overlay')
let hero=clamp(get('hero',0),0,1),level=clamp(get('cpu5',get('level',1)+1),0,4),sound=!!get('sound',1)
let phase='pick',battle,arena,clock=0,intro=0,outro=0,carry=0,stamp=0,raf=0,frameT=0
let horizontal=0,keyboardMode=matchMedia("(pointer:fine)").matches
const sfx=(...a)=>{if(sound)play(...a)}
let shuffle=!!get('shuffle',0),deal='',lastPress=0
let randomSuper=!!get('randomSuper',1),rollAfter=null
const slots=all('#superSlots button')
const actionKeys=['quick','heavy','block']
function layoutCards(randomize){
 const order=[...actionKeys].sort((a,b)=>$('#'+a).offsetLeft-$('#'+b).offsetLeft)
 if(randomize){
  const permutations=[[1,0,2],[0,2,1],[2,1,0],[1,2,0],[2,0,1]]
  const pick=permutations[Math.floor(Math.random()*permutations.length)]
  pick.forEach((slot,i)=>$('#'+order[slot]).style.order=i)
 }else order.forEach(k=>$('#'+k).style.removeProperty('order'))
}
function shuffleAfterMove(f,reset){
 if(!shuffle)return
 const signature=actionKeys.map(k=>f.deck[k]).join('')
 if(reset){deal=signature;layoutCards(true);return}
 if(deal===signature||phase!=='fight'||!battle.cards||f.input||f.attack||f.blocking||f.link||f.buffer.length||f.follow||f.charge||gestures.pointers.size||keyboard.pressed.size||performance.now()-lastPress<650)return
 layoutCards(true);deal=signature
}
function renderShuffle(){
 const mode=$('#randomSuper')
 mode.setAttribute('aria-pressed',String(randomSuper))
 mode.querySelector('b').textContent=randomSuper?'Uključeno':'Isključeno'
 const button=$('#shuffle')
 button.setAttribute('aria-pressed',String(shuffle))
 button.querySelector('b').textContent=shuffle?'Uključeno':'Isključeno'
}
let saved=true,earn=null,branch=0
const careerKey=id=>'iskra.fighter.'+id
function loadCareer(id){
 try{return profile(JSON.parse(localStorage.getItem(careerKey(id))))}catch{saved=false;return profile()}
}
const profiles=[loadCareer(0),loadCareer(1)]
function persist(){
 try{localStorage.setItem(careerKey(hero),JSON.stringify(profiles[hero]));saved=true}catch{saved=false}
}
function icons(){
 all('.audio').forEach(b=>{b.innerHTML=icon(sound?'sound':'mute');b.setAttribute('aria-pressed',sound)})
 all('.screen').forEach(b=>{b.hidden=!document.fullscreenEnabled;b.innerHTML=icon(document.fullscreenElement?'shrink':'expand')})
}
function select(id,effect=true){
 hero=id;save('hero',id);app.dataset.hero=id
 for(const [i,el] of all('.pick').entries()){
  const mine=i===id;el.setAttribute('aria-pressed',mine)
  el.querySelector('.role').innerHTML=mine?icon('player')+'Ti':icon('bot')+'Rival'
 }
 const p=profiles[id]
 $('.pick[aria-pressed="true"] .role').append(' · LV '+levelOf(p))
 $('#career i').hidden=!(spare(p,'stat')+spare(p,'talent'))
 if(effect)sfx('choose',id)
}
function difficulty(level1){
 level=level1;save('cpu5',level)
 all('.settings .levels button').forEach((b,j)=>b.setAttribute('aria-pressed',level===j))
 if(battle){battle.level=level;battle.minLevel=Math.min(level,battle.minLevel)}
}
function enter(p){
 phase=p;app.dataset.screen=p;picker.hidden=p!=='pick'&&p!=='how';match.hidden=!picker.hidden||p==='hero';$('#roster').hidden=p!=='hero'
 overlay.hidden=!['how','pause','end'].includes(p)
}
const motes=$('#motes'),moteG=motes.getContext('2d')
function menuDraw(t){
 if(frameT&&t-frameT<32)return
 frameT=t
 const w=motes.width,h=motes.height,g=moteG
 g.clearRect(0,0,w,h)
 for(let i=0;i<76;i++){
  const x=(.5+Math.sin(i*692.3)*.52+.016*Math.sin(t*.0008+i))*w
  const y=h*(1-((13.41*i+t*.00004*(1+.32*(i%4)))%1))
  const red=w>h?x<w/2:y<h/2
  const size=1+i%4
  g.save();g.translate(x,y);g.rotate(red?.64:-.54);g.globalAlpha=(.63+.24*Math.sin(i+t*.002))*Math.sin(y/h*Math.PI)
  g.fillStyle=red?'#ffcf55':'#89efff';g.fillRect(0,0,size*.63,size*2.16);g.restore()
 }
}
function resize(){
 motes.width=innerWidth;motes.height=innerHeight
 if(arena){arena.resize();if(battle&&phase!=='pick')arena.draw(0,clock,outro)}
}
function announce(a,b=''){
 if(!a){ann.hidden=true;return}
 ann.hidden=false;ann.querySelector('strong').textContent=a;ann.querySelector('span').textContent=b
}
function event(type,i,arg){
 arena.event(type,i,arg)
 if(type==='hit'&&arg.special||type==='form'){
  const el=$('#finisher');el.className=battle.f[i].id?'raven':''
  el.hidden=true;void el.offsetWidth;el.hidden=false;el.querySelector('strong').textContent=type==='form'?arg:arg.name
  el.onanimationend=()=>el.hidden=true
  sfx('special')
 }
 if(type==='release'&&battle.f[i].attack?.variant!=='special'){
  sfx(battle.f[i].id?'ice':'fire',battle.f[i].attack?.move.wave)
  return
 }
 if(type==='hit'&&arg.reason==='counter'){sfx('parry');return}
 if(type==='clash')sfx('block')
 if(type==='end'){
  earn=reward(profiles[hero],battle);if(earn)persist()
  sfx(type,i);enter('outro');outro=0;resetInput()
  announce(i===-1?'NEREŠENO':battle.time<=0?'VREME!':'K.O.',i<0?'':heroes[battle.f[i].id].name)
 }else{sfx(type,arg)}
}
const hud=[0,1].map(i=>{
 const element=$('#side'+i),find=s=>element.querySelector(s)
 return {element,title:find('strong'),points:find('b'),hp:find('em'),lag:find('i'),energy:find('.energy i'),spark:find('.spark i'),units:find('.units')}
})
function showThreat(){
 const warning=battle.warning(),el=$('#threat')
 el.hidden=!warning
 const signal=warning?.key||''
 if(match.dataset.signal!==signal)match.dataset.signal=signal
 if(!warning)return
 const {key,label,answer,remaining,wait}=warning
 const hint=answer==='up'?'Skok ↑':answer==='down'?'Čučni ↓':answer==='out'?'Izmak ←':words[answer]
 const response=!answer?'Specijal':(wait?'Pripremi ':'')+hint+(keyboardMode?' · '+directionKeys[answer]:'')
 const token=label+response
 if(el.dataset.state!==token){
  el.dataset.state=token;el.className=key
  el.querySelector('b').innerHTML=icon(symbols[key])+label
  el.querySelector('span').textContent=response
 }
 el.style.setProperty('--remaining',remaining)
 el.classList.toggle('timed',key!=='block')
}
function refresh(reset=false){
 for(const [i,f] of battle.f.entries()){
  const b=hud[i]
  if(reset){b.element.classList.toggle('blue',!!f.id);b.title.textContent=f.h.name}
  if(b.points.textContent!==String(f.hp))b.points.textContent=f.hp;b.hp.style.transform=b.lag.style.transform='scaleX('+f.hp/f.h.hp+')'
  b.energy.style.transform='scaleX('+(f.ep/10)+')'
  b.spark.style.transform='scaleX('+(f.form?f.form/12:f.spark/100)+')'
  b.element.classList.toggle('hot',f.spark>=100||f.form>0)
  const info=f.form?Math.ceil(f.form)+' s':Math.floor(f.ep)+' EP'
  if(b.units.textContent!==info)b.units.textContent=info
 }
 match.classList.toggle('cinematic',battle.f.some(x=>x.attack?.variant==='special'&&x.attack.t<x.attack.wind))
 const f=battle.f[0],full=f.spark>=100&&!f.form,escape=f.stun>0||f.knock>0||f.ice>0
 $('#powers').hidden=!battle.cards||phase==='outro'
 if(rollAfter&&f.attack!==rollAfter){
  if(randomSuper&&rollAfter.move.kind===f.superIndex)battle.rollSpecial()
  rollAfter=null
 }
 showThreat()
 shuffleAfterMove(f,reset)
 const magic=$('#magic'),spell=battle.spellName()
 magic.hidden=!battle.cards
 const active=activeSpell(f),casting=f.attack?.variant==='spell'||f.input?.variant==='spell'
 const priceSpell=battle.cost(0,'heavy',null,'spell')
 const magicState=[spell,active,casting,priceSpell,f.ep<priceSpell,keyboardMode].join('|')
 if(magic.dataset.state!==magicState){
  magic.dataset.state=magicState;magic.className=casting?'casting':active?'armed':f.ep<priceSpell?'empty':''
  magic.style.setProperty('--element',f.h.color)
  const gesture=keyboardMode?(active?'S ✓  D':'S pa D'):active?'✓ SAD →':'↓ pa →'
  const hint=casting?'BAČENO':gesture+(priceSpell?' · '+priceSpell+' EP':'')
  magic.innerHTML=icon([f.id?'ice':'fire','bolt','guard'][f.spell])+'<span>'+(keyboardMode?'<u>'+(4+f.spell)+'</u> ':'')+spell+'<b>'+hint+'</b></span><i>↻</i>'
  magic.setAttribute('aria-label',spell+' · '+hint+' · Promeni magiju')
 }
 const shield=$('#block')
 shield.classList.toggle('wave',f.wave>.05)
 shield.style.setProperty('--wave',Math.round(f.wave*100)+'%')
 shield.dataset.wave=f.ep<battle.cost(0,'heavy',null,'wave')?'TREBA 3 EP':f.wave>=1?'PUSTI!':'TALAS '+Math.floor(f.wave*100)+'%'
 const heavy=$('#heavy'),pct=Math.ceil(100*f.charge)
 heavy.classList.toggle('charging',pct>0)
 heavy.style.setProperty('--charged',pct+'%')
 heavy.dataset.charge=f.ep<battle.cost(0,'heavy',null,'charge')?'TREBA 4 EP':pct===100?'PUSTI!':pct+'%'
 const power=$('#special')
 const ready=full&&!escape&&!f.attack&&!f.input&&!f.lock&&f.dashTime<=.43
 power.classList.toggle('ready',ready)
 power.style.setProperty('--power',Math.floor(f.spark)+'%')
 const label=battle.superName()+' · '+(full?(ready?'Spremno':'Sačekaj'):Math.floor(f.spark)+'%')
 power.dataset.slot=7+f.superIndex
 const deck=$('#superDeck')
 if(reset||deck.dataset.index!==String(f.superIndex)){
  deck.dataset.index=f.superIndex
  slots.forEach((b,n)=>{
   b.setAttribute('aria-pressed',String(n===f.superIndex))
   b.setAttribute('aria-label',(n+7)+' · '+battle.superName(0,n))
   b.dataset.key=n+7
  })
  slots[0].querySelector('use').setAttribute('href',f.id?'#ice':'#fire')
 }
 deck.classList.toggle('ready',ready)
 deck.classList.toggle('random',randomSuper)
 if(power.lastElementChild.textContent!==label)power.lastElementChild.textContent=label
 $('#burst').classList.toggle('standby',!escape)
 $('#spar').hidden=battle.practice!==10
 const drillName=['Miruje','Brzi','Niski hitac','Visoki hitac','Blok'][battle.spar]
 if($('#spar').textContent!=='Rival · '+drillName)$('#spar').textContent='Rival · '+drillName
 $('#burst').hidden=!escape||f.spark<50||!!f.form;$('#form').hidden=!full||escape||f.lv<20;$('#ultimate').hidden=!full||escape||f.lv<50
 for(const key of ['quick','block','heavy']){
  const b=$('#'+key),variant=battle.variant(0,key,key==='heavy'&&b.classList.contains('charging'))
  const cost=battle.cost(0,key,f.link?.next===key&&variant!=='charge'?f.link:null,variant)
  const [label,glyph]=battle.card(0,key),[next,,,price]=battle.card(0,key,1)
  const follow=variant!=='charge'&&f.follow?.key===key
  const role=words[key],name=variant==='charge'?'Snaga':follow?({volley:'Let',lift:'Uspon',shatter:'Lom'})[variant]:f.link?.next===key?'Kombo':variant==='throw'?'Bacanje':variants[variant]||label
  const token=name+next+cost+follow
  if(b.dataset.move!==token||reset){
   b.dataset.move=token
   b.innerHTML=icon(follow?'bolt':name!==label?symbols[key]:glyph)+'<span>'+role+'</span>'+(battle.cards?'<small>'+name+'</small><em>› '+next+' <b>'+price+'</b></em>':'')
   b.setAttribute('aria-label',role+(battle.cards?' · '+name+' · '+cost+' EP · zatim '+next:''))
  }
  b.classList.toggle('follow',follow)
  if(b.dataset.ep!==String(cost))b.dataset.ep=String(cost)
  b.classList.toggle('dry',f.ep+1e-6<cost)
 }
 coach();const timer=battle.practice>=0?'∞':String(Math.ceil(battle.time))
 if($('#timer').textContent!==timer)$('#timer').textContent=timer
 $('#timer').style.color=battle.time<=10?'#ff7650':'#fff'
}
function start(drill=-1){
 unlock();sfx('ui')
 if(!arena)arena=new Arena()
 match.classList.toggle('keyboard',keyboardMode)
 resetInput();$('#finisher').hidden=true
 battle=new Duel(hero,level,event,Math.random,profiles[hero]);earn=null
 if(drill>=0)battle.setPractice(drill)
 for(const field of ['spell','superIndex'])battle.f[0][field]=Math.trunc(clamp(get(field+hero,0),0,2))
 rollAfter=null
 if(randomSuper&&battle.cards)battle.f[0].superIndex=Math.floor(Math.random()*3)
 arena.start(battle);hintKey=''
 $('#side1 small').textContent=drill>=0?'TRENING':'CPU'
 clock=carry=intro=outro=0;stamp=0;refresh(true);enter('intro')
 announce(drill>=0?'TRENING':'DVOBOJ',drill>=0?(arts[hero][drill]?.name||(drill===11?'Osam udaraca':'Slobodan trening')).toUpperCase():'NOVI BEOGRAD  /  90 S')
 arena.draw(0,0)
}
function resetInput(){
 if(battle){battle.guard(false,true);battle.taps=null;battle.cmd[0].walk=0;battle.f[0].input=null;battle.f[0].buffer.length=0;battle.f[0].charge=battle.f[0].modTime=0}
 keyboard.clear();gestures.clear();touchGuard=false;horizontal=0;$('#stick').style.transform=''
 all('#actions button').forEach(b=>b.classList.remove('pressed','charging'))
}
const guide=[
 ['guard','Najava rivala','Žuto označava brzi napad, crveno jaki, a belo blok. Ispod boje piše odgovor. Nizak hitac preskoči, ispod visokog čučni.'],
 ['move','Tajming','Kada vidiš SAD, unesi označeni potez pre isteka trake. Možeš i ranije dok traje zamah. Za smer i udarac koristi dva uzastopna unosa.'],
 ['punch','Brzi rafal','Tri puta brzo pritisni žutu kartu ili 1. Ako sva tri udarca pogode, protivnik je omamljen.'],
 ['guard','Talas iz garda','Drži Blok ili 3 dok ne piše PUSTI! Otpusti za niski vatreni ili ledeni talas. Troši još 3 EP.'],
 ['move','Nasumičan raspored','Uključi ga iznad pravila. Karte menjaju mesto po završetku akcije. Tasteri zadržavaju iste funkcije.'],
 ['fire','Magije · 4 / 5 / 6','Dodirni naziv magije za promenu. Prevuci ↓ pa → za bacanje ili pritisni broj. 4 pali ili zamrzava (3 EP). 5 usporava (2 EP). 6 obara niskim talasom (4 EP).'],
 ['bolt','Specijali · 7 / 8 / 9','7 šalje projektil, 8 je leteći udarac, 9 priziva oluju. Dodirni Hitac, Let ili Oluju za izbor. Na 100% isti dodir pokreće napad. Nasumičan izbor važi na početku i posle specijala. Taster 0 aktivira izabrani. Broj 7–9 odmah aktivira pun specijal.'],
 ['punch','Omamljivanje','Prati žuti korak. Pogodi celom serijom da omamiš rivala na 0,94 s. Možeš nastaviti i kad promašiš, ali gubiš omamljivanje.'],
 ['move','Jedan prst','Svaka strelica je jedno prevlačenje. Za ↑ pa Jaki prvo prevuci nagore, pusti i dodirni Jaki. Kombo možeš da uneseš i kada promašiš.'],
 ['smash','Težina udarca','Jak fizički pogodak nakratko usporava borbu. Posle pada zadrži Blok da podigneš gard čim ustaneš.'],
 ['bolt','Čitaj pogodak','Kad se pojavi tirkizna komanda, dodirni je za 2 EP. Metla otvara lansiranje, zatim Brzi udara u vazduhu. Jaki lomi led. Savršena odbrana usporava vreme.'],
 ['move','Izbegni magiju','Preskoči niski plamen, čučni ispod visokog koplja. U slobodnom treningu dodirni Rival da menjaš napad.'],
 ['kickIcon','Tri karte','Posle upotrebe menja se jedna karta. Iznad nje vidiš sledeći potez i njegovu cenu. Pogledaj svih 12 u Moj heroj → Špil. Vođene vežbe koriste fiksne komande.'],
 ['punch','Brzi prekida jaki','Prekini protivnikov zamah. Možeš da uneseš sledeća dva koraka tokom zamaha.'],
 ['smash','Jaki probija blok','Kad vidiš štit, razbij gard. Posle promašaja ostaješ otvoren za kontru.'],
 ['guard','Blok zaustavlja brzi','Gard traje 1,12 s, Kontra vraća 4 štete više, a Štit traje 1,55 s. Drži za dužu odbranu. Posle kontre možeš da povučeš prst preko štita.'],
 ['move','Kretanje po celom ekranu','Povuci levo ili desno i zadrži za hod. Brzo prevuci za iskorak, čak i preko dugmeta.'],
 ['bolt','Energija','Plava traka ima 10 EP. Cena karte je 1–4 EP. Nastavak košta 1, kraj serije 4. Odmori za bržu obnovu. Dugi gard troši energiju.'],
 ['move','Skok i čučanj','Prevuci gore ili dole i odmah udari. Iskorak + udarac takođe menja tehniku. Povuci dok tek započinješ zamah za varku.'],
 ['smash','Bacanje i punjenje','Dodirni Blok pa Jaki za bacanje izbliza. Drži Jaki do 1,1 s pa pusti za 20–30 štete (4 EP). Prevlačenje otkazuje punjenje.'],
 ['fire','Iskra','Pogoci i primljeni udarci pune specijal od prvog nivoa. Na 100% dodirni naziv specijala. Za 50% prekini seriju dok primaš udarce. Sa 100% možeš aktivirati formu (nivo 20) ili završni napad (50).'],
 ['bolt','Kombo','Prati osvetljenu komandu. Za osam udaraca prati prvi kombo, pa brzo povuci napred da vratiš 1 EP. Primljen udarac prekida niz.']
]
const variants={inQ:'→ Brzi',outQ:'← Brzi',upQ:'↑ Brzi',downQ:'↓ Brzi',inH:'→ Jaki',outH:'← Jaki',upH:'↑ Jaki',downH:'↓ Jaki'}
const directionKeys={in:'D',out:'A',up:'W',down:'S',quick:'1',heavy:'2',block:'3'}
const words={...variants,quick:'Brzi',heavy:'Jaki',block:'Blok',in:'→',out:'←',up:'↑',down:'↓'}
const symbols={quick:'punch',heavy:'smash',block:'guard'}
let hintKey=''
function sequence(art,idx=0,armed=false){
 return art.seq.map((key,i)=>{
  const steps=variants[key]?[key.slice(0,-1),key.endsWith('H')?'heavy':'quick']:[key]
  return steps.map((s,j)=>{
   const state=i<idx?' done':i!==idx?'':j===Number(armed)?' next':armed?' done':''
   return '<span class="keycap '+s+state+'">'+(symbols[s]?icon(symbols[s]):'')+(keyboardMode&&directionKeys[s]||words[s])+'</span>'
  }).join('')
 }).join('')
}
function activeSpell(f){return battle.cards&&f.modTime>0&&f.modifier==='down'}
function suggestedRoute(f){
 const rival=battle.f[1]
 if(f.modTime>0){
  const index=arts[f.id].findIndex((art,n)=>n>=3&&gates[n]<=f.lv&&art.seq[0].startsWith(f.modifier))
  if(index>=0)return index
 }
 if(rival.blocking)return 2
 if(rival.attack?.key==='quick'&&!rival.attack.resolved)return 1
 return Math.floor(clock/5)%2?10:0
}
function coach(){
 const f=battle.f[0],l=f.link,practice=battle.practice,tip=$('#coach')
 const pending=f.input||(!f.attack?.resolved&&f.attack),busy=!!pending
 const predicted=busy&&!l?battle.pathAfter(f,pending):null
 const suggest=battle.cards&&!l&&!busy&&!f.noticeTime&&!f.follow&&!f.stun&&!f.ice&&!f.knock&&!f.charge&&!f.attack&&!activeSpell(f)
 const route=l?.route??predicted?.route??(suggest?suggestedRoute(f):practice===11?0:practice===10?-1:practice)
 const at=l||predicted?(l||predicted).index+f.buffer.length:0
 const extra=at>=3&&route!==10,art=extra?{name:'Nastavi · '+f.combo+'×',seq:tailKeys}:route===10?blitz[f.id]:arts[f.id][route]
 const completed=battle.practiceWait>0&&(f.performed||f.specials)
 const idx=extra?at-3:completed?3:at
 const first=art?.seq[0],guided=!busy&&!l&&!completed&&idx===0&&variants[first]
 const armed=guided&&f.modTime>0&&first.startsWith(f.modifier),button=guided&&(first.endsWith('H')?(keyboardMode?'2 · JAKI':'JAKI'):(keyboardMode?'1 · BRZI':'BRZI'))
 const cue=guided?(armed?'✓ SADA '+button:keyboardMode?'PRITISNI '+directionKeys[first.slice(0,-1)]:'PREVUCI '+words[first.slice(0,-1)]):''
 const option=f.follow
 const next=l||predicted?art?.seq[idx]:null
 const direction=next==='in'||next==='out'
 const command=direction?(keyboardMode?'PRITISNI '+directionKeys[next]:'PREVUCI '+words[next]):
  next?(keyboardMode?directionKeys[next]+' · ':'')+words[next]:''
 const committed=(busy||l)&&f.buffer.length>0&&(!next||f.buffer.length>=2)
 const active=!!(l||predicted)&&!completed
 const notice=f.noticeTime&&(!l||f.notice.includes('EP'))
 const spell=activeSpell(f)
 const accepted=f.modTime>0&&!busy&&!l&&!spell
 const note=f.wave>.05?(f.wave>=1?(f.ep<battle.cost(0,'heavy',null,'wave')?'TREBA 3 EP':'PUSTI BLOK'):f.id?'LEDENI TALAS':'VATRENI TALAS'):
  completed?(f.performed?'TEHNIKA IZVEDENA':'USPEŠNO!'):
  notice?f.notice:
  spell?(keyboardMode?'S ✓  D ZA MAGIJU':'↓ ✓  PREVUCI → ZA MAGIJU'):
  committed?'✓ ZAPAMĆENO':
  active&&command?(l?'SAD · ':'SLEDEĆE · ')+command:
  option&&!l?'NASTAVAK · '+battle.cost(0,option.key,null,option.variant)+' EP':
  busy?'✓ ZAPAMĆENO':
  cue||(accepted?(keyboardMode?directionKeys[f.modifier]:words[f.modifier])+' ✓  UDARI':
  suggest?'Kombo · '+art.name:practice===1?'DODIRNI BLOK':practice===2?'DODIRNI JAKI':art?.name||'Slobodan trening')
 const show=!!(f.wave>.05||suggest||predicted||option||practice>=0&&practice!==10||l||f.noticeTime>0||f.modTime>0)
 const timer=l&&f.buffer.length?null:l||option
 const displaySteps=art&&f.wave<=.05&&!spell&&!notice&&!committed&&(!busy||!!predicted)&&!(completed&&practice===11)
 const token=[keyboardMode,option?.title,show,route,idx,note,!!l,hero,!!busy,!!armed,!!displaySteps,!!timer].join('|')
 if(hintKey!==token){
  hintKey=token;tip.hidden=!show
  const highlight=!notice&&!committed&&active?next:armed?first.endsWith('H')?'heavy':'quick':null
  all('#actions button').forEach(b=>b.classList.toggle('cue',highlight===b.id))
  $('#pad').classList.toggle('cue',highlight==='in'||highlight==='out')
  if(show){
   tip.className=completed?'passed':notice?'warning':l?'live':''
   tip.innerHTML='<b>'+note+'</b>'+(displaySteps?'<div>'+sequence(extra?{seq:art.seq.slice(idx,idx+3)}:art,extra?0:idx,!!armed)+'</div>':'')+(option?'<strong>'+option.title+' · '+words[option.key]+'</strong>':'')+(timer?'<i></i><small></small>':'')
  }
 }
 if(timer&&show){
  tip.style.setProperty('--time',timer.life/timer.max)
  const value=(Math.ceil(timer.life*10)/10).toFixed(1).replace('.',',')+' s'
  const counter=tip.querySelector('small')
  if(counter.textContent!==value)counter.textContent=value
 }
}
function tabs(moves){
 $('#guide').hidden=moves;$('#moves').hidden=!moves
 $('#basics').setAttribute('aria-pressed',!moves);$('#combos').setAttribute('aria-pressed',moves)
 $('#dialogTitle').textContent=moves?'Trening · '+heroes[hero].name:phase==='how'?'Kako se igra':'Pauza'
 if(moves){
  $('#moves').innerHTML='<p>'+(keyboardMode?'W skok · S čučanj · A/D iskorak ili hod. 1 Brzi · 2 Jaki · 3 Blok · 4–6 Magije · 7–9 Specijali · 0 izabrani specijal. Pritisni tastere redom. Probaj S pa D u slobodnom treningu za magiju.':'Svaka strelica znači jedno prevlačenje bilo gde. Za ↑ pa Jaki prvo prevuci nagore, pusti i dodirni Jaki. U slobodnom treningu probaj ↓ pa → za magiju.')+' Vežbaj i bez pogotka. Trening ne troši EP i ne daje XP.</p><div class="drillTop"><button id="freeplay">Slobodan trening · sve moći</button><button id="eight">8 × Kombo</button></div>'+
  arts[hero].map((art,i)=>'<button class="lesson" data-art="'+i+'"><strong>'+art.name+'</strong><div>'+sequence(art,-1)+'</div><span>'+art.text+'</span><b>Vežbaj</b></button>').join('')
  $('#freeplay').onclick=()=>start(10)
  $('#eight').onclick=()=>start(11)
  all('.lesson').forEach((b,i)=>b.onclick=()=>start(i))
 }
 $('.settings').hidden=moves||phase==='pause'&&battle.practice>=0
 if($('#offline'))$('#offline').hidden=phase!=='how'||moves
 $('.modal').scrollTop=0
}
function dialog(mode){
 resetInput();enter(mode)
 const result=mode==='end',how=mode==='how'
 $('#bonus').hidden=!result;$('#tabs').hidden=result;$('#moves').hidden=true;$('.settings').hidden=false;if($('#offline'))$('#offline').hidden=!how
 $('#dialogTitle').textContent=how?'Kako se igra':result?['Pobeda!','Poraz','Nerešeno'][battle.winner<0?2:battle.winner]:'Pauza'
 $('#randomSuper').hidden=$('#shuffle').hidden=result;renderShuffle()
 $('#guide').hidden=result;$('#stats').hidden=!result;$('#close').hidden=result;$('#back').hidden=how
 $('#guide').innerHTML=guide.map(([k,label,words])=>'<div>'+icon(k)+'<p><b>'+label+'.</b> '+words+'</p></div>').join('')+
  '<small>Za 90 sekundi obori rivala ili sačuvaj veći procenat zdravlja. '+(keyboardMode?'A/D kratko za iskorak, drži za hod · W skok · S čučanj · S pa D magija · 1 brzi · 2 jaki (drži za punjenje) · 3 blok · 0 specijal · 4–6 magije · 7–9 specijali · E/R/F moći · Esc pauza. Rade i numerički tasteri, J, K, Space i Q.':'Izaberi težinu protivnika.')+'</small>'
 if(result){
  const f=battle.f[0],p=profiles[hero]
  const news=arts[hero].filter((a,i)=>gates[i]>earn.lv&&gates[i]<=earn.next).map(a=>a.name)
  for(const [i,l] of [20,40,50].entries())if(earn.lv<l&&earn.next>=l)news.push(names[hero][i])
  $('#bonus').innerHTML='<b>+'+earn.xp+' XP · '+heroes[hero].name+' · LV '+earn.next+'</b>'+meter(p)+'<small>'+earn.gains.map(g=>g[0]+' +'+g[1]).join(' · ')+'</small>'+
   (earn.ranks.length?'<p>Viši rang · '+earn.ranks.map(i=>arts[hero][i].name).join(', ')+'</p>':'')+
   (news.length?'<p>Nova tehnika · '+news.join(', ')+'</p>':'')+(earn.next>earn.lv?'<p>Poene rasporedi u meniju Moj heroj.</p>':'')+
   (saved?'':'<p>Pregledač ne čuva napredak. Podaci ostaju do zatvaranja igre.</p>')
  $('#stats').innerHTML=[[f.hits,'Pogodaka'],[f.specials,'Specijali'],[f.damage,'Šteta'],[f.parries,'Kontre']].map(([v,k])=>'<div><b>'+v+'</b>'+k+'</div>').join('')
 }
 if(!result)tabs(!how&&battle.practice>=0)
 $('#back').textContent='Izbor heroja'
 $('#proceed').innerHTML=how?'Razumem':result?icon('retry')+'Revanš':'Nastavi'
 $('.modal').scrollTop=0
}
function home(){resetInput();select(hero,false);enter('pick');announce('');sfx('ui')}
function resume(){
 if(phase==='how')home()
 else if(phase==='pause'){enter('fight');sfx('ui');stamp=0}
 else if(phase==='end')start()
}
function pause(){
 if(phase==='fight'||phase==='intro'){announce('');dialog('pause')}
}
function tick(ms){
 raf=requestAnimationFrame(tick)
 const dt=stamp?Math.min((ms-stamp)*.001,.16):0;stamp=ms
 if(phase==='hero')return
 if(phase==='pick'){menuDraw(ms);return}
 if(phase==='pause'||phase==='how'||phase==='end')return
 if(phase==='intro'){
  intro+=dt;clock+=dt
  if(intro>1){announce('BORBA!');sfx('fight');enter('fight')}
 }else if(phase==='fight'){
  intro+=dt;if(intro>1.46&&!ann.hidden)announce('')
  gestures.check(ms)
  keyboard.check(ms)
  carry+=dt
  while(carry>=1/120&&!battle.done){
   if(battle.freeze<=0)clock+=(battle.slowMo>0?.36:1)/120
   battle.tick(1/120);carry-=1/120
  }
 }else if(phase==='outro'){
  outro+=dt;clock+=.3*dt
  if(outro>=2.14)dialog('end')
 }
 refresh();arena.draw(dt,clock,outro)
}
function axis(x){
 horizontal=x
 if(!battle)return
 const input=keyboard.axis||x
 battle.cmd[0].walk=input
 const length=($('.rail').clientWidth-$('#stick').clientWidth)*.466
 $('#stick').style.transform='translateX('+(input*length)+'px)'
}
const pad=$('#pad')
let touchGuard=false
function sparring(){
 if(battle.practice!==10)return
 battle.spar=(battle.spar+1)%5;battle.drillClock=1.3
 battle.cmd[1].walk=0
}
function setCharge(amount){
 const f=battle.f[0]
 f.charge=f.stun||f.knock||f.ice||f.attack||f.input||battle.practiceWait?0:amount
}
function useSpecial(){
 if(battle.power(0,'special')&&randomSuper)rollAfter=battle.f[0].attack
}
function choose(field,index,activate=false){
 const f=battle.f[0]
 if(!battle.cards){battle.notice(0,'SLOBODAN TRENING');return}
 if(f.attack?.variant==='special'&&!f.attack.resolved){battle.notice(0,'SPECIJAL U TOKU');return}
 const spell=field==='spell'
 f[field]=index??(f[field]+1)%3
 if(!spell)rollAfter=null
 save(field+hero,f[field])
 if(activate&&spell){battle.cast(0);return}
 if(activate&&f.spark>=100){useSpecial();return}
 const tips=spell?[f.id?'ZAMRZAVA':'PALI','USPORAVA','OBARA']:['PROJEKTIL','LETEĆI UDARAC','OLUJA']
 battle.notice(0,(spell?battle.spellName():battle.superName())+' · '+tips[f[field]])
 f.noticeTime=1.2;sfx('ui')
}
function tapAction(key,ms=0){
 if(key==='magic')choose('spell')
 else if(/^super[0-2]$/.test(key))choose('superIndex',Number(key.at(-1)),true)
 else if(key==='special')useSpecial()
 else if(key==='spar')sparring()
 else if(key==='pause'||key==='pauseBtn')pause()
 else if(['form','burst','ultimate'].includes(key))battle.power(0,key)
 else if(key){lastPress=performance.now();battle.press(key,key==='heavy'?strength(ms):0)}
}
const gestures=new Swipes({
 revision:()=>battle.f[0].revision,
 expects:sign=>battle.expectsDirection(sign),
 walk:axis,dash:sign=>battle.dash(0,sign),
 press:(key,down)=>$('#'+key)?.classList.toggle('pressed',down),
 vertical:sign=>battle.vertical(0,sign),
 charge:setCharge,
 tap:tapAction,
 hold:(v,cancel)=>{
  touchGuard=v
  if(battle){
   battle.guard(v||keyboard.held.has('block'),cancel)
   if(v)battle.press('block')
   if(cancel)battle.f[0].latch=0
  }
 }
})
match.onpointerdown=e=>{
 if(phase!=='fight'||e.button!==0)return
 e.preventDefault()
 const button=e.target.closest('button'),isPad=!button&&pad.contains(e.target)
 const action=button?.id==='pauseBtn'?'pause':isPad?'pad':button?.id
 let analog=0
 if(isPad){
  const r=$('.rail').getBoundingClientRect()
  analog=clamp((e.clientX-r.left-r.width/2)/(r.width*.29),-1,1)
 }
 if(e.pointerType==='touch'){keyboardMode=false;match.classList.remove('keyboard')}
 match.setPointerCapture(e.pointerId)
 gestures.down(e.pointerId,e.clientX,e.clientY,e.timeStamp,action,Math.abs(analog)<.15?0:analog)
}
match.onpointermove=e=>gestures.move(e.pointerId,e.clientX,e.clientY,e.timeStamp)
match.onpointerup=e=>gestures.up(e.pointerId,e.clientX,e.clientY,e.timeStamp)
match.onlostpointercapture=match.onpointercancel=e=>gestures.up(e.pointerId,e.clientX,e.clientY,e.timeStamp,true)
match.addEventListener('click',e=>{
 if(e.detail!==0||phase!=='fight')return
 const key=e.target.closest('button')?.id
 tapAction(key)
})
const keyboard=new FightKeys({
 revision:()=>battle.f[0].revision,
 expects:sign=>battle.expectsDirection(sign),
 spellReady:()=>activeSpell(battle.f[0]),
 vertical:sign=>battle.vertical(0,sign),
 dash:sign=>battle.dash(0,sign),
 walk:()=>axis(horizontal),
 guard:on=>battle.guard(on||touchGuard),
 charge:setCharge,
 press:(key,on)=>$('#'+key).classList.toggle('pressed',on),
 queue:(key,value)=>{lastPress=performance.now();battle.press(key,value)},
 spell:index=>choose('spell',index,true),special:index=>choose('superIndex',index,true),
 power:key=>key==='special'?useSpecial():battle.power(0,key)
})
window.addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey||e.isComposing)return
 if(phase==='fight'&&keyboard.down(physicalKey(e),e.timeStamp,e.repeat)){
  keyboardMode=true;match.classList.add('keyboard');e.preventDefault();return
 }
 if(e.repeat)return
 if(e.code==='Escape'){if(phase==='hero')home();else if(['how','pause'].includes(phase))resume();else pause();return}
 if(phase==='pick'&&['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(e.code)){
  select(e.code==='ArrowRight'||e.code==='KeyD'?1:0);return
 }
 if(e.code==='Enter'&&document.activeElement?.tagName!=='BUTTON'){if(phase==='pick')start();else resume()}
})
window.addEventListener('keyup',e=>{
 if(phase==='fight'&&keyboard.up(physicalKey(e),e.timeStamp))e.preventDefault()
})
document.addEventListener('pointerdown',unlock,{once:true})
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
window.addEventListener('blur',pause)
window.addEventListener('resize',resize)
document.addEventListener('fullscreenchange',icons)
window.addEventListener('contextmenu',e=>e.preventDefault())
all('.audio').forEach(b=>b.onclick=()=>{sound=!sound;save('sound',+sound);icons();sfx('ui')})
all('.screen').forEach(b=>b.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}icons()})
all('.pick').forEach((b,i)=>b.onclick=()=>select(i))
all('.settings .levels button').forEach((b,i)=>b.onclick=()=>{difficulty(i);sfx('ui')})
$('#randomSuper').onclick=()=>{
 randomSuper=!randomSuper;save('randomSuper',+randomSuper);renderShuffle();sfx('ui')
 if(!randomSuper)rollAfter=null
}
$('#shuffle').onclick=()=>{
 shuffle=!shuffle;save('shuffle',+shuffle);renderShuffle();layoutCards(shuffle);sfx('ui')
 if(battle)deal=actionKeys.map(k=>battle.f[0].deck[k]).join('')
}
$('#start').onclick=()=>start();$('#how').onclick=()=>dialog('how')
$('#learn').onclick=()=>{dialog('how');tabs(true)}
$('#basics').onclick=()=>tabs(false);$('#combos').onclick=()=>tabs(true)
$('#close').onclick=resume;$('#back').onclick=home;$('#proceed').onclick=resume
select(hero,false);difficulty(level);icons();resize();requestAnimationFrame(tick)

function meter(p){
 const l=levelOf(p),xp=p.xp-minXP(l),next=minXP(l+1)-minXP(l)
 return '<div class="meter"><i style="width:'+(l===50?100:100*xp/next)+'%"></i></div>'
}
function showHero(keep=false){
 const pane=$('#details'),old=keep?pane.scrollTop:0
 const p=profiles[hero],lv=levelOf(p),art=arts[hero],next=gates.find(x=>x>lv)
 enter('hero')
 $('#heroName').innerHTML=heroes[hero].name+' <span>LV '+lv+'</span>'
 $('#heroXP').textContent=lv===50?'Maksimalan nivo':(p.xp-minXP(lv))+' / '+(minXP(lv+1)-minXP(lv))+' XP'
 $('.rosterHead .meter').outerHTML=meter(p)
 $('#record').innerHTML='<b>'+p.wins+' / '+p.games+'</b>Pobede / mečevi<br><b>'+p.best+'×</b> Najduža serija'
 const stat=branch===1,key=stat?'stat':'talent',free=spare(p,key)
 all('#branches button').forEach((b,i)=>{
  b.setAttribute('aria-pressed',i===branch)
  const pts=i===3?0:i?spare(p,i===1?'stat':'talent'):0
  b.textContent=['Tehnike','Atributi','Talenti','Špil'][i]+(pts?' +'+pts:'')
 })
 if(branch===3){
  const deck=new Duel(hero)
  pane.innerHTML='<div class="introLine"><p><b>12 karata</b> · Svaka grupa se vrti zasebno. Posle četvrte vraća se prva.</p></div><div id="deck">'+['block','quick','heavy'].map(key=>
   '<section class="'+key+'"><h3>'+icon(symbols[key])+words[key]+'</h3>'+Array.from({length:4},(_,j)=>{
    const [name,glyph,,price,desc]=deck.card(0,key,j)
    return '<article><div>'+icon(glyph)+'<b>'+name+'</b><small>'+price+' EP</small></div><p>'+desc+'</p></article>'
   }).join('')+'</section>').join('')+'</div>'
  pane.scrollTop=0;return
 }
 const summary=stat?'Dva poena po nivou. Svaki atribut ima 12 stepeni.':'Jedan poen na svaka tri nivoa. Izaberi kako želiš da se boriš.'
 const special='<div class="powersList">'+names[hero].map((n,i)=>{
  const lock=[20,40,50][i]>lv
  return '<div class="learned '+(lock?'locked':'')+'"><small>LV '+[20,40,50][i]+'</small><strong>'+n+'</strong><span>'+['12 sekundi jačih i bržih napada uz bolju obnovu EP.','Drugi stav daje 23% jače specijale i 7% slabije fizičke udarce.','Razorni napad na daljinu uz punu Iskru.'][i]+'</span>'+(i===1&&!lock?'<button data-toggle="1">'+(p.stance?'Vrati osnovni stav':'Aktiviraj stav')+'</button>':'')+'</div>'
 }).join('')+'</div>'
 let html=branch?'<div class="introLine"><p><b>'+free+' slobodnih poena</b> · '+summary+'</p><button id="refund">Vrati poene</button></div><div class="upgradeGrid">'+
 (stat?attributes:talents).map(([title,desc],i)=>{
  const cap=stat?12:5,n=p[key][i]
  return '<div class="upgrade"><div><strong>'+title+' <small>'+n+' / '+cap+'</small></strong><span>'+desc+'</span><div class="ticks">'+Array.from({length:cap},(_,j)=>'<i class="'+(n>j?'on':'')+'"></i>').join('')+'</div></div><button data-buy="'+i+'" aria-label="Unapredi '+title+'" '+(!free||n===cap?'disabled':'')+'>+</button></div>'
 }).join('')+'</div>'+(!stat?'<div class="introLine"><p><b>Pasivne sposobnosti</b></p></div>'+passive[hero].map(x=>'<p class="trait">'+x+'</p>').join(''):''):
 '<div class="introLine"><p><b>'+gates.filter(x=>x<=lv).length+' / 10 tehnika</b> · '+(next?'Sledeća na nivou '+next:'Sve otključane')+'. U treningu možeš da probaš svaku.</p></div><div class="artGrid">'+art.map((a,i)=>{
  const lock=gates[i]>lv,n=p.uses[i],rank=tier(n)
  return '<div class="learned '+(lock?'locked':'')+'"><small>'+(lock?'LV '+gates[i]:'RANG '+['I','II','III','IV','V'][rank-1])+'</small><strong>'+a.name+'</strong><div class="route">'+sequence(a,-1)+'</div><span>'+a.text+'</span><div class="bottom"><em>'+(lock?'Zaključano':rank===5?'Majstor':n+' / '+limits[rank]+' uspešnih')+'</em><button data-try="'+i+'">Vežbaj</button></div>'+
  (rank===5?'<div class="evo">'+evolutions.map((e,j)=>'<button data-evo="'+i+','+j+'" aria-pressed="'+(j===p.evo[i])+'">'+e+'</button>').join('')+'</div>':'')+'</div>'
 }).join('')+'</div><div class="introLine"><p><b>Majstorstvo</b> · 20 uspešnih serija daje 5% jače udarce, 50 kraći oporavak, 100 direktan nastavak bez iskoraka. Posle 200 biraš dodatni element, lansiranje ili jači proboj.</p></div>'+special
 pane.innerHTML=html+'<p class="storage">'+(saved?'Napredak se čuva u ovom pregledaču.':'Pregledač ne dozvoljava čuvanje napretka.')+'</p>'
 pane.scrollTop=old
}
$('#details').onclick=e=>{
 const b=e.target.closest('button');if(!b)return
 const p=profiles[hero],k=branch===1?'stat':'talent'
 if(b.dataset.try!=null){start(+b.dataset.try);return}
 if(b.id==='refund')p[k].fill(0)
 else if(b.dataset.buy!=null)invest(p,k,+b.dataset.buy)
 else if(b.dataset.toggle)p.stance=+!p.stance
 else if(b.dataset.evo){const [i,j]=b.dataset.evo.split(',');p.evo[i]=+j}
 persist();showHero(true);sfx('ui')
}
$('#career').onclick=()=>{branch=0;showHero();sfx('ui')}
$('#exitHero').onclick=home
all('#branches button').forEach((b,i)=>b.onclick=()=>{branch=i;showHero();sfx('ui')})
