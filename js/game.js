// The school on screen: walking, talking, the machines running, and drawing
// it all. What happens and when is in engine.js, and what people say is in
// story.js. This is one of two ways to play them; scripts/play.js is the other.
import { MACHINES, machineById } from './machines.js';
import { W, H, M, MOP_Y, SOLID, WALLISH, ZONES, zoneAt, NPCS, DEF, PLAYER, DIRS, inMap } from './world.js';
import { createGame, validState, fmt, fmtS } from './engine.js';
import { DAYS, LAST_DAY, FEE, NAMES, money, evening, jobOpen } from './story.js';
import { createPanel, passes } from './panel.js';
import { createWorksheet } from './worksheet.js';
import { createArcade } from './arcade.js';
import { createTablet } from './tablet.js';
import * as Bikes from './bikes.js';
import { run } from '../forge/lang/eval.js';

const PLACED = MACHINES.filter((m) => !m.hw); // the ones you can walk up to

/* ---------- the game, and how it shows up here ---------- */
const ui={
 scene,fade,toast:(t,c)=>toast(t,c),hud:()=>hud(),
 code:id=>showCode(id),
 explain(id,then){tablet.explain(id,()=>{panel.redraw();then&&then()})},
 duel(then){arcade.open({rival:'Grimsby',onRound:then})},
 evening:()=>report(),ending:()=>ending(),
 morning(){snapR();hud();const d=DAYS[S.day];fade(d.name,d.small)},
};
const game=createGame(ui),S=game.S;
const R={};
const snapR=()=>{R.p={x:S.p.x,y:S.p.y};R.mop={x:S.mop.x,y:MOP_Y};R.drone={x:S.drone.x,y:S.drone.y};for(const n of S.npc)R[n.id]={x:n.x,y:n.y}};

/* ---------- dom ---------- */
const $=id=>document.getElementById(id);
const cv=$('stage'),ctx=cv.getContext('2d');
let vw=0,vh=0,dpr=1,ts=40,off=null;

function toast(msg,cls){const d=document.createElement('div');d.className='toast '+(cls||'');d.textContent=msg;$('toasts').appendChild(d);setTimeout(()=>{d.style.opacity='0';setTimeout(()=>d.remove(),450)},3200);const all=$('toasts').children;if(all.length>3)all[0].remove()}

let dlgOpen=false;
function say(name,text,choices){
 joyEnd();held=-1;
 $('dnm').textContent=name;$('dtx').textContent=text;$('dlg').scrollTop=0;
 const ch=$('dch');ch.innerHTML='';
 (choices||[{t:'OK'}]).forEach((c,i)=>{const b=document.createElement('button');b.type='button';b.textContent=c.t;if(c.alt)b.className='alt';b.onclick=()=>{closeDlg();c.f&&c.f()};ch.appendChild(b)});
 $('dlg').classList.add('on');dlgOpen=true;
}
/** Several people talking, one box at a time. The choices come with the last one. */
function scene(lines,choices){
 const go=i=>{const last=i===lines.length-1;say(lines[i][0],lines[i][1],last?choices:[{t:'Next',f:()=>go(i+1)}])};
 go(0);
}
function closeDlg(){$('dlg').classList.remove('on');dlgOpen=false}
let fading=false;
function fade(big,small,cb){fading=true;joyEnd();$('fb').textContent=big;$('fs').textContent=small;$('fade').classList.add('on');setTimeout(()=>{$('fade').classList.remove('on');fading=false;cb&&cb()},1700)}
const modalOn=()=>document.querySelector('.modal.on');
const busy=()=>dlgOpen||fading||!!modalOn()||!!panel.id()||arcade.isOpen();

/* ---------- helpers ---------- */
const npcAt=(x,y)=>S.npc.find(n=>n.x===x&&n.y===y);
// People never block each other, so you rarely end up exactly face to face.
// The action goes to whoever or whatever is in front, then to the nearest
// thing in the room. It's shown on screen before you press.
function nearPerson(r){
 const z=zoneAt(S.p.x,S.p.y).k;let best=null,bd=1e9;
 for(const n of S.npc){
  const dx=Math.abs(n.x-S.p.x),dy=Math.abs(n.y-S.p.y);
  if(Math.max(dx,dy)<=r&&zoneAt(n.x,n.y).k===z&&dx+dy<bd){bd=dx+dy;best=n}
 }
 return best;
}
function target(){
 const [dx,dy]=DIRS[S.p.d],x=S.p.x+dx,y=S.p.y+dy,c=(M[y]||[])[x];
 const front=npcAt(x,y)||npcAt(S.p.x,S.p.y);if(front)return{n:front};
 if(c==='V')return{m:'change'};
 if(c==='C')return{m:'bikes'};
 if(c&&'dtUSb'.includes(c))return null;
 const m=nearMachine(),n=nearPerson(2);
 if(m&&!(S.fixed[m]&&n))return{m};
 return n?{n}:null;
}
/* ---------- turns ---------- */
function advance(n){
 for(let i=0;i<n;i++){game.tick();npcTurn();if(monitorCheck())break}
 hud();
}
function okStep(n,x,y,zone){
 if(x<0||y<0||x>=W||y>=H)return false;
 const c=M[y][x];
 if(SOLID.has(c)||c==='D'||c==='F')return false;
 if(zoneAt(x,y).k!==zone)return false;
 if(y===MOP_Y&&n.id==='priya'&&S.mop.wet.includes(x))return false;
 return true;
}
function npcTurn(){
 const cur=game.inSession(),pz=zoneAt(S.p.x,S.p.y).k;
 for(const n of S.npc){
  const d=DEF[n.id];if(!d.wander)continue;
  if(d.role==='monitor'){
   const dx=S.p.x-n.x,dy=S.p.y-n.y;
   if(cur&&S.turn>=S.mcd&&pz==='hall'&&Math.abs(dx)+Math.abs(dy)<=8){
    const opts=Math.abs(dx)>=Math.abs(dy)?[[Math.sign(dx),0],[0,Math.sign(dy)]]:[[0,Math.sign(dy)],[Math.sign(dx),0]];
    for(const [mx,my] of opts){if((mx||my)&&okStep(n,n.x+mx,n.y+my,'hall')){n.x+=mx;n.y+=my;n.d=DIRS.findIndex(v=>v[0]===mx&&v[1]===my);break}}
    continue;
   }
   if(Math.random()<.45)rnd(n,'hall');
  }else if(S.turn%2===0&&Math.random()<.5)rnd(n,d.wander);
 }
}
function rnd(n,zone){const k=Math.floor(Math.random()*4),[dx,dy]=DIRS[k];if(okStep(n,n.x+dx,n.y+dy,zone)){n.x+=dx;n.y+=dy;n.d=k}}
function monitorCheck(){
 const cur=game.inSession();if(!cur||S.turn<S.mcd)return false;
 if(zoneAt(S.p.x,S.p.y).k!=='hall')return false;
 const m=S.npc.find(n=>n.id==='priya');
 if(Math.abs(m.x-S.p.x)+Math.abs(m.y-S.p.y)>1)return false;
 S.caught++;S.mcd=S.turn+40;
 say('Priya, hall monitor','It’s '+fmt(S.t)+' and '+cur.name+' started. That’s a write-up. I don’t make the rules. I do enjoy them.',[{t:'I’m going'}]);
 toast('Write-up #'+S.caught,'bad');
 return true;
}

