'use strict';
// Self-contained, in-memory cooperative room server for the recovered game.
// No accounts, passwords, scores or Supabase records are read, copied or modified.
const {randomUUID,randomInt}=require('node:crypto');
const {WebSocket}=require('ws');
const rooms=new Map();
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const skins=new Set(['soldado','panda','rapero','vaquero','boxeador','infectado','doraemon','kimeramon','peter_griffin','mewtwo','timmy_turner','raphael_tmnt','agunimon','cleft','shin_chan','palmera','rubo_personal','hermano_personal']);
const effects=new Set(['shot','turret','blast','storm','grenade','chicken','beam','explosion','special']);
const prices=Object.freeze({cross:5500,chicken:5400,omni:7200,football:4200,whip:3900,slippers:2600,fumaweed:4500,rickportal:3700,ghoul:4100,pokeballs:3100});
const perks=Object.freeze({salud:1800,recarga:1800,velocidad:1800,doble:2400,revivir:2500});
// Fixed world gate registry: clients never choose prices or gate positions.
const gates=Object.freeze({
 fieldStairs:{cost:1250,x:-5,z:-11.1,label:'ABRIR ESCALERAS · 1250 PTS'},
 fieldYard:{cost:1800,x:8.1,z:-28,label:'ABRIR PATIO · 1800 PTS'},
 burger:{cost:1250,x:-31.9,z:-1,label:'ABRIR BAR · 1250 PTS'},
 burgerPark:{cost:2200,x:-15,z:13.9,label:'ABRIR PARQUE · 2200 PTS'},
 burgerStairs:{cost:1500,x:-8.9,z:8,label:'ABRIR PASILLO · 1500 PTS'},
 stairsBath:{cost:1500,x:6.1,z:8,label:'ABRIR BAÑO · 1500 PTS'},
 bathYard:{cost:1600,x:33.1,z:-1,label:'ABRIR SALIDA PATIO · 1600 PTS'},
 parkNorth:{cost:2000,x:-31.9,z:32,label:'ABRIR ATRACCIONES · 2000 PTS'}
});
const number=(n,a,b)=>typeof n==='number'&&Number.isFinite(n)&&n>=a&&n<=b;
const send=(p,msg)=>{if(p&&p.ws.readyState===WebSocket.OPEN&&p.ws.bufferedAmount<262144){try{p.ws.send(JSON.stringify(msg))}catch{}}};
const userList=room=>[...room.players.values()].map(p=>({id:p.id,name:p.name,character:p.skin,skin:p.skin,host:p.id===room.host,downed:p.downed,ready:!!p.ready}));
function broadcast(room,msg,except){for(const p of room.players.values())if(p!==except)send(p,msg)}
function lobby(room){broadcast(room,{type:'lobby',code:room.code,host:room.host,running:room.running,players:userList(room)})}
function code(){
 for(let n=0;n<100;n++){
  let s='';for(let i=0;i<6;i++)s+=alphabet[randomInt(alphabet.length)];
  if(!rooms.has(s))return s;
 }
 throw Error('Unable to allocate room code');
}
function listRooms(){
 return {rooms:[...rooms.values()].map(r=>({code:r.code,host:r.players.get(r.host)?.name||'SUPERVIVIENTE',players:r.players.size,state:r.running?'playing':'lobby',wave:r.lastWave||1,joining:r.players.size<4})).slice(0,100),online:true,mode:'standalone-coop'};
}
function attach(ws){
 const p={ws,id:randomUUID(),name:'SUPERVIVIENTE',skin:'soldado',room:null,ready:false,downed:false,reviveGraceUntil:0,reviveTracking:new Map(),lastState:null,points:750,perks:new Set(),lastChat:0,lastFxWindow:0,fxCount:0,lastCash:0,lastAction:0};
 ws.on('message',(raw,isBinary)=>{
  if(isBinary||raw.length>65536){ws.close(1009,'Mensaje demasiado grande');return}
  let m;try{m=JSON.parse(String(raw))}catch{return}
  if(!m||typeof m.type!=='string')return;
  try{handle(p,m)}catch(err){console.warn('Co-op message rejected',m.type,err.message);send(p,{type:'error',message:'Acción no disponible; inténtalo otra vez.'})}
 });
 ws.on('close',()=>detach(p));
 ws.on('error',()=>detach(p));
}
function detach(p){
 const room=p.room;
 if(!room)return;
 p.room=null;room.players.delete(p.id);
 if(room.players.size===0){rooms.delete(room.code);return}
 if(room.host===p.id){
  room.host=room.players.keys().next().value;
  if(room.running){room.running=false;broadcast(room,{type:'roomStopped',reason:'El anfitrión se ha desconectado. Puedes crear una partida nueva.'})}
 }
 lobby(room);
}
function reject(p,reason){send(p,{type:'error',message:reason})}
function join(p,m){
 if(p.room){reject(p,'Ya estás conectado a otra sala');return}
 const isCreate=m.type==='create';
 const requested=typeof m.code==='string'?m.code.toUpperCase().trim():'';
 const room=isCreate?{code:code(),host:p.id,running:false,players:new Map(),chat:[],lastSnapshot:null,lastWave:1,turrets:[],gates:new Set(),createdAt:Date.now()}:rooms.get(requested);
 if(!room){reject(p,'Sala inexistente o cerrada. Comprueba el código.');return}
 if(room.players.size>=4){reject(p,'La sala está llena (4 jugadores)');return}
 p.room=room;p.name=typeof m.name==='string'?m.name.replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,24)||'SUPERVIVIENTE':'SUPERVIVIENTE';
 p.skin=skins.has(m.skin||m.character)?m.skin||m.character:'soldado';
 room.players.set(p.id,p);
 if(isCreate)rooms.set(room.code,room);
 send(p,{type:'welcome',id:p.id,code:room.code,host:room.host});
 send(p,{type:'lobbyChatHistory',items:room.chat.slice(-50)});
 lobby(room);
 if(room.running){
  send(p,{type:'started',host:room.host,players:userList(room),late:true,wave:room.lastWave||1});
  if(room.lastSnapshot)send(p,room.lastSnapshot);
  send(p,{type:'dz529GateState',gates:[...room.gates]});
  for(const other of room.players.values()){
   if(other!==p&&other.lastBroadcast)send(p,other.lastBroadcast);
  }
  for(const t of room.turrets)if(Date.now()-t.at<90000)send(p,t.message);
 }
 console.log('DEAD ZONE local room',isCreate?'created':'joined',room.code,'players',room.players.size);
}
function handle(p,m){
 if(m.type==='create'||m.type==='join'){join(p,m);return}
 const room=p.room;
 if(!room)return reject(p,'Primero crea o entra en una sala');
 const now=Date.now();
 if(m.type==='ready'){p.ready=!!m.ready;lobby(room);return}
 if(m.type==='start'){
  if(p.id!==room.host)return reject(p,'Solo el anfitrión puede iniciar');
  if(room.running)return;
  room.running=true;room.lastWave=1;room.lastSnapshot=null;room.turrets=[];room.gates=new Set();
  for(const peer of room.players.values()){peer.downed=false;peer.points=750;peer.perks.clear();peer.reviveTracking.clear();peer.lastState=null;peer.lastBroadcast=null;peer.reviveGraceUntil=0}
  broadcast(room,{type:'started',host:room.host,players:userList(room),wave:1,late:false});lobby(room);return;
 }
 if(m.type==='lobbyChat'){
  if(room.running||now-p.lastChat<700)return;
  const message=typeof m.text==='string'?m.text.replace(/[\u0000-\u001f\u007f<>]/g,'').trim().slice(0,280):'';
  if(!message)return;p.lastChat=now;
  const item={type:'lobbyChat',id:p.id,name:p.name,text:message,at:now};
  room.chat.push(item);room.chat=room.chat.slice(-50);broadcast(room,item);return;
 }
 if(m.type==='voiceReady'){
  if(room.running)broadcast(room,{type:'voiceReady',from:p.id,enabled:!!m.enabled},p);
  return;
 }
 if(m.type==='voiceSignal'){
  if(!room.running||typeof m.to!=='string'||m.to===p.id)return;
  const to=room.players.get(m.to);if(!to)return;
  if(m.description&&['offer','answer'].includes(m.description.type)&&typeof m.description.sdp==='string'&&m.description.sdp.length<48000)
   send(to,{type:'voiceSignal',from:p.id,description:{type:m.description.type,sdp:m.description.sdp}});
  else if(m.candidate&&typeof m.candidate.candidate==='string'&&m.candidate.candidate.length<2800)
   send(to,{type:'voiceSignal',from:p.id,candidate:{candidate:m.candidate.candidate,sdpMid:typeof m.candidate.sdpMid==='string'?m.candidate.sdpMid.slice(0,25):null,sdpMLineIndex:Number.isInteger(m.candidate.sdpMLineIndex)?m.candidate.sdpMLineIndex:null}});
  return;
 }
 if(m.type==='dz544Skin'){
  if(skins.has(m.skin)){p.skin=m.skin;broadcast(room,{type:'dz544Skin',id:p.id,skin:p.skin},p)}return;
 }
 if(m.type==='state'){
  if(!room.running||!number(m.x,-57,57)||!number(m.z,-51,51)||!number(m.a,-7,7))return;
  p.lastState={x:m.x,z:m.z,at:now};if(skins.has(m.skin))p.skin=m.skin;
  if(m.downed&&now>=p.reviveGraceUntil)p.downed=true;
  const packet={type:'state',id:p.id,name:p.name,character:p.skin,skin:p.skin,x:m.x,z:m.z,a:m.a,
   hp:p.downed?0:(number(m.hp,0,250)?m.hp:100),weapon:typeof m.weapon==='string'?m.weapon.slice(0,35):'',moving:!!m.moving&&!p.downed,downed:p.downed,bike:!!m.bike&&!p.downed};
  p.lastBroadcast=packet;broadcast(room,packet,p);
  for(const other of room.players.values()){
   if(other===p||!other.lastState)continue;
   const near=now-other.lastState.at<1200&&Math.hypot(p.lastState.x-other.lastState.x,p.lastState.z-other.lastState.z)<=1.55;
   if(near&&!p.downed&&other.downed){
    if(!p.reviveTracking.has(other.id))p.reviveTracking.set(other.id,now)
   }else p.reviveTracking.delete(other.id);
  }
  if(p.downed&&[...room.players.values()].every(player=>player.downed)){
   room.running=false;broadcast(room,{type:'matchOver',reason:'Todos los supervivientes han caído',wave:room.lastWave,players:userList(room)});
   lobby(room);
  }
  return;
 }
 if(m.type==='snapshot'){
  if(!room.running||p.id!==room.host||!Array.isArray(m.zombies)||m.zombies.length>55||now-(room.snapshotAt||0)<70)return;
  room.snapshotAt=now;room.lastWave=number(m.wave,0,999)?m.wave:room.lastWave;
  const zombies=m.zombies.filter(z=>z&&['normal','runner','coloso','gritona','trepador','toxico','invocador','final','bruto','perro'].includes(z.kind)&&number(z.x,-100,100)&&number(z.z,-100,100)).map(z=>({id:typeof z.id==='string'||Number.isSafeInteger(z.id)?z.id:randomUUID(),kind:z.kind,x:z.x,z:z.z}));
  const snap={type:'snapshot',wave:room.lastWave,spawn:Number.isInteger(m.spawn)?Math.max(0,Math.min(m.spawn,200)):0,zombies,gates:[...room.gates].map(id=>gates[id].label)};
  room.lastSnapshot=snap;broadcast(room,snap,p);return;
 }
 if(m.type==='dz529GateOpen'){
  const gate=gates[m.gateId];
  if(!room.running||p.downed||!gate)return reject(p,'Puerta no disponible en esta partida');
  if(room.gates.has(m.gateId)){
   send(p,{type:'dz529GateOpened',gateId:m.gateId,by:room.gateBy?.get(m.gateId)||'',cost:0,charged:false,balance:p.points});
   return;
  }
  const pos=p.lastState,near=pos&&now-pos.at<3000&&Math.hypot(pos.x-gate.x,pos.z-gate.z)<4.4;
  if(!near||p.points<gate.cost){
   send(p,{type:'dz529GateRejected',gateId:m.gateId,balance:p.points,reason:!near?'ACÉRCATE A LA PUERTA':'PUNTOS INSUFICIENTES'});
   return;
  }
  p.points-=gate.cost;room.gates.add(m.gateId);room.gateBy??=new Map();room.gateBy.set(m.gateId,p.id);
  if(room.lastSnapshot)room.lastSnapshot.gates=[...room.gates].map(id=>gates[id].label);
  broadcast(room,{type:'dz529GateOpened',gateId:m.gateId,by:p.id,cost:gate.cost,charged:true,balance:p.points});
  return;
 }
 if(m.type==='fire'){
  if(!room.running||p.id===room.host||p.downed||!number(m.x,-57,57)||!number(m.z,-51,51)||!number(m.a,-7,7)||now-p.lastAction<35)return;
  p.lastAction=now;
  send(room.players.get(room.host),{type:'remoteFire',id:p.id,x:m.x,z:m.z,a:m.a,weaponId:Number.isInteger(m.weaponId)?Math.max(-500,Math.min(m.weaponId,500)):0,perks:[...p.perks]});return;
 }
 if(m.type==='damage'){
  if(!room.running||p.id!==room.host||typeof m.id!=='string'||!number(m.amount,0,100))return;
  const dest=room.players.get(m.id);if(dest)send(dest,{type:'damage',amount:m.amount});return;
 }
 if(m.type==='award'){
  if(!room.running||p.id!==room.host||typeof m.id!=='string'||!number(m.points,0,6000))return;
  const dest=room.players.get(m.id);if(!dest)return;
  const bonus=Math.floor(m.points);dest.points=Math.min(10000000,dest.points+bonus);
  send(dest,{type:'award',points:bonus,balance:dest.points});return;
 }
 if(m.type==='revive'){
  const dest=typeof m.target==='string'?room.players.get(m.target):null;
  const since=p.reviveTracking.get(m.target);
  if(!room.running||p.downed||!dest||!dest.downed||!p.lastState||!dest.lastState||!Number.isFinite(since)||now-since<3000||now-p.lastState.at>1250||now-dest.lastState.at>1250)return;
  if(Math.hypot(p.lastState.x-dest.lastState.x,p.lastState.z-dest.lastState.z)>1.55)return;
  dest.downed=false;dest.reviveGraceUntil=now+2200;dest.reviveTracking.clear();
  for(const other of room.players.values())other.reviveTracking.delete(dest.id);
  broadcast(room,{type:'revived',id:dest.id,by:p.id,hp:65});return;
 }
 if(m.type==='perkBuy'){
  const cost=perks[m.perk];if(!room.running||p.downed||!cost||p.perks.has(m.perk)||p.points<cost){
   send(p,{type:'perkRejected',perk:m.perk,balance:p.points,reason:!room.running?'PARTIDA NO INICIADA':p.downed?'ESTÁS ABATIDO':p.perks.has(m.perk)?'VENTAJA YA COMPRADA':'PUNTOS INSUFICIENTES'});return;
  }
  p.points-=cost;p.perks.add(m.perk);
  broadcast(room,{type:'perkPurchased',id:p.id,perk:m.perk,balance:p.points});return;
 }
 if(m.type==='armoryBuy'){
  const cost=prices[m.weaponKey];
  if(!room.running||p.downed||!cost||p.points<cost||now-(p.lastPurchase||0)<250){
   send(p,{type:'armoryRejected',weaponKey:m.weaponKey,balance:p.points,reason:'SALDO INSUFICIENTE O COMPRA NO PERMITIDA'});return;
  }
  p.lastPurchase=now;p.points-=cost;send(p,{type:'armoryPurchased',weaponKey:m.weaponKey,balance:p.points});return;
 }
 if(m.type==='dz544HostBalance'){
  if(room.running&&p.id===room.host&&!p.downed&&Number.isSafeInteger(m.balance)&&m.balance>=0&&m.balance<=10000000)p.points=m.balance;
  return;
 }
 if(m.type==='dz544Cash'){
  const dest=typeof m.to==='string'?room.players.get(m.to):null;
  const amount=m.amount,ok=room.running&&!p.downed&&dest&&!dest.downed&&dest!==p&&Number.isSafeInteger(amount)&&amount>=100&&amount<=5000&&p.points>=amount&&dest.points+amount<=10000000&&now-p.lastCash>=700;
  if(!ok){send(p,{type:'dz544CashResult',ok:false,balance:p.points,reason:'SALDO, DESTINATARIO O IMPORTE INVÁLIDO'});return}
  p.lastCash=now;p.points-=amount;dest.points+=amount;
  send(p,{type:'dz544CashResult',ok:true,to:dest.id,amount,balance:p.points});
  send(dest,{type:'dz544CashReceived',from:p.id,fromName:p.name,amount,balance:dest.points});return;
 }
 if(m.type==='dz544Fx'){
  if(!room.running||p.downed||!effects.has(m.kind)||!number(m.x,-57,57)||!number(m.z,-51,51)||!number(m.a,-7,7))return;
  if(now-p.lastFxWindow>=1000){p.lastFxWindow=now;p.fxCount=0}
  if(++p.fxCount>25)return;
  if(p.lastState&&now-p.lastState.at<1200&&Math.hypot(m.x-p.lastState.x,m.z-p.lastState.z)>8)return;
  const effect={type:'dz544Fx',id:p.id,kind:m.kind,x:m.x,z:m.z,a:m.a,weapon:typeof m.weapon==='string'?m.weapon.slice(0,40):'',seq:Number.isSafeInteger(m.seq)?Math.max(0,Math.min(m.seq,2147483647)):0};
  broadcast(room,effect,p);
  if(m.kind==='turret'){
   room.turrets.push({message:effect,at:now});room.turrets=room.turrets.filter(t=>now-t.at<90000).slice(-12);
  }
  return;
 }
 if(m.type==='end'){
  if(p.id!==room.host||!room.running)return;
  room.running=false;broadcast(room,{type:'roomStopped',reason:'El anfitrión ha terminado la partida.'});lobby(room);
 }
}
module.exports={attach,listRooms,rooms};
