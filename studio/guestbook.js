import {render} from '/drawboard/ink.js?v=393';


const book=document.getElementById('guestbook');
const full=!book;
if(book)book.innerHTML=`<div class="book-head"><h2>Drawboard</h2>
 <a class="draw-open" href="/drawboard/">Draw one</a><a href="/drawboard/gallery/">View gallery</a></div>
 <div class="guest-strip" aria-busy="true"><div class="sketches"></div></div>
 <div class="book-foot"><button class="pause-strip" type="button">Pause gallery</button><span role="status" class="guest-status"></span></div>`;
const strip=document.querySelector('.guest-strip'),track=document.querySelector('.sketches');
const pause=document.querySelector('.pause-strip'),status=document.querySelector('.guest-status');
const viewer=document.createElement('dialog');
viewer.className='sketch-viewer';
viewer.setAttribute('aria-label','Drawing preview');
viewer.innerHTML=`
  <div class="sketch-head">
    <span></span>
    <button type="button" class="remove-sketch" hidden>Delete</button>
    <button type="button" class="close-sketch" autofocus>Close</button>
  </div>
  <section></section>
  <div class="confirm-sketch" hidden>
    <p role="status">Delete this drawing? This can’t be undone.</p>
    <button type="button" class="cancel-sketch">Cancel</button>
    <button type="button" class="remove-sketch">Delete</button>
  </div>`;
