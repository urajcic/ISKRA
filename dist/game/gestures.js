// Track each thumb independently. A drag takes precedence over a button tap.
export const strength=ms=>Math.max(0,Math.min(1,(ms-220)/880))
export class Swipes{
 constructor(io){this.io=io;this.pointers=new Map();this.owner=null}
 down(id,x,y,at,action,pad=0){
  if(this.pointers.has(id))this.up(id,x,y,at,true)
  const p={revision:this.io.revision?.(),id,x,y,at,action,guard:false,swipe:false,origin:x,axis:0,dir:0}
  this.pointers.set(id,p)
  if(action==='pad'&&this.owner===null){
   this.owner=id;p.axis=pad;this.io.walk(pad)
  }else if(action&&action!=='pause'&&action!=='pad')this.io.press(action,true)
 }
 check(at){
  for(const p of this.pointers.values()){
   if(p.action==='heavy'&&!p.swipe&&at-p.at>220){
    p.charged=true;this.io.charge?.(p.revision===this.io.revision?.()?strength(at-p.at):0)
   }
   if(p.action==='block'&&!p.swipe&&!p.guard&&at-p.at>=155){
    p.guard=true;this.io.hold(true)
   }
  }
 }
 move(id,x,y,at){
  const p=this.pointers.get(id)
  if(!p)return
  const dx=x-p.x,dy=y-p.y
  if(p.vertical||p.consumed)return
  if(!p.swipe){
   if(Math.abs(dx)<20||Math.abs(dx)<Math.abs(dy)){
    if(Math.abs(dy)>=20){
     this.cancelAction(p);p.action=null;p.vertical=true
     if(this.owner===id){this.io.walk(0);this.owner=null}
     if(at-p.at<850)this.io.vertical?.(Math.sign(dy))
    }
    return
   }
   this.cancelAction(p);p.swipe=true
   if(this.owner===null)this.owner=id
  }
  const displacement=x-p.origin,sign=Math.sign(displacement)
  if(!p.dir&&Math.abs(displacement)>=20&&(at-p.at<445||this.io.expects?.(sign))){
   p.dir=sign
   if(this.io.dash(sign)==='spell'){p.consumed=true;if(this.owner===id)this.io.walk(0);return}
  }
  if(this.owner!==id)return
  if(Math.abs(displacement)>46)p.origin=x-sign*46
  p.axis=Math.abs(displacement)<6?0:Math.max(-1,Math.min(1,displacement/32))
  this.io.walk(p.axis)
 }
 cancelAction(p){
  if(p.charged){p.charged=false;this.io.charge?.(0)}
  if(p.guard){p.guard=false;this.io.hold(false,true)}
  if(p.action&&p.action!=='pad'&&p.action!=='pause')this.io.press(p.action,false)
 }
 up(id,x,y,at,cancel=false){
  const p=this.pointers.get(id)
  if(!p)return
  if(!cancel)this.move(id,x,y,at)
  this.pointers.delete(id)
  if(this.owner===id){
   if(!cancel&&p.action==='pad'&&!p.swipe&&Math.abs(p.axis)>.36&&at-p.at<180)this.io.dash(Math.sign(p.axis))
   this.owner=null;this.io.walk(0)
  }
  if(p.guard){this.io.hold(false,cancel);p.guard=false}
  else if(!cancel&&!p.swipe&&p.action&&p.action!=='pad'&&(p.action!=='heavy'||p.revision===this.io.revision?.()))this.io.tap(p.action,at-p.at)
  this.cancelAction(p)
 }
 clear(){
  for(const p of this.pointers.values())this.cancelAction(p)
  this.pointers.clear();this.owner=null;this.io.walk(0)
 }
}

