// The page stays live under two transparent layers. Only the moving edge and
// the light/dark wash are repainted. Repeated taps reverse the same field.
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let running, graphicsLost = false;

// Once the browser reports a graphics reset, keep theme changes instant
// for this document, including when the reset happened between taps.
function lost() {
  graphicsLost = true;
  running?.finish();
}
for (const event of ['contextlost','webglcontextlost']) {
  document.addEventListener(event,lost,true);
}

export function toggleTheme(button, setTheme) {
  const dark = running ? !running.dark : root.dataset.theme !== 'dark';
  try { localStorage.setItem('portfolio-theme', dark ? 'dark' : 'light'); } catch {}
  if (running) {
    running.dark = dark;
    running.resetTimeout();
    return;
  }
  function apply(value) {
    // Commit the palette in one paint, without a second fade on the nav and buttons.
    root.classList.add('theme-instant');
    try {
      setTheme(value);
      void root.offsetWidth;
    } finally {
      root.classList.remove('theme-instant');
    }
  }
  if (reduced.matches || document.hidden || graphicsLost ||
      !CSS.supports('mix-blend-mode', 'difference') || !window.Path2D) {
    apply(dark);
    return;
  }

  const state = running = {dark,finish,resetTimeout};
  const events = new AbortController();
  const {signal} = events;
  const mobile = matchMedia('(max-width: 767px), (pointer: coarse)').matches;
  const duration = mobile ? (dark ? 1280 : 1140) : (dark ? 1780 : 1620);
  const rect = button.getBoundingClientRect();
  const wash = document.createElement('canvas');
  const ink = document.createElement('canvas');
  wash.className = 'theme-wash';
  ink.className = 'theme-ink';
  for (const layer of [wash, ink]) layer.setAttribute('aria-hidden','true');
  let frame, timeout;

  function resetTimeout() {
    clearTimeout(timeout);
    timeout = setTimeout(finish, duration + 1000);
  }

  function finish() {
    if (running !== state) return;
    running = null;
    events.abort();
    clearTimeout(timeout);
    cancelAnimationFrame(frame);
    wash.remove();
    ink.remove();
    wash.width = ink.width = 0;
    root.classList.remove('switching-theme');
    if (state.dark !== (root.dataset.theme === 'dark')) apply(state.dark);
  }

  try {
    root.classList.add('switching-theme');
    const render = makeField(ink, wash, rect.left + rect.width/2, rect.top + rect.height/2, dark, mobile);
    if (!render) return finish();
    document.body.append(wash, ink);
    for (const event of ['resize','scroll','pagehide']) window.addEventListener(event,finish,{signal,passive:true});
    document.addEventListener('visibilitychange',finish,{signal});
    reduced.addEventListener('change',finish,{signal});
    window.visualViewport?.addEventListener('resize',finish,{signal});
    window.addEventListener('storage', event => {
      if (event.key === 'portfolio-theme' || event.key === null) {
        state.dark = event.newValue === 'dark';
        finish();
      }
    },{signal});
    let previous = performance.now();
    let progress = dark ? 0 : 1;
    function paint(now) {
      if (running !== state) return;
      try {
        const elapsed = now - previous;
        if (elapsed > 250) return finish();
        if (elapsed >= 15) {
          previous = now;
          progress = clamp(progress + (state.dark ? elapsed : -elapsed) / duration);
          if (progress === 0 || progress === 1) return finish();
          render(progress);
        }
        frame = requestAnimationFrame(paint);
      } catch {
        lost();
      }
    }
    resetTimeout();
    frame = requestAnimationFrame(paint);
  } catch {
    lost();
  }
}

// Only invert the paper and typography. Photos, films and artwork keep their
// original colors. Read layout once, before the animation starts.
function makeWash(canvas, spreading, w, h) {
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
        edge.arc(status.left+3,status.top+status.height/2,3,0,tau);
        edge.fill();
      }
      edge.restore();
    }
  };
}

const {min, max, hypot, sin, cos, PI} = Math;
const tau = 2*PI;
const clamp = u => max(0,min(1,u));
function smooth(u) {
  const s = clamp(u);
  return s*s*(3-2*s);
}

