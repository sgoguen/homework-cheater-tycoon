// The school: map, people, clock and walking. This is the "Homework Tycoon
// school map" prototype, plus machines that run on the player's own functions.
import { MACHINES, machineById, START_KEYS, LESSONS, teacherOf } from './machines.js';
import { createPanel, passes } from './panel.js';
import { createArcade } from './arcade.js';
import { createTablet } from './tablet.js';
import { ideaById, ideaOfClass } from './ideas.js';
import * as Bikes from './bikes.js';
import { run } from '../forge/lang/eval.js';
import { newWorkspace } from '../forge/editor/workspace.js';

/* ---------- map ---------- */
const W=41,H=28;
const CR=['KKKKKKK',',,,T,,,',',,,,,,,',',d,d,d,',',,,,,,,',',d,d,d,',',,,,,,,'];
const SC=CR.map(r=>r.replace(/,/g,';'));
const LIB=['BBBBBBB','_______','BB___BB','_______','BB___BB','t_____t','_______'];
const CAF=[':::::::::::::','cccccc:::::::',':::::::::::::',':tttt:::tttt:',':::::::::::::',':tttt:::tttt:',':::::::::::::'];
const OFF=['____','____','____','_TT_','____','____','BBBB'];
const GYM=['g','g','g','g','g','g','Z'].map(c=>c.repeat(16));
const rows=['#'.repeat(W)];
for(let i=0;i<7;i++)rows.push('#'+CR[i]+'#'+CR[i]+'#'+SC[i]+'#'+CR[i]+'#'+LIB[i]+'#');
rows.push('#LLLDLLL#LLLDLLL#LLLDLLL#LLLDLLL#LLLDLLL#');
for(let i=0;i<3;i++)rows.push('#'+'.'.repeat(39)+'#');
rows.push('#LLLLLLDLLLLLL#LLDL#...#LLLLLLLDLLLLLLLL#');
for(let i=0;i<7;i++)rows.push('#'+CAF[i]+'#'+OFF[i]+'#...#'+GYM[i]+'#');
rows.push('#'.repeat(20)+'FFF'+'#'.repeat(18));
const M=rows.map(r=>r.split(''));
for(let y=21;y<H;y++){const r=[];for(let x=0;x<W;x++){let c='"';if(y===25)c='s';else if(y>25)c='r';else if(x===0||x===40)c='f';else if(x>=20&&x<=22)c='p';r.push(c)}M.push(r)}
const put=(x,y,c)=>{M[y][x]=c};
[[3,22],[9,23],[31,22],[37,23],[14,24]].forEach(([x,y])=>put(x,y,'O'));
put(18,22,'P');put(12,22,'b');put(27,22,'b');put(24,24,'S');
for(let x=5;x<=9;x++)put(x,26,'U');
put(20,17,'V');put(39,4,'C');put(0,11,'H');put(40,11,'H');
const MOP_Y=11;
const SOLID=new Set('#LKTdtcBZOPbSUfVCH'.split(''));
const WALLISH=new Set(['#','L','K']);

const ZONES=[
 {n:'Math room',k:'math',a:[1,1,7,7]},{n:'English room',k:'english',a:[9,1,15,7]},
 {n:'Science lab',k:'science',a:[17,1,23,7]},{n:'History room',k:'history',a:[25,1,31,7]},
 {n:'Library',k:'library',a:[33,1,39,7]},{n:'Main hallway',k:'hall',a:[1,8,39,11]},
 {n:'Front hall',k:'hall',a:[20,12,22,20]},{n:'Cafeteria',k:'cafe',a:[1,12,13,19]},
 {n:'Front office',k:'office',a:[15,12,18,19]},{n:'Gym',k:'gym',a:[24,12,39,19]},
 {n:'Schoolyard',k:'yard',a:[0,21,40,24]},{n:'Bus stop',k:'street',a:[0,25,40,27]}];
const zoneAt=(x,y)=>ZONES.find(z=>x>=z.a[0]&&y>=z.a[1]&&x<=z.a[2]&&y<=z.a[3])||{n:'Westbrook Middle',k:'none'};

/* ---------- schedule ---------- */
const hm=(h,m)=>(h*60+m)*60, STEP=10, DAY_END=hm(14,0);
const SCHED=[
 {id:'math',name:'Math',zone:'math',room:'Math room',s:hm(8,0),e:hm(8,45),who:'Ms. Ortiz',topic:'Remainders: what is left over after dividing',hw:'20 remainder problems, page 112'},
 {id:'english',name:'English',zone:'english',room:'English room',s:hm(8,55),e:hm(9,40),who:'Mr. Bell',topic:'If, then and else in a sentence',hw:'Diagram 15 if-sentences'},
 {id:'science',name:'Science',zone:'science',room:'Science lab',s:hm(9,50),e:hm(10,35),who:'Dr. Kwan',topic:'Measuring and comparing',hw:'Lab write-up: melting ice'},
 {id:'lunch',name:'Lunch',zone:'cafe',room:'Cafeteria',s:hm(10,45),e:hm(11,15),lunch:true},
 {id:'history',name:'History',zone:'history',room:'History room',s:hm(11,25),e:hm(12,10),who:'Mr. Abbott',topic:'Who could vote: rules with and, or, not',hw:'Read the town charter'},
 {id:'gym',name:'Gym',zone:'gym',room:'Gym',s:hm(12,20),e:hm(13,5),who:'Coach Ruiz',topic:'Dodgeball (mostly dodging)',hw:''},
 {id:'study',name:'Study hall',zone:'library',room:'Library',s:hm(13,15),e:hm(14,0),who:'Mrs. Pell',topic:'Quiet reading',hw:'Book report outline'}];
