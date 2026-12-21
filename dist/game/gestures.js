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
   if(Math.abs(dx)<22||Math.abs(dx)<Math.abs(dy)){
    if(Math.abs(dy)>24){
     this.cancelAction(p);p.action=null;p.vertical=true
     if(this.owner===id){this.io.walk(0);this.owner=null}
     if(at-p.at<720)this.io.vertical?.(Math.sign(dy))
    }
    return
   }
   this.cancelAction(p);p.swipe=true
   if(this.owner===null)this.owner=id
  }
  if(this.owner!==id)return
  const displacement=x-p.origin,sign=Math.sign(displacement)
  if(!p.dir&&Math.abs(displacement)>=26&&at-p.at<445){
   p.dir=sign
   if(this.io.dash(sign)==='spell'){p.consumed=true;this.io.walk(0);return}
  }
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
  if(this.owner===id){this.owner=null;this.io.walk(0)}
  if(p.guard){this.io.hold(false,cancel);p.guard=false}
  else if(!cancel&&!p.swipe&&p.action&&p.action!=='pad'&&(p.action!=='heavy'||p.revision===this.io.revision?.()))this.io.tap(p.action,at-p.at)
  this.cancelAction(p)
 }
 clear(){
  for(const p of this.pointers.values())this.cancelAction(p)
  this.pointers.clear();this.owner=null;this.io.walk(0)
 }
}
