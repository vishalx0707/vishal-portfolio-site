export const palette=['#161616','#575757','#999995','#ffffff','#a83129','#e03131','#f76707','#f59f00','#ffda26','#74b816','#2f9e44','#0ca678','#1098ad','#1c7ed6','#395eea','#7048e8','#ae3ec9','#d6336c'];
const oldInks=['#1b1b1d','#335ad6','#e15041','#29906e','#cc831a','#9c59b9'];
export function background(c,paper){
  c.fillStyle=['#fdfbf6','#ffffff','#fbf9f2'][paper];
  c.fillRect(0,0,1600,1000);
  if(paper===0){
    c.fillStyle='#c3ced999';
    for(let y=48;y<1000;y+=48)c.fillRect(0,y,1600,1.6);
    c.fillStyle='#f09b9b99';c.fillRect(140,0,2,1000);
  }
}
export function stroke(c,line,legacy=false){
  const [color,tool,size]=legacy?[line[0],0,5]:line;
  const i=legacy?1:3;
  c.save();
  c.globalCompositeOperation=tool===3?'destination-out':'source-over';
  c.globalAlpha=tool===2?.48:1;
  c.lineWidth=size;
  c.lineCap=tool===2?'square':'round';
  c.lineJoin='round';
  c.strokeStyle=(legacy?oldInks:palette)[color];
  c.beginPath();
  if(line.length===i+2){
    // A tap has no direction. Draw its footprint explicitly across engines.
    c.fillStyle=c.strokeStyle;
    if(tool===2)c.rect(line[i]-size/2,line[i+1]-size/2,size,size);
    else c.arc(line[i],line[i+1],size/2,0,Math.PI*2);
    c.fill();c.restore();return;
  }
  c.moveTo(line[i],line[i+1]);
  for(let j=i+2;j<line.length-2;j+=2)c.quadraticCurveTo(line[j],line[j+1],(line[j]+line[j+2])/2,(line[j+1]+line[j+3])/2);
  c.lineTo(line[line.length-2],line[line.length-1]);
  c.stroke();c.restore();
}
export function render(canvas,entry){
  const c=canvas.getContext('2d');
  c.clearRect(0,0,canvas.width,canvas.height);
  c.save();
  const legacy=entry.version!==2;
  c.scale(canvas.width/(legacy?480:1600),canvas.height/(legacy?320:1000));
  for(const line of entry.strokes)stroke(c,line,legacy);
  c.restore();
  c.save();c.scale(canvas.width/1600,canvas.height/1000);
  c.globalCompositeOperation='destination-over';
  // Paper lines belong behind the ink and above the paper base.
  if(entry.paper===0){
    const sheet=document.createElement('canvas');sheet.width=1600;sheet.height=1000;
    background(sheet.getContext('2d'),0);c.drawImage(sheet,0,0);
  }else background(c,entry.paper??2);
  c.restore();
}