const fmt=t=>{let h=Math.floor(t/3600),m=Math.floor(t%3600/60);const ap=h>=12?'PM':'AM';h=h%12||12;return h+':'+String(m).padStart(2,'0')+' '+ap};
const fmtS=t=>fmt(t).replace(/ (AM|PM)/,'');

/* ---------- people ---------- */
const NPCS=[
 {id:'ortiz',name:'Ms. Ortiz',x:3,y:2,shirt:'#c0392b',hair:'#3b2416',skin:'#c68642',role:'teacher',cls:'math'},
 {id:'bell',name:'Mr. Bell',x:11,y:2,shirt:'#2e6db4',hair:'#9a9a9a',skin:'#f1c27d',role:'teacher',cls:'english'},
 {id:'kwan',name:'Dr. Kwan',x:19,y:2,shirt:'#f4f4f4',hair:'#111',skin:'#e0ac69',role:'teacher',cls:'science'},
 {id:'abbott',name:'Mr. Abbott',x:27,y:2,shirt:'#6b4f2a',hair:'#dedede',skin:'#ffdbac',role:'teacher',cls:'history'},
 {id:'pell',name:'Mrs. Pell',x:36,y:2,shirt:'#7a3e9d',hair:'#b5651d',skin:'#8d5524',role:'teacher',cls:'study'},
 {id:'erdos',name:'Prof. Erdős',x:22,y:14,shirt:'#8b8f99',hair:'#f2f2f2',skin:'#f1c27d',role:'erdos'},
 {id:'dex',name:'Dex',x:34,y:6,shirt:'#2a2a2a',hair:'#111',skin:'#c68642',role:'dex'},
 {id:'dot',name:'Mrs. Dot',x:3,y:13,shirt:'#ffffff',hair:'#e6e6e6',skin:'#ffdbac',role:'lunch'},
 {id:'grim',name:'Principal Grimsby',x:17,y:17,shirt:'#333a4d',hair:'#5a5a5a',skin:'#f1c27d',role:'principal'},
 {id:'ruiz',name:'Coach Ruiz',x:31,y:15,shirt:'#e74c3c',hair:'#222',skin:'#8d5524',role:'teacher',cls:'gym'},
 {id:'priya',name:'Priya, hall monitor',x:30,y:10,shirt:'#ff8c1a',hair:'#1a1a1a',skin:'#c68642',role:'monitor',wander:'hall'},
 {id:'brock',name:'Brock',x:24,y:9,shirt:'#5a6b2f',hair:'#c9a227',skin:'#f1c27d',role:'bully',big:true},
 {id:'milo',name:'Milo',x:19,y:23,shirt:'#3fa7d6',hair:'#6b3e1f',skin:'#ffdbac',role:'friend'},
 {id:'k1',name:'Ana',x:8,y:10,shirt:'#e84393',hair:'#2d1b0e',skin:'#e0ac69',role:'kid',wander:'hall'},
 {id:'k2',name:'Theo',x:15,y:11,shirt:'#00a8a8',hair:'#d4a017',skin:'#ffdbac',role:'kid',wander:'hall'},
 {id:'k3',name:'Jules',x:8,y:17,shirt:'#6c5ce7',hair:'#111',skin:'#8d5524',role:'kid',wander:'cafe'},
 {id:'k4',name:'Sam',x:30,y:16,shirt:'#2ecc71',hair:'#7b3f00',skin:'#f1c27d',role:'kid',wander:'gym'},
 {id:'k5',name:'Rosa',x:10,y:22,shirt:'#fd7e14',hair:'#3b2416',skin:'#c68642',role:'kid',wander:'yard'},
 {id:'k6',name:'Kenji',x:33,y:23,shirt:'#0984e3',hair:'#111',skin:'#e0ac69',role:'kid',wander:'yard'}];
const DEF=Object.fromEntries(NPCS.map(n=>[n.id,n]));
const PLAYER={name:'You',shirt:'#f2c230',hair:'#4a2c17',skin:'#e0ac69'};
const KID_LINES=['Did you finish the math homework? Me neither.','My tablet froze again. E-ink is so slow.','Brock took my lunch money. Again.','I heard Dex can make the tablets do stuff they are not supposed to.','Priya wrote me up for walking too slow. Too slow!','Dodgeball in gym today. Pray for me.','Mrs. Dot\'s mystery tacos are actually good.','If you\'re late, Ms. Ortiz does the stare.','I copied Theo\'s homework and we both got the same one wrong.','The library has a computer from like 1985. It still works.'];

/* ---------- state ---------- */
const DIRS=[[0,1],[-1,0],[1,0],[0,-1]];
const fresh=(old)=>({keys:[...START_KEYS],coins:100,ws:Object.fromEntries(MACHINES.map(m=>[m.id,newWorkspace(m)])),fixed:{},met:{},ideas:{},day:1,...(old&&{keys:old.keys,coins:old.coins,ws:old.ws,fixed:old.fixed,met:old.met,ideas:old.ideas,day:old.day+1}),
 juice:0,mop:{x:30,stuck:0,wet:[]},drone:{x:28,y:16,gx:35,gy:14},t:hm(7,45),p:{x:21,y:25,d:3},st:{},notes:[],tardy:0,caught:0,tray:false,flags:{},turn:0,mcd:0,moves:0,npc:NPCS.map(n=>({id:n.id,x:n.x,y:n.y,d:0}))});