/* ---------- movement ---------- */
function tryMove(d){
 if(busy())return;
 const [dx,dy]=DIRS[d];S.p.d=d;
 const nx=S.p.x+dx,ny=S.p.y+dy;
 if(nx<0||nx>=W||ny>=H||ny<0){toast('You could leave. But you left your lunch in there.');return}
 const c=M[ny][nx];
 if(SOLID.has(c)){useTile(nx,ny,c,false);return}
 S.p.x=nx;S.p.y=ny;S.moves++;
 if(S.moves===8)$('hint').style.display='none';
 advance(1);
}
function pressA(){
 if(dlgOpen){const b=$('dch').querySelector('button');b&&b.click();return}
 if(busy())return;
 const g=target();
 if(g)return g.n?talkTo(g.n):useMachine(g.m);
 const [dx,dy]=DIRS[S.p.d],x=S.p.x+dx,y=S.p.y+dy;
 if(x<0||y<0||x>=W||y>=H)return;
 useTile(x,y,M[y][x],true);
}
function useTile(x,y,c,fromA){
 const z=zoneAt(x,y).k,[dx,dy]=DIRS[S.p.d];
 if(c==='d')return game.sit(z);
 if(c==='t'){if(z==='library')return toast('Someone has carved “I WAS HERE” into the table. Under it: “WHY”.');return game.eat()}
 if(c==='c'||c==='T'){const n=npcAt(x+dx,y+dy);if(n)return talkTo(n);if(fromA)toast(c==='c'?'The serving counter. Smells like tacos.':z==='office'?'The nameplate says HOWARD GRIMSBY. The pens are in an old floppy disk box.':'A stack of ungraded homework, and an apple nobody has dared to eat.');return}
 if(c==='V')return useMachine('change');
 if(c==='C')return useMachine('bikes');
 if(c==='H')return toast('A hatch for the mop bot. In at this end, out at the other.');
 if(c==='U')return game.bus();
 if(c==='S')return say('Sign','TOWN, 1 MILE. Someone has added: “it’s fine”.');
 if(c==='b'&&fromA){toast('You sit on the bench for a minute.');advance(6);return}
 if(!fromA)return;
 const P=[...DAYS[S.day].classes].find(p=>p.zone===z);
 const flav={K:P?'On the board: '+P.board:'The board says DO NOT ERASE. It has been erased.',B:'Encyclopedias, almanacs, and a yearbook from 1987. The computer club page has two people on it.',L:'Lockers. Yours is 217. It sticks.',P:'The flag snaps in the wind.',O:'A big oak. Good shade.',Z:'Bleachers. Something is stuck under every one.',f:'A chain-link fence.','#':'A wall.',U:''};
 toast(flav[c]||'Nothing here.');
}

function talkTo(n){
 const dx=S.p.x-n.x,dy=S.p.y-n.y;
 n.d=dy<0?3:dy>0?0:dx<0?1:2;
 game.talk(n.id);
}

/* ---------- hud & panels ---------- */
function hud(){
 $('clock').textContent=fmt(S.t);
 const nx=$('next'),cur=game.inSession(),P=game.nextClass(),g=game.goal();
 nx.className='';
 if(cur){nx.textContent=cur.name+' started at '+fmtS(cur.s);nx.className='late'}
 else if(P){const m=Math.ceil((P.s-S.t)/60);nx.textContent=P.name+' '+fmtS(P.s)+(m<=15?', in '+m+' min':'');if(m<=3)nx.className='late'}
 else nx.textContent=S.day===LAST_DAY?(S.story.over?'The truck has gone':'The truck comes at 2:00'):'No more classes today';
 $('loc').textContent=DAYS[S.day].name+' · '+money(S.coins)+(S.story.dex&&!S.story.over?' of '+money(FEE):'')+(S.juice?' · juiced':'');
 if($('goal').dataset.id!==g.id||$('goalt').textContent!==g.text){
  $('goalt').textContent=g.text;
  if($('goal').dataset.id&&$('goal').dataset.id!==g.id){$('goal').classList.remove('pop');void $('goal').offsetWidth;$('goal').classList.add('pop')}
  $('goal').dataset.id=g.id;
 }
 save();
}
const MARK={there:'there',late:'late',absent:'missed'};
function scheduleHTML(){
 return DAYS.slice(1).map((d,i)=>'<h4>'+d.name+(i+1===S.day?', today':'')+'</h4>'+(d.classes.length?'<table>'+d.classes.map(P=>'<tr><td>'+fmtS(P.s)+'</td><td>'+P.name+(P.quiz?' quiz':'')+'<br><span class="sm">'+P.who+', '+P.room.toLowerCase()+'</span></td><td>'+(i+1===S.day?MARK[S.st[P.id]]||'':'')+'</td></tr>').join('')+'</table>':'<p>No classes. The truck comes at 2:00.</p>')).join('');
}
function formHTML(){
 const t=S.story,row=(ok,a,b)=>'<div class="prog"><span><b>'+(ok?'☑':'☐')+' '+a+'</b><br><span class="sm">'+b+'</span></span></div>';
 return '<h2>Club application</h2><p>Westbrook Computer Club</p>'+row(S.coins>=FEE||t.over,'Fee, '+money(FEE),t.over?'Paid':'You have '+money(S.coins))
  +row(t.signed.length>=NAMES,NAMES+' names',t.signed.map(id=>id==='you'?'You':DEF[id].name).join(', '))
  +row(S.fixed.bikes,'One working project',S.fixed.bikes?'Light Bikes. You can lose now.':'Light Bikes. Nobody can lose, so nobody can finish.')
  +'<p class="sm">'+(t.over?'APPROVED. H. Grimsby':'Hand in to Principal Grimsby before Friday, 2:00.')+'</p>';
}
function openTab(app){joyEnd();held=-1;tablet.open(typeof app==='string'?app:'home')}
function report(){
 const t=S.story;
 $('reps').innerHTML='<h2>'+DAYS[S.day].name+' night</h2><p>'+evening(S)+'</p>'+(t.dex?formHTML():'<p>There’s a boy in the library with a problem. It’ll still be there tomorrow.</p>');
 $('again').textContent=DAYS[S.day+1].name;$('repn').textContent=['','Three days until the truck','Two days until the truck','The truck comes tomorrow'][S.day];
 repNext=()=>game.nextDay();$('rep').classList.add('on');
}
function ending(){
 const t=S.story,taught=Object.values(t.deal).filter(d=>d==='taught').length;
 $('reps').innerHTML='<h2>Application approved</h2><p>At 2:00 the truck leaves with a tablet charger nobody had plugged in yet.</p>'
  +'<p>Westbrook Computer Club meets Mondays at 3:00, in the library. Members: '+t.signed.map(id=>id==='you'?'you':DEF[id].name).join(', ')+', and H. Grimsby, who brings his own chair.</p>'
  +(t.lent?'<p>You owe Milo '+money(t.lent)+'.</p>':'')
  +'<h4>What you wrote</h4><p>'+MACHINES.filter(m=>S.fixed[m.id]).map(m=>m.fn).join(', ')+'</p>'
  +'<p>'+(taught>=3?'Three people can now do something they used to pay for.':taught?'You sold some of it and taught some of it. The ones you taught still talk to you first.':'You earned '+money(t.earned)+', and nobody asked how any of it works.')+'</p>'
  +'<h4>Monday</h4><p>Every one of them wants to make a game. That part of the story isn’t written yet.</p>';
 $('again').textContent='Look around';$('repn').textContent='';repNext=()=>{};$('rep').classList.add('on');
}
let repNext=()=>{};
const LABELS=[['Math',4.5,4.5],['English',12.5,4.5],['Science',20.5,4.5],['History',28.5,4.5],['Library',36.5,4.5],['Cafeteria',7.5,17],['Office',17,14],['Gym',32,15.5],['Front doors',21.5,21.4],['Bus',7.5,26.5]];
function openMap(){
 joyEnd();$('map').classList.add('on');
 const c=$('mapc'),w=c.clientWidth,h=Math.round(w*H/W);
 c.width=w*dpr;c.height=h*dpr;c.style.height=h+'px';
 const g=c.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);
 g.drawImage(off,0,0,w,h);
 const k=w/W;
 const goal=game.goal(),gz=goal.at.z;
 if(gz){const z=ZONES.find(z=>z.k===gz);g.strokeStyle='#f2c230';g.lineWidth=3;g.strokeRect(z.a[0]*k,z.a[1]*k,(z.a[2]-z.a[0]+1)*k,(z.a[3]-z.a[1]+1)*k)}
 g.font='700 '+Math.max(12,k*.9)+'px "Pixelify Sans",sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
 for(const [t,x,y] of LABELS){g.lineWidth=4;g.strokeStyle='#000';g.strokeText(t,x*k,y*k);g.fillStyle='#fff';g.fillText(t,x*k,y*k)}
 const gq=goalSpot(goal);if(gq)bang(g,(gq.x+.5)*k,(gq.y+.5)*k,Math.max(10,k*.7),true);
 const px=(S.p.x+.5)*k,py=(S.p.y+.5)*k;
 g.fillStyle='#f2c230';g.strokeStyle='#000';g.lineWidth=2;g.beginPath();g.arc(px,py,Math.max(5,k*.45),0,7);g.fill();g.stroke();
 g.font='700 '+Math.max(12,k*.7)+'px "Pixelify Sans",sans-serif';g.lineWidth=4;g.strokeText('You',px,py-k*1.1);g.fillStyle='#f2c230';g.fillText('You',px,py-k*1.1);
}

