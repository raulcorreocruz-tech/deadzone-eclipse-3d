'use strict';
const assert=require('node:assert/strict');
const http=require('node:http');
const {WebSocket,WebSocketServer}=require('ws');
const coop=require('../local-coop.cjs');
const server=http.createServer((req,res)=>{res.writeHead(200,{'content-type':'application/json'});res.end(JSON.stringify(coop.listRooms()))});
const wss=new WebSocketServer({server,path:'/ws'});
wss.on('connection',ws=>coop.attach(ws));
function client(url){
 const ws=new WebSocket(url),messages=[],waiters=[];
 ws.on('message',raw=>{const m=JSON.parse(String(raw));messages.push(m);for(const w of [...waiters])w(m)});
 const ready=new Promise((resolve,reject)=>{ws.once('open',resolve);ws.once('error',reject)});
 function until(type,accept=()=>true,timeout=5000){
  return new Promise((resolve,reject)=>{
   const known=messages.find(m=>m.type===type&&accept(m));if(known)return resolve(known);
   let timer;
   const fn=m=>{if(m.type!==type||!accept(m))return;clearTimeout(timer);waiters.splice(waiters.indexOf(fn),1);resolve(m)};
   waiters.push(fn);
   timer=setTimeout(()=>{waiters.splice(waiters.indexOf(fn),1);reject(Error('Timeout '+type+' messages '+messages.map(m=>m.type)))},timeout);
  });
 }
 return {ws,send:m=>ws.send(JSON.stringify(m)),ready,until,messages};
}
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url='ws://127.0.0.1:'+server.address().port+'/ws';const host=client(url),guest=client(url),late=client(url),bad=client(url);
 try{
  await Promise.all([host.ready,guest.ready,late.ready,bad.ready]);
  host.send({type:'create',name:'HOST',skin:'rubo_personal'});
  const welcome=await host.until('welcome');assert.match(welcome.code,/^[A-Z2-9]{6}$/);
  await host.until('lobby',m=>m.players.length===1);
  guest.send({type:'join',code:welcome.code,name:'HERMANO',skin:'hermano_personal'});
  const wGuest=await guest.until('welcome');assert.equal(wGuest.code,welcome.code);
  await host.until('lobby',m=>m.players.length===2);
  assert.equal(guest.messages.find(m=>m.type==='lobby'&&m.players.length===2).players[1].skin,'hermano_personal');
  const rooms=await fetch('http://127.0.0.1:'+server.address().port+'/api/live-rooms').then(r=>r.json());
  assert(rooms.rooms.some(r=>r.code===welcome.code&&r.joining&&r.players===2));
  host.send({type:'start'});
  await Promise.all([host.until('started'),guest.until('started')]);
  host.send({type:'snapshot',wave:8,spawn:3,zombies:[{id:'z1',kind:'normal',x:-23,z:-28}],gates:['ABRIR ESCALERAS']});
  await guest.until('snapshot',m=>m.wave===8);
  host.send({type:'state',x:-23,z:-32,a:1.1,hp:100,weapon:'M1911',skin:'rubo_personal',moving:true});
  await guest.until('state',m=>m.id===welcome.id);
  guest.send({type:'fire',x:-23,z:-32,a:0.2,weaponId:0});
  await host.until('remoteFire',m=>m.id===wGuest.id);
  guest.send({type:'dz544Fx',kind:'shot',x:-23,z:-32,a:0.2,seq:2});
  await host.until('dz544Fx',m=>m.kind==='shot');
  // A single payer unlocks the gate for every peer; duplicate requests never charge.
  host.send({type:'dz544HostBalance',balance:3500});
  host.send({type:'state',x:-5,z:-11,a:0,hp:100,weapon:'M1911',skin:'rubo_personal',moving:false,bike:true});
  await guest.until('state',m=>m.id===welcome.id&&m.bike===true);
  host.send({type:'dz529GateOpen',gateId:'fieldStairs'});
  const open1=await guest.until('dz529GateOpened',m=>m.gateId==='fieldStairs'&&m.charged===true);
  assert.equal(open1.cost,1250);
  assert.equal(open1.by,welcome.id);
  const payer1=await host.until('dz529GateOpened',m=>m.gateId==='fieldStairs'&&m.charged===true);
  assert.equal(payer1.balance,2250);
  guest.send({type:'dz529GateOpen',gateId:'fieldStairs'});
  const noDouble=await guest.until('dz529GateOpened',m=>m.gateId==='fieldStairs'&&m.charged===false);
  assert.equal(noDouble.balance,750);
  host.send({type:'award',id:wGuest.id,points:3000});
  await guest.until('award',m=>m.points===3000);
  guest.send({type:'state',x:8,z:-28,a:0,hp:100,weapon:'M1911',skin:'hermano_personal'});
  guest.send({type:'dz529GateOpen',gateId:'fieldYard'});
  const open2=await host.until('dz529GateOpened',m=>m.gateId==='fieldYard'&&m.charged===true);
  assert.equal(open2.by,wGuest.id);
  assert.equal(open2.cost,1800);
  assert.equal(coop.rooms.get(welcome.code).gates.size,2);
  guest.send({type:'lobbyChat',text:'Hola'});assert.equal(guest.messages.filter(m=>m.type==='lobbyChat').length,0);
  late.send({type:'join',code:welcome.code,name:'LATE',skin:'panda'});
  await late.until('welcome');
  await late.until('started',m=>m.late===true&&m.wave===8);
  const lateSnap=await late.until('snapshot',m=>m.wave===8&&m.zombies.length===1);
  assert.equal(lateSnap.gates.length,2,'Late join must receive all open gates');
  const lateGates=await late.until('dz529GateState',m=>m.gates.length===2);
  assert(lateGates.gates.includes('fieldYard'));
  host.send({type:'dz544HostBalance',balance:1800});
  guest.send({type:'dz544Cash',to:welcome.id,amount:200});await guest.until('dz544CashResult',m=>m.ok===true);
  bad.send({type:'join',code:'QQQQQQ',name:'BAD'});await bad.until('error',m=>/inexistente/i.test(m.message));
  console.log('ONLINE MULTIPLAYER PASSED',JSON.stringify({room:welcome.code,skins:true,start:true,snapshot:true,lateJoin:true,fire:true,FX:true,cash:true,sharedGates:true,noDoubleCharge:true,motorState:true,lateGateState:true,roomsDirectory:true,invalidJoin:true}));
 }finally{
  for(const x of [host,guest,late,bad])try{x.ws.close()}catch{}
  for(const x of [host,guest,late,bad])try{x.ws.terminate()}catch{}
  await new Promise(resolve=>wss.close(resolve));
  await new Promise(resolve=>server.close(resolve));
 }
})().catch(err=>{console.error(err.stack||err);process.exitCode=1});
