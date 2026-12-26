// The school itself: the map, its rooms, and who stands where.
/* ---------- map ---------- */
export const W=41,H=28;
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
export const M=rows.map(r=>r.split(''));
for(let y=21;y<H;y++){const r=[];for(let x=0;x<W;x++){let c='"';if(y===25)c='s';else if(y>25)c='r';else if(x===0||x===40)c='f';else if(x>=20&&x<=22)c='p';r.push(c)}M.push(r)}
const put=(x,y,c)=>{M[y][x]=c};
[[3,22],[9,23],[31,22],[37,23],[14,24]].forEach(([x,y])=>put(x,y,'O'));
put(18,22,'P');put(12,22,'b');put(27,22,'b');put(24,24,'S');
for(let x=5;x<=9;x++)put(x,26,'U');
put(20,17,'V');put(39,4,'C');put(0,11,'H');put(40,11,'H');
export const MOP_Y=11;
export const SOLID=new Set('#LKTdtcBZOPbSUfVCH'.split(''));
export const WALLISH=new Set(['#','L','K']);

export const ZONES=[
 {n:'Math room',k:'math',a:[1,1,7,7]},{n:'English room',k:'english',a:[9,1,15,7]},
 {n:'Science lab',k:'science',a:[17,1,23,7]},{n:'History room',k:'history',a:[25,1,31,7]},
 {n:'Library',k:'library',a:[33,1,39,7]},{n:'Main hallway',k:'hall',a:[1,8,39,11]},
 {n:'Front hall',k:'hall',a:[20,12,22,20]},{n:'Cafeteria',k:'cafe',a:[1,12,13,19]},
 {n:'Front office',k:'office',a:[15,12,18,19]},{n:'Gym',k:'gym',a:[24,12,39,19]},
 {n:'Schoolyard',k:'yard',a:[0,21,40,24]},{n:'Bus stop',k:'street',a:[0,25,40,27]}];
export const zoneAt=(x,y)=>ZONES.find(z=>x>=z.a[0]&&y>=z.a[1]&&x<=z.a[2]&&y<=z.a[3])||{n:'Westbrook High',k:'none'};

/* ---------- people ---------- */
export const NPCS=[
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
 {id:'milo',name:'Milo',x:21,y:17,shirt:'#3fa7d6',hair:'#6b3e1f',skin:'#ffdbac',role:'friend'},
 {id:'ana',name:'Ana',x:8,y:10,shirt:'#e84393',hair:'#2d1b0e',skin:'#e0ac69',role:'kid',wander:'hall'},
 {id:'theo',name:'Theo',x:15,y:11,shirt:'#00a8a8',hair:'#d4a017',skin:'#ffdbac',role:'kid',wander:'hall'},
 {id:'jules',name:'Jules',x:8,y:17,shirt:'#6c5ce7',hair:'#111',skin:'#8d5524',role:'kid',wander:'cafe'},
 {id:'sam',name:'Sam',x:30,y:16,shirt:'#2ecc71',hair:'#7b3f00',skin:'#f1c27d',role:'kid',wander:'gym'},
 {id:'rosa',name:'Rosa',x:10,y:22,shirt:'#fd7e14',hair:'#3b2416',skin:'#c68642',role:'kid',wander:'yard'},
 {id:'kenji',name:'Kenji',x:33,y:23,shirt:'#0984e3',hair:'#111',skin:'#e0ac69',role:'kid',wander:'yard'}];
export const DEF=Object.fromEntries(NPCS.map(n=>[n.id,n]));
export const PLAYER={name:'You',shirt:'#f2c230',hair:'#4a2c17',skin:'#e0ac69'};

export const DIRS=[[0,1],[-1,0],[1,0],[0,-1]];
export const inMap=(x,y)=>x>=0&&y>=0&&x<W&&y<H;
/** Steps from one square to the nearest square where ok(x,y) holds, walking round solid things. Infinity if you can't. */
export function steps(from,ok){
 const seen=new Set([from.x+','+from.y]);let ring=[[from.x,from.y]];
 for(let n=0;ring.length;n++){
  const next=[];
  for(const[x,y]of ring){
   if(ok(x,y))return{n,x,y};
   for(const[dx,dy]of DIRS){const a=x+dx,b=y+dy,k=a+','+b;if(inMap(a,b)&&!seen.has(k)&&!SOLID.has(M[b][a])){seen.add(k);next.push([a,b])}}
  }
  ring=next;
 }
 return{n:Infinity};
}