/* ---------- tile art ---------- */
const hs=(x,y,k=0)=>{let h=(x*374761393+y*668265263+k*144665)|0;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296};
function baseFloor(x,y){const k=zoneAt(x,y).k;return {science:';',library:'_',office:'_',cafe:':',gym:'g',yard:'"',street:'r',hall:'.'}[k]||','}
function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
function fr(g,c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
function floor(g,c,x,y,s){
 const X=x*s,Y=y*s;
 switch(c){
 case ',':fr(g,'#d6a466',X,Y,s,s);g.fillStyle='#c4904f';for(let i=1;i<4;i++)g.fillRect(X,Y+i*s/4-.5,s,1);for(let i=0;i<4;i++)g.fillRect(X+Math.floor(hs(x,y,i)*s),Y+i*s/4,1,s/4);break;
 case ';':fr(g,'#d5dde2',X,Y,s,s);g.fillStyle='#b7c3ca';g.fillRect(X,Y,s,1);g.fillRect(X,Y,1,s);g.fillRect(X+s/2,Y,1,s);g.fillRect(X,Y+s/2,s,1);break;
 case '_':{const lib=zoneAt(x,y).k==='library';fr(g,lib?'#9c3f45':'#3f5a9c',X,Y,s,s);g.fillStyle=lib?'#86333a':'#334b86';g.fillRect(X+s*.22,Y+s*.22,s*.12,s*.12);g.fillRect(X+s*.68,Y+s*.68,s*.12,s*.12);break}
 case '.':fr(g,'#ebe0c7',X,Y,s,s);g.fillStyle='#d6c8a4';g.fillRect(X,Y+s-1,s,1);g.fillRect(X+s-1,Y,1,s);g.fillStyle='rgba(255,255,255,.4)';g.fillRect(X+3,Y+3,s*.3,2);break;
 case ':':fr(g,(x+y)%2?'#efe9da':'#a9cfc8',X,Y,s,s);break;
 case 'g':fr(g,'#e2a659',X,Y,s,s);g.fillStyle='#cf9148';g.fillRect(X+s/3,Y,1,s);g.fillRect(X+2*s/3,Y,1,s);g.fillRect(X+Math.floor(hs(x,y)*3)*s/3,Y+hs(y,x)*s,s/3,1);break;
 case '"':fr(g,'#6aa64c',X,Y,s,s);g.fillStyle='#579139';for(let i=0;i<3;i++){const px=X+hs(x,y,i)*s*.8,py=Y+hs(x,y,i+5)*s*.8;g.fillRect(px,py,2,s*.12);g.fillRect(px+3,py+2,2,s*.1)}break;
 case 'p':fr(g,'#d5cebe',X,Y,s,s);g.fillStyle='#bdb5a3';g.fillRect(X,Y+s-1,s,1);g.fillRect(X+s-1,Y,1,s);break;
 case 's':fr(g,'#c4beb2',X,Y,s,s);g.fillStyle='#a8a296';g.fillRect(X+s-1,Y,1,s);g.fillRect(X,Y,s,1);fr(g,'#8a857a',X,Y+s-3,s,3);break;
 case 'r':fr(g,'#3c3c44',X,Y,s,s);break;
 }
}
function tile(g,x,y,s){
 const c=M[y][x],X=x*s,Y=y*s;
 if(',;_.:g"psr'.includes(c))return floor(g,c,x,y,s);
 switch(c){
 case '#':{fr(g,'#2d2940',X,Y,s,s);fr(g,'#3e3856',X,Y,s,2);const b=y+1<H?M[y+1][x]:'#';if(!WALLISH.has(b)&&b!=='F'){fr(g,'#7b6d8f',X,Y+s*.45,s,s*.55);g.fillStyle='#665a7a';g.fillRect(X,Y+s*.72,s,1);g.fillRect(X+(x%2?s*.5:0),Y+s*.45,1,s*.27);g.fillRect(X+(x%2?0:s*.5),Y+s*.72,1,s*.28);fr(g,'rgba(0,0,0,.25)',X,Y+s-2,s,2)}break}
 case 'L':fr(g,'#2d2940',X,Y,s,s);fr(g,'#3a8fa0',X,Y+s*.12,s,s*.88);g.fillStyle='#24606c';g.fillRect(X,Y+s*.12,1.5,s);g.fillRect(X+s/2,Y+s*.12,1.5,s);for(const o of [0,s/2]){for(let i=0;i<3;i++)g.fillRect(X+o+s*.1,Y+s*(.2+i*.07),s*.3,1.5);fr(g,'#cfe8ee',X+o+s*.36,Y+s*.55,s*.06,s*.12)}fr(g,'rgba(0,0,0,.3)',X,Y+s-2,s,2);break;
 case 'K':{fr(g,'#2d2940',X,Y,s,s);fr(g,'#2f5a45',X,Y+s*.18,s,s*.68);fr(g,'#8a5a2b',X,Y+s*.84,s,s*.12);g.strokeStyle='rgba(255,255,255,.65)';g.lineWidth=1.3;g.beginPath();let px=X+s*.15,py=Y+s*(.35+hs(x,y)*.3);g.moveTo(px,py);for(let i=1;i<5;i++)g.lineTo(px+i*s*.17,py+(hs(x,y,i)-.5)*s*.2);g.stroke();break}
 case 'D':floor(g,'.',x,y,s);fr(g,'#6b4a2e',X,Y,s*.1,s);fr(g,'#6b4a2e',X+s*.9,Y,s*.1,s);fr(g,'rgba(0,0,0,.18)',X+s*.1,Y,s*.8,s*.12);break;
 case 'F':floor(g,'.',x,y,s);fr(g,'#3f4150',X,Y+s*.05,s,s*.9);fr(g,'#8cc5df',X+s*.1,Y+s*.15,s*.8,s*.7);g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=2;g.beginPath();g.moveTo(X+s*.25,Y+s*.75);g.lineTo(X+s*.6,Y+s*.25);g.stroke();fr(g,'#d0d0d8',X+s*.2,Y+s*.48,s*.6,s*.06);break;
 case 'T':floor(g,baseFloor(x,y),x,y,s);fr(g,'rgba(0,0,0,.2)',X+s*.1,Y+s*.24,s*.88,s*.64);fr(g,'#6e4224',X+s*.04,Y+s*.16,s*.92,s*.66);fr(g,'#94603a',X+s*.04,Y+s*.16,s*.92,s*.5);fr(g,'#f7f3e8',X+s*.16,Y+s*.24,s*.26,s*.2);fr(g,'#f7f3e8',X+s*.2,Y+s*.28,s*.26,s*.2);if(zoneAt(x,y).k!=='office'){g.fillStyle='#d63a2f';g.beginPath();g.arc(X+s*.72,Y+s*.36,s*.09,0,7);g.fill()}break;
 case 'd':floor(g,baseFloor(x,y),x,y,s);fr(g,'#4d4d5a',X+s*.3,Y+s*.64,s*.4,s*.28);fr(g,'rgba(0,0,0,.2)',X+s*.18,Y+s*.18,s*.72,s*.52);fr(g,'#a8733f',X+s*.14,Y+s*.12,s*.72,s*.54);fr(g,'#c98f55',X+s*.14,Y+s*.12,s*.72,s*.44);fr(g,'#f2c230',X+s*.3,Y+s*.3,s*.36,s*.05);break;
 case 't':{floor(g,baseFloor(x,y),x,y,s);const lib=zoneAt(x,y).k==='library',l=M[y][x-1]==='t'?0:s*.08,r=M[y][x+1]==='t'?0:s*.08;fr(g,'rgba(0,0,0,.2)',X+l+3,Y+s*.22,s-l-r,s*.6);fr(g,lib?'#7a4c26':'#6f8799',X+l,Y+s*.15,s-l-r,s*.62);fr(g,lib?'#9a6a3c':'#93adc0',X+l,Y+s*.15,s-l-r,s*.5);if(!lib&&x%2){fr(g,'#e7e2d4',X+s*.3,Y+s*.24,s*.36,s*.24);fr(g,'#e0a63a',X+s*.36,Y+s*.28,s*.12,s*.1)}break}
 case 'c':floor(g,':',x,y,s);fr(g,'#8e99a3',X,Y+s*.1,s,s*.78);fr(g,'#c5cdd4',X,Y+s*.1,s,s*.5);fr(g,['#e0b04a','#c0563b','#6a9a3a'][x%3],X+s*.2,Y+s*.18,s*.6,s*.32);g.fillStyle='rgba(0,0,0,.2)';g.fillRect(X+s-1,Y+s*.1,1,s*.78);break;
 case 'B':{floor(g,baseFloor(x,y),x,y,s);fr(g,'#3e2716',X+1,Y+s*.04,s-2,s*.9);const cols=['#c0392b','#2e6db4','#e1b12c','#2f8f5b','#8e44ad','#e67e22','#ecf0f1'];for(const ry of [.1,.5]){let px=X+3;let i=0;while(px<X+s-5){const w=Math.max(3,s*(.08+hs(x,y,i+ry*10)*.07));fr(g,cols[Math.floor(hs(x,y,i*3+ry*7)*7)],px,Y+s*ry,Math.min(w,X+s-3-px),s*.34);px+=w+1;i++}}fr(g,'#5b3a22',X+1,Y+s*.44,s-2,s*.06);break}
 case 'Z':fr(g,'#8f979e',X,Y,s,s/3);fr(g,'#aab1b7',X,Y+s/3,s,s/3);fr(g,'#c7cdd2',X,Y+2*s/3,s,s/3);g.fillStyle='rgba(0,0,0,.2)';g.fillRect(X,Y+s/3,s,1);g.fillRect(X,Y+2*s/3,s,1);break;
 case 'f':floor(g,'"',x,y,s);fr(g,'#9aa0a6',X+s*.44,Y,s*.12,s);fr(g,'#c8cdd2',X+s*.4,Y+s*.4,s*.2,s*.2);break;
 case 'O':case 'P':case 'S':floor(g,'"',x,y,s);break;
 case 'b':floor(g,'"',x,y,s);fr(g,'rgba(0,0,0,.18)',X+s*.12,Y+s*.36,s*.82,s*.42);for(let i=0;i<3;i++)fr(g,'#9a6a3c',X+s*.08,Y+s*(.28+i*.14),s*.82,s*.1);break;
 case 'U':floor(g,'r',x,y,s);break;
 case 'V':floor(g,'.',x,y,s);fr(g,'rgba(0,0,0,.25)',X+s*.12,Y+s*.2,s*.86,s*.78);fr(g,'#000',X+s*.06,Y-s*.02,s*.86,s*.96);fr(g,'#c0302b',X+s*.1,Y+s*.02,s*.78,s*.88);fr(g,'#bfe6f2',X+s*.16,Y+s*.1,s*.44,s*.56);
  for(let i=0;i<6;i++)fr(g,['#f2792b','#6a9a3a','#d63384'][i%3],X+s*(.2+(i%3)*.13),Y+s*(.16+Math.floor(i/3)*.26),s*.09,s*.17);
  fr(g,'#1d1d1d',X+s*.66,Y+s*.14,s*.16,s*.1);fr(g,'#f2c230',X+s*.7,Y+s*.32,s*.08,s*.12);fr(g,'#1d1d1d',X+s*.2,Y+s*.74,s*.56,s*.1);break;
 case 'C':floor(g,'_',x,y,s);fr(g,'#7a4c26',X+s*.04,Y+s*.5,s*.92,s*.42);fr(g,'#9a6a3c',X+s*.04,Y+s*.5,s*.92,s*.26);fr(g,'#000',X+s*.14,Y-s*.04,s*.7,s*.62);fr(g,'#e3d9bf',X+s*.18,Y,s*.62,s*.54);fr(g,'#0b1020',X+s*.25,Y+s*.07,s*.48,s*.34);
  fr(g,'#ff6b5e',X+s*.3,Y+s*.15,s*.22,s*.05);fr(g,'#ff6b5e',X+s*.47,Y+s*.15,s*.05,s*.14);fr(g,'#4fd1ff',X+s*.36,Y+s*.32,s*.3,s*.05);fr(g,'#cfc3a2',X+s*.2,Y+s*.64,s*.56,s*.14);break;
 case 'H':fr(g,'#2d2940',X,Y,s,s);fr(g,'#f2c230',X,Y+s*.08,s,s*.84);fr(g,'#12101a',X,Y+s*.16,s,s*.68);break;
 }
}
function overlay(g,s){
 for(let x=0;x<W;x+=2)fr(g,'#f2c230',x*s+s*.15,27*s-2,s*.7,4);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const c=M[y][x],cx=(x+.5)*s,cy=(y+.5)*s;
  if(c==='O'){g.fillStyle='rgba(0,0,0,.2)';g.beginPath();g.ellipse(cx+s*.18,cy+s*.3,s*.6,s*.32,0,0,7);g.fill();fr(g,'#6b4423',cx-s*.08,cy,s*.16,s*.38);g.fillStyle='#3d7a37';g.beginPath();g.arc(cx,cy-s*.12,s*.6,0,7);g.fill();g.fillStyle='#55a046';g.beginPath();g.arc(cx-s*.15,cy-s*.28,s*.36,0,7);g.fill();g.fillStyle='#78c062';g.beginPath();g.arc(cx-s*.24,cy-s*.36,s*.12,0,7);g.fill()}
  if(c==='P'){g.fillStyle='#777';g.beginPath();g.arc(cx,cy+s*.3,s*.12,0,7);g.fill();g.strokeStyle='#d8d8d8';g.lineWidth=3;g.beginPath();g.moveTo(cx,cy+s*.3);g.lineTo(cx,cy-s*1.1);g.stroke();fr(g,'#7a3e9d',cx+1,cy-s*1.1,s*.6,s*.38);fr(g,'#f2c230',cx+1,cy-s*.96,s*.6,s*.1)}
  if(c==='S'){fr(g,'#6b4423',cx-2,cy-s*.1,4,s*.5);g.fillStyle='#f2c230';rr(g,cx-s*.48,cy-s*.42,s*.96,s*.4,4);g.fill();g.strokeStyle='#000';g.lineWidth=1.5;g.stroke();g.fillStyle='#1d1a26';g.font='700 '+s*.24+'px "Pixelify Sans",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('Town →',cx,cy-s*.22)}
 }
 // bus
 {const X=5*s+2,Y=26*s+s*.1,w=5*s-4,h=s*.8;g.fillStyle='rgba(0,0,0,.3)';rr(g,X+4,Y+5,w,h,8);g.fill();g.fillStyle='#f2b705';rr(g,X,Y,w,h,8);g.fill();g.strokeStyle='#000';g.lineWidth=2;g.stroke();fr(g,'#1d1d1d',X,Y+h*.62,w,3);for(let i=0;i<8;i++)fr(g,'#9fd3ea',X+s*.25+i*s*.52,Y+h*.14,s*.38,h*.34);fr(g,'#9fd3ea',X+w-s*.3,Y+h*.12,s*.22,h*.74);g.fillStyle='#1d1d1d';g.font='700 '+s*.22+'px "Pixelify Sans",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('Westbrook Schools',X+w/2,Y+h*.82)}
 // gym court
 g.strokeStyle='rgba(255,255,255,.8)';g.lineWidth=2;g.strokeRect(24.4*s,13.35*s,15.2*s,5.3*s);g.beginPath();g.moveTo(32*s,13.35*s);g.lineTo(32*s,18.65*s);g.stroke();g.beginPath();g.arc(32*s,16*s,1.1*s,0,7);g.stroke();
 for(const hx of [24.4,39.6]){g.beginPath();g.arc(hx*s,16*s,1.6*s,hx<30?-1.57:1.57,hx<30?1.57:4.71);g.stroke();g.strokeStyle='#e8602c';g.lineWidth=3;g.beginPath();g.arc((hx<30?hx+.35:hx-.35)*s,16*s,s*.2,0,7);g.stroke();g.strokeStyle='rgba(255,255,255,.8)';g.lineWidth=2}
 // labels
 g.textAlign='center';g.textBaseline='middle';
 const lab=(t,x,y,sz,col)=>{g.font='700 '+s*sz+'px "Pixelify Sans",sans-serif';g.fillStyle=col;g.fillText(t,x*s,y*s)};
 const wood='rgba(80,45,15,.38)';
 lab('Math',4.5,5.5,.55,wood);lab('English',12.5,5.5,.55,wood);lab('Science',20.5,5.5,.55,'rgba(40,60,80,.4)');lab('History',28.5,5.5,.55,wood);
 lab('Library',36.5,4.5,.55,'rgba(255,255,255,.35)');lab('Cafeteria',7.5,17.5,.6,'rgba(40,80,75,.45)');lab('Office',17,14.5,.42,'rgba(255,255,255,.4)');
 lab('Gym',28,14.3,.6,'rgba(120,60,10,.4)');lab('Exit',21.5,19.5,.34,'rgba(180,40,30,.55)');
}
function build(){
 if(!vw)return;
 off=document.createElement('canvas');off.width=W*ts*dpr;off.height=H*ts*dpr;
 const g=off.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)tile(g,x,y,ts);
 overlay(g,ts);
}
function resize(){
 vw=innerWidth;vh=innerHeight;dpr=Math.min(2,devicePixelRatio||1);
 cv.width=vw*dpr;cv.height=vh*dpr;
 ts=Math.round(Math.max(32,Math.min(56,Math.min(vw,vh)/10)));
 build();
}

/* ---------- characters ---------- */
function ell(c,x,y,rx,ry){c.beginPath();c.ellipse(x,y,rx,ry,0,0,7);c.fill()}
function drawChar(c,cx,cy,s,d,dir,walk,isP){
 const k=d.big?1.14:1;
 c.fillStyle='rgba(0,0,0,.25)';ell(c,cx,cy+s*.36,s*.28*k,s*.1);
 c.fillStyle='#2b2b3a';const lo=walk?s*.04:0;
 c.fillRect(cx-s*.14*k,cy+s*.16,s*.1*k,s*.17+lo);c.fillRect(cx+s*.04*k,cy+s*.16,s*.1*k,s*.17-lo);
 c.lineWidth=1.5;c.strokeStyle='#000';
 c.fillStyle=d.shirt;rr(c,cx-s*.24*k,cy-s*.08,s*.48*k,s*.3,s*.09);c.fill();c.stroke();
 if(isP&&dir!==3){c.fillStyle='#d9d6cc';const tx=dir===1?cx-s*.34:cx+s*.12;c.fillRect(tx,cy-s*.02,s*.2,s*.16);c.strokeRect(tx,cy-s*.02,s*.2,s*.16)}
 const hy=cy-s*.22,hr=s*.21*k;
 c.fillStyle=d.skin;c.beginPath();c.arc(cx,hy,hr,0,7);c.fill();c.stroke();
 c.fillStyle=d.hair;c.beginPath();
 if(dir===3){c.arc(cx,hy,hr,0,7)}else{c.arc(cx,hy,hr,Math.PI,0);if(dir===1)c.lineTo(cx+hr,hy+hr*.4);if(dir===2){c.lineTo(cx-hr,hy);c.lineTo(cx-hr,hy+hr*.4)}}
 c.fill();
 c.fillStyle='#111';const ey=hy+s*.04,er=Math.max(1.5,s*.03);
 if(dir===0){c.fillRect(cx-s*.09-er,ey-er,er*2,er*2.2);c.fillRect(cx+s*.09-er,ey-er,er*2,er*2.2)}
 else if(dir===1)c.fillRect(cx-s*.12-er,ey-er,er*2,er*2.2);
 else if(dir===2)c.fillRect(cx+s*.12-er,ey-er,er*2,er*2.2);
 if(isP){c.strokeStyle='#f2c230';c.lineWidth=2;c.beginPath();c.ellipse(cx,cy+s*.36,s*.34,s*.13,0,0,7);c.stroke()}
}
function tag(c,t,x,y){c.font='600 12px "Pixelify Sans",sans-serif';const w=c.measureText(t).width+10;c.fillStyle='rgba(20,18,31,.85)';rr(c,x-w/2,y-9,w,18,5);c.fill();c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.fillText(t,x,y+1)}

/* ---------- loop ---------- */
let last=performance.now(),stepAt=0;
function frame(now){
 const dt=Math.min(.05,(now-last)/1000);last=now;
 if(!busy()){
  const d=joy&&joy.dir>=0?joy.dir:held;
  if(d>=0&&now-stepAt>=165){stepAt=now;tryMove(d)}
 }
 const f=Math.min(1,dt*16);
 const lerp=(r,x,y)=>{if(Math.abs(r.x-x)+Math.abs(r.y-y)>3){r.x=x;r.y=y}else{r.x+=(x-r.x)*f;r.y+=(y-r.y)*f}};
 lerp(R.p,S.p.x,S.p.y);for(const n of S.npc){R[n.id]=R[n.id]||{x:n.x,y:n.y};lerp(R[n.id],n.x,n.y)}
 tickMachines(now);
 lerp(R.mop,S.mop.x,MOP_Y);lerp(R.drone,S.drone.x,S.drone.y);
 const s=ts,V=viewRect(),at=panel.id()?R[panel.id()]||placeOf(panel.id()):R.p;
 const cam=(p,o,len,full)=>full<=len?(full-len)/2-o:Math.max(-o,Math.min(full-len-o,(p+.5)*s-(o+len/2)));
 const cx=cam(at.x,V.x,V.w,W*s),cy=cam(at.y,V.y,V.h,H*s);
 ctx.setTransform(dpr,0,0,dpr,0,0);
 ctx.fillStyle='#1c1a24';ctx.fillRect(0,0,vw,vh);
 if(off)ctx.drawImage(off,-cx,-cy,W*s,H*s);
 view.cx=cx;view.cy=cy;
 drawFloorStuff(s,cx,cy);
 const list=S.npc.map(n=>({r:R[n.id],d:DEF[n.id],dir:n.d,n})).concat([{r:R.p,d:PLAYER,dir:S.p.d,p:1}]).concat([{r:R.mop,mop:1}]).sort((a,b)=>a.r.y-b.r.y);
 for(const o of list){
  const x=(o.r.x+.5)*s-cx,y=(o.r.y+.5)*s-cy;
  if(x<-s||y<-s||x>vw+s||y>vh+s)continue;
  if(o.mop){drawMop(x,y,s,now);continue}
  const tx=o.p?S.p.x:o.n.x,ty=o.p?S.p.y:o.n.y,walk=Math.abs(o.r.x-tx)+Math.abs(o.r.y-ty)>.08&&Math.floor(now/120)%2;
  drawChar(ctx,x,y,s,o.d,o.dir,walk,o.p);
 }
 drawAir(s,cx,cy,now);
 const aim=target();
 for(const o of list){if(o.p||o.mop)continue;const n=o.n;if(aim&&aim.n===n&&!busy())continue;if(Math.max(Math.abs(n.x-S.p.x),Math.abs(n.y-S.p.y))<=2){tag(ctx,o.d.name,(o.r.x+.5)*s-cx,(o.r.y+.5)*s-cy-s*.62)}}
 requestAnimationFrame(frame);
}

/* ---------- input ---------- */
let joy=null,held=-1;
const view={cx:0,cy:0};
const jEl=$('joy'),kEl=$('knob');
function joyEnd(){joy=null;jEl.style.display='none'}
cv.addEventListener('pointerdown',e=>{
 if(busy())return;e.preventDefault();
 if(joy&&taps.has(joy.id)&&joy.id!==e.pointerId)return; // a second finger taps; it doesn't steer
 joy={id:e.pointerId,ox:e.clientX,oy:e.clientY,dir:-1,moved:false};
 try{cv.setPointerCapture(e.pointerId)}catch(_){}
 jEl.style.left=e.clientX+'px';jEl.style.top=e.clientY+'px';jEl.style.display='block';kEl.style.transform='';
});
cv.addEventListener('pointermove',e=>{
 if(!joy||e.pointerId!==joy.id)return;
 let dx=e.clientX-joy.ox,dy=e.clientY-joy.oy;const L=Math.hypot(dx,dy),m=46;
 const kx=L>m?dx/L*m:dx,ky=L>m?dy/L*m:dy;kEl.style.transform='translate('+kx+'px,'+ky+'px)';
 let d=-1;if(L>16)d=Math.abs(dx)>Math.abs(dy)?(dx<0?1:2):(dy<0?3:0);
 if(d>=0)joy.moved=true;
 if(d!==joy.dir){joy.dir=d;if(d>=0){stepAt=performance.now();tryMove(d)}}
});
// Taps. A finger (any finger, even with another one on the joystick) that comes
// up near where it went down is a tap, and a tap on someone, or on the yellow
// label over them, talks to them.
const taps=new Map();
cv.addEventListener('pointerdown',e=>{taps.set(e.pointerId,{x:e.clientX,y:e.clientY,t:performance.now()})},true);
cv.addEventListener('pointercancel',e=>taps.delete(e.pointerId));
cv.addEventListener('pointerup',e=>{
 const d=taps.get(e.pointerId);taps.delete(e.pointerId);
 if(!d||busy())return;
 const far=Math.hypot(e.clientX-d.x,e.clientY-d.y),quick=performance.now()-d.t<350;
 if(far>(quick?26:16))return;
 if(e.pointerType==='touch')acted(e);
 tapAt(e.clientX,e.clientY,e.pointerType==='touch'?1.15:.75);
});
function tapAt(px,py,slop){
 if(label&&px>=label.x0-6&&px<=label.x1+6&&py>=label.y0-6&&py<=label.y1+6)return pressA();
 const x=(px+view.cx)/ts-.5,y=(py+view.cy)/ts-.5,off=q=>Math.hypot(q.x-x,Math.max(0,Math.abs(q.y-.15-y)-.45));
 const all=[...S.npc.map(n=>({n,q:R[n.id]})),...PLACED.filter(m=>!(m.id==='drone'&&S.fixed.drone)).map(m=>({m,q:m.id==='mop'?R.mop:m.id==='drone'?R.drone:placeOf(m.id)}))]
  .map(o=>({...o,d:off(o.q)})).filter(o=>o.d<slop).sort((a,b)=>a.d-b.d);
 const o=all[0];
 if(!o)return;
 const q=o.n||placeOf(o.m.id);
 if(Math.max(Math.abs(q.x-S.p.x),Math.abs(q.y-S.p.y))>3)return toast('Walk closer to '+(o.n?'talk to '+DEF[o.n.id].name:'look at the '+o.m.name.toLowerCase())+'.');
 joyEnd();
 o.n?talkTo(o.n):useMachine(o.m.id);
}
/**
 * Run fn when a button is pressed. iPhones send no click for a second finger
 * while the first is still down, so with a thumb on the joystick a plain
 * onclick button is dead. Touch acts on the way down; mouse and keys click.
 */
function onPress(el,fn){
 let at=-1e9;
 el.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch')return;e.preventDefault();at=performance.now();acted(e);fn()});
 el.addEventListener('touchend',e=>e.preventDefault(),{passive:false});
 el.addEventListener('click',()=>{if(performance.now()-at>700)fn()});
}
// The same for answers in a dialog, on the way up.
let dchDown=null;
$('dch').addEventListener('pointerdown',e=>{dchDown=e.pointerType==='touch'?e.target.closest('button'):null});
$('dch').addEventListener('pointerup',e=>{const b=e.target.closest('button');if(e.pointerType==='touch'&&b&&b===dchDown){dchDown=null;acted(e);b.click()}});
// A phone also sends a click after a touch, and it can land on whatever has just
// opened under the finger. Drop the click that belongs to a touch we've acted on.
let lastTouch=null;
function acted(e){lastTouch={x:e.clientX,y:e.clientY,t:performance.now()}}
addEventListener('click',e=>{
 if(!lastTouch||!e.isTrusted||!e.detail)return;
 const same=performance.now()-lastTouch.t<600&&Math.hypot(e.clientX-lastTouch.x,e.clientY-lastTouch.y)<30;lastTouch=null;
 if(same){e.stopPropagation();e.preventDefault()}
},true);
addEventListener('pointerdown',()=>{lastTouch=null},true);
['pointerup','pointercancel','lostpointercapture'].forEach(t=>cv.addEventListener(t,e=>{if(joy&&e.pointerId===joy.id)joyEnd()}));
const KEYS={ArrowDown:0,s:0,S:0,ArrowLeft:1,a:1,A:1,ArrowRight:2,d:2,D:2,ArrowUp:3,w:3,W:3};
addEventListener('keydown',e=>{
 if(panel.id()||arcade.isOpen())return;
 if(e.key==='Escape'){document.querySelectorAll('.modal.on').forEach(m=>m.classList.remove('on'));return}
 if(e.key==='Enter'||e.key===' '||e.key==='e'||e.key==='E'){e.preventDefault();if(!e.repeat)pressA();return}
 if(e.key==='t'||e.key==='T'){if(!busy())openTab();return}
 if(e.key==='z'||e.key==='.'){if(!busy())advance(6);return}
 if(e.key in KEYS){e.preventDefault();if(e.repeat)return;held=KEYS[e.key];stepAt=performance.now();tryMove(held)}
});
addEventListener('keyup',e=>{if(e.key in KEYS&&KEYS[e.key]===held)held=-1});
onPress($('abtn'),pressA);
onPress($('wbtn'),()=>{if(!busy()){advance(6);toast('You wait a minute.')}});
onPress($('tabb'),()=>{if(!busy())openTab()});onPress($('mapb'),()=>{if(!busy())openMap()});
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('.modal').classList.remove('on'));
document.querySelectorAll('.modal').forEach(m=>m.addEventListener('pointerdown',e=>{if(e.target===m&&m.id==='map')m.classList.remove('on')}));
onPress($('goal'),()=>{if(!busy())openTab('forge')});
$('again').onclick=()=>{$('rep').classList.remove('on');repNext()};
addEventListener('resize',()=>{resize()});
addEventListener('contextmenu',e=>e.preventDefault());

