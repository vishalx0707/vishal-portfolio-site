(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const phone = matchMedia("(max-width: 899px)");

  // Keep the artwork on a bounded 2D surface, even during theme changes.
  // Cache the four noise samples per pixel. Only the fold envelope moves.
  function smooth(a,b,x) {
    const f=Math.max(0,Math.min(1,(x-a)/(b-a)));
    return f*f*(3-2*f);
  }
  function noise(x,y) {
    let n=Math.imul(x,1597334677)^Math.imul(y,3812015801);
    n=Math.imul(n^(n>>>16),2246822519);
    n=Math.imul(n^(n>>>13),3266489917);
    return ((n^(n>>>16))>>>8)/16777216;
  }
  function softwareFolds(ctx,footer,pw,ph,cropX,cropY) {
    const canvas=ctx.canvas;
    const w=canvas.width,h=canvas.height;
    const image=ctx.createImageData(w,h), pixels=image.data;
    const grain=new Float32Array(4*w*h);
    const wx=new Float32Array(w),wy=new Float32Array(h);
    const sharp=smooth(.9,1.15,h/(cropY*ph));
    const weight=f=>f+(smooth(.17,.83,f)-f)*sharp;
    const u=x=>(x+.5)/w*cropX+(1-cropX)*.5;
    const v=y=>{
      const coord=(y+.5)/h*cropY+(1-cropY)*(footer ? .5:.25);
      return footer?1-coord:coord;
    };
    for(let row=0,i=0;row<h;row++){
      const ty=v(row)*ph-.5,iy=Math.floor(ty);
      wy[row]=weight(ty-iy);
      for(let col=0;col<w;col++,i+=4){
        const tx=u(col)*pw-.5,ix=Math.floor(tx);
        if(!row)wx[col]=weight(tx-ix);
        grain[i]=noise(ix,iy);grain[i+1]=noise(ix+1,iy);
        grain[i+2]=noise(ix,iy+1);grain[i+3]=noise(ix+1,iy+1);
      }
    }
    const fold=(e,a,b,width,start)=>smooth(a,b,e)*Math.exp(-Math.max(0,e-start)/width);
    const phone=pw<1000;
    return function paint(time,touch,dark,target=ctx){
      const phase=time*.523599,drift=Math.sin(time*.19);
      const lean=((touch[0]-.5)*.026+(touch[1]-.5)*.012)*touch[2];
      for(let row=0,i=0;row<h;row++){
        const band=(row+.5)/h,uv=v(row);
        const y=Math.max(0,Math.min(1,uv-.018*drift));
        const bow=.0015*Math.sin(6.28318*y)+.0007*Math.sin(12.56636*y);
        const dx=.006*(Math.sin(phase*.65-6*uv)-Math.sin(-6*uv))+.013*drift+lean*(1-.55*Math.abs(band-touch[1]));
        const left=-.069+y*(phone ? .393:.257)+bow;
        const middle=(phone ? .2895:.289)+y*(phone ? .388:.254)+bow;
        const right=.738+y*(phone ? .387:.255)+bow;
        const l=33-23.8*smooth(.206,1.1,y),m=49.3-32.8*smooth(.265,1.04,y),r=60-43*smooth(.28,1.19,y);
        const base=241.5+8.8*smooth(.194,1.1,y);
        const fade=footer?smooth(0,.62,band):1;
        const paperAlpha=footer?smooth(.14,.62,band):1;
        // Interpolate the low-frequency envelope, never the dithered pixels.
        let last=0;
        for(let start=0;start<w;start+=4){
          const x0=u(start+3), bend=3.6*uv+2.1*x0-1.2;
          const x=x0-.025*(Math.sin(phase+bend)-Math.sin(bend))-dx;
          const tone=base-Math.max(l*fold(x-left,-.022,.026,.066,.016),m*fold(x-middle,-.027,.017,.086,.015),r*fold(x-right,-.0115,.0065,.503,.0025));
          const strength=Math.max(0,Math.min(1,(249-tone)/60));
          const blue=smooth(.17,.82,x),outer=smooth(.78,.99,x);
          const pr=dark?0:249-59*strength,pg=dark?0:pr+8*blue*strength,pb=dark?0:249-(41-14*blue)*strength;
          let ir=110-57*strength,ig=129+(-78+18*blue+13*outer)*strength,ib=188+(-80+38*blue+14*outer)*strength;
          if(dark){ir=ir*.65+127*.35;ig=ig*.65+153*.35;ib=ib*.65+223*.35;}
          const density=Math.min(1,(255-tone)/61)*fade;
          if(!start)last=density;
          for(let j=0;j<4&&start+j<w;j++,i+=4){
            const d=last+(density-last)*(j+1)*.25;
            const a=wx[start+j],b=wy[row];
            const top=(grain[i]<=d?1-a:0)+(grain[i+1]<=d?a:0);
            const bot=(grain[i+2]<=d?1-a:0)+(grain[i+3]<=d?a:0);
            const cover=top+(bot-top)*b;
            const alpha=paperAlpha+(1-paperAlpha)*cover;
            const mix=alpha?cover/alpha:0;
            pixels[i]=pr+(ir-pr)*mix;pixels[i+1]=pg+(ig-pg)*mix;pixels[i+2]=pb+(ib-pb)*mix;pixels[i+3]=alpha*255;
          }
          last=density;
        }
      }
      target.putImageData(image,0,0);
    };
  }

  function mount(canvas) {
    const phase = Number(canvas.dataset.phase ?? 0);
    const footer = canvas.parentElement.classList.contains("footer-art");
    const ctx = canvas.getContext('2d', {willReadFrequently:true});
    if (!ctx) return; // The responsive poster stays in place.
    let paint, lost = false;
    let visible = false;
    let frame = null;
    let previous = null;
    let elapsed = 0;
    const aim=[.5,.5,0], touch=[.5,.5,0];
    const surface=canvas.parentElement;
    let releaseTimer;
    function point(event) {
      if (!event.isPrimary || reduced.matches) return;
      clearTimeout(releaseTimer);
      const box=surface.getBoundingClientRect();
      aim[0]=(event.clientX-box.left)/box.width;
      aim[1]=(event.clientY-box.top)/box.height;
      if (!aim[2] && touch[2]<.01) {
        touch[0]=aim[0];
        touch[1]=aim[1];
      }
      aim[2]=1;
    }
    function release() {
      aim[2]=0;

    }
    surface.addEventListener('pointermove',point);
    surface.addEventListener('pointerdown',point);
    surface.addEventListener('pointerup',event=>{
      if (event.pointerType==='mouse') release();
      else releaseTimer=setTimeout(release,180);
    });
    surface.addEventListener('pointerleave',event=>{
      if(event.pointerType==='mouse' || event.pointerType==='pen')release();
    });
    surface.addEventListener('pointercancel',release);
    let sizeDirty = true;

    function render(now) {
      if (!reduced.matches && previous !== null && now - previous < 31) {
        frame = requestAnimationFrame(render);
        return;
      }
      const dt = previous===null ? 1/60 : Math.min(.08,(now-previous)/1000);
      if (!reduced.matches) elapsed += dt;
      previous = now;
      if (sizeDirty) {
        const width = canvas.clientWidth;
        const height = canvas.clientHeight;
        if (!width || !height) { frame = previous = null; return; }
        const dpr = Math.min(phone.matches ? 1 : 1.25, window.devicePixelRatio || 1, Math.sqrt(300000/(width*height)));
        canvas.width = Math.round(width*dpr);
        canvas.height = Math.round(height*dpr);
        const [pw,ph] = phone.matches ? [780,400] : [1440,480];
        const scale = Math.max(width/pw,height/ph);
        paint = softwareFolds(ctx,footer,pw,ph,width/(scale*pw),height/(scale*ph));
        sizeDirty = false;
      }
      const ease = 1 - Math.exp(-dt * 5);
      for (let i=0;i<3;i++) touch[i]+=(aim[i]-touch[i])*ease;
      draw();
      canvas.classList.add("is-rendering");
      frame = reduced.matches ? null : requestAnimationFrame(render);
    }

    function draw() {
      const dark = document.documentElement.dataset.theme === "dark";
      paint?.(elapsed + phase, touch, dark);
    }

    function sync() {
      const obscured = document.documentElement.classList.contains("switching-theme") || document.querySelector("dialog[open], .case-modal:not([hidden])");
      if (lost || !visible || document.hidden || obscured) {
        release();
        touch[2]=0;
        cancelAnimationFrame(frame);
        frame = previous = null;
        return;
      }
      if (reduced.matches) {
        release();
        touch[2]=0;
      }
      if (frame === null) {
        frame = requestAnimationFrame(render);
      }
    }

    // Use the same grain, time and pointer displacement for both palettes.
    surface.addEventListener('inkpreview', ({detail:{brush,dark}}) => {
      if (!paint || lost || sizeDirty) return;
      brush.canvas.width = canvas.width;
      brush.canvas.height = canvas.height;
      paint(elapsed + phase, touch, dark, brush);
    });

    // Update the paused shader in the same frame that the ink lifts.
    new MutationObserver(() => {
      if (visible && !sizeDirty) draw();
    }).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
    const resize = () => { sizeDirty = true; sync(); };
    new ResizeObserver(resize).observe(canvas.parentElement);
    window.addEventListener("resize", resize);
    phone.addEventListener("change", resize);
    reduced.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    document.addEventListener("overlaychange", sync);
    canvas.addEventListener("contextlost", () => {
      lost = true;
      paint = null;
      canvas.classList.remove("is-rendering");
      sync();
    });
    canvas.addEventListener("contextrestored", () => {
      lost = false;
      resize();
    });
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }).observe(canvas.parentElement);
  }

  document.querySelectorAll(".shader-surface > canvas").forEach(mount);
})();