// Draw contours with a changing cross section instead of constant-width strokes.
// Highlights follow the normals of the strand and break up around each bend.
function ribbon(c, points, color, offset, thickness, closed=false) {
  const count = points.length;
  const path = new Path2D();
  for (const side of [1,-1]) {
    for (let j=0; j<=count; j++) {
      const n = closed ? j%count : min(j,count-1);
      const p = points[side===1 ? n : count-1-n];
      const half = typeof thickness === 'number' ? thickness : thickness(p);
      const d = p.r * (offset + side * half);
      path.lineTo(p.x+p.nx*d,p.y+p.ny*d);
    }
  }
  c.fillStyle = color;
  c.fill(path);
}

function coat(c, points, closed=false) {
  // Round tight turns before offsetting the spine into two edges.
  if (!closed) {
    for (let pass=0;pass<2;pass++) {
      let prev=points[0];
      for (let i=1;i<points.length-1;i++) {
        const p=points[i], next=points[i+1];
        const x=(prev.x+2*p.x+next.x)/4, y=(prev.y+2*p.y+next.y)/4;
        prev=p;
        points[i]={...p,x,y};
      }
    }
  }
  for (let i=0; i<points.length; i++) {
    const p = points[i];
    const prev = points[i-1] || (closed ? points.at(-1) : p);
    const next = points[i+1] || (closed ? points[0] : p);
    const dx = next.x-prev.x, dy = next.y-prev.y;
    const length = hypot(dx,dy)||1;
    p.nx = -dy/length;
    p.ny = dx/length;
    const facing = .55*p.nx + .83*p.ny;
    p.light = smooth(.57+.48*facing+.34*sin(p.phase));
    p.glint = smooth(2.8*(p.light-.67)+.27*cos(1.7*p.phase));
  }
  // Paint a narrow contact shadow along the body, avoiding a full-screen blur.
  c.save();
  c.translate(0,2);
  ribbon(c,points,'#00091a14',0,1.2,closed);
  ribbon(c,points,'#00091a1a',0,1.07,closed);
  c.restore();
  ribbon(c,points,'#040508',0,1,closed);
  ribbon(c,points,'#11151d',-.29,p=>.31*p.light,closed);
  ribbon(c,points,'#28313e',-.44,p=>.16*p.light,closed);
  ribbon(c,points,'#627589',-.49,p=>.07*p.glint,closed);
  ribbon(c,points,'#c1d4e5',-.51,p=>.026*p.glint*p.glint,closed);
  ribbon(c,points,'#1b232e',.69,p=>.14*(1-.8*p.light),closed);
  ribbon(c,points,'#8e9bae',.7,p=>.032*smooth(.75-p.light+.32*cos(p.phase)),closed);
}

