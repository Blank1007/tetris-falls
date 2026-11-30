const $=id=>document.getElementById(id);
const blocks=['00011011','00102030','00101121','00102011','00010212','10111202','10200111'];
const names=['Square','Bar','Zig','Tee','Elbow','Hook','Zag'];
// Normalize every pose to its top-left corner; symmetric rotations compare equal.
function normalize(c){const x=Math.min(...c.map(v=>v[0])),y=Math.min(...c.map(v=>v[1]));return c.map(([a,b])=>[a-x,b-y]).sort((a,b)=>a[1]-b[1]||a[0]-b[0])}
const shapes=blocks.map(s=>normalize(s.match(/../g).map(v=>[+v[0],+v[1]])));
const W=10,R=17,base=15,goal=8,colors=['#6ee2ca','#ff9773'];let solo=false,mode='ready',queue=[],last=0;
const heldMoves=new Map();
function hold(id,p,k){if((mode!=='playing'&&mode!=='remote')||heldMoves.has(id))return;act(p,k);heldMoves.set(id,{p,k,next:performance.now()+190})}
const players=[0,1].map(i=>{const el=$('p'+i);el.innerHTML='<div class="player"><h2>Player '+(i+1)+'</h2><strong></strong></div><canvas class="board" width="480" height="816"></canvas><p class="state" aria-live="polite"></p><div class="controls"></div><p class="keys"></p>';el.querySelector('.keys').textContent=i?'← / → move · ↑ next · ↓ previous':'A / D move · W next · S previous';const p={i,el,c:el.querySelector('canvas').getContext('2d')};for(const [k,label] of [['left','◀ Left'],['prevShape','Prev shape'],['shape','Next shape'],['right','Right ▶']]){const b=document.createElement('button');b.textContent=label;b.setAttribute('aria-label','Player '+(i+1)+' '+label);if(k==='shape'||k==='prevShape')b.onclick=()=>act(p,k);else{b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);hold('touch'+e.pointerId,p,k)};b.onlostpointercapture=e=>heldMoves.delete('touch'+e.pointerId);b.onclick=e=>{if(e.detail===0)act(p,k)}}el.querySelector('.controls').append(b)}return p});
function course(n){while(queue.length<=n){const type=Math.floor(Math.random()*7),cells=shapes[type],width=1+Math.max(...cells.map(v=>v[0]));queue.push({type,cells,x:Math.floor(Math.random()*(W-width+1))})}return queue[n]}
function clampToBay(p){
 const width=1+Math.max(...shapes[p.type].map(v=>v[0]));
 p.x=Math.max(0,Math.min(W-width,p.x));
}
function startWall(p){p.wall=course(solo?0:p.score);p.t=0;p.delay=0;p.burst=null;p.splashed=false;clampToBay(p)}
let best=0;try{best=Number(localStorage.getItem("missingPieceBest"))||0}catch{}
function reset(){queue=[];for(const p of players){Object.assign(p,{type:0,x:4,drawX:4,pulse:-10000,points:0,streak:0,score:0,feedback:''});startWall(p)}}
function act(p,k,fromGuest=false){
 if(session && !fromGuest){
   if(session.host && p.i!==0)return;
   if(!session.host){if(mode==='remote' && p.i===1)session.link.send({kind:'move',key:k});return}
 }
 if(mode!=='playing'||p.delay>0||(solo&&p.i===1))return;
 const before=p.x;
 const changing=k==='shape'||k==='prevShape';
 if(changing)p.type=(p.type+(k==='shape'?1:shapes.length-1))%shapes.length;
 else p.x+=k==='left'?-1:1;
 clampToBay(p);if(changing||p.x!==before){p.pulse=performance.now();jellyAudio.fx(changing?'shape':'slide',p.i)}
}
function matches(p){return p.x===p.wall.x&&p.type===p.wall.type}
function resultPanel(){
 const stats=$('resultStats');stats.replaceChildren();
 const rows=solo?[['Score',players[0].points],['Walls passed',players[0].score],['Best score',best]]:players.map(p=>['Player '+(p.i+1)+' points',p.points]);
 for(const [label,value] of rows){const group=document.createElement('div'),term=document.createElement('dt'),number=document.createElement('dd');term.textContent=label;number.textContent=value;group.append(term,number);stats.append(group)}
 const art=$('resultArt'),c=art.getContext('2d');c.clearRect(0,0,360,90);
 // Frame the actual player shape inside a break in the raspberry wall.
 for(let x=0;x<10;x++){if(x>2&&x<7)continue;c.drawImage(jellyTiles[0],x*36,27,36,36)}
 const hero=solo?players[0]:players.find(p=>!p.splashed&&p.score>=goal)||players.find(p=>!p.splashed)||players[0];
 const cells=shapes[hero.type],w=1+Math.max(...cells.map(c=>c[0])),h=1+Math.max(...cells.map(c=>c[1]));
 for(const [x,y] of cells)c.drawImage(jellyTiles[hero.i+1],180+(x-w/2)*23,45+(y-h/2)*23,23,23);
}
function screen(h,b,button){$('options').open=false;$('modal').classList.toggle('result',mode==='won');if(mode==='won')resultPanel();else{
 const c=$('resultArt').getContext('2d');c.clearRect(0,0,360,90);
 const width=25;for(const [n,type,tile] of [[0,4,0],[1,3,1],[2,1,2]]){
 const cells=shapes[type],h=Math.max(...cells.map(v=>v[1]))+1,w=Math.max(...cells.map(v=>v[0]))+1;
 for(const [x,y] of cells)c.drawImage(jellyTiles[tile],(n+.5)*120+(x-w/2)*width,45+(y-h/2)*width,width,width)
 }}$('title').textContent=h;$('body').textContent=b;$('next').textContent=button;$('modal').showModal()}