let S=fresh();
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
 $('dnm').textContent=name;$('dtx').textContent=text;
 const ch=$('dch');ch.innerHTML='';
 (choices||[{t:'OK'}]).forEach((c,i)=>{const b=document.createElement('button');b.type='button';b.textContent=c.t;if(c.alt)b.className='alt';b.onclick=()=>{closeDlg();c.f&&c.f()};ch.appendChild(b)});
 $('dlg').classList.add('on');dlgOpen=true;
}
function closeDlg(){$('dlg').classList.remove('on');dlgOpen=false}
let fading=false;
function fade(big,small,cb){fading=true;joyEnd();$('fb').textContent=big;$('fs').textContent=small;$('fade').classList.add('on');setTimeout(()=>{$('fade').classList.remove('on');fading=false;cb&&cb()},1300)}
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
const curClass=()=>SCHED.find(p=>!p.lunch&&S.t>=p.s&&S.t<p.e);
const nextUp=()=>SCHED.find(p=>!S.st[p.id]&&S.t<p.e);
const done=p=>S.st[p.id]==='attended'||S.st[p.id]==='tardy';

/* ---------- turns ---------- */
function advance(n){
 for(let i=0;i<n;i++){
  S.t+=S.juice>0?STEP/2:STEP;if(S.juice>0&&--S.juice===0)toast('The juice wears off.');S.turn++;npcTurn();checkTime();
  if(monitorCheck())break;
 }
 hud();
}
function checkTime(){
 for(const P of SCHED){
  if(!S.st[P.id]&&!S.flags['w'+P.id]&&S.t>=P.s-120&&S.t<P.s&&zoneAt(S.p.x,S.p.y).k!==P.zone){S.flags['w'+P.id]=1;toast(P.name+' starts in 2 minutes. '+P.room+'.','bad')}
  if(!S.st[P.id]&&S.t>=P.e){
   if(P.lunch){S.st[P.id]='skipped';toast('Lunch is over. Your stomach growls.')}
   else{S.st[P.id]='absent';toast('You missed '+P.name+'. Marked absent.','bad')}
  }
 }
 if(S.t>=DAY_END&&!S.flags.bell){S.flags.bell=1;toast('Final bell! The bus is out front.','good')}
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
 const cur=curClass(),pz=zoneAt(S.p.x,S.p.y).k;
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
 const cur=curClass();if(!cur||S.turn<S.mcd)return false;
 if(zoneAt(S.p.x,S.p.y).k!=='hall')return false;
 const m=S.npc.find(n=>n.id==='priya');
 if(Math.abs(m.x-S.p.x)+Math.abs(m.y-S.p.y)>1)return false;
 S.caught++;S.mcd=S.turn+40;
 say('Priya, hall monitor','Hall pass? No? It\'s '+fmt(S.t)+'. You should be in '+cur.name+'. I\'m writing you up. Now get to class.',[{t:'Ugh. Fine.'}]);
 toast('Write-up #'+S.caught,'bad');
 return true;
}

/* ---------- movement ---------- */
function tryMove(d){
 if(busy())return;
 const [dx,dy]=DIRS[d];S.p.d=d;
 const nx=S.p.x+dx,ny=S.p.y+dy;
 if(nx<0||nx>=W||ny>=H||ny<0){toast(S.t<DAY_END?'Cutting school? The town isn\'t built yet. This prototype is just the school.':'Town is coming in a later build. Catch the bus!');return}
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
 if(g)return g.n?talk(g.n):useMachine(g.m);
 const [dx,dy]=DIRS[S.p.d],x=S.p.x+dx,y=S.p.y+dy;
 if(x<0||y<0||x>=W||y>=H)return;
 useTile(x,y,M[y][x],true);
}
function useTile(x,y,c,fromA){
 const z=zoneAt(x,y).k,[dx,dy]=DIRS[S.p.d];
 if(c==='d')return sit(z);
 if(c==='t'){if(z==='library')return sit('library');return eat()}
 if(c==='c'||c==='T'){const n=npcAt(x+dx,y+dy);if(n)return talk(n);if(fromA)toast(c==='c'?'The serving counter. Smells like tacos.':'A teacher\'s desk. Stacks of ungraded homework.');return}
 if(c==='V')return useMachine('change');
 if(c==='C')return useMachine('bikes');
 if(c==='H')return toast('A hatch for the mop bot. The hall wraps around: in at one end, out at the other.');
 if(c==='U')return bus();
 if(c==='S')return say('Sign','Town → (coming in a later build).');
 if(c==='b'&&fromA){toast('You sit on the bench for a minute.');advance(6);return}
 if(!fromA)return;
 const P=SCHED.find(p=>p.zone===z);
 const flav={K:P?'The board says: “'+P.topic+'”':'A chalkboard.',B:'Encyclopedias, almanacs, and one very old book on BASIC programming.',L:'Lockers. Yours is #217, down by the gym.',P:'The flag snaps in the wind.',O:'A big oak. Good shade for skipping class. Not that you would.',Z:'Bleachers. Prime spot for passing notes.',f:'A chain-link fence.','#':'A wall.',U:''};
 toast(flav[c]||'Nothing here.');
}