/* ---------- machines ---------- */
// Every machine calls the player's function through here, right or wrong.
const call=(id,inputs)=>run(machineById(id),S.ws[id].prog,inputs);
const panel=createPanel({
 knowsTypes:()=>!!S.ideas.compare,has:k=>S.keys.includes(k),
 explain(id){
  const m=machineById(id),i=m.ideas.find(i=>S.ideas[i]!=='seen'&&S.ideas[i])||[...m.ideas].reverse().find(i=>S.ideas[i]);
  if(!i)return tablet.open('ideas');
  tablet.explain(i,()=>panel.redraw());
 },
 sheet:id=>({...machineById(id),tools:machineById(id).tools.filter(k=>S.keys.includes(k))}),
 workspace:id=>S.ws[id],
 lockNote:game.lockNote,changed:save,
 onPass(id){const t=game.passed(id);if(t)panel.toast(t)},
 onClose(){$('fbike').hidden=true;sheet.hide();game.closed()},
});
const sheet=createWorksheet($('fwork'));
const arcade=createArcade({
 rule:(...inputs)=>call('bikes',inputs).value,
 onCaught(){S.caught++;hud()},
 visitors:()=>!S.story.over, // once it's a club, nobody has to hide it
});

const tablet=createTablet({
 state:()=>S,schedule:scheduleHTML,form:formHTML,clock:()=>fmt(S.t),goal:()=>game.goal(),jobOpen:id=>jobOpen(S,id),openMap,openCode:game.openJob,playBikes:()=>arcade.open(),
 changed:()=>save(),closed(){hud();panel.redraw()},
});

