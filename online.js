const inviteCode = new URLSearchParams(location.search).get('room') || '';
const roomUI = document.createElement('section');
roomUI.innerHTML = '<button id="hostRoom">Host online duel</button> <input id="roomCode" aria-label="Room code" placeholder="Room code" maxlength="6" size="8"> <button id="joinRoom">Join room</button><p id="roomStatus" role="status"></p>';
$('modal').append(roomUI);
$('roomCode').value = inviteCode.slice(0,6);
let session = null;
const commands = new Set(['left','right','shape','prevShape']);
function leaveRoom(message) {
 const old = session;
 session = null;
 clearTimeout(old?.timer);
 old?.peer?.destroy();
 heldMoves.clear();
 jellyAudio.run(false);
 chooseMode();
 $('roomStatus').textContent = message;
}
async function openRoom(host) {
 if(session) return;
 const code = host ? Array.from(crypto.getRandomValues(new Uint8Array(6)), n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n%32]).join('') : $('roomCode').value.trim().toUpperCase();
 if(!/^[A-Z0-9]{6}$/.test(code)){ $('roomStatus').textContent='Enter a six-character room code.'; return; }
 const s = session = {host, code};
 mode='lobby';
 $('next').hidden=true; roomUI.hidden=true;
 $('alternate').textContent='Leave room';
 $('body').textContent='Connecting to room service…';
 function fail(message){if(session===s)leaveRoom(message)}
 s.timer=setTimeout(()=>fail('Could not reach the room. Check the code and connection.'),20000);
 try {
 if(!window.Peer) await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js';script.onload=resolve;script.onerror=reject;document.head.append(script)});
 if(session!==s)return;
 const peer=s.peer=new Peer(host?'tetris-falls-duel-'+code:undefined);
 peer.on('error',e=>fail('Connection failed: '+e.type+'. Try again.'));
 function attach(link){
 if(session!==s||s.link){link.on('open',()=>link.close());return}
 s.link=link;
 link.on('close',()=>fail('The other player left the room.'));
 link.on('error',()=>fail('Connection lost. Create or join another room.'));
 link.on('open',()=>{
 if(session!==s)return;
 clearTimeout(s.timer);
 begin(false);
 $('alternate').textContent='Leave room';
 $('p0').querySelector('h2').textContent=host?'You':'Host';
 $('p1').querySelector('h2').textContent=host?'Guest':'You';
 $('format').textContent='Online duel · Room '+code;
 $('pause').disabled=true;
 if(!host)mode='remote';
 });
 link.on('data',m=>{
 if(session!==s||!m)return;
 if(host){if(m.kind==='move'&&commands.has(m.key))act(players[1],m.key,true);return}
 if(m.kind==='state'&&mode==='remote'){
 m.players.forEach((values,i)=>Object.assign(players[i],values));
 if(m.result){mode='won';jellyAudio.run(false);screen(m.result.title,m.result.body,'Leave room');}
 }
 });
 }
 peer.on('connection',link=>{if(host)attach(link);else link.close()});
 peer.on('open',()=>{
 if(session!==s)return;
 if(!host){attach(peer.connect('tetris-falls-duel-'+code,{reliable:true}));return}
 clearTimeout(s.timer);$('title').textContent='Room '+code;
 const url=new URL(location.href);url.searchParams.set('room',code);
 const field=document.createElement('input');field.readOnly=true;field.value=url.href;field.ariaLabel='Invitation link';field.onclick=()=>field.select();
 $('body').textContent='Share this link or room code. The duel starts when your friend joins. ';
 $('body').append(field);
 });
 }catch{fail('Online service unavailable. Please try again.')}
}
let nextSnapshot=0;
function broadcastRoom(now){
 const s=session;
 if(!s?.host||!s.link?.open||now<nextSnapshot||s.finished)return;
 nextSnapshot=now+50;
 const fields=['type','x','score','points','wall','t','delay','fallTime','feedback','splashed','burst','streak'];
 const result=mode==='won'?{title:$('title').textContent,body:$('body').textContent}:null;
 s.link.send({kind:'state',players:players.map(p=>Object.fromEntries(fields.map(k=>[k,p[k]]))),result});
 if(result){s.finished=true;$('next').textContent='Leave room'}
}
$('hostRoom').onclick=()=>openRoom(true);
$('joinRoom').onclick=()=>openRoom(false);