/* ---------- classes ---------- */
function sit(zone){
 const P=SCHED.find(p=>p.zone===zone);
 if(!P)return toast('An empty seat.');
 if(done(P))return say('You','You already had '+P.name+' today.');
 if(S.st[P.id]==='absent')return say('You',P.name+' is over. You were marked absent.');
 if(S.t>=P.e)return say('You',P.name+' is over for today.');
 if(S.t<P.s-20*60)return say('You',P.name+' isn\'t until '+fmt(P.s)+'. Sitting here that long would be weird.');
 const wait=S.t<P.s?'Sit and wait for class':'Slip into a seat';
 say('You',S.t<P.s?P.name+' starts at '+fmt(P.s)+'. Take a seat?':P.name+' started at '+fmt(P.s)+'. You\'re late.',[{t:wait,f:()=>attend(P)},{t:'Not yet',alt:1}]);
}
function attend(P){
 const late=S.t-P.s;
 if(late>15*60){S.st[P.id]='absent';hud();return say(P.who,'You\'re '+Math.round(late/60)+' minutes late. That counts as an absence. Go see the office.')}
 let head;
 if(late<=0){S.st[P.id]='attended';head='On time.'}
 else{S.st[P.id]='tardy';S.tardy++;head='Tardy by '+Math.ceil(late/60)+' min.'}
 S.t=P.e;S.notes.push({c:P.name,topic:P.topic,hw:P.hw});
 checkTime();hud();
 fade(P.name+' with '+P.who,(P.e-P.s)/60+' minutes later…',()=>{
  toast(head,late<=0?'good':'bad');
  const bye=()=>say(P.who,(P.hw?'Homework: '+P.hw+'.':'No homework. Go stretch.')+' Off you go.',[{t:'Got it'}]);
  if(!LESSONS[P.id])return bye();
  say(P.who,'Tablets out, everyone. Today is '+P.topic.toLowerCase().replace(/:.*/,'')+'.',[{t:'Open my tablet',f:()=>tablet.explain(ideaOfClass(P.id).id,()=>lesson(P,bye))}]);
 });
}
function eat(){
 const L=SCHED.find(p=>p.lunch);
 if(S.st.lunch)return toast(S.st.lunch==='ate'?'You already ate.':'Lunch is over.');
 if(S.t<L.s)return toast('Sitting in an empty cafeteria. Lunch is at '+fmt(L.s)+'.');
 if(!S.tray)return say('You','You need a tray from Mrs. Dot at the counter first.');
 S.tray=false;S.st.lunch='ate';S.t=Math.min(S.t+15*60,L.e);checkTime();hud();
 fade('Lunch','Mystery tacos. Surprisingly good.',()=>toast('Lunch eaten.','good'));
}
function bus(){
 if(S.t<DAY_END)return say('Bus driver','Bus leaves at 2:00. Can\'t take you home before the final bell.');
 say('Bus driver','Hop on. Long day?',[{t:'Ride home',f:report},{t:'One sec',alt:1}]);
}

/* ---------- talk ---------- */
function talk(n){
 const d=DEF[n.id],cur=curClass();
 const [dx,dy]=[S.p.x-n.x,S.p.y-n.y];
 n.d=dy<0?3:dy>0?0:dx<0?1:2;
 switch(d.role){
 case 'teacher':{
  const P=SCHED.find(p=>p.id===d.cls);
  if(done(P))return say(d.name,'Good work today. Don\'t forget: '+(P.hw||'no homework, just stretch')+'.',again(P.id));
  if(S.st[P.id]==='absent'||S.t>=P.e)return say(d.name,'You missed '+P.name+' today. The office will hear about it.'+(LESSONS[P.id]?' You could always ask Dex for notes.':''));
  if(cur&&cur!==P&&!done(cur))return say(d.name,'Shouldn\'t you be in '+cur.name+' right now?');
  if(S.t<P.s-20*60){const t={math:'Fractions today. Bring your brain.',english:'Today we diagram sentences. It\'s more fun than it sounds.',science:'Lab day! Goggles on when we start.',history:'We\'re doing the colonies. Thirteen of them!',gym:'Sneakers on. We\'re playing dodgeball.',study:'Quiet in the library, please.'};return say(d.name,P.name+' starts at '+fmt(P.s)+'. '+t[d.cls])}
  return say(d.name,S.t<P.s?'You\'re early. '+P.name+' starts at '+fmt(P.s)+'.':'You\'re late. Class started at '+fmt(P.s)+'.',[{t:d.cls==='gym'?'Join class':'Take my seat',f:()=>attend(P)},{t:'Not yet',alt:1}]);
 }
 case 'kid':return say(d.name,KID_LINES[(n.id.charCodeAt(1)*7+Math.floor(S.turn/30))%KID_LINES.length]);
 case 'friend':{
  const P=nextUp();
  if(S.t>=DAY_END)return say('Milo','School\'s out! Bus is right there.');
  if(!P)return say('Milo','Almost done for the day.');
  let tip=P.name+' is next at '+fmt(P.s)+', in the '+P.room+'.';
  if(P.id==='math'&&S.t<P.s)tip='First bell is at 8:00. Math is the top-left room: through the front doors, up the hall, then all the way left. Tap Map if you get lost.';
  return say('Milo',tip+(S.caught?' Also, watch out for Priya.':''));
 }
 case 'lunch':{
  const L=SCHED.find(p=>p.lunch);
  if(S.t<L.s)return say(d.name,'Lunch is at '+fmt(L.s)+', hon. Kitchen\'s still prepping.');
  if(S.t>=L.e||S.st.lunch)return say(d.name,'Kitchen\'s closed. See you tomorrow.');
  if(S.tray)return say(d.name,'Eat up, hon. Grab any table.');
  S.tray=true;return say(d.name,'Mystery tacos today. Here\'s your tray. Find a table.',[{t:'Thanks!'}]);
 }
 case 'principal':
  if(S.caught)return say(d.name,'Priya tells me you\'ve been wandering the halls during class. That goes on your permanent record.');
  if(S.t<hm(8,0))return say(d.name,'Welcome to Westbrook Middle. First bell is at 8:00 sharp.');
  return say(d.name,cur&&!done(cur)?'Shouldn\'t you be in '+cur.name+'? Check your tablet.':'Keep your nose clean and your tablet charged.');
 case 'monitor':return say(d.name,'Walking is fine. Running is a write-up. Hanging around during class is two write-ups.');
 case 'bully':
  if(!S.flags.brock)return say('Brock','Nice tablet, new kid. Here\'s the deal: you do my math homework, nobody bothers you.',[{t:'Deal',f:()=>{S.flags.brock='deal';toast('Brock will remember that.')}},{t:'No way',alt:1,f:()=>{S.flags.brock='no';toast('Brock will remember that.','bad')}}]);
  return say('Brock',S.flags.brock==='deal'?'Math homework. Tomorrow. Don\'t forget.':'Your call, kid. Hallways are long.');
 case 'erdos':return say(d.name,erdosLine(),[{t:'I’ll look'},teach('functions','What’s a function?'),...(S.fixed.change||S.ideas.types?[teach('types','What’s a type?')]:[])]);
 case 'dex':{
  const missed=SCHED.find(p=>S.st[p.id]==='absent'&&LESSONS[p.id]&&!LESSONS[p.id].keys.every(k=>S.keys.includes(k)));
  if(missed){
   if(S.coins<50)return say('Dex','You skipped '+missed.name+'? I’ve got notes. 50¢. Come back when you’re not broke.');
   return say('Dex','You skipped '+missed.name+'? I’ve got notes. 50¢.',[{t:'Buy the notes',f:()=>{S.coins-=50;lesson(missed,()=>{},'Dex')}},{t:'No thanks',alt:1}]);
  }
  if(S.fixed.bikes)return say('Dex','You fixed Light Bikes? Okay. Respect. I put it on your tablet, too. It’s called Graph Paper. You’re welcome.',[{t:'Nice'},teach('state','How do screens work?')]);
  return say('Dex','See that old computer in the corner? There’s a game on it, but somebody wiped the crash rule. Nobody can lose, so nobody plays.',[{t:'I’ll look'},teach('state','How do screens work?')]);
 }
 }
}

