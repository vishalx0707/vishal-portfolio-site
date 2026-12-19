import { symbiote } from '../symbiote/symbiote.js';

const root = document.documentElement;

export function attachTheme(button, updateIcon) {
  return symbiote(button, {
    storageKey: 'portfolio-theme',
    darkClass: 'dark',
    createWash: makeWash,
    onApply(dark) {
      root.classList.remove('switching-theme');
      updateIcon(dark);
      // The initial page load already suppresses transitions until its first paint.
      if (root.classList.contains('theme-instant')) return;
      root.classList.add('theme-instant');
      void root.offsetWidth;
      root.classList.remove('theme-instant');
    },
  });
}

// Only invert the paper and typography. Photos, films and artwork keep their
// original colors. Read layout once, before the animation starts.
function makeWash(canvas, spreading, w, h) {
  root.classList.add('switching-theme');
  const nav = document.querySelector('.nav')?.getBoundingClientRect().bottom || 0;
  const frame = document.querySelector('.page-frame')?.getBoundingClientRect();
  const left = Math.max(0,frame?.left || 0);
  const right = Math.min(w,frame?.right || w);
  const width = right-left;
  // Only the central column needs compositing. The outer margins and
  // blue artwork can be painted directly alongside the moving strands.
  canvas.style.left = left+'px';
  canvas.style.width = width+'px';
  canvas.width = Math.ceil(canvas.width*width/w);
  const ctx = canvas.getContext('2d', {willReadFrequently:true});
  if (!ctx) return null;
  ctx.scale(canvas.width/width, canvas.height/h);
  ctx.translate(-left,0);
  const holes = [], panels = [];
  const status = document.querySelector('.availability')?.getBoundingClientRect();
  for (const el of document.querySelectorAll('.avatar,.work-media,.project-media :is(img,video),.design-image,.live-demo,.playground,.sketches canvas,.sheet,.shader-surface,.logo-tile img')) {
    const r = el.getBoundingClientRect();
    if (r.bottom <= nav || r.top >= h || r.right <= 0 || r.left >= w) continue;
    const top = Math.max(nav,r.top);
    if (el.matches('.shader-surface')) {
      const footer = el.matches('.footer-art');
      const bottom = footer ? el.parentElement.querySelector('.footer-meta a')?.getBoundingClientRect().top ?? r.bottom : r.bottom;
      if (bottom <= top) continue;
      const image = document.createElement('canvas');
      image.width = Math.round(r.width);
      image.height = Math.round(r.height);
      const paper = spreading ? '#0a0a0a' : '#ffffff';
      const brush = image.getContext('2d',{willReadFrequently:true});
      if (!brush) return null;
      el.dispatchEvent(new CustomEvent('inkpreview',{detail:{brush,dark:spreading}}));
      brush.globalCompositeOperation = 'destination-over';
      brush.fillStyle = paper;
      brush.fillRect(0,0,image.width,image.height);
      brush.globalCompositeOperation = 'source-over';
      const ratio = image.height/r.height;
      const fade = brush.createLinearGradient(0,0,0,(bottom-r.top)*ratio);
      fade.addColorStop(0,footer ? paper : paper+'00');
      fade.addColorStop(footer ? .7 : .6,paper+'00');
      fade.addColorStop(1,paper);
      brush.fillStyle = fade;
      brush.fillRect(0,0,image.width,image.height);
      const crop = [0,(top-r.top)*ratio,image.width,(bottom-top)*ratio];
      panels.push([image,...crop,r.left,top,r.width,bottom-top]);
    } else {
      holes.push([r.left,top,r.width,r.bottom-top]);
    }
  }
  return (boundary, edge) => {
    ctx.clearRect(0,0,w,h);
    ctx.save();
    if (!spreading) boundary.rect(0,0,w,h);
    ctx.clip(boundary,'evenodd');
    ctx.fillStyle = spreading ? '#f5f5f5' : '#ffffff';
    ctx.fillRect(left,0,width,h);
    for (const hole of holes) ctx.clearRect(...hole);
    ctx.restore();
    if (left || right<w || panels.length || status) {
      edge.save();
      edge.clip(boundary,'evenodd');
      edge.fillStyle = spreading ? '#03040a' : '#f4f4f5';
      edge.fillRect(0,0,left,h);
      edge.fillRect(right,0,w-right,h);
      for (const panel of panels) edge.drawImage(...panel);
      if (status && status.top >= nav) {
        edge.fillStyle = spreading ? '#84bd93' : '#528662';
        edge.beginPath();
        edge.arc(status.left+3,status.top+status.height/2,3,0,2*Math.PI);
        edge.fill();
      }
      edge.restore();
    }
  };
}