/** Where the goal's ! goes, in squares. Null when it's something on the tablet. */
function goalSpot(g){
 const a=g.at;
 if(a.n)return R[a.n]||null;
 if(a.m)return a.m==='mop'?R.mop:a.m==='drone'?R.drone:placeOf(a.m);
 if(a.bus)return{x:7,y:25};
 if(a.z){const z=ZONES.find(z=>z.k===a.z);return{x:(z.a[0]+z.a[2])/2,y:3}}
 return null;
}
function placeOf(id){return id==='change'?{x:20,y:17}:id==='bikes'?{x:39,y:4}:id==='mop'?{x:S.mop.x,y:MOP_Y}:id==='drone'?{x:S.drone.x,y:S.drone.y}:{x:S.p.x,y:S.p.y}}
function nearMachine(){
 for(const m of PLACED){
  if(m.id==='drone'&&S.fixed.drone)continue; // it's always near you then
  const q=placeOf(m.id),r=m.id==='mop'||m.id==='drone'?2:1;
  if(Math.max(Math.abs(q.x-S.p.x),Math.abs(q.y-S.p.y))<=r)return m.id;
 }
 return null;
}
function useMachine(id){
 const m=machineById(id);
 if(id!=='bikes'&&id!=='change')S.met[id]=1;
 const code={t:'Open its code',f:()=>game.openJob(id)},leave={t:'Leave it',alt:1};
 if(id==='change'&&!S.story.milo)return say(m.name,m.blurb,[{t:'Ask Milo about it',f:()=>game.talk('milo')},leave]);
 if(id==='change')return say(m.name,S.fixed.change?'JUICE 65¢. Under “LIES”, someone has written “not any more”.':m.blurb,[...(S.fixed.change?[{t:'Buy a juice',f:buyJuice}]:[]),code,leave]);
 if(id==='bikes'){
  if(!S.story.dex)return say(m.name,m.blurb,[{t:'Ask Dex about it',f:()=>game.talk('dex')},{t:'Play it anyway',alt:1,f:()=>arcade.open()}]);
  return say(m.name,S.fixed.bikes?m.fixed:m.blurb,[...(S.fixed.bikes?[{t:'Play',f:()=>arcade.open()},code]:[code,{t:'Play it broken',alt:1,f:()=>arcade.open()}]),leave]);
 }
 say(m.name,S.fixed[id]?m.fixed:m.blurb,[code,leave]);
}
function buyJuice(){
 if(S.coins<100)return toast('Juice is 65¢, and it only takes dollars. You need one.','bad');
 const r=call('change',[100,65]);
 if(typeof r.value!=='number'){toast('It keeps your dollar. Its code isn’t finished.','bad');S.coins-=100;return hud()}
 S.coins+=r.value-100;S.juice=90;
 toast('You put in 100¢ and change '+S_(r.value)+' comes back.'+(r.value===35?'':' That’s not right!'),r.value===35?'good':'bad');hud();
}
const S_=n=>n+'¢';