const teach=(id,t)=>({t,alt:1,f:()=>tablet.explain(id)});
// After class, a teacher will go over it again.
function again(cls){const i=ideaOfClass(cls);return[{t:'OK'},...(i?[teach(i.id,'Explain it again')]:[])]}

/* ---------- hud & panels ---------- */
function hud(){
 $('clock').textContent=fmt(S.t);
 const nx=$('next'),cur=curClass(),L=SCHED.find(p=>p.lunch);
 nx.className='';
 if(S.t>=DAY_END)nx.textContent='School\'s out. Bus out front.';
 else if(cur&&!S.st[cur.id]){nx.textContent='Now: '+cur.name+' (since '+fmtS(cur.s)+') · '+cur.room;nx.className='late'}
 else if(S.t>=L.s&&S.t<L.e)nx.textContent='Lunch until '+fmtS(L.e)+' · Cafeteria';
 else{const P=nextUp();if(P){const m=Math.ceil((P.s-S.t)/60);nx.textContent='Next: '+P.name+' '+fmtS(P.s)+' · '+P.room+' · '+(m>0?m+' min':'now');if(m<=3)nx.className='late'}else nx.textContent='Head to the bus at 2:00.'}
 $('loc').textContent=zoneAt(S.p.x,S.p.y).n+' · '+S.coins+'¢'+(S.juice?' · juiced':'');
 save();
}
const MARK={attended:'present',tardy:'tardy',absent:'ABSENT',ate:'ate',skipped:'skipped'};
function scheduleHTML(){
 const cur=SCHED.find(p=>S.t>=p.s&&S.t<p.e),ab=SCHED.filter(p=>S.st[p.id]==='absent').length;
 return '<table>'+SCHED.map(P=>'<tr class="'+(P===cur?'now':'')+'"><td>'+fmtS(P.s)+'</td><td>'+P.name+'<br><span class="sm">'+P.room+'</span></td><td>'+(MARK[S.st[P.id]]||(P===cur?'now':''))+'</td></tr>').join('')+'</table>'
  +'<h4>Record</h4><p>Tardies: '+S.tardy+' · Absences: '+ab+' · Write-ups: '+S.caught+'</p>';
}
function notesHTML(){
 return '<h4>From class</h4>'+(S.notes.map(n=>'<p>› '+n.c+': '+n.topic+'</p>').join('')||'<p class="sm">No notes yet. Go to class!</p>')
  +'<h4>Homework due tomorrow</h4>'+(S.notes.filter(n=>n.hw).map(n=>'<p>› '+n.c+': '+n.hw+'</p>').join('')||'<p class="sm">Nothing yet. Lucky you.</p>');
}
function openTab(){joyEnd();held=-1;tablet.open()}
function report(){
 const att=SCHED.filter(p=>!p.lunch&&done(p)).length,tot=SCHED.filter(p=>!p.lunch).length;
 const ab=SCHED.filter(p=>S.st[p.id]==='absent').length;
 const grade=ab===0&&S.tardy===0&&S.caught===0?'Perfect day.':ab>2?'The office is calling home.':'Not bad. Tomorrow, the homework is waiting.';
 $('reps').innerHTML='<h2>Day '+S.day+' report</h2><p class="sm">Westbrook Middle School</p><h4>Classes</h4><table>'
  +SCHED.map(P=>'<tr><td>'+P.name+'</td><td>'+(MARK[S.st[P.id]]||'-')+'</td></tr>').join('')+'</table>'
  +'<h4>Totals</h4><p>Attended '+att+' of '+tot+' · Tardies '+S.tardy+' · Write-ups '+S.caught+'</p>'
  +'<p>Brock deal: '+(S.flags.brock==='deal'?'yes (uh oh)':S.flags.brock==='no'?'refused':'never met')+'</p>'
  +'<p>Machines fixed: '+Object.keys(S.fixed).length+' of '+MACHINES.length+' · Pocket: '+S.coins+'¢</p><p>Homework assigned: '+S.notes.filter(n=>n.hw).length+'</p><h4>Verdict</h4><p>'+grade+'</p>';
 $('rep').classList.add('on');
}
const LABELS=[['Math',4.5,4.5],['English',12.5,4.5],['Science',20.5,4.5],['History',28.5,4.5],['Library',36.5,4.5],['Cafeteria',7.5,17],['Office',17,14],['Gym',32,15.5],['Front doors',21.5,21.4],['Bus',7.5,26.5]];
function openMap(){
 joyEnd();$('map').classList.add('on');
 const c=$('mapc'),w=c.clientWidth,h=Math.round(w*H/W);
 c.width=w*dpr;c.height=h*dpr;c.style.height=h+'px';
 const g=c.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);
 g.drawImage(off,0,0,w,h);
 const k=w/W;
 const P=nextUp();
 if(P){const z=ZONES.find(z=>z.k===P.zone);g.strokeStyle='#f2c230';g.lineWidth=3;g.strokeRect(z.a[0]*k,z.a[1]*k,(z.a[2]-z.a[0]+1)*k,(z.a[3]-z.a[1]+1)*k)}
 g.font='700 '+Math.max(12,k*.9)+'px "Pixelify Sans",sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
 for(const [t,x,y] of LABELS){g.lineWidth=4;g.strokeStyle='#000';g.strokeText(t,x*k,y*k);g.fillStyle='#fff';g.fillText(t,x*k,y*k)}
 for(const m of MACHINES)if(!S.fixed[m.id]){const q=placeOf(m.id);bang(g,(q.x+.5)*k,(q.y+.5)*k,Math.max(8,k*.6),true)}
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
 const all=[...S.npc.map(n=>({n,q:R[n.id]})),...MACHINES.filter(m=>!(m.id==='drone'&&S.fixed.drone)).map(m=>({m,q:m.id==='mop'?R.mop:m.id==='drone'?R.drone:placeOf(m.id)}))]
  .map(o=>({...o,d:off(o.q)})).filter(o=>o.d<slop).sort((a,b)=>a.d-b.d);
 const o=all[0];
 if(!o)return;
 const q=o.n||placeOf(o.m.id);
 if(Math.max(Math.abs(q.x-S.p.x),Math.abs(q.y-S.p.y))>3)return toast('Walk closer to '+(o.n?'talk to '+DEF[o.n.id].name:'look at the '+o.m.name.toLowerCase())+'.');
 joyEnd();
 o.n?talk(o.n):useMachine(o.m.id);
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
$('again').onclick=()=>{S=fresh(S);snapR();$('rep').classList.remove('on');hud();toast('A new day at Westbrook Middle.')};
addEventListener('resize',()=>{resize()});
addEventListener('contextmenu',e=>e.preventDefault());