function pause(){if(session)return;heldMoves.clear();if(mode==='playing'){mode='paused';jellyAudio.run(false);screen('Paused',solo?'Your endless run is paused.':'Both walls are frozen.','Resume')}}
$('pause').onclick=pause;onblur=pause;$('modal').oncancel=e=>e.preventDefault();
function begin(single){
 roomUI.hidden=true;heldMoves.clear();solo=single;reset();$('p1').hidden=solo;document.querySelector('.arena').classList.toggle('solo',solo);
 $('format').textContent=solo?'Solo · Endless walls':'Wall Duel · First to eight clean passes';
 $('p0').querySelector('h2').textContent=solo?'Solo':'Player 1';
 $('alternate').textContent='Change mode';mode='playing';jellyAudio.run(true);$('modal').close();last=performance.now()
}
function chooseMode(){
 roomUI.hidden=false;pause.disabled=false;next.hidden=false;p1.querySelector('h2').textContent='Player 2';mode='ready';$('alternate').textContent='Two-player duel';
 screen('Choose your mode','Cycle shapes forward or backward and slide under the opening. Walls speed up slightly every 1,000 points. One collision ends the game. Solo continues for as long as you survive. In a duel, both players get the same course and the first to eight wins.','Solo endless')
}
$('alternate').onclick=()=>{if(session){leaveRoom('');return}if(mode==='ready'){begin(false);return}$('modal').close();chooseMode()};
$('next').onclick=()=>{if(session){leaveRoom('');return}if(mode==='ready'){begin(true);return}if(mode==='won'){begin(solo);return}mode='playing';jellyAudio.run(true);$('modal').close();last=performance.now()};
const controls={KeyA:[0,'left'],KeyD:[0,'right'],KeyW:[0,'shape'],KeyS:[0,'prevShape'],ArrowLeft:[1,'left'],ArrowRight:[1,'right'],ArrowUp:[1,'shape'],ArrowDown:[1,'prevShape']};
onkeydown=e=>{if(mode!=='playing'&&mode!=='remote')return;if(e.code==='Escape'){pause();return}const b=controls[e.code];if(b){e.preventDefault();if(!e.repeat){const p=players[session?(session.host?0:1):solo?0:b[0]];if(b[1]==='shape'||b[1]==='prevShape')act(p,b[1]);else hold(e.code,p,b[1])}}};
onkeyup=e=>heldMoves.delete(e.code);
function jellyBurst(p){
 const cells=shapes[p.type],height=Math.max(...cells.map(v=>v[1]));
 p.burst=cells.flatMap(([x,y])=>Array.from({length:6},()=>{
   const angle=Math.random()*Math.PI*2,speed=45+Math.random()*100;
   return {x:(p.drawX+x+.5)*24,y:(base-height+y+.5)*24,vx:Math.cos(angle)*speed,vy:-85+Math.sin(angle)*speed,r:3+Math.random()*5};
 }));
 p.splashed=true;
}
function advance(p,dt){
 if(p.delay>0){
   p.delay+=dt;
   // Keep the same descent speed at contact, then ease the wall out of view.
   p.t+=dt/p.fallTime*(1+Math.min(4,p.delay/135));
   const height=1+Math.max(...p.wall.cells.map(v=>v[1]));
   if((base+1)*p.t-height>=R && (!p.splashed||p.delay>=620)){
     startWall(p);p.feedback='';
   }
   return;
 }
 p.fallTime=6900/(1+.05*Math.min(12,Math.floor(p.points/1000)));
 p.t+=dt/p.fallTime;
 if(p.t<1)return;
 p.delay=1;
 if(matches(p)){
   p.score++;p.streak++;const gain=100+25*Math.min(4,p.streak-1);p.points+=gain;
   if(solo){queue=[];if(p.points>best){best=p.points;try{localStorage.setItem('missingPieceBest',best)}catch{}}}
   jellyAudio.fx('pass',p.i);p.feedback='Clean pass! +'+gain;
 }else{
   p.streak=0;jellyBurst(p);jellyAudio.fx('miss',p.i);p.feedback='Splat! Game over.';
 }
}
let finishAfterWall,crashTime=0;
function frame(t){const dt=Math.min(65,t-last);last=t;if(mode==='playing'||mode==='remote'){for(const m of heldMoves.values())if(t>=m.next){act(m.p,m.k);m.next=t+110}}if(mode==='playing'){(solo?[players[0]]:players).forEach(p=>advance(p,dt));const won=solo?[]:players.filter(p=>p.score>=goal);const broken=players.filter(p=>p.splashed&&(p.i===0||!solo));
 if(broken.length){mode='crashed';heldMoves.clear();crashTime=0}
 else if(won.length){mode='finishing';heldMoves.clear();jellyAudio.fx('win');const finishScreen=()=>{mode='won';jellyAudio.run(false);screen(won.length===2?'Photo finish — draw!':'Player '+(won[0].i+1)+' wins!','Clean passes: '+players[0].score+' to '+players[1].score+'.','Play again')};finishAfterWall={won,finishScreen}}}else if(mode==='crashed'){
 crashTime+=dt;
 for(const p of players.filter(p=>p.splashed)){p.delay+=dt;p.t+=dt/p.fallTime*(1+Math.min(4,p.delay/135))}
 if(crashTime>=740){
   mode='won';jellyAudio.run(false);
   const survivor=players.find(p=>!p.splashed);
   const title=solo?'Game over':survivor?'Player '+(survivor.i+1)+' wins!':'Double splat — draw!';
   const result=solo?players[0].points+' points · '+players[0].score+' walls passed · Best '+best:'Final points: '+players[0].points+' to '+players[1].points;
   screen(title,result,'Play again')
 }
 }else if(mode==='finishing'){for(const p of finishAfterWall.won)if(p.delay>0){const h=1+Math.max(...p.wall.cells.map(v=>v[1]));p.delay+=dt;p.t+=dt/p.fallTime*(1+Math.min(4,p.delay/135));if((base+1)*p.t-h>=R)p.delay=0}if(finishAfterWall.won.every(p=>p.delay===0))finishAfterWall.finishScreen()}(solo?[players[0]]:players).forEach(p=>paintBay(p,t,dt));broadcastRoom(t);requestAnimationFrame(frame)}
$('music').onclick=()=>jellyAudio.toggle('music');$('effects').onclick=()=>jellyAudio.toggle('effects');
reset();
requestAnimationFrame(()=>{
 const delay=quietMotion.matches?0:Math.max(0,1100-(performance.now()-window.bootStart));
 setTimeout(()=>{
   if(!$('retry').hidden)return;
   $('loader').remove();document.querySelector('main').inert=false;
   chooseMode();requestAnimationFrame(frame)
 },delay)
});
