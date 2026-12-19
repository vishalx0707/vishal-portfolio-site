import {toggleTheme} from '/studio/ink.js?v=388';
import {background,stroke,palette} from './ink.js?v=393';
import {icon,instrument} from './tools.js';

const $=q=>document.querySelector(q),all=q=>[...document.querySelectorAll(q)];
const pad=$('#pad'),ctx=pad.getContext('2d'),surface=$('.paper').getContext('2d');
const dock=$('.dock'),post=$('.publish'),notice=$('.notice'),status=post.querySelector('[role=status]');
const button=name=>$('[data-icon="'+name+'"]');
const root=document.documentElement;
const draftKey='drawboard-draft';
const saved=(()=>{try{return JSON.parse(sessionStorage.getItem(draftKey))}catch{return null}})();
let lines=saved?.strokes??[],paper=saved?.paper??2,tool=0,pointer=null,busy=false,drawFrame=0,points=0;
// A restored draft can be undone one stroke at a time, just like a fresh one.
let undo=lines.map((_,i)=>lines.slice(0,i)),redo=[];
const colors=[0,0,8,0],sizes=[6,20,42,36];
const snapshot=()=>({version:2,paper,strokes:lines});
function stash(){
  try{sessionStorage.setItem(draftKey,JSON.stringify(snapshot()))}catch{}
}
function hasInk(){
  if(!lines.length)return false;
  if(lines[lines.length-1][1]!==3)return true;
  // Read pixels only after erasing, never during a drag. The paper is separate.
  if(drawFrame){cancelAnimationFrame(drawFrame);repaint()}
  const pixels=ctx.getImageData(0,0,pad.width,pad.height).data;
  // Fully transparent pixels can still have nonzero RGB values in Brave.
  for(let i=3;i<pixels.length;i+=4)if(pixels[i])return true;
  return false;
}
function update(){
  const disabled=busy||pointer!==null;
  button('undo').disabled=disabled||!undo.length;
  button('redo').disabled=disabled||!redo.length;
  button('clear').disabled=disabled||!lines.length;
  const empty=disabled||!hasInk();
  if(!disabled)post.elements.artist.hidden=empty&&!post.elements.artist.value;
  button('download').disabled=post.querySelector('button').disabled=empty;
}
function repaint(){
  drawFrame=0;ctx.clearRect(0,0,1600,1000);
  for(const line of lines)stroke(ctx,line);
  if(pointer)stroke(ctx,pointer.line);
}
function commit(){
  points=lines.reduce((n,line)=>n+(line.length-3)/2,0);
  if(drawFrame)cancelAnimationFrame(drawFrame);
  notice.textContent='';status.textContent='';repaint();update();stash();
}
function remember(){
  undo.push(lines);if(undo.length>240)undo.shift();
  redo=[];
}
function historyChange(from,to){
  if(pointer!==null||busy||!from.length)return;
  to.push(lines);lines=from.pop();commit();
}
button('undo').onclick=()=>historyChange(undo,redo);
button('redo').onclick=()=>historyChange(redo,undo);
button('clear').onclick=()=>{remember();lines=[];commit()};
function changePaper(index){
  if(busy)return;
  paper=index;background(surface,paper);
  all('[data-paper]').forEach((btn,i)=>btn.setAttribute('aria-pressed',i===paper));stash();
}
all('[data-paper]').forEach((btn,i)=>btn.onclick=()=>changePaper(i));
all('[data-icon]').forEach(btn=>{btn.innerHTML=icon(btn.dataset.icon);btn.title=btn.getAttribute('aria-label')});
const range=$('.widths input');
function settings(){
  all('[data-pen]').forEach((btn,i)=>{
    btn.setAttribute('aria-pressed',i===tool);
    btn.style.setProperty('--tip',palette[colors[i]]);
  });
  range.value=sizes[tool];$('.widths output').value=sizes[tool];
  const color=palette[colors[tool]];
  dock.style.setProperty('--paint',color);
  dock.style.setProperty('--dot',Math.min(23,6+sizes[tool]*.35)+'px');
  $('.color').disabled=tool===3;
  all('.swatches button').forEach((b,i)=>b.setAttribute('aria-pressed',colors[tool]===i));
}
function panel(name){
  for(const el of dock.children)el.hidden=!el.classList.contains(name);
}
all('[data-pen]').forEach((btn,i)=>{
  btn.innerHTML=instrument(i);btn.title=btn.getAttribute('aria-label');
  btn.onclick=()=>{tool=i;settings()};
});
palette.forEach((value,i)=>{
  const b=document.createElement('button');b.style.background=value;b.title=value;
  b.setAttribute('aria-label',value);b.onclick=()=>{colors[tool]=i;settings();panel('pens');$('.color').focus({preventScroll:true})};
  $('.swatches').append(b);
});
$('.size').onclick=()=>{panel('widths');range.focus({preventScroll:true})};
range.oninput=()=>{sizes[tool]=range.valueAsNumber;settings()};
$('.color').onclick=()=>{panel('inks');$('.swatches [aria-pressed=true]').focus({preventScroll:true})};
function backToTools(){
  const trigger=$('.widths').hidden?'.color':'.size';
  panel('pens');$(trigger).focus({preventScroll:true});
}
all('[data-icon=back]').forEach(b=>b.onclick=backToTools);
function showTools(visible){
  dock.hidden=!visible;button('tools').setAttribute('aria-pressed',visible);
  if(!visible)panel('pens');
}
button('tools').onclick=()=>showTools(dock.hidden);
button('expand').onclick=()=>{
  const on=root.classList.toggle('focus-mode');
  button('expand').innerHTML=icon(on?'shrink':'expand');
  button('expand').setAttribute('aria-pressed',on);
  window.scrollTo({top:0,behavior:'instant'});
};
function theme(value){
  root.dataset.theme=value;
  $('.theme').innerHTML=icon(value==='dark'?'light':'dark');
}
$('.theme').onclick=()=>toggleTheme($('.theme'),dark=>theme(dark?'dark':'light'));
window.addEventListener('storage',e=>{if(e.key==='portfolio-theme')theme(e.newValue||'light')});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    if(!dock.hidden&&$('.pens').hidden)backToTools();
    else if(root.classList.contains('focus-mode'))button('expand').click();
    return;
  }
  if(e.target===post.elements.artist)return;
  const key=e.key.toLowerCase();
  if((e.ctrlKey||e.metaKey)&&['z','y'].includes(key)){
    e.preventDefault();button(key==='y'||e.shiftKey?'redo':'undo').click();
  }
});