/* ---------- machines ---------- */
// Every machine calls the player's function through here, right or wrong.
const call=(id,inputs)=>run(machineById(id),S.ws[id].prog,inputs);
const panel=createPanel({
 knowsTypes:()=>!!S.ideas.types,has:k=>S.keys.includes(k),
 explain(id){
  const m=machineById(id),i=m.ideas.find(i=>S.ideas[i]!=='seen')||m.ideas[m.ideas.length-1],c=ideaById(i).cls;
  if(c&&!S.ideas[i]&&!LESSONS[c].keys.every(k=>S.keys.includes(k)))return tablet.open('ideas');
  tablet.explain(i,()=>panel.redraw());
 },
 sheet:id=>({...machineById(id),tools:machineById(id).tools.filter(k=>S.keys.includes(k))}),
 workspace:id=>S.ws[id],
 lockNote,changed:save,
 onPass(id){
  if(S.fixed[id])return;
  S.fixed[id]=1;S.flags.news=id;
  const m=machineById(id);
  if(S.ws[id].shown)panel.toast('Fixed! No bounty when you use Show me, though.');
  else{S.coins+=m.bounty;panel.toast('Fixed! Prof. Erdős pays you '+m.bounty+'¢.')}
 },
 onClose(){
  hud();$('fbike').hidden=true;
  const id=S.flags.news;
  if(!id)return;
  delete S.flags.news;
  if(id==='change'&&!S.ideas.types)return say('Prof. Erdős',machineById(id).fixed+' Did you see the little ● next to every number? That was no decoration. Let me show you.',[{t:'Show me',f:()=>tablet.explain('types',()=>say('Prof. Erdős',erdosLine()))},{t:'Later',alt:1}]);
  say('Prof. Erdős',machineById(id).fixed+' '+erdosLine());
 },
});
const arcade=createArcade({
 rule:(...inputs)=>call('bikes',inputs).value,
 onCaught(){S.caught++;hud()},
});