document.body.append(viewer);
const closeViewer=viewer.querySelector('.close-sketch');
const remove=viewer.querySelector('.remove-sketch');
const confirmation=viewer.querySelector('.confirm-sketch');
const cancel=confirmation.querySelector('.cancel-sketch');
const confirmRemove=confirmation.querySelector('.remove-sketch');
const message=confirmation.querySelector('p');
let selected, deleting=false;
function askToDelete(asking){
  remove.hidden=asking||!selected?.canDelete;
  confirmation.hidden=!asking;
  message.textContent='Delete this drawing? This can’t be undone.';
}
closeViewer.onclick=()=>viewer.close();
viewer.onclick=e=>{if(e.target===viewer&&!deleting)viewer.close()};
remove.onclick=()=>{askToDelete(true);cancel.focus()};
cancel.onclick=()=>{askToDelete(false);remove.focus()};
viewer.oncancel=e=>{
  if(deleting||!confirmation.hidden)e.preventDefault();
  if(!deleting&&!confirmation.hidden)cancel.click();
};
confirmRemove.onclick=async()=>{
  if(deleting||!selected?.canDelete)return;
  deleting=true;
  closeViewer.disabled=cancel.disabled=confirmRemove.disabled=true;
  message.textContent='Deleting…';
  const params=new URLSearchParams({id:selected.id});
  if(selected.page)params.set('page',selected.page);
  try{
    const response=await fetch('/api/drawings?'+params,{
      method:'DELETE',headers:{'Content-Type':'application/json'}
    });
    if(!response.ok){
      message.textContent=response.status===403?'Only the original browser can delete this drawing.':
        response.status===404?'The gallery changed. Refresh and try again.':
        'Couldn’t delete this drawing. Try again.';
      return;
    }
    // An archive request started before this deletion may still be in flight.
    removed.add(selected.id);
    viewer.close();
    display(pending||shown);
  }catch{
    message.textContent='Couldn’t delete this drawing. Try again.';
  }finally{
    deleting=false;
    closeViewer.disabled=cancel.disabled=confirmRemove.disabled=false;
  }
};
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let near=full,moving=!reduced.matches,frame,previous,position=0;
let span=0,loopStart=0,hovered=false,focused=false,touching=false,resumeTimer;
let shown=[],pending;
const removed=new Set();
const drawings=new WeakMap();
function paint(canvas){
  if(canvas.width)return;
  canvas.width=full?800:400;canvas.height=canvas.width*5/8;
  render(canvas,drawings.get(canvas));
}
// Keep the full list scrollable without allocating a bitmap for every drawing
// and both copies of the loop on small devices.
const thumbnails=new IntersectionObserver(changes=>{
  for(const {target:canvas,isIntersecting} of changes){
    if(isIntersecting)paint(canvas);
    else if(canvas.width)canvas.width=canvas.height=0;
  }
},{root:strip,rootMargin:full?'700px 0px':'0px 800px'});
function art(entry,large){
  const canvas=document.createElement('canvas');
  if(large){
    canvas.width=1600;canvas.height=1000;
    render(canvas,entry);
  }else{
    canvas.width=canvas.height=0;
    drawings.set(canvas,entry);
    thumbnails.observe(canvas);
  }
  return canvas;
}
function card(entry,copy=false){
  const el=document.createElement('figure');
  const name=entry.name||'Anonymous';
  if(entry.id)el.dataset.entry=entry.id;
  const button=document.createElement('button'),caption=document.createElement('figcaption');
  if(copy){el.setAttribute('aria-hidden','true');button.tabIndex=-1}
  button.type='button';button.setAttribute('aria-label','Open sketch · '+name);
  button.append(art(entry,false));
  button.onclick=()=>{
    selected=entry;
    askToDelete(false);
    viewer.querySelector('span').textContent=name;
    viewer.querySelector('section').replaceChildren(art(entry,true));
    viewer.showModal();sync();
  };
  caption.textContent=name;el.append(button,caption);return el;
}
function display(data){
  if(viewer.open||touching||resumeTimer){pending=data;return}
  pending=null;
  const entries=data.filter(entry=>!removed.has(entry.id));
  const samePrefix=shown.every((old,i)=>old.id===entries[i]?.id&&
    old.page===entries[i].page&&old.canDelete===entries[i].canDelete);
  status.textContent=full&&!entries.length?'No drawings yet.':'';
  if(samePrefix&&shown.length===entries.length&&shown.length)return;
  // Preserve the visible slide when the loop grows or a new sketch arrives.
  const width=strip&&track.firstElementChild?.offsetWidth;
  const offset=span?(strip.scrollLeft+span)%span:0;
  const index=width?Math.floor(offset/width):0;
  const anchor=entries.findIndex(entry=>entry.id===shown[index]?.id);
  if(full&&samePrefix){
    track.append(...entries.slice(shown.length).map(entry=>card(entry)));
  }else{
    thumbnails.disconnect();
    track.replaceChildren(...entries.map(entry=>card(entry)));
  }
  shown=entries;
  if(full)return;
  book.querySelector('.book-head a:last-child').hidden=!entries.length;
  layout(width&&anchor>=0?anchor*width+offset%width:0);
}
function layout(offset=0){
  const width=shown.length*(track.firstElementChild?.offsetWidth||0);
  const viewport=strip.clientWidth;
  span=width>viewport?width:0;
  loopStart=span-viewport/2;
  pause.hidden=!span;
  const copies=track.querySelectorAll('figure[aria-hidden]');
  if(span&&!copies.length){
    // Start in the middle so the first swipe works in either direction.
    const duplicate=entry=>card(entry,true);
    track.prepend(...shown.map(duplicate));
    track.append(...shown.map(duplicate));
    strip.scrollLeft=prepareLoop(span+offset);
  }else if(!span)copies.forEach(copy=>{
    thumbnails.unobserve(copy.querySelector('canvas'));
    copy.remove();
  });
  sync();
}
// An observer runs after the frame. Paint the destination before jumping
// between identical parts of the strip so the seam never flashes blank.
function prepareLoop(x){
  const width=span/shown.length;
  const end=Math.ceil((x+strip.clientWidth)/width);
  for(let i=Math.floor(x/width);i<end;i++){
    const canvas=track.children[i]?.querySelector('canvas');
    if(canvas)paint(canvas);
  }
  return x;
}
function wrap(x){
  if(x<loopStart)return prepareLoop(x+span);
  if(x>=loopStart+span)return prepareLoop(x-span);
  return x;
}
function tick(now){
  if(previous){
    position=wrap(position+Math.min(now-previous,60)*.026);
    strip.scrollLeft=position;
  }
  previous=now;frame=requestAnimationFrame(tick);
}
function sync(){
  if(full)return;
  cancelAnimationFrame(frame);previous=0;position=strip.scrollLeft;
  pause.textContent=moving?'Pause gallery':'Play gallery';
  if(!span||!moving||!near||hovered||focused||touching||resumeTimer)return;
  if(!document.hidden&&!document.querySelector('.switching-theme,dialog[open]'))frame=requestAnimationFrame(tick);
}
function recenter(){
  if(!span||touching)return;
  const x=strip.scrollLeft;
  // Ignore fractional rounding at the seam on high-density displays.
  if(x<loopStart-1||x>loopStart+span+1)strip.scrollLeft=wrap(x);
}
function resumeAfterScroll(){
  clearTimeout(resumeTimer);
  resumeTimer=setTimeout(()=>{
    resumeTimer=null;
    recenter();
    if(pending)display(pending);
    sync();
  },1100);
}
let refreshing=false,retryTimer,lastHead,refreshAfter=0,retries=0,archiveUntil=0;
let visible=full,complete=false,guest=false,prefetched;
// Existing artists predate this hint. Learn it on their first unshared read.
function viewerHint(){
  try{return localStorage.getItem('drawboard-viewer')==='guest'}catch{return false}
}
async function fetchPage(cursor){
  const query=cursor?'?page='+encodeURIComponent(cursor):'?all';
  const response=await fetch('/api/drawings'+query+(guest?'&public=1':''),{
    credentials:guest?'omit':'same-origin',signal:AbortSignal.timeout?.(12000)
  });
  if(!response.ok)throw Error();
  if(!cursor&&!guest&&response.headers.get('X-Drawboard-Viewer')==='guest'){
    guest=true;
    try{localStorage.setItem('drawboard-viewer','guest')}catch{}
  }
  return {entries:await response.json(),next:response.headers.get('X-Next-Drawings')};
}
async function refresh(){
  if(!near||document.hidden||refreshing)return;
  const now=Date.now();
  if(now<refreshAfter&&guest===viewerHint()&&(complete||!visible||retries))return;
  clearTimeout(retryTimer);
  refreshing=true;
  const previousGuest=guest;
  guest=viewerHint();
  try{
    // Continue a prefetched chain without fetching the head a second time.
    const resume=guest===previousGuest&&now<refreshAfter&&prefetched;
    let {entries,next}=resume||await fetchPage();
    prefetched={entries,next};
    const head=entries.map(entry=>entry.id).join(',')+'|'+next;
    refreshAfter=Date.now()+90000;
    if(complete&&guest===previousGuest&&head===lastHead&&Date.now()<archiveUntil)return;
    const all=new Map(),visited=new Set();
    while(true){
      for(const entry of entries)if(!all.has(entry.id))all.set(entry.id,entry);
      if(!next)break;
      if(visited.has(next))throw Error('Repeated gallery cursor');
      if(!shown.length&&all.size)display([...all.values()]);
      // Prefetch only the first page on approach. Stop paging if the user leaves.
      if(!visible||document.hidden){complete=false;return}
      visited.add(next);
      ({entries,next}=await fetchPage(next));
    }
    display([...all.values()]);
    lastHead=head;
    complete=true;
    retries=0;
    archiveUntil=Date.now()+300000;
  }catch{
    complete=false;
    retries++;
    const delay=Math.min(300000,30000*2**Math.min(retries-1,4));
    refreshAfter=Date.now()+delay;
    if(!shown.length)status.textContent='Drawings are temporarily unavailable.';
    if(visible&&retries<=2)retryTimer=setTimeout(refresh,delay+100);
  }finally{strip?.removeAttribute('aria-busy');refreshing=false}
}
if(book){
  display([]);
  new ResizeObserver(()=>layout()).observe(strip);
  pause.onclick=()=>{
    moving=!moving;
    // An explicit Play should not wait for a previous swipe to settle.
    if(moving){clearTimeout(resumeTimer);resumeTimer=null;if(pending)display(pending)}
    sync();
  };
  strip.onpointerenter=e=>{if(e.pointerType==='mouse'){hovered=true;sync()}};
  strip.onpointerleave=e=>{if(e.pointerType==='mouse'){hovered=false;sync()}};
  strip.onfocusin=e=>{focused=e.target.matches(':focus-visible');sync()};
  strip.onfocusout=()=>{focused=false;sync()};
  // Native panning cancels pointer events before the finger lifts. Leave
  // scrollLeft entirely to the browser through the swipe and its momentum.
  strip.addEventListener('touchstart',()=>{
    if(!span)return;
    touching=true;
    clearTimeout(resumeTimer);
    resumeTimer=null;
    sync();
  },{passive:true});
  const release=e=>{
    if(!touching||Array.from(e.touches).some(t=>strip.contains(t.target)))return;
    touching=false;
    resumeAfterScroll();
  };
  strip.addEventListener('touchend',release,{passive:true});
  strip.addEventListener('touchcancel',release,{passive:true});
  strip.addEventListener('scroll',()=>{if(resumeTimer)resumeAfterScroll()},{passive:true});
  strip.addEventListener('scrollend',()=>{if(resumeTimer)recenter()});
  window.addEventListener('pagehide',()=>{touching=hovered=false;cancelAnimationFrame(frame)});
  reduced.onchange=()=>{moving=!reduced.matches;sync()};
  new IntersectionObserver(([e])=>{near=e.isIntersecting;sync();refresh()},{rootMargin:'600px 0px'}).observe(book);
  new IntersectionObserver(([e])=>{
    visible=e.isIntersecting;
    if(visible){near=true;sync();refresh()}
  }).observe(book);
}
viewer.onclose=()=>{if(pending)display(pending);sync()};
document.addEventListener('overlaychange',sync);
document.addEventListener('visibilitychange',()=>{sync();refresh()});
window.addEventListener('pageshow',()=>{sync();refresh()});
if(!full)setInterval(()=>{if(visible)refresh()},120000);
refresh();
