export function grit(root){
  const modes=['Halftone','ASCII','Glass'];
  root.innerHTML=`<div class="compare" style="--split:50%">
    <img src="/assets/grit-study.jpg" alt="Blue butterfly against black" width="1080" height="1920">
    <canvas aria-hidden="true"></canvas>
    <div class="compare-handle" aria-hidden="true"><span><svg viewBox="0 0 24 24" class="icon"><path d="m8 8-4 4 4 4m8-8 4 4-4 4"/></svg></span></div>
    <input type="range" min="0" max="100" value="50" aria-label="Original image width">
    <div class="compare-tags"><span>Original</span><span>Halftone</span></div>
    </div><div class="demo-choices">${modes.map((mode,i)=>'<button type="button" aria-pressed="'+(i===0)+'">'+mode+'</button>').join('')}</div>`;
  const compare=root.querySelector('.compare'),slider=root.querySelector('input');
  const img=root.querySelector('img'),canvas=root.querySelector('canvas');
  const buttons=root.querySelectorAll('button');
  let mode=0;
  function split(){
    compare.style.setProperty('--split',slider.value+'%');
    slider.setAttribute('aria-valuetext',slider.value+'% original');
  }
  slider.oninput=split;
  split();
  const w=1200,h=740;
  canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d');
  function paint(){
    if(!img.naturalWidth)return;
    ctx.drawImage(img,0,646,1080,666,0,0,w,h);
    if(mode===2){
      for(let x=0;x<w;x++){
        const p=(x%38)/38;
        const sx=Math.min(1078,Math.max(0,x*.9+16*Math.sin((p-.5)*2.9)));
        ctx.drawImage(img,sx,646,2,666,x,0,1,h);
        ctx.fillStyle='rgba(195,218,255,'+(.22*Math.pow(1-p,5))+')';
        ctx.fillRect(x,0,1,h);
      }
      return;
    }
    const pixels=ctx.getImageData(0,0,w,h).data;
    ctx.fillStyle=mode===0?'#f4f2ed':'#151746';ctx.fillRect(0,0,w,h);
    ctx.fillStyle=mode===0?'#233996':'#cee6ff';
    ctx.font='bold 14px monospace';
    const pitch=mode===0?7:11;
    ctx.beginPath();
    for(let y=0;y<h;y+=pitch){
      for(let x=mode===0&&y%14?3:0;x<w;x+=pitch){
        const i=4*(y*w+x),v=(pixels[i]*.24+pixels[i+1]*.55+pixels[i+2]*.21)/255;
        if(mode===0){
          const r=Math.min(5,v*6.7);
          ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,Math.PI*2);
        }else ctx.fillText(' .:+x0#%@'[Math.floor(v*8)],x,y);
      }
    }
    if(mode===0)ctx.fill();
  }
  img.onload=paint;
  if(img.complete)paint();
  buttons.forEach((button,i)=>button.onclick=()=>{
    mode=i;
    buttons.forEach(b=>b.setAttribute('aria-pressed',b===button));
    root.querySelector('.compare-tags span:last-child').textContent=modes[i];
    if(slider.valueAsNumber>96){slider.value='50';split()}
    paint();
  });
}