const tablet=createTablet({
 state:()=>S,schedule:scheduleHTML,notes:notesHTML,clock:()=>fmt(S.t),openMap,openCode,playBikes:()=>arcade.open(),
 changed:()=>save(),closed(){hud();panel.redraw()},
 bountyNote(m){const g=[...new Set(missing(m).map(teacherOf))].map(c=>SCHED.find(p=>p.id===c).name);return g.length?'Take '+g.join(' and ')+' first':'Ready to fix'},
});

function placeOf(id){return id==='change'?{x:20,y:17}:id==='bikes'?{x:39,y:4}:id==='mop'?{x:S.mop.x,y:MOP_Y}:{x:S.drone.x,y:S.drone.y}}
function nearMachine(){
 for(const m of MACHINES){
  if(m.id==='drone'&&S.fixed.drone)continue; // it's always near you then
  const q=placeOf(m.id),r=m.id==='mop'||m.id==='drone'?2:1;
  if(Math.max(Math.abs(q.x-S.p.x),Math.abs(q.y-S.p.y))<=r)return m.id;
 }
 return null;
}
const missing=m=>m.needs.filter(k=>!S.keys.includes(k));
function lockNote(id){
 const gone=[...new Set(missing(machineById(id)).map(teacherOf))];
 return gone.map(c=>{
  const P=SCHED.find(p=>p.id===c),L=LESSONS[c],plural=L.keys.length>1;
  return 'You don’t have '+L.label+' yet. '+(S.st[c]==='absent'?'You missed '+P.name+', but Dex in the library sells notes.':P.who+' teaches '+(plural?'them':'it')+' in '+P.name+' at '+fmtS(P.s)+'.');
 }).join(' ');
}
function erdosLine(){
 const m=MACHINES.find(m=>!S.fixed[m.id]);
 if(!m)return'No more bounties today, little epsilon. Go and play. Then ask yourself why it works.';
 const where={change:'The juice machine right here in the front hall gives no change.',mop:'The mop bot in the main hall gets to square 39 and has no idea what comes next.',drone:'The drone in the gym can’t find its ball.',bikes:'The old computer in the library has a game with no way to lose.'}[m.id];
 const gone=[...new Set(missing(m).map(teacherOf))].map(c=>SCHED.find(p=>p.id===c).name);
 return(m.id==='change'?'Ah, an epsilon! Small, but greater than zero. ':'')+where+' A bounty of '+m.bounty+'¢ to whoever fixes it.'+(gone.length?' You’ll want '+gone.join(' and ')+' class first.':'');
}
function useMachine(id){
 const m=machineById(id);S.met[id]=1;
 const code={t:'Open its code',f:()=>openCode(id)},leave={t:'Leave it',alt:1};
 if(id==='change')return say(m.name,S.fixed.change?'Juice is 65¢. It makes the clock feel slower.':m.blurb,[...(S.fixed.change?[{t:'Buy a juice',f:buyJuice}]:[]),code,leave]);
 if(id==='bikes')return say(m.name,S.fixed.bikes?'Two bikes, one screen. Don’t hit anything.':m.blurb,[...(S.fixed.bikes?[{t:'Play',f:arcade.open},code]:[code,{t:'Play it broken',alt:1,f:arcade.open}]),leave]);
 say(m.name,S.fixed[id]?m.fixed:m.blurb,[code,leave]);
}
function buyJuice(){
 if(S.coins<100)return toast('You need a dollar to put in.','bad');
 const r=call('change',[100,65]);
 if(typeof r.value!=='number'){toast('It keeps your dollar. Its code isn’t finished.','bad');S.coins-=100;return hud()}
 S.coins+=r.value-100;S.juice=90;
 toast('You put in 100¢ and change '+S_(r.value)+' comes back.'+(r.value===35?'':' That’s not right!'),r.value===35?'good':'bad');hud();
}
const S_=n=>n+'¢';
function lesson(P,done,who){
 const L=LESSONS[P.id],name=who||P.who;
 const ask=()=>say(name,L.ask,L.options.map((t,i)=>({t,f:()=>{
  if(i!==L.right)return say(name,'Not quite. '+L.why,[{t:'Try again',f:ask}]);
  L.keys.forEach(k=>{if(!S.keys.includes(k))S.keys.push(k)});
  S.ideas[ideaOfClass(P.id).id]='seen';
  toast('New Math Forge keys: '+L.label,'good');hud();
  say(name,'Right! '+L.why,[{t:'Next',f:done}]);
 }})));
 ask();
}

// What the machines are doing in front of you while their code is open.
let demo={t:0},botAt=0;
// Nobody meets code cold: a machine's first ideas come up on the tablet before
// its program does. They can be skipped, and only come up once.
function openCode(id){
 const first=machineById(id).ideas.find(i=>!S.ideas[i]&&!ideaById(i).cls);
 if(first){joyEnd();held=-1;return tablet.explain(first,()=>openCode(id))}
 joyEnd();held=-1;S.met[id]=1;demo={t:0};
 if(id==='mop'&&S.mop.x>36)S.mop.x=33;
 if(id==='drone'){S.drone.x=28;S.drone.y=16}
 $('fbike').hidden=id!=='bikes';
 caption('');panel.open(id);
}
function caption(t,cls){const el=$('fsay');el.textContent=t;el.className=cls||''}
const why=r=>r.hole?'Waiting for a finished program.':r.error?'It stopped: '+r.error+'.':null;