function append(event){
  const {rect,line}=pointer;
  const samples=event.type==='pointermove'&&event.getCoalescedEvents?.();
  for(const p of samples?.length?samples:[event]){
    if(points+(line.length-3)/2>=24000){notice.textContent='Drawing full. Undo a stroke or post your sketch.';break}
    const x=Math.max(0,Math.min(1600,Math.round((p.clientX-rect.left)*1600/rect.width)));
    const y=Math.max(0,Math.min(1000,Math.round((p.clientY-rect.top)*1000/rect.height)));
    if(line.length>=5&&line[line.length-2]===x&&line[line.length-1]===y)continue;
    line.push(x,y);
  }
  if(!drawFrame)drawFrame=requestAnimationFrame(repaint);
}
// Keep a live stroke separate from history so a Pencil can take over from
// a resting hand without leaving a stray dot or consuming an undo step.
function finish(keep=true){
  if(!pointer)return;
  const {line}=pointer;
  pointer=null;
  if(keep){
    remember();lines=[...lines,line];points+=(line.length-3)/2;stash();
  }
  update();
}
function begin(id,type,event){
  if(busy)return;
  if(pointer){
    if(type==='pen'&&pointer.type==='touch')finish(false);
    else if(id===pointer.id||(event.isPrimary&&type===pointer.type))finish();
    else return;
  }
  if(lines.length>=240||points>=24000){notice.textContent='Drawing full. Undo a stroke or post your sketch.';return}
  if(tool===3&&!lines.length){notice.textContent='Choose a pen to start drawing.';return}
  panel('pens');
  pointer={id,type,rect:pad.getBoundingClientRect(),line:[colors[tool],tool,sizes[tool]]};
  notice.textContent='';status.textContent='';append(event);update();
  return true;
}
pad.onpointerdown=e=>{
  if(e.button>0||!begin(e.pointerId,e.pointerType,e))return;
  e.preventDefault();
  // Some browsers reject capture. The window handlers still track the stroke.
  try{pad.setPointerCapture?.(e.pointerId)}catch{}
};
window.addEventListener('pointermove',e=>{
  if(e.pointerId!==pointer?.id)return;
  if(e.pointerType==='mouse'&&!e.buttons)return finish();
  pointer.hasMoves=true;
  append(e);
});
window.addEventListener('pointerup',e=>{
  if(e.pointerId!==pointer?.id)return;
  append(e);finish();
});
const endPointer=e=>{if(e.pointerId===pointer?.id)finish()};
window.addEventListener('pointercancel',endPointer);
pad.onlostpointercapture=endPointer;

