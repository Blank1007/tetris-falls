const jellyTiles=['#fd195d','#a6eb1d','#44dcee'].map((color,i)=>{
 const el=document.createElement('canvas');el.width=el.height=96;const c=el.getContext('2d');
 const g=c.createRadialGradient(35,19,3,48,48,62);g.addColorStop(0,i===0?'#ff92bc':i===1?'#edffa2':'#d4ffff');g.addColorStop(.28,color);g.addColorStop(.72,i===0?'#ac0648':i===1?'#65a200':'#137d99');g.addColorStop(1,color);
 c.beginPath();c.roundRect(2,2,92,92,20);c.fillStyle=g;c.fill();c.lineWidth=3;c.strokeStyle=color;c.stroke();
 c.beginPath();c.moveTo(13,31);c.quadraticCurveTo(14,10,34,11);c.strokeStyle='#ffffffa8';c.lineWidth=5;c.lineCap='round';c.stroke();
 for(const [x,y,r] of [[61,33,6],[34,65,4],[70,68,3]]){c.beginPath();c.arc(x,y,r,0,7);c.fillStyle='#0002';c.fill();c.strokeStyle='#fff6';c.lineWidth=1.5;c.stroke()}
 return el
});
const quietMotion=matchMedia('(prefers-reduced-motion:reduce)');
function paintBay(p,t,dt){
 const c=p.c,s=24;c.setTransform(2,0,0,2,0,0);const bg=c.createLinearGradient(0,0,0,408);bg.addColorStop(0,'#2e0e30');bg.addColorStop(1,'#180d25');c.fillStyle=bg;c.fillRect(0,0,240,408);
 c.strokeStyle='#533049';c.lineWidth=.45;c.beginPath();for(let x=0;x<=240;x+=24){c.moveTo(x,0);c.lineTo(x,408)}for(let y=0;y<=408;y+=24){c.moveTo(0,y);c.lineTo(240,y)}c.stroke();
 const h=1+Math.max(...p.wall.cells.map(v=>v[1])),top=(-h+(base+1)*p.t)*s;
 const holes=new Set(p.wall.cells.map(([x,y])=>(p.wall.x+x)+','+y));
 for(let y=0;y<h;y++)for(let x=0;x<W;x++){const a=x*s,b=top+y*s;if(!holes.has(x+','+y)){c.drawImage(jellyTiles[0],a,b,s,s);continue}
 c.fillStyle='#ffd48617';c.fillRect(a,b,s,s);c.strokeStyle='#ffda8c';c.lineWidth=1.8;c.beginPath();
 for(const [dx,dy,x1,y1,x2,y2] of [[0,-1,0,0,1,0],[1,0,1,0,1,1],[0,1,0,1,1,1],[-1,0,0,0,0,1]])if(!holes.has((x+dx)+','+(y+dy))){c.moveTo(a+x1*s,b+y1*s);c.lineTo(a+x2*s,b+y2*s)}c.stroke()}
 const ease=quietMotion.matches?1:1-Math.exp(-dt/42);p.drawX+=(p.x-p.drawX)*ease;
 const age=Math.max(0,t-p.pulse),squish=quietMotion.matches?0:Math.sin(age/33)*Math.exp(-age/110)*.09;
 const cells=shapes[p.type],ph=Math.max(...cells.map(v=>v[1])),width=1+Math.max(...cells.map(v=>v[0]));
 if(p.splashed){
   const sec=p.delay/1000, travel=quietMotion.matches?.18:1;c.save();
   c.globalAlpha=Math.max(0,1-sec/.72);
   for(const drop of p.burst){
     const x=drop.x+drop.vx*sec*travel,y=drop.y+(drop.vy*sec+195*sec*sec)*travel;
     c.fillStyle=p.i?'#58e4fe':'#acfa24';c.beginPath();c.ellipse(x,y,drop.r,drop.r*.8,sec*3,0,Math.PI*2);c.fill();
     c.fillStyle='#ffffdc';c.beginPath();c.arc(x-drop.r*.24,y-drop.r*.27,drop.r*.24,0,Math.PI*2);c.fill();
   }c.restore();
 }else{
 c.save();c.translate((p.drawX+width/2)*s,(base+1)*s);c.scale(1+squish,1-squish);
 for(const [x,y] of cells)c.drawImage(jellyTiles[p.i+1],(x-width/2)*s,(y-ph-1)*s,s,s);c.restore();
 }
 c.fillStyle='#df80b4';c.fillRect(0,(base+1)*s,240,1.5);
 p.el.querySelector('strong').textContent=p.points+' pts · '+(solo?'Best '+best:Math.min(goal,p.score)+' / '+goal);
 p.el.querySelector('.state').textContent=p.feedback||('Shape: '+names[p.type]+' · '+p.score+' passed');
}