function tickMachines(now){
 const id=panel.id(),gap=id==='bikes'?150:id?560:300;
 if(now-botAt<gap)return;
 botAt=now;demo.t++;
 if(!dlgOpen&&!fading&&(!id||id==='mop'))tickMop(id);
 if(id==='change')tickJuice();
 else if(id==='drone')tickDrone();
 else if(id==='bikes')tickBikes();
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
const inMap=(x,y)=>x>=0&&y>=0&&x<W&&y<H;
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
function drawAir(s,cx,cy,now){
 const c=ctx,x=(R.drone.x+.5)*s-cx,gy=(R.drone.y+.5)*s-cy,y=gy-s*.75+Math.sin(now/260)*s*.05;
 c.fillStyle='rgba(0,0,0,.2)';ell(c,x,gy+s*.2,s*.26,s*.1);
 c.strokeStyle='#000';c.lineWidth=3;c.beginPath();c.moveTo(x-s*.34,y-s*.08);c.lineTo(x+s*.34,y-s*.08);c.stroke();
 c.fillStyle='rgba(255,255,255,.75)';const w=s*(.12+.1*Math.abs(Math.sin(now/40)));ell(c,x-s*.34,y-s*.14,w,s*.04);ell(c,x+s*.34,y-s*.14,w,s*.04);
 c.lineWidth=1.5;c.fillStyle='#7048e8';rr(c,x-s*.18,y-s*.16,s*.36,s*.26,s*.08);c.fill();c.stroke();
 c.fillStyle='#fff';c.beginPath();c.arc(x,y-s*.03,s*.08,0,7);c.fill();c.fillStyle='#111';c.beginPath();c.arc(x,y-s*.03,s*.04,0,7);c.fill();
 if(panel.id())return;
 for(const m of MACHINES){
  const q=m.id==='mop'?R.mop:m.id==='drone'?R.drone:placeOf(m.id),mx=(q.x+.5)*s-cx,my=(q.y+.5)*s-cy-s*(m.id==='drone'?1.35:.85);
  if(!S.fixed[m.id]&&!(m.id==='mop'&&S.mop.say))bang(c,mx,my+Math.sin(now/200)*3,s*.24,!missing(m).length);
 }
 label=null;
 const g=busy()?null:target(),lab=g?g.n?'talk':'look':'use';
 if(g){
  const q=g.n?R[g.n.id]:g.m==='mop'?R.mop:g.m==='drone'?R.drone:placeOf(g.m);
  prompt(c,((KEYBOARD?'Space: ':'')+(g.n?'talk to '+DEF[g.n.id].name:'look at '+machineById(g.m).name)).replace(/^[a-z]/,a=>a.toUpperCase()),(q.x+.5)*s-cx,(q.y+.5)*s-cy+(q.y>R.p.y+.4?s*.72:-s*(g.n?.75:1.4)));
 }
 if($('albl').textContent!==lab)$('albl').textContent=lab;
}

/* ---------- saving ---------- */
const STORE='westbrook-forge-v1';let saveT=0;
function save(){if(!saveT)saveT=setTimeout(()=>{saveT=0;try{localStorage.setItem(STORE,JSON.stringify(S))}catch(_){}},800)}
const valid=d=>d&&typeof d.t==='number'&&d.p&&Array.isArray(d.npc)&&Array.isArray(d.keys)&&d.mop&&d.drone&&MACHINES.every(m=>d.ws&&d.ws[m.id]&&d.ws[m.id].prog);
function stored(){try{return JSON.parse(localStorage.getItem(STORE))}catch(_){return null}}

/* ---------- boot ---------- */
window.claude?.hot?.snapshot?.(()=>S);
function start(d){
 d=valid(d)?d:stored();if(valid(d))S=d;
 if(!S.ideas){S.ideas={};for(const c in LESSONS)if(LESSONS[c].keys.every(k=>S.keys.includes(k)))S.ideas[ideaOfClass(c).id]='new'} // saves from before the tablet
 for(const n of S.npc)if(SOLID.has(M[n.y][n.x])&&DEF[n.id].role!=='lunch'){n.x=DEF[n.id].x;n.y=DEF[n.id].y}
 snapR();resize();hud();
 if(!KEYBOARD)$('hint').textContent='Drag to walk. Tap someone nearby to talk.';
 if(KEYBOARD){$('hint').textContent='Arrow keys or WASD to walk. Space to talk, or click someone.';$('abtn').firstChild.textContent='Space';$('abtn').classList.add('kb')}
 if(S.moves>=8)$('hint').style.display='none';
 if(document.fonts&&document.fonts.load)document.fonts.load('700 20px "Pixelify Sans"').then(()=>{build()}).catch(()=>{});
 requestAnimationFrame(t=>{last=t;frame(t)});
 if(S.turn===0)setTimeout(()=>say('Milo','Hey! New school tablets today. They all have Math Forge 3000 on them, and get this: everything at this school with a plug runs on it. There\'s an odd old man in the front hall paying people to fix stuff. First bell is at 8:00, and Math is the top-left room.',[{t:'Let\'s go'}]),400);
}
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});

// For poking at it from the console.
window.westbrook={tablet,map:()=>({M,SOLID:[...SOLID],NPCS}),screen:(x,y)=>[(x+.5)*ts-view.cx,(y+.5)*ts-view.cy],state:()=>S,open:openCode,arcade,passes,reset(){S=fresh();snapR();hud()}};
