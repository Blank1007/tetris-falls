const jellyAudio=(()=>{
 let ctx,master,timer,next=0,beat=0,on=false,music=true,effects=true;
 const notes=[60,64,67,71,57,60,64,67,53,57,60,64,55,59,62,65];
 function tone(freq,end,dur,level,type='sine',when=ctx.currentTime){
  const o=ctx.createOscillator(),v=ctx.createGain();o.type=type;o.frequency.setValueAtTime(freq,when);o.frequency.exponentialRampToValueAtTime(end,when+dur);
  v.gain.setValueAtTime(.0001,when);v.gain.exponentialRampToValueAtTime(level,when+.009);v.gain.exponentialRampToValueAtTime(.0001,when+dur);o.connect(v);v.connect(master);o.start(when);o.stop(when+dur+.01)
 }
 function tick(){if(!ctx||ctx.state!=='running'||!on||!music||document.hidden)return;
  if(next<ctx.currentTime)next=ctx.currentTime+.03;
  while(next<ctx.currentTime+.14){const bar=Math.floor(beat/8)%4,step=beat%8,hz=n=>440*2**((n-69)/12);
   if(step===0||step===4){let f=hz(notes[bar*4]-12+(step===4?7:0));tone(f,f,.41,.10,'triangle',next)}
   if(step===1||step===5)for(let i=0;i<3;i++){let f=hz(notes[bar*4+i]);tone(f,f,.45,.038,'sine',next)}
   if([0,3,6].includes(step)){let f=hz(notes[bar*4+((bar+step)%4)]+12);tone(f,f*.998,.24,.045,'sine',next)}
   beat++;next+=60/96/2
  }
 }
 function wake(){try{if(!ctx){ctx=new AudioContext();master=ctx.createGain();master.gain.value=.5;master.connect(ctx.destination);timer=setInterval(tick,65)}ctx.resume().catch(()=>{})}catch{}}
 function run(value){on=value;if(value){wake();next=0}if(master)master.gain.setTargetAtTime(value?.5:0,ctx.currentTime,.025)}
 function fx(key,i=0){if(!ctx||!effects||!on)return;const m=i?1.18:1;
  const patch={slide:[320,185,.075,.11],shape:[330,730,.15,.15],miss:[150,53,.32,.21],pass:[520,830,.18,.17],win:[660,1320,.38,.18]}[key];tone(patch[0]*m,patch[1]*m,patch[2],patch[3]);if(key==='pass')tone(825*m,1060*m,.18,.11,'sine',ctx.currentTime+.10)}
 function toggle(id){if(id==='music')music=!music;else effects=!effects;const val=id==='music'?music:effects;const b=document.getElementById(id);b.textContent=(id==='music'?'Music':'SFX')+ (val?' on':' off');b.setAttribute('aria-pressed',val);if(on)wake()}
 return {run,fx,toggle}
})();
