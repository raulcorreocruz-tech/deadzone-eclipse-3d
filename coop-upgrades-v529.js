
// DEAD_ZONE_COOP_UPGRADE_529 — shared doors, visible shooting, five-slot inventory,
// true rideable 3D motorcycle and strictly pixel-only survivor skins.
const DZCOOP29={version:'5.25.29',fx:[],fxMade:0,fxReceived:0,skinHidden:0,
 motorLocal:null,motorRemote:new WeakMap(),motorActors:new Set(),motorBuilt:0,
 gatePending:null,gateOpened:0,quickbar:null,editOrder:false,slotChanged:0,errors:0,quality:'auto'};
function dz529Pixel(root){
 return root?.children.some(s=>s.isSprite&&s.visible&&s.material?.map&&
  (s.userData?.dz545Sprite||s.userData?.dz546||s.userData?.dz512Frame!==undefined||
   s.userData?.dz529Frame!==undefined||s.userData?.dz530Frame!==undefined))||false;
}
// Existing mask did not classify the family photo sprites as pixel skins in
// the weapon-grip system. This made extra soldier arms/mesh remain visible.
const dz529PriorPixel=dz531PixelSprite;
dz531PixelSprite=function(root){
 return dz529PriorPixel(root)||root?.children.find(s=>s.isSprite&&s.visible&&s.material?.map&&
   (s.userData?.dz545Sprite||s.userData?.dz546))||null;
};
function dz529MaskActor(root,pixel){
 if(!root)return;
 const body=root.userData?.body,rig=DZ535.actors.get(root);
 if(pixel){
  if(body)body.visible=false;
  if(rig)rig.arms.visible=false;
  if(root===hero){
   if(DZ43.gear)DZ43.gear.visible=false;
   if(DZ52.skinGear)DZ52.skinGear.visible=false;
   if(DZ46.actor)DZ46.actor.visible=false;
  }else if(root.userData.dz55Gear)root.userData.dz55Gear.visible=false;
  // Hide even meshes previously tagged "preserve" if they belong to the
  // historic soldier, not the held weapon. Do not mask the gun or its FX.
  const allowed=rig?.mount,arms=rig?.arms;
  root.traverse(obj=>{
   if(!obj.isMesh&&!obj.isSkinnedMesh)return;
   let held=false,inGrip=false;
   for(let p=obj.parent;p&&p!==root;p=p.parent){if(p===allowed)held=true;if(p===arms)inGrip=true}
   if(inGrip)return; // grip's parent visibility restores correctly for 3D avatars
   if(!held){
    if(obj.userData.dz531Preserve===true)DZCOOP29.skinHidden++;
    obj.visible=held;
   }
  });
 }else{
  if(root===hero){
   if(DZ43.gear)DZ43.gear.visible=true;
   if(DZ52.skinGear)DZ52.skinGear.visible=true;
   if(DZ46.actor)DZ46.actor.visible=true;
   else if(body)body.visible=true;
  }else{
   if(root.userData.dz55Gear)root.userData.dz55Gear.visible=true;
   if(body)body.visible=true;
  }
  // Core restore is managed by dz531MaskLegacy. Grip components re-enable
  // themselves in dz535Frame each frame for actual humanoid/3D skins.
 }
}
const dz529PriorMask=dz531EnsurePixelOnly;
dz531EnsurePixelOnly=function(){
 const out=dz529PriorMask();
 dz529MaskActor(hero,dz529Pixel(hero));
 for(const ally of allies.values())dz529MaskActor(ally,dz529Pixel(ally));
 window.__DZ529_SKINS={localPixel:dz529Pixel(hero),localBodyVisible:!!hero.userData?.body?.visible,
  localSoldierVisible:!!DZ46.actor?.visible,remotePixel:[...allies.values()].filter(dz529Pixel).length,
  preservedArmorHidden:DZCOOP29.skinHidden};
 return out;
};
// Long-lived actual moving projectiles, not a 0.12-second instantaneous line.
const dz529ShotGeo=new THREE.CylinderGeometry(.07,.08,1.2,7);
const dz529BallGeo=new THREE.IcosahedronGeometry(.2,0);
const dz529ShotAxis=new THREE.Vector3(0,1,0);
function dz529FxMake(x,z,a,weapon,burst=false){
 if(!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(a)||DZCOOP29.fx.length>(MOBILE_MODE?35:85))return;
 const category=String(weapon||'').toLowerCase();
 const energy=/pollo|omni|rayo|portal|electric|hielo|tormenta|hurac[aá]n|fumaweed|fuego|especial|cross|crucifijo|ghoul|pokeball|chaparr[oó]n/.test(category)||burst;
 const color=dz544AllowedColor(weapon);
 const mesh=new THREE.Mesh(energy?dz529BallGeo:dz529ShotGeo,
  new THREE.MeshBasicMaterial({color:energy?(category.includes('portal')?0x64ffd8:0x9fe5ff):color,
   transparent:true,opacity:.97,depthWrite:false,blending:THREE.AdditiveBlending}));
 const dx=Math.sin(a),dz=Math.cos(a);
 mesh.position.set(x+dx*.92,energy?1.66:1.48,z+dz*.92);
 if(!energy)mesh.quaternion.setFromUnitVectors(dz529ShotAxis,new THREE.Vector3(dx,0,dz));
 else mesh.scale.setScalar(burst?2.45:1.9);
 mesh.renderOrder=10;mesh.frustumCulled=false;scene.add(mesh);
 DZCOOP29.fx.push({mesh,dx,dz,age:0,life:energy?.64:.52,energy,burst});
 DZCOOP29.fxMade++;
}
const dz529PriorVisualShot=dz544VisualShot;
dz544VisualShot=function(x,z,a,weapon,remote){
 dz529PriorVisualShot(x,z,a,weapon,remote);
};
function dz529SpecialBurst(x,z,a,weapon){
 dz529FxMake(x,z,a,weapon,true);
 const color=/portal|omni/i.test(weapon)?0x63ffe3:/pollo|fumaweed|ghoul/i.test(weapon)?0xa7ff6b:0x7bcfff;
 const material=new THREE.MeshBasicMaterial({color,transparent:true,opacity:.8,depthWrite:false,side:THREE.DoubleSide});
 const ring=new THREE.Mesh(new THREE.TorusGeometry(.7,.12,7,MOBILE_MODE?10:17),material);
 ring.position.set(x+Math.sin(a)*1.2,1.6,z+Math.cos(a)*1.2);
 ring.rotation.y=a;ring.renderOrder=11;scene.add(ring);
 DZCOOP29.fx.push({mesh:ring,dx:Math.sin(a)*.25,dz:Math.cos(a)*.25,age:0,life:.45,ring:true});
}
function dz529TickFx(dt){
 for(let i=DZCOOP29.fx.length-1;i>=0;i--){
  const f=DZCOOP29.fx[i];f.age+=dt;
  const speed=f.burst?24:f.energy?31:43;
  f.mesh.position.x+=f.dx*speed*dt;
  f.mesh.position.z+=f.dz*speed*dt;
  if(f.energy)f.mesh.rotation.y+=dt*8;
  if(f.ring)f.mesh.scale.multiplyScalar(1+dt*1.7);
  f.mesh.material.opacity=Math.max(0,.95*(1-f.age/f.life));
  if(f.age>=f.life){
   scene.remove(f.mesh);
   if(f.ring)f.mesh.geometry.dispose();
   f.mesh.material.dispose();
   DZCOOP29.fx.splice(i,1);
  }
 }
}
// All actual successful shots (including armory specials) create network FX.
// The v546 core weapon simulation still controls ammo, cooldown and damage.
const dz529PriorShoot=shoot;
shoot=function(...args){
 const previous=DZ546.verifiedShots;
 const result=dz529PriorShoot(...args);
 if(DZ546.verifiedShots>previous){
  const w=weapon();
  try{dz529FxMake(player.x,player.z,player.angle,w?.name||'Pistola',false)}
  catch(err){if(++DZCOOP29.errors<5)console.warn('Visible local projectile fallback',err)}
  if(coop.active){
  if(w?.category==='Armas especiales'||/pollo|omni|tormenta|crucifijo|portal|ghoul|fumaweed|lanzachanclas|pokeball/i.test(w?.name||'')){
   dz544SendFx('special',player.x,player.z,player.angle,w.name);
   dz529SpecialBurst(player.x,player.z,player.angle,w.name);
  }
  }
 }
 return result;
};
function dz529OpenDoor(gateId){
 const q=interactions.find(i=>i.id==='gate'&&i.doorId===gateId);
 if(!q||q.opened)return false;
 q.opened=true;q.group.visible=false;
 if(typeof DZ41!=='undefined'&&DZ41.nav)DZ41.nav.ready=false;
 DZCOOP29.gateOpened++;
 return true;
}
function dz529TryDoor(q){
 if(!q||q.opened)return;
 if(DZCOOP29.gatePending){
  if(DZCOOP29.gatePending===q.doorId)notify('ABRIENDO PUERTA · ESPERANDO SERVIDOR',1);
  return;
 }
 if(player.points<q.cost){notify('NECESITAS '+q.cost+' PUNTOS',1.8);return}
 if(!coop.ws||coop.ws.readyState!==WebSocket.OPEN){notify('COOPERATIVO SIN CONEXIÓN',2);return}
 // Host economy is locally authoritative until the purchase is validated
 // centrally. Same socket preserves the order of balance/state/open.
 if(!coop.guest)netSend({type:'dz544HostBalance',balance:Math.max(0,Math.floor(player.points))});
 netSend({type:'state',x:player.x,z:player.z,a:player.angle,hp:player.hp,weapon:weapon()?.name||'',
  skin:DZ43.skin,moving:false,downed:!!DZ55.downed,bike:player.moto>0});
 netSend({type:'dz529GateOpen',gateId:q.doorId});
 DZCOOP29.gatePending=q.doorId;notify('SOLICITANDO APERTURA COMPARTIDA...',1.4);
}
const dz529PriorInteract=interact;
interact=function(...args){
 if(coop.active&&playing&&!paused){
  const candidate=interactions.filter(q=>q.id==='gate'&&!q.opened&&D(player,q)<3.3)
   .sort((a,b)=>D(player,a)-D(player,b))[0];
  const nearest=interactions.filter(q=>!q.opened&&D(player,q)<3.3)
   .sort((a,b)=>D(player,a)-D(player,b))[0];
  if(candidate&&nearest===candidate){dz529TryDoor(candidate);return}
 }
 return dz529PriorInteract(...args);
};
const dz529PriorSend=netSend;
netSend=function(m){
 if(m?.type==='state')m.bike=player.moto>0;
 return dz529PriorSend(m);
};
// Motorcycle model: a physical-looking, low-poly street bike mounted to player
// coordinates. Drawn for every client, including guests and late joiners.
const dz529MotoGeo={
 wheel:new THREE.TorusGeometry(.46,.13,7,MOBILE_MODE?11:16),
 rim:new THREE.TorusGeometry(.29,.046,5,12),
 engine:new THREE.BoxGeometry(.83,.57,.67),
 bolt:new THREE.CylinderGeometry(.055,.055,.17,7),
 pipe:new THREE.CylinderGeometry(.072,.072,1,7),
 box:new THREE.BoxGeometry(1,1,1),
 tank:new THREE.SphereGeometry(1,MOBILE_MODE?10:14,8),
 light:new THREE.SphereGeometry(.19,10,8)
};
const dz529MotoMat={
 tires:new THREE.MeshStandardMaterial({color:0x101419,roughness:.97}),
 rims:new THREE.MeshStandardMaterial({color:0x899aa5,metalness:.78,roughness:.27}),
 frame:new THREE.MeshStandardMaterial({color:0x2a343b,metalness:.57,roughness:.43}),
 body:new THREE.MeshStandardMaterial({color:0xc03727,metalness:.26,roughness:.47}),
 seat:new THREE.MeshStandardMaterial({color:0x171b1c,roughness:.96}),
 steel:new THREE.MeshStandardMaterial({color:0xb5b7ad,metalness:.72,roughness:.32}),
 lamp:new THREE.MeshBasicMaterial({color:0xffe6a1}),
 rear:new THREE.MeshBasicMaterial({color:0xec2926})
};
function dz529Part(root,g,m,x,y,z,sx=1,sy=1,sz=1){
 const p=new THREE.Mesh(g,m);p.position.set(x,y,z);p.scale.set(sx,sy,sz);p.castShadow=!MOBILE_MODE;
 root.add(p);return p;
}
function dz529Motorcycle(){
 const root=new THREE.Group(),rolls=[];
 root.name='deadzone-rideable-motorcycle';
 const box=(mat,x,y,z,w,h,d)=>dz529Part(root,dz529MotoGeo.box,mat,x,y,z,w,h,d);
 const tube=(mat,x,y,z,length,rx,rz)=>{const a=dz529Part(root,dz529MotoGeo.pipe,mat,x,y,z,.95,length,.95);a.rotation.x=rx||0;a.rotation.z=rz||0;return a};
 for(const z of [-1.12,1.12]){
  const wheel=new THREE.Group();wheel.position.set(0,.50,z);
  const tire=dz529Part(wheel,dz529MotoGeo.wheel,dz529MotoMat.tires,0,0,0);
  const rim=dz529Part(wheel,dz529MotoGeo.rim,dz529MotoMat.rims,0,0,0);
  const hub=dz529Part(wheel,dz529MotoGeo.bolt,dz529MotoMat.steel,0,0,0);
  tire.rotation.y=Math.PI/2;rim.rotation.y=Math.PI/2;hub.rotation.z=Math.PI/2;
  for(let k=0;k<6;k++){const a=k*Math.PI/3;
   const spoke=dz529Part(wheel,dz529MotoGeo.pipe,dz529MotoMat.rims,0,0,0,.4,.38,.4);
   spoke.position.set(0,Math.sin(a)*.16,Math.cos(a)*.16);
  }
  root.add(wheel);rolls.push(wheel);
 }
 // Main chassis and the characteristic triangular motorcycle frame.
 box(dz529MotoMat.frame,0,.95,-.10,.28,.16,2.1);
 tube(dz529MotoMat.steel,0,1.20,.94,1.25,.25,0);
 tube(dz529MotoMat.frame,0,1.15,-.65,1.50,-.45,0);
 box(dz529MotoMat.frame,0,1.03,-.08,.72,.48,.7);
 dz529Part(root,dz529MotoGeo.engine,dz529MotoMat.steel,0,.84,-.25);
 for(const x of [-.38,.38])tube(dz529MotoMat.rims,x,1.18,.27,1.05,.5,0);
 // Petrol tank, handlebar, saddle, lights and side exhaust.
 dz529Part(root,dz529MotoGeo.tank,dz529MotoMat.body,0,1.47,.24,.55,.31,.76);
 box(dz529MotoMat.seat,0,1.49,-.69,.75,.19,.95);
 box(dz529MotoMat.frame,0,1.24,-1.03,.33,.32,.5);
 tube(dz529MotoMat.steel,0,1.86,.94,.13,0,0);
 box(dz529MotoMat.steel,0,1.89,1.0,1.08,.105,.15);
 for(const x of [-.56,.56]){box(dz529MotoMat.seat,x,1.88,1.01,.22,.11,.14);
  box(dz529MotoMat.steel,x,1.96,1.02,.08,.28,.075)}
 dz529Part(root,dz529MotoGeo.light,dz529MotoMat.lamp,0,1.65,1.15);
 box(dz529MotoMat.rear,0,1.36,-1.29,.34,.15,.06);
 tube(dz529MotoMat.steel,.50,.93,-.62,1.42,Math.PI/2,0);
 box(dz529MotoMat.frame,.46,.74,-.05,.14,.12,.49);
 root.userData.wheels=rolls;
 DZCOOP29.motorBuilt++;
 return root;
}
function dz529MotorRender(actor,on,remote,dt){
 let group=remote?DZCOOP29.motorRemote.get(actor):DZCOOP29.motorLocal;
 if(on&&!group){
  group=dz529Motorcycle();scene.add(group);
  if(remote){DZCOOP29.motorRemote.set(actor,group);DZCOOP29.motorActors.add(actor)}
  else DZCOOP29.motorLocal=group;
 }
 if(!group)return;
 group.visible=on&&playing;
 if(!group.visible)return;
 group.position.set(actor.position.x,0,actor.position.z);
 group.rotation.y=actor.rotation.y;
 const drive=Math.max(.15,remote?1:Math.hypot(physics.vx,physics.vz)/6);
 for(const wheel of group.userData.wheels)wheel.rotation.x+=dt*9*drive;
 // Rider remains their selected skin (pixel art or a model), never a clone soldier.
 if(remote)actor.position.y=.43;
 else if(player.car<=0&&player.tower<=0&&player.heli<=0)hero.position.y=.43;
}
function dz529MotorTick(dt){
 const on=!!(playing&&player.moto>0);
 dz529MotorRender(hero,on,false,dt);
 if(!on&&player.car<=0&&player.tower<=0&&player.heli<=0&&hero.position.y===.43)hero.position.y=0;
 for(const actor of allies.values())dz529MotorRender(actor,!!actor.userData.dz529Bike,true,dt);
 for(const actor of DZCOOP29.motorActors)if(![...allies.values()].includes(actor)){
  const group=DZCOOP29.motorRemote.get(actor);if(group)scene.remove(group);
  DZCOOP29.motorRemote.delete(actor);DZCOOP29.motorActors.delete(actor);
 }
}
// Five persistent inventory positions. Mouse drag-and-drop reorders slots;
// touch users can tap EDITAR ORDEN and use the small adjacent arrows.
function dz529Equip(index){
 if(index<0||index>=player.slots.length||!Number.isInteger(player.slots[index]))return;
 player.active=index;player.reload=0;
 refreshWeaponModel(true);dzGun();updateHud();
 dz529DrawBars();
}
function dz529Move(from,to){
 if(!Number.isInteger(from)||!Number.isInteger(to)||from===to||from<0||to<0||
  from>=player.slots.length||to>=player.slots.length)return;
 const selected=player.slots[player.active];
 const moved=player.slots.splice(from,1)[0];player.slots.splice(to,0,moved);
 player.active=Math.max(0,player.slots.indexOf(selected));
 DZCOOP29.slotChanged++;dz529DrawBars(true);dzGun();
}
const dz529PriorChangeWeapon=changeWeapon;
changeWeapon=function(id){
 if(!Number.isInteger(id)||!weapons[id])return;
 const current=player.slots.indexOf(id);
 if(current>=0){dz529Equip(current);DZ544.replacement=null;return}
 const selected=Number.isInteger(DZ544.replacement)?Math.min(Math.max(0,DZ544.replacement),Math.min(4,player.slots.length)):-1;
 const target=selected>=0?selected:player.slots.length<5?player.slots.length:player.active;
 if(target>=0&&target<5){
  if(target<player.slots.length)player.slots[target]=id;
  else player.slots.push(id);
  player.active=target;player.ammo[id]??={mag:weapons[id].mag||12,reserve:weapons[id].reserve||0};
  player.reload=0;player.cool=0;
  refreshWeaponModel(true);dzGun();
 }
 DZ544.replacement=null;DZCOOP29.slotChanged++;updateHud();dz529DrawBars(true);
};
function dz529MakeSlot(i,kind){
 const wid=player.slots[i],has=Number.isInteger(wid),name=has?(weapons[wid]?.name||'ARMA'):'VACÍO';
 const area=document.createElement('span');area.className='dz529-slot';
 const btn=document.createElement('button');btn.type='button';
 btn.className='dz529-slot-btn'+(player.active===i&&has?' dz529-active':'');
 const selected=DZ544.replacement===i;
 btn.textContent=(i+1)+' · '+name+(selected?' ✚':'');
 btn.title=has?'Equipar arma '+(i+1)+' · arrastra para reordenar':'Hueco libre para el próximo arma';
 btn.setAttribute('aria-label','Ranura '+(i+1)+' '+name);
 btn.onclick=()=>{
  if(kind==='shop')DZ544.replacement=i;
  if(has)dz529Equip(i);
  dz529DrawBars(true);
 };
 if(has){
  btn.draggable=true;btn.addEventListener('dragstart',e=>e.dataTransfer?.setData('text/plain',String(i)));
  btn.addEventListener('dragover',e=>e.preventDefault());
  btn.addEventListener('drop',e=>{e.preventDefault();const n=Number(e.dataTransfer?.getData('text/plain'));dz529Move(n,i)});
 }
 area.append(btn);
 if(has&&DZCOOP29.editOrder){
  const left=document.createElement('button');left.textContent='◀';left.className='dz529-shift';left.title='Mover a la izquierda';
  left.onclick=()=>dz529Move(i,i-1);
  const right=document.createElement('button');right.textContent='▶';right.className='dz529-shift';right.title='Mover a la derecha';
  right.onclick=()=>dz529Move(i,i+1);area.append(left,right);
 }
 return area;
}
function dz529DrawBars(force=false){
 if(!DZCOOP29.quickbar){
  const bar=document.createElement('div');bar.id='dz529-hotbar';
  const edit=document.createElement('button');edit.type='button';edit.id='dz529-edit-order';edit.textContent='⇄';
  edit.title='Editar orden de las armas';edit.onclick=()=>{
   DZCOOP29.editOrder=!DZCOOP29.editOrder;dz529DrawBars(true);
  };
  const slots=document.createElement('div');slots.id='dz529-hotbar-slots';bar.append(slots,edit);
  document.body.append(bar);DZCOOP29.quickbar=bar;
 }
 DZCOOP29.quickbar.style.display=playing?'flex':'none';
 const signature=JSON.stringify([player.slots,player.active,DZ544.replacement,DZCOOP29.editOrder,playing]);
 if(!force&&DZCOOP29.quickbar.dataset.signature===signature)return;
 DZCOOP29.quickbar.dataset.signature=signature;
 const container=$('dz529-hotbar-slots');container.replaceChildren();
 for(let i=0;i<5;i++)container.append(dz529MakeSlot(i,'game'));
 const edit=$('dz529-edit-order');
 edit.textContent=DZCOOP29.editOrder?'✓':'⇄';
 edit.title=DZCOOP29.editOrder?'Terminar edición':'Editar orden de ranuras · mantener arma para arrastrar en PC';
 if(!DZ544.slotHUD){
  const header=$('shopModal')?.querySelector('.panelTop')||$('shopModal')?.querySelector('.panel');
  if(header){DZ544.slotHUD=document.createElement('div');DZ544.slotHUD.id='dz544-slots';
   DZ544.slotHUD.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin:9px 0';header.append(DZ544.slotHUD)}
 }
 if(DZ544.slotHUD){
  DZ544.slotHUD.replaceChildren();
  const lbl=document.createElement('strong');lbl.textContent='EQUIPAR EN RANURA / REORDENAR';lbl.style.cssText='width:100%;font-size:12px';
  DZ544.slotHUD.append(lbl);
  for(let i=0;i<5;i++)DZ544.slotHUD.append(dz529MakeSlot(i,'shop'));
 }
}
dz544DrawSlots=function(){dz529DrawBars()};
document.addEventListener('wheel',e=>{
 if(!playing||paused||!e.target?.closest?.('#dz529-hotbar'))return;
 e.preventDefault();if(player.slots.length>1)dz529Equip((player.active+(e.deltaY>0?1:-1)+player.slots.length)%player.slots.length);
},{passive:false});
window.addEventListener('keydown',e=>{
 if(!playing||paused||e.repeat||e.altKey||e.ctrlKey||e.metaKey||!/^Digit[1-5]$/.test(e.code))return;
 if(['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName||''))return;
 e.preventDefault();e.stopImmediatePropagation();
 dz529Equip(Number(e.code.slice(-1))-1);
},true);
function dz529InstallStyle(){
 if(document.getElementById('dz529-style'))return;
 const st=document.createElement('style');st.id='dz529-style';
 st.textContent='#dz529-hotbar{position:fixed;z-index:53;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 8px);transform:translateX(-50%);align-items:center;gap:4px;padding:5px;border-radius:10px;background:#071821dd;border:1px solid #63808a;pointer-events:auto;max-width:96vw;box-shadow:0 6px 24px #0009;font-family:system-ui;}\n'+
 '#dz529-hotbar-slots{display:flex;gap:4px;justify-content:center;max-width:90vw;}\n'+
 '#dz529-hotbar .dz529-slot-btn{width:clamp(54px,12.4vw,112px);min-height:42px;padding:3px 4px;background:#23333d;color:#eef6fa;border:1px solid #647c87;border-radius:6px;font-size:10px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;cursor:pointer;}\n'+
 '#dz529-hotbar .dz529-active{background:#237163;border-color:#95fbe3;box-shadow:inset 0 0 0 1px #77ffd7;}\n'+
 '#dz529-edit-order,.dz529-shift{color:#e0faf3;background:#254b55;border:1px solid #67838b;border-radius:5px;padding:5px;cursor:pointer;}\n'+
 '.dz529-slot{display:inline-flex;flex-direction:column;align-items:center;gap:2px;}\n'+
 '#dz544-slots .dz529-slot-btn{color:#eef6fa;background:#23333d;border:1px solid #647c87;border-radius:6px;padding:7px;min-height:36px;font:700 11px system-ui;max-width:165px;}\n'+
 '@media(pointer:coarse){#dz529-hotbar{top:calc(env(safe-area-inset-top,0px) + 72px);bottom:auto;max-width:96vw;padding:3px;gap:2px;}#dz529-hotbar .dz529-slot-btn{width:clamp(49px,15vw,78px);min-height:36px;font-size:9px;}#dz529-edit-order{font-size:12px;padding:4px;}}\n';
 document.head.append(st);
}
function dz529Socket(ws){
 if(!ws||ws.dz529Installed)return;
 ws.dz529Installed=true;
 ws.addEventListener('message',e=>{
  let m;try{m=JSON.parse(e.data)}catch{return}
  if(m.type==='dz544Fx'&&m.id!==coop.id){
   DZCOOP29.fxReceived++;
   if(m.kind==='shot')dz529FxMake(m.x,m.z,m.a,m.weapon||'Pistola',false);
   if(m.kind==='special'||m.kind==='beam'||m.kind==='storm')dz529SpecialBurst(m.x,m.z,m.a,m.weapon||'Arma especial');
  }
  if(m.type==='state'&&m.id!==coop.id){
   const ally=allies.get(m.id);if(ally)ally.userData.dz529Bike=!!m.bike;
  }
  if(m.type==='dz529GateOpened'){
   DZCOOP29.gatePending=null;dz529OpenDoor(m.gateId);
   if(m.by===coop.id&&m.charged&&Number.isSafeInteger(m.balance)){
    player.points=m.balance;updateHud();notify('PUERTA ABIERTA PARA TODO EL EQUIPO',2.4);
   }else if(m.charged){notify('TU COMPAÑERO HA ABIERTO UNA PUERTA',1.9)}
  }
  if(m.type==='dz529GateRejected'){
   DZCOOP29.gatePending=null;
   if(Number.isSafeInteger(m.balance)&&coop.guest)player.points=m.balance;
   notify(String(m.reason||'NO SE PUEDE ABRIR LA PUERTA'),2.3);updateHud();
  }
  if(m.type==='dz529GateState'&&Array.isArray(m.gates))for(const id of m.gates)dz529OpenDoor(id);
  if(m.type==='roomStopped'||m.type==='matchOver')DZCOOP29.gatePending=null;
 });
}
const dz529PriorConnect=dz544Connect;
dz544Connect=function(ws){dz529PriorConnect(ws);dz529Socket(ws)};
function dzCoop29Frame(now,dt){
 dz529TickFx(dt);
 if(!playing){if(DZCOOP29.fx.length)for(const e of DZCOOP29.fx)scene.remove(e.mesh);DZCOOP29.fx.length=0}
 dz529MotorTick(dt);dz529DrawBars();
 window.__DZ529_STATUS={version:DZCOOP29.version,barSlots:5,inventory:player.slots.slice(),active:player.active,
  localMoto:!!DZCOOP29.motorLocal?.visible,remoteMotos:[...allies.values()].filter(a=>DZCOOP29.motorRemote.get(a)?.visible).length,
  motorsBuilt:DZCOOP29.motorBuilt,networkFx:DZCOOP29.fxReceived,projectiles:DZCOOP29.fxMade,
  openedGates:interactions.filter(i=>i.id==='gate'&&i.opened).length,localPixel:dz529Pixel(hero),
  soldierHidden:!!(dz529Pixel(hero)&&(!DZ46.actor||!DZ46.actor.visible)&&!hero.userData?.body?.visible)};
}
const dz529PreviousFrame=dz540FrameMonitor;
dz540FrameMonitor=function(now,dt){
 const r=dz529PreviousFrame(now,dt);
 try{dzCoop29Frame(now,dt)}catch(err){if(++DZCOOP29.errors<5)console.warn('Co-op upgrades visual fallback',err)}
 return r;
};
window.addEventListener('dz529-smoke-moto',()=>{
 if(new URLSearchParams(location.search).has('smoke')&&playing){player.moto=1.5;player.motoHits=0}
});
queueMicrotask(()=>{dz529InstallStyle();dz529DrawBars(true);dz529Socket(coop.ws)});