// What the machines are doing in front of you while their code is open.
let demo={t:0},botAt=0;
function showCode(id){
 const m=machineById(id);
 joyEnd();held=-1;demo={t:0};
 if(id==='mop'&&S.mop.x>36)S.mop.x=33;
 if(id==='drone'){S.drone.x=28;S.drone.y=16}
 $('fbike').hidden=id!=='bikes';
 if(m.hw)sheet.show(m);else sheet.hide();
 caption('');panel.open(id);
}
function caption(t,cls){const el=$('fsay');el.textContent=t;el.className=cls||''}
const why=r=>r.hole?'Waiting for a finished program.':r.error?'It stopped: '+r.error+'.':null;

function tickMachines(now){
 const id=panel.id(),gap=id==='bikes'?150:id&&machineById(id).hw?900:id?560:300;
 if(now-botAt<gap)return;
 botAt=now;demo.t++;
 if(!dlgOpen&&!fading&&(!id||id==='mop'))tickMop(id);
 if(id==='change')tickJuice();
 else if(id==='drone')tickDrone();
 else if(id==='bikes')tickBikes();
 else if(id&&machineById(id).hw)tickSheet(id);
 else if(!id&&S.fixed.drone){followMe();followMe()}
}
function tickMop(open){
 const m=S.mop,x=m.x,r=call('mop',[x]),v=r.value;
 m.say='';
 if(open)panel.live([x]);
 if(typeof v!=='number'){if(open)caption(why(r)||'That isn’t a square.');return}
 if(v<1||v>39){
  m.stuck++;m.say='Bonk!';
  if(open){caption('nextX '+x+' says '+v+'. Bonk! The hall ends at 39.','bad');if(m.stuck>=4){m.stuck=0;m.x=33;caption('The janitor drags it back to 33.')}}
  return;
 }
 m.stuck=0;m.x=v;m.wet=[...m.wet.filter(w=>w!==v),v].slice(-24);
 if(open)caption(v===x?'It says to stay at '+x+'.':v<x-1?'In the hatch at '+x+', out at '+v+'.':'From '+x+' to '+v+'.',v===machineById('mop').answer(x)?'':'bad');
}
function tickJuice(){
 const k=(demo.t-1)%5;
 if(k===0){const price=(5+Math.floor(Math.random()*20))*5,paid=Math.ceil(price/100+Math.floor(Math.random()*2))*100;demo.in=[paid,price];panel.live(demo.in);caption('Someone puts in '+paid+'¢ for a '+price+'¢ juice.')}
 if(k===2&&demo.in){const r=call('change',demo.in),ok=machineById('change').answer(...demo.in);
  caption(why(r)?(r.hole?'Nothing comes back. “Hey, my change!”':why(r)):r.value===ok?r.value+'¢ comes back. “Thanks!”':r.value>ok?r.value+'¢ comes back. “Whoa, free money!”':r.value+'¢ comes back. “Hey, you owe me '+(ok-r.value)+'¢!”',r.value===ok?'good':'bad')}
}
/** A pencil works down the page, one problem at a time, using whatever the rule says now. */
function tickSheet(id){
 const m=machineById(id),i=(demo.t-1)%sheet.rows().length,inputs=sheet.rows()[i],r=call(id,inputs),ok=r.value===m.answer(...inputs);
 panel.live(inputs);sheet.mark(i,x=>call(id,x));
 caption(r.hole?'The page is waiting for a rule.':r.error?'It stopped: '+r.error+'.':'Number '+(i+1)+': '+r.value+(ok?'':'. That’s not right.'),r.hole?'':ok?'good':'bad');
}
function tickDrone(){
 const d=S.drone,across=demo.t%2===1,me=across?d.x:d.y,goal=across?d.gx:d.gy;
 if(d.x===d.gx&&d.y===d.gy){
  if((demo.rest=(demo.rest||0)+1)<4){panel.live([me,goal]);const r=call('drone',[me,goal]);if(r.value===goal){caption('Got the ball!','good');return}}
  else{demo.rest=0;do{d.gx=25+Math.floor(Math.random()*14);d.gy=13+Math.floor(Math.random()*6)}while(Math.abs(d.gx-d.x)<3);caption('The ball bounces away.');return}
 }
 panel.live([me,goal]);
 const r=call('drone',[me,goal]),v=r.value;
 if(typeof v!=='number'){caption(why(r)||'That isn’t a square.');return}
 const nx=across?v:d.x,ny=across?d.y:v;
 if(!inMap(nx,ny)){d.x=28;d.y=16;caption('It flew right out of the school. Coach Ruiz brings it back.','bad');return}
 d.x=nx;d.y=ny;
 const ok=v===machineById('drone').answer(me,goal);
 caption((across?'Across':'Down')+': me = '+me+', goal = '+goal+', so go to '+v+'.'+(!ok&&me===goal?' But it was already there!':''),ok?'':'bad');
}
function followMe(){
 const d=S.drone,x=call('drone',[d.x,S.p.x]).value,y=call('drone',[d.y,S.p.y]).value;
 if(typeof x==='number'&&typeof y==='number'&&inMap(x,y)){d.x=x;d.y=y}
}
function tickBikes(){
 if(!demo.g||(demo.g.over&&++demo.wait>14)){demo.g=Bikes.newRound();demo.wait=0;caption('A new round. Nobody’s at the keyboard.')}
 const g=demo.g;
 if(!g.over){
  g.bikes.forEach(b=>Bikes.drive(g,b));
  const calls=Bikes.step(g,(...i)=>call('bikes',i).value),o=g.over;
  const watch=o?o.loser-1:0;
  if(o||demo.t%3===0)panel.live(calls[watch]);
  if(o&&o.k==='lost')caption((o.loser===1?'Red':'Blue')+' drove off the screen to ('+o.x+', '+o.y+'). crashed didn’t notice.','bad');
  else if(o){const [x,y,size,cell]=calls[watch],real=machineById('bikes').answer(x,y,size,cell);caption(real?(o.k==='tie'?'Both crash at once.':(o.loser===1?'Red':'Blue')+' crashes at ('+x+', '+y+').'):'crashed says true at ('+x+', '+y+'), but that square is empty!',real?'good':'bad')}
 }
 const cv=$('fbike'),w=cv.clientWidth,h=cv.clientHeight;
 if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(h*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr)}
 const c=cv.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);Bikes.draw(c,g,w,h);
}