// Pair native touches with pointers. Use touch samples when pointer moves
// are unavailable and handle the lift even if pointerup never arrives.
pad.addEventListener('touchstart',e=>{
  if(e.cancelable)e.preventDefault();
  const touches=Array.from(e.changedTouches);
  const t=touches.find(t=>t.touchType==='stylus')||touches[0];
  if(!t)return;
  const type=t.touchType==='stylus'?'pen':'touch';
  if(!pointer||(type==='pen'&&pointer.type==='touch'))begin('touch-'+t.identifier,type,t);
  if(pointer?.type===type&&pointer.touchId===undefined)pointer.touchId=t.identifier;
},{passive:false});
pad.addEventListener('touchmove',e=>{
  if(e.cancelable)e.preventDefault();
  if(!pointer||pointer.hasMoves)return;
  for(const t of Array.from(e.changedTouches))if(t.identifier===pointer.touchId)append(t);
},{passive:false});
const endTouch=e=>{
  for(const t of Array.from(e.changedTouches)){
    if(t.identifier!==pointer?.touchId)continue;
    if(e.type==='touchend')append(t);
    finish();
  }
};
pad.addEventListener('touchend',endTouch);
pad.addEventListener('touchcancel',endTouch);
pad.oncontextmenu=e=>e.preventDefault();
for(const type of ['blur','pagehide','resize'])window.addEventListener(type,()=>finish());
document.addEventListener('visibilitychange',()=>{if(document.hidden)finish()});
button('download').onclick=()=>{
  if(drawFrame){cancelAnimationFrame(drawFrame);repaint()}
  // Export the two visible layers at their native resolution, including
  // the exact paper lines, highlighter blending and erased edges.
  const image=document.createElement('canvas');
  image.width=pad.width;image.height=pad.height;
  const output=image.getContext('2d');
  output.drawImage(surface.canvas,0,0);
  output.drawImage(pad,0,0);
  image.toBlob(blob=>{
    image.width=image.height=0;
    if(!blob){status.textContent='Couldn’t export PNG. Try again.';return}
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='sketch.png';a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),10000);
  });
};
post.onsubmit=async e=>{
  e.preventDefault();
  if(busy||post.querySelector('button').disabled)return;
  busy=true;update();status.textContent='Posting…';
  try{
    const body=JSON.stringify({...snapshot(),name:post.elements.artist.value.trim()});
    let res;
    for(let attempt=0;attempt<3;attempt++){
      res=await fetch('/api/drawings',{method:'POST',headers:{'Content-Type':'application/json'},body});
      if(![409,429].includes(res.status)||attempt===2)break;
      status.textContent='Another sketch just arrived. Retrying…';
      await new Promise(resolve=>setTimeout(resolve,1600+Math.random()*650));
    }
    if(!res.ok)throw Error();
    await res.json();
    // A routing hint only. The HttpOnly cookie remains the sole owner proof.
    try{localStorage.setItem('drawboard-viewer','artist')}catch{}
    try{sessionStorage.removeItem(draftKey)}catch{}
    // A Back navigation may restore this exact document from the browser cache.
    lines=[];undo=[];redo=[];points=0;busy=false;
    post.reset();status.textContent='';notice.textContent='';repaint();update();
    location.assign('/#guestbook');
  }catch{
    status.textContent='Couldn’t post. Your drawing is still here. Try again.';
    busy=false;update();
  }
};
changePaper(paper);showTools(true);settings();theme(root.dataset.theme);commit();