function makeField(canvas, wash, x, y, spreading, mobile) {
  const w = root.clientWidth, h = root.clientHeight;
  if (!w || !h) return null;
  const far = hypot(max(x,w-x), max(y,h-y));
  const scale = min(mobile ? min(w,h)/530 : 1.55,far/1110);
  // A bounded, CPU-backed drawing surface keeps ribbon tessellation off the GPU.
  const dpr = min(1.25,devicePixelRatio,Math.sqrt((mobile ? 540000 : 1250000)/(w*h)));
  canvas.width = wash.width = Math.ceil(w*dpr);
  canvas.height = wash.height = Math.ceil(h*dpr);
  const c = canvas.getContext('2d',{willReadFrequently:true});
  const shade = makeWash(wash,spreading,w,h);
  if (!c || !shade) return null;
  c.scale(canvas.width/w,canvas.height/h);
  const count = mobile ? 36 : 54;
  const arms = Array.from({length:count},(_,i) => {
    const angle = tau*(i+.31*sin(i*31))/count;
    const seed = 3.71*i;
    return {
      angle, seed, dx:cos(angle), dy:sin(angle),
      length: 153+80*sin(8.6*i)+46*cos(i*17),
      size: 20+8*cos(i*5.6)+5*sin(i*7.8),
      speed: 17+4*sin(i*7), side:i%2 ? 1 : -1
    };
  });
  const segments = mobile ? 160 : 352;
  const trunkSteps = mobile ? 26 : 48, forkSteps = mobile ? 12 : 22;
  const rootSteps = mobile ? 6 : 12;
  const angles = Array.from({length:segments}, (_,i) => {
    const a = i*tau/segments;
    return {a,dx:cos(a),dy:sin(a)};
  });
  return t => {
    c.clearRect(0,0,w,h);
    const pulse = sin(PI*t);
    const strength = scale*smooth(t*3.8)*smooth((1-t)*4.4);
    const radius = (far+8)*(.62*t+.38*smooth(t));
    const wave = t*7.5;
    function boundary(a) {
      const folds = 44*sin(5*a+wave*.4)+33*cos(9*a-wave*.36)
        +20*sin(16*a+wave*.7)+8*cos(29*a-wave)+4*sin(43*a+wave);
      return radius+folds*strength;
    }
    const rim = [];
    const path = new Path2D();
    for(const {a,dx,dy} of angles) {
      const r = boundary(a);
      const px = x+dx*r, py = y+dy*r;
      const phase = 23*a+wave;
      rim.push({x:px,y:py,r:strength*(11+4*sin(phase)+3*cos(7*a-wave)),phase});
      path.lineTo(px,py);
    }
    path.closePath();
    shade(path,c);
    if (strength<.01) return;
    coat(c,rim,true);

    for (const {angle,seed,dx,dy,length,size,speed,side} of arms) {
      const base = boundary(angle);
      const bx = x+dx*base, by = y+dy*base;
      if (bx < -90*scale || bx > w+90*scale || by < -90*scale || by > h+90*scale) continue;
      // The tip finds purchase, stretches out and waits while the root catches up.
      // On release, adhesion holds each tip a little longer before it lets go.
      const cycle = t*speed+seed;
      const grip = smooth(.5+.5*sin(cycle));
      const pull = spreading ? 1 : .88+.34*smooth(.45+.65*sin(cycle-1));
      const reach = strength*(length*(.74+.32*grip)+14*sin(cycle*.63))*pull;
      const thickness = size*strength*(.91-.24*grip)/Math.sqrt(pull);
      const bend = .55+.45*pulse;
      // Sample along a trail fixed in page coordinates. As the root advances,
      // the same bends travel down the body rather than sliding over the page.
      function trail(distance) {
        const k = distance/scale;
        return (25*sin(k*.025+seed)+10*cos(k*.049+seed*3)+22*sin(k*.014-seed))*strength*bend;
      }
      const start = trail(base);
      function center(u) {
        const distance = base+reach*u;
        const offset = trail(distance)-start*(1-smooth(u*1.4))
          + strength*u*(11*sin(cycle-5*u)+18*side*cos(cycle*.52-6*u));
        return {x:x+dx*distance-dy*offset,y:y+dy*distance+dx*offset};
      }
      const points = [];
      // A submerged root narrows into the dark surface behind the advancing rim.
      for(let i=rootSteps;i>0;i--) {
        const v=i/rootSteps;
        const distance=base-58*strength*v;
        const offset=(trail(distance)-start)*.56;
        points.push({x:x+distance*dx-offset*dy,y:y+distance*dy+offset*dx,
          r:thickness*(1-smooth(v)),phase:distance/scale*.064-wave+seed});
      }
      for (let i=0;i<=trunkSteps;i++) {
        const u = i/trunkSteps;
        const phase = (base+reach*u)/scale*.064-wave+seed;
        const taper = .72*(1-u)**2+.28*(1-u)+.08;
        const bulge = (.15*sin(phase)+.09*cos(phase*1.86))*smooth(u*6);
        const tip = .11*grip*smooth((u-.84)*9);
        const r = thickness*(taper*(1+bulge)+tip)*Math.sqrt(clamp((1-u)*18));
        points.push({...center(u),r,phase});
      }
      // Smaller filaments split away from the trunk on their own rhythm.
      const forks = length>(mobile ? 205 : 140) ? 2 : 1;
      for(let j=0;j<forks;j++) {
        const fork = [];
        const origin = j ? .53 : .25;
        const sign = j ? -side : side;
        const split = seed+j*2+wave*1.43;
        const span = .53+.2*sin(split);
        for(let i=0;i<=forkSteps;i++) {
          const u=i/forkSteps;
          const p=center(origin+u*span);
          const spread=sign*strength*u*(49+22*sin(split+4*u)+13*sin(seed-u*9));
          fork.push({
            x:p.x-dy*spread,y:p.y+dx*spread,
            r:thickness*(j ? .16 : .25)*(1-u)**1.25,
            phase:split+u*9
          });
        }
        coat(c,fork);
      }
      coat(c,points);
    }
  };
}