/* ---------- drawing the machines ---------- */
function viewRect(){
 if(panel.id()){const r=panel.view();return{x:r.left,y:r.top,w:r.width,h:r.height}}
 const h=$('hud').offsetHeight;return{x:0,y:h,w:vw,h:vh-h};
}
function drawFloorStuff(s,cx,cy){
 S.mop.wet.forEach((x,i,a)=>{ctx.fillStyle='rgba(70,160,230,'+(.1+.32*i/a.length)+')';ctx.fillRect(x*s-cx,MOP_Y*s-cy,s,s);ctx.fillStyle='rgba(255,255,255,.55)';ctx.fillRect(x*s-cx+s*.2,MOP_Y*s-cy+s*.3,s*.22,2)});
 if(!S.fixed.drone||panel.id()==='drone'){const x=(S.drone.gx+.5)*s-cx,y=(S.drone.gy+.5)*s-cy;ctx.fillStyle='rgba(0,0,0,.25)';ell(ctx,x+2,y+s*.18,s*.2,s*.08);ctx.fillStyle='#e8702a';ctx.strokeStyle='#000';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x,y,s*.2,0,7);ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(x-s*.2,y);ctx.lineTo(x+s*.2,y);ctx.moveTo(x,y-s*.2);ctx.lineTo(x,y+s*.2);ctx.stroke()}
}
function drawMop(x,y,s,now){
 const c=ctx,shake=S.mop.say==='Bonk!'?Math.sin(now/30)*2:0;x+=shake;
 c.fillStyle='rgba(0,0,0,.25)';ell(c,x,y+s*.34,s*.4,s*.13);
 c.fillStyle='#e9e4d6';for(let i=-3;i<=3;i++)c.fillRect(x+i*s*.1-s*.04,y+s*.18+(Math.floor(now/140)+i&1)*2,s*.08,s*.18);
 c.strokeStyle='#000';c.lineWidth=1.5;c.fillStyle='#2f80ed';rr(c,x-s*.36,y-s*.24,s*.72,s*.46,s*.14);c.fill();c.stroke();
 c.fillStyle='#12203f';rr(c,x-s*.04,y-s*.16,s*.34,s*.22,s*.06);c.fill();
 c.fillStyle='#7dffb0';c.fillRect(x+s*.04,y-s*.1,s*.06,s*.1);c.fillRect(x+s*.17,y-s*.1,s*.06,s*.1);
 c.fillStyle='#f2c230';c.fillRect(x-s*.28,y-s*.14,s*.14,s*.08);
 if(S.mop.say&&panel.id()!=='mop')tag(c,S.mop.say,x-shake,y-s*.5);
}
const KEYBOARD=!matchMedia('(pointer:coarse)').matches;
let label=null; // where the prompt was drawn, so it can be tapped
function prompt(c,t,x,y){
 const h=KEYBOARD?26:38;if(!KEYBOARD)y+=y<(R.p.y+.5)*ts-view.cy?-6:6;
 c.font='700 '+(KEYBOARD?15:17)+'px "Baloo 2",system-ui,sans-serif';const w=c.measureText(t).width+(KEYBOARD?20:30);
 x=Math.max(w/2+6,Math.min(vw-w/2-6,x));
 c.fillStyle='#f2c230';c.strokeStyle='#000';c.lineWidth=2;rr(c,x-w/2,y-h/2,w,h,9);c.fill();c.stroke();
 label={x0:x-w/2,x1:x+w/2,y0:y-h/2,y1:y+h/2};
 c.fillStyle='#1d1a26';c.textAlign='center';c.textBaseline='middle';c.fillText(t,x,y+1);
}
function bang(c,x,y,r,on){c.fillStyle=on?'#f2c230':'#b9b4c9';c.strokeStyle='#000';c.lineWidth=2;c.beginPath();c.arc(x,y,r,0,7);c.fill();c.stroke();c.fillStyle='#1d1a26';c.font='700 '+Math.round(r*1.6)+'px "Pixelify Sans",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('!',x,y+1)}
/** When the goal is off the screen, an arrow at the edge says which way. */
function pointer(c,x,y,s){
 const V=viewRect(),p=26;
 if(x>V.x&&x<V.x+V.w&&y>V.y&&y<V.y+V.h)return;
 const px=(R.p.x+.5)*s-view.cx,py=(R.p.y+.5)*s-view.cy,a=Math.atan2(y-py,x-px);
 const ex=Math.max(V.x+p,Math.min(V.x+V.w-p,x)),ey=Math.max(V.y+p,Math.min(V.y+V.h-p,y));
 c.save();c.translate(ex,ey);c.rotate(a);c.fillStyle='#f2c230';c.strokeStyle='#000';c.lineWidth=2.5;c.lineJoin='round';
 c.beginPath();c.moveTo(16,0);c.lineTo(-9,-13);c.lineTo(-3,0);c.lineTo(-9,13);c.closePath();c.fill();c.stroke();c.restore();
}
function drawAir(s,cx,cy,now){
 const c=ctx,x=(R.drone.x+.5)*s-cx,gy=(R.drone.y+.5)*s-cy,y=gy-s*.75+Math.sin(now/260)*s*.05;
 c.fillStyle='rgba(0,0,0,.2)';ell(c,x,gy+s*.2,s*.26,s*.1);
 c.strokeStyle='#000';c.lineWidth=3;c.beginPath();c.moveTo(x-s*.34,y-s*.08);c.lineTo(x+s*.34,y-s*.08);c.stroke();
 c.fillStyle='rgba(255,255,255,.75)';const w=s*(.12+.1*Math.abs(Math.sin(now/40)));ell(c,x-s*.34,y-s*.14,w,s*.04);ell(c,x+s*.34,y-s*.14,w,s*.04);
 c.lineWidth=1.5;c.fillStyle='#7048e8';rr(c,x-s*.18,y-s*.16,s*.36,s*.26,s*.08);c.fill();c.stroke();
 c.fillStyle='#fff';c.beginPath();c.arc(x,y-s*.03,s*.08,0,7);c.fill();c.fillStyle='#111';c.beginPath();c.arc(x,y-s*.03,s*.04,0,7);c.fill();
 if(panel.id())return;
 const goal=busy()?null:game.goal(),gq=goal&&goalSpot(goal);
 if(gq)bang(c,(gq.x+.5)*s-cx,(gq.y+.5)*s-cy-s*(goal.at.m==='drone'?1.35:.95)+Math.sin(now/200)*3,s*.24,true);
 if(gq)pointer(c,(gq.x+.5)*s-cx,(gq.y+.5)*s-cy,s);
 label=null;
 const g=busy()?null:target(),lab=g?g.n?'talk':'look':'use';
 if(g){
  const q=g.n?R[g.n.id]:g.m==='mop'?R.mop:g.m==='drone'?R.drone:placeOf(g.m);
  prompt(c,((KEYBOARD?'Space: ':'')+(g.n?'talk to '+DEF[g.n.id].name:'look at '+machineById(g.m).name)).replace(/^[a-z]/,a=>a.toUpperCase()),(q.x+.5)*s-cx,(q.y+.5)*s-cy+(q.y>R.p.y+.4?s*.72:-s*(g.n?.75:1.4)));
 }
 if($('albl').textContent!==lab)$('albl').textContent=lab;
}

/* ---------- saving ---------- */
const STORE='westbrook-story-v1';let saveT=0;
function save(){if(!saveT)saveT=setTimeout(()=>{saveT=0;try{localStorage.setItem(STORE,JSON.stringify(S))}catch(_){}},800)}
function stored(){try{return JSON.parse(localStorage.getItem(STORE))}catch(_){return null}}

/* ---------- boot ---------- */
window.claude?.hot?.snapshot?.(()=>S);
function start(d){
 game.load(validState(d)?d:stored());
 for(const n of S.npc)if(SOLID.has(M[n.y][n.x])&&n.id!=='dot'){n.x=DEF[n.id].x;n.y=DEF[n.id].y}
 snapR();resize();hud();
 if(!KEYBOARD)$('hint').textContent='Drag to walk. Tap someone nearby to talk.';
 if(KEYBOARD){$('hint').textContent='Arrow keys or WASD to walk. Space to talk, or click someone.';$('abtn').firstChild.textContent='Space';$('abtn').classList.add('kb')}
 if(S.moves>=8)$('hint').style.display='none';
 if(document.fonts&&document.fonts.load)document.fonts.load('700 20px "Pixelify Sans"').then(()=>{build()}).catch(()=>{});
 requestAnimationFrame(t=>{last=t;frame(t)});
 if(!S.moves)fade(DAYS[S.day].name,DAYS[S.day].small);
}
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});

// For poking at it from the console.
window.westbrook={tablet,game,screen:(x,y)=>[(x+.5)*ts-view.cx,(y+.5)*ts-view.cy],state:()=>S,open:game.openJob,arcade,passes,reset(){game.reset();snapR();hud()}};
