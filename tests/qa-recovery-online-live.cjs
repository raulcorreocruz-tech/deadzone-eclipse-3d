'use strict';
// Live, end-to-end multiplayer regression against the published Render WebSocket.
// Only creates an ephemeral QA room: no accounts or persistent data are modified.
const assert=require('node:assert/strict');
const {WebSocket}=require('ws');

const BASE=process.env.DZ_URL||'https://deadzone-rubo-eclipse-3d.onrender.com/';
const origin=new URL(BASE);
const wsUrl=(origin.protocol==='https:'?'wss:':'ws:')+'//'+origin.host+'/ws';
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function health(){
 let last;
 for(let attempt=0;attempt<12;attempt++){
  try{
   const response=await fetch(new URL('/health',BASE),{signal:AbortSignal.timeout(15000),cache:'no-store'});
   if(response.ok){
    const data=await response.json();
    if(data.online===true&&data.mode==='standalone-multiplayer')return data;
    last=Error('Unexpected recovery mode: '+JSON.stringify(data));
   }else last=Error('Health HTTP '+response.status);
  }catch(e){last=e}
  await wait(8000);
 }
 throw Error('Published coop server not ready: '+String(last));
}
function client(){
 const socket=new WebSocket(wsUrl,{handshakeTimeout:85000,perMessageDeflate:false});
 const messages=[],pending=new Set();
 socket.on('message',raw=>{
  let msg;try{msg=JSON.parse(String(raw))}catch{return}
  messages.push(msg);
  for(const entry of pending){
   if(msg.type===entry.type&&entry.check(msg)){
    clearTimeout(entry.timer);pending.delete(entry);entry.resolve(msg);
   }
  }
 });
 socket.on('close',()=>{for(const entry of pending){clearTimeout(entry.timer);entry.reject(Error('Socket closed waiting '+entry.type))}pending.clear()});
 const ready=new Promise((resolve,reject)=>{socket.once('open',resolve);socket.once('error',reject)});
 function until(type,check=()=>true,timeout=20000){
  const found=messages.find(m=>m.type===type&&check(m));
  if(found)return Promise.resolve(found);
  return new Promise((resolve,reject)=>{
   const entry={type,check,resolve,reject,timer:null};
   entry.timer=setTimeout(()=>{pending.delete(entry);reject(Error('Timeout '+type+'; messages '+messages.map(m=>m.type).join(',')))},timeout);
   pending.add(entry);
  });
 }
 return {socket,ready,until,send:m=>socket.send(JSON.stringify(m))};
}
(async()=>{
 const status=await health();
 const host=client(),guest=client(),late=client(),invalid=client();
 try{
  await Promise.all([host.ready,guest.ready,late.ready,invalid.ready]);
  host.send({type:'create',name:'QA-HOST',skin:'rubo_personal'});
  const room=await host.until('welcome');
  assert.match(room.code,/^[A-Z2-9]{6}$/);
  await host.until('lobby',m=>m.players.length===1);
  guest.send({type:'join',code:room.code,name:'QA-GUEST',skin:'hermano_personal'});
  const join=await guest.until('welcome');
  assert.equal(join.code,room.code);
  await host.until('lobby',m=>m.players.length===2);
  const index=await fetch(new URL('/api/live-rooms',BASE),{signal:AbortSignal.timeout(25000)}).then(r=>r.json());
  assert(index.rooms.some(r=>r.code===room.code&&r.players===2&&r.joining),'Room not publicly discoverable');
  host.send({type:'start'});
  await Promise.all([host.until('started'),guest.until('started')]);
  host.send({type:'state',x:-22,z:-31,a:0.4,hp:100,weapon:'M1911',skin:'rubo_personal',moving:true});
  await guest.until('state',m=>m.id===room.id&&m.skin==='rubo_personal');
  host.send({type:'snapshot',wave:7,spawn:3,zombies:[{id:'z-qa',kind:'normal',x:-20,z:-29}],gates:[]});
  await guest.until('snapshot',m=>m.wave===7&&m.zombies.some(z=>z.id==='z-qa'));
  guest.send({type:'fire',x:-22,z:-31,a:0.4,weaponId:0});
  await host.until('remoteFire',m=>m.id===join.id);
  guest.send({type:'dz544Fx',kind:'shot',x:-22,z:-31,a:0.4,weapon:'M1911',seq:1});
  await host.until('dz544Fx',m=>m.id===join.id&&m.kind==='shot');
  guest.send({type:'dz544Fx',kind:'special',x:-22,z:-31,a:0.4,weapon:'Portal de Rick y Morty',seq:2});
  await host.until('dz544Fx',m=>m.id===join.id&&m.kind==='special');
  // Real production check: one gate payment, visible to all peers, no repeat charge.
  host.send({type:'dz544HostBalance',balance:4500});
  host.send({type:'state',x:-5,z:-11,a:0,hp:100,weapon:'M1911',skin:'rubo_personal',moving:false,bike:true});
  await guest.until('state',m=>m.id===room.id&&m.bike===true);
  host.send({type:'dz529GateOpen',gateId:'fieldStairs'});
  const firstGate=await guest.until('dz529GateOpened',m=>m.gateId==='fieldStairs'&&m.charged===true);
  assert.equal(firstGate.by,room.id);
  const ownGate=await host.until('dz529GateOpened',m=>m.gateId==='fieldStairs'&&m.charged===true);
  assert.equal(ownGate.balance,3250);
  guest.send({type:'dz529GateOpen',gateId:'fieldStairs'});
  const noDouble=await guest.until('dz529GateOpened',m=>m.gateId==='fieldStairs'&&m.charged===false);
  assert.equal(noDouble.balance,750);
  host.send({type:'award',id:join.id,points:3000});
  await guest.until('award',m=>m.points===3000);
  guest.send({type:'state',x:8,z:-28,a:0,hp:100,weapon:'M1911',skin:'hermano_personal'});
  guest.send({type:'dz529GateOpen',gateId:'fieldYard'});
  const guestGate=await host.until('dz529GateOpened',m=>m.gateId==='fieldYard'&&m.charged===true);
  assert.equal(guestGate.by,join.id);
  late.send({type:'join',code:room.code,name:'QA-LATE',skin:'panda'});
  await late.until('welcome');
  await late.until('started',m=>m.late===true&&m.wave===7);
  const lateSnapshot=await late.until('snapshot',m=>m.wave===7&&m.zombies.length===1);
  assert.equal(lateSnapshot.gates.length,2,'Doors must be shared with late joiners');
  await late.until('dz529GateState',m=>m.gates.length===2);
  invalid.send({type:'join',code:'QQQQQQ',name:'QA-INVALID'});
  await invalid.until('error',m=>/inexistente/i.test(m.message));
  host.send({type:'dz544HostBalance',balance:1500});
  guest.send({type:'dz544Cash',to:room.id,amount:200});
  await guest.until('dz544CashResult',m=>m.ok===true);
  host.send({type:'end'});
  await guest.until('roomStopped');
  console.log('RECOVERY LIVE ONLINE PASSED '+JSON.stringify({version:status.version,websocket:wsUrl,roomCreation:true,guestJoin:true,start:true,movementSync:true,zombieSync:true,fire:true,effects:true,specialFx:true,sharedGates:true,guestGate:true,noDoubleCharge:true,motorSync:true,lateJoin:true,directory:true,pointsTransfer:true,end:true}));
 }finally{
  for(const c of [host,guest,late,invalid]){
   try{c.socket.terminate()}catch{}
  }
 }
})().catch(err=>{console.error('RECOVERY LIVE ONLINE FAILED',err.stack||String(err));process.exitCode=1});