// Track physical keys separately, so overlapping aliases release the action only once.
const bindings={
 KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right',
 ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',
 Digit1:'quick',Numpad1:'quick',KeyJ:'quick',
 Digit2:'heavy',Numpad2:'heavy',KeyK:'heavy',
 Digit3:'block',Numpad3:'block',Space:'block',
 Digit0:'special',Numpad0:'special',KeyQ:'special',
 KeyE:'form',KeyR:'ultimate',KeyF:'burst'
}
for(let n=4;n<=9;n++)bindings['Digit'+n]=bindings['Numpad'+n]=n<7?'spell'+(n-4):'special'+(n-7)
// Num Lock off may report navigation keys. Keep the normal arrows independent.
const navigation=['Insert','End','ArrowDown','PageDown','ArrowLeft','Clear','ArrowRight','Home','ArrowUp','PageUp']
export function physicalKey({code='',key='',location,keyCode}){
 if(/^Numpad[0-9]$/.test(code))return code
 if(location===3||code.startsWith('Numpad')){
  const n=navigation.indexOf(key)
  if(n>=0)return 'Numpad'+n
  if(/^[0-9]$/.test(key))return 'Numpad'+key
 }
 if(keyCode>=96&&keyCode<=105)return 'Numpad'+(keyCode-96)
 if(!code||code==='Unidentified'){
  if(/^[0-9]$/.test(key))return 'Digit'+key
  if(/^[a-z]$/i.test(key))return 'Key'+key.toUpperCase()
  return key
 }
 return code
}
export class FightKeys{
 constructor(io){this.io=io;this.pressed=new Set();this.held=new Map();this.axis=0}
 down(code,at,repeat=false){
  const action=bindings[code]
  if(!action)return false
  if(repeat||this.pressed.has(code))return true
  this.pressed.add(code)
  if(this.held.has(action))return true
  const io=this.io,p={at,revision:io.revision()}
  this.held.set(action,p)
  if(action==='up'||action==='down')io.vertical(action==='up'?-1:1)
  else if(action==='right'||action==='left'){
   // Commit an expected direction on keydown. A held key otherwise stays a walk.
   const sign=action==='right'?1:-1
   if((sign>0&&io.spellReady?.())||io.expects?.(sign)){
    p.consumed=!!io.dash(sign)
   }
  }else if(['quick','heavy','block'].includes(action)){
   // Preserve order when the next key arrives just before A/D keyup.
   const key=this.held.has('right')?'right':'left',dir=this.held.get(key)
   if(dir&&!dir.consumed&&!dir.walked&&dir.revision===io.revision()){
    dir.consumed=true;io.dash(key==='right'?1:-1)
   }
   io.press(action,true)
   if(action==='block')io.guard(true)
   if(action!=='heavy')io.queue(action)
  }else if(action.startsWith('spell'))io.spell(Number(action.at(-1)))
  else if(action.startsWith('special')&&action!=='special')io.special(Number(action.at(-1)))
  else io.power(action)
  return true
 }
 check(at){
  const heavy=this.held.get('heavy')
  if(heavy&&heavy.revision===this.io.revision())this.io.charge(strength(at-heavy.at))
  const walking=key=>{
   const p=this.held.get(key)
   if(!p||p.consumed||at-p.at<155)return false
   p.walked=true
   return true
  }
  const axis=Number(walking('right'))-Number(walking('left'))
  if(axis!==this.axis){this.axis=axis;this.io.walk(axis)}
 }
 up(code,at){
  if(!this.pressed.delete(code))return false
  const action=bindings[code],io=this.io,p=this.held.get(action)
  for(const other of this.pressed)if(bindings[other]===action)return true
  this.held.delete(action)
  if(action==='heavy'){
   if(p.revision===io.revision())io.queue('heavy',strength(at-p.at))
   io.charge(0)
  }
  if(action==='block')io.guard(false)
  if(['quick','heavy','block'].includes(action))io.press(action,false)
  if(action==='left'||action==='right'){
   if(!p.consumed&&!p.walked&&at-p.at<360&&p.revision===io.revision())io.dash(action==='right'?1:-1)
   this.check(at)
  }
  return true
 }
 clear(){
  this.pressed.clear();this.held.clear();this.axis=0
 }
}
