// DEAD_ZONE_RELEASE_POLISH_530: articulated infected, adaptive visual budget, pooled game FX.
const DZREL30={
 asset:null,requested:false,active:new Set(),rank:[],nextBudget:0,
 profiled:0,animated:0,fx:[],fxCursor:0,fxTotal:0,ver:'5.25.30'
};
const dzRel30Norm=s=>String(s).replace(/_/g,' ').toLowerCase();
function dzRel30Joint(name){
 const n=dzRel30Norm(name);
 const side=n[0]==='l'?'L':'R';
 if(/^[lr] (trouser hip|upper trouser)$/.test(n))return side+'Hip';
 if(/^[lr] (knee|lower trouser|exposed ankle|boot)$/.test(n))return side+'Knee';
 if(/^[lr] (torn sleeve|sleeve)$/.test(n))return side+'Shoulder';
 if(/^[lr] (forearm|elbow wound|hand|crooked finger|thumb)|^knuckle/.test(n))return n.startsWith('knuckle')?'handDetail':side+'Elbow';
 if(n==='jaw'||/^mouth cavity|^uneven tooth/.test(n))return 'jaw';
 if(/^head$|^ear|^sunken eye|^clouded eye|^pupil|^heavy brow|^cheek|^broken nose|^nose tip|^nostril|^forehead|^suture|^torn skin|^sparse hair/.test(n))return 'head';
 if(/^hunched torso|^tattered shirt|^neck|^rusty shirt|^dangling|^shirt tear|^exposed rib/.test(n))return 'spine';
 return 'root';
}
function dzRel30PivotSpec(){
 return {root:[null,0,0,0],spine:['root',0,2.77,0],head:['spine',0,4.78,0],jaw:['head',0,5.25,.25],
  LHip:['root',-.28,2.72,0],LKnee:['LHip',-.33,1.55,.01],RHip:['root',.28,2.72,0],RKnee:['RHip',.36,1.55,0],
  LShoulder:['spine',-.58,4.43,0],LElbow:['LShoulder',-1.04,3.8,.01],
  RShoulder:['spine',.58,4.43,0],RElbow:['RShoulder',1.04,3.8,.01]};
}
// The existing Blender model contains separate garment/body meshes, not a skeleton.
// Preserve its textures while combining geometry by articulated part and original material.
function dzRel30Build(source){
 const roots=dzRel30PivotSpec(),bounds=new THREE.Box3().setFromObject(source),height=bounds.max.y-bounds.min.y;
 if(!Number.isFinite(height)||height<.1)throw Error('Invalid character bounds');
 const center=bounds.getCenter(new THREE.Vector3()),parts=new Map();
 let original=0;
 source.updateMatrixWorld(true);
 source.traverse(mesh=>{
  if(!mesh.isMesh||!mesh.geometry||Array.isArray(mesh.material))return;
  original++;
  let joint=dzRel30Joint(mesh.name);
  if(joint==='handDetail')joint=mesh.position.x<0?'LElbow':'RElbow';
  const pivot=roots[joint],key=joint+':'+mesh.material.uuid;
  let group=parts.get(key);
  if(!group){
   const mat=mesh.material.clone();
   // This material belongs to the cached model and is shared by all instances.
   if('roughness' in mat)mat.roughness=Math.max(.78,mat.roughness);
   group={joint,material:mat,geometries:[]};parts.set(key,group);
  }
  const geo=mesh.geometry.clone();
  geo.applyMatrix4(mesh.matrixWorld).translate(-pivot[1],-pivot[2],-pivot[3]);
  group.geometries.push(geo);
 });
 for(const group of parts.values()){
  if(group.geometries.length===1){group.geometry=group.geometries[0];continue}
  group.geometry=dzRel30MergeGeometries(group.geometries);
  if(!group.geometry)throw Error('Incompatible character mesh attributes');
  group.geometries.forEach(g=>g.dispose());
 }
 return {height,minY:bounds.min.y,center,roots,groups:[...parts.values()],original};
}
function dzRel30Instantiate(asset,size){
 const pivots={},scale=2.3*size/asset.height;
 const root=new THREE.Group();root.name='dzRel30-articulated-infected';
 root.position.set(-asset.center.x*scale,-asset.minY*scale,-asset.center.z*scale);
 root.scale.setScalar(scale);
 for(const [name,[parent,x,y,z]] of Object.entries(asset.roots)){
  const obj=new THREE.Group(),p=parent?asset.roots[parent]:[null,0,0,0];
  obj.position.set(x-p[1],y-p[2],z-p[3]);
  (parent?pivots[parent]:root).add(obj);pivots[name]=obj;
 }
 for(const part of asset.groups){
  const mesh=new THREE.Mesh(part.geometry,part.material);
  mesh.userData.dzSharedGeometry=true;mesh.userData.dzRel30Shared=true;
  // Lower cost than hundreds of animated mesh shadows; existing actor shadow remains.
  mesh.castShadow=false;mesh.receiveShadow=false;pivots[part.joint].add(mesh);
 }
 root.userData.dzRel30Pivots=pivots;
 root.userData.origScale=root.scale.clone();
 root.userData.dz536BasePosY=root.position.y;
 return root;
}
function dzRel30Remove(z){
 const data=z.figure?.userData,a=data?.dzRel30Rig;
 if(!a)return;
 a.removeFromParent();
 delete data.dzRel30Rig;
 delete data.dz42Visual;
 if(data.body)data.body.visible=true;
 if(z.dz528Details)z.dz528Details.visible=qualityMode!=='low';
 DZREL30.active.delete(z);
}
function dzRel30Install(z){
 const data=z.figure?.userData;
 if(!data||data.dzRel30Rig||data.dz42Visual||!DZREL30.asset)return;
 const a=dzRel30Instantiate(DZREL30.asset,z.size||1);
 z.figure.add(a);data.dzRel30Rig=a;data.dz42Visual=a;
 if(data.body)data.body.visible=false;
 if(z.dz528Details)z.dz528Details.visible=false;
 DZREL30.active.add(z);
}
// A loading error leaves the stock procedural model playable.
const dzRel30TargetKinds=new Set(['normal','runner','gritona','trepador','toxico','invocador']);
const dzRel30LegacyInstall=dz42InstallEnemy;
function dzRel30Request(){
 if(DZREL30.requested||MOBILE_MODE&&qualityMode==='low')return;
 DZREL30.requested=true;
 dz42Load('zombie_realista',gltf=>{
  try{DZREL30.asset=dzRel30Build(gltf.scene);DZREL30.nextBudget=0}
  catch(e){console.warn('Articulated infected unavailable',e)}
 });
}
dz42InstallEnemy=function(z){
 if(!dzRel30TargetKinds.has(z?.kind))return dzRel30LegacyInstall(z);
 dzRel30Request();
};
function dzRel30Dist(z){
 const dx=z.x-player.x,dz=z.z-player.z;
 return dx*dx+dz*dz;
}
function dzRel30Refresh(now){
 if(!DZREL30.asset){if(zombies.length)dzRel30Request();return}
 if(now<DZREL30.nextBudget)return;
 DZREL30.nextBudget=now+(MOBILE_MODE?450:330);
 const budget=MOBILE_MODE?(qualityMode==='low'?0:qualityMode==='high'?5:3):qualityMode==='low'?2:8;
 const distance=MOBILE_MODE?15:24;
 const visible=DZREL30.rank;visible.length=0;
 for(const z of zombies){
  if(!z.figure?.parent||z.hp<=0||z.crawler||!dzRel30TargetKinds.has(z.kind))continue;
  const d=dzRel30Dist(z);
  if(d<distance*distance){z.dzRel30Rank=d-(DZREL30.active.has(z)?9:0);visible.push(z)}
 }
 visible.sort((a,b)=>a.dzRel30Rank-b.dzRel30Rank);
 const keep=new Set(visible.slice(0,budget));
 for(const z of DZREL30.active){
  // Let the existing death animation retain its last pose, but release budget.
  if(!zombies.includes(z)){DZREL30.active.delete(z);continue}
  if(!keep.has(z))dzRel30Remove(z);
 }
 for(const z of keep)dzRel30Install(z);
}
const dzRel30Smooth=(current,next,dt,rate)=>current+(next-current)*(1-Math.exp(-dt*rate));
function dzRel30Pose(now,dt){
 if(!playing||paused)return;
 for(const z of zombies){
  if(!z?.figure?.parent||z.hp<=0||!dzRel30TargetKinds.has(z.kind))continue;
  let q=z.dzRel30Motion;
  if(!q)z.dzRel30Motion=q={x:z.x,z:z.z,speed:0,phase:(z.x*3+z.z*7)%6.28,heading:z.figure.rotation.y,attack:0,hit:0};
  const dx=z.x-q.x,dz=z.z-q.z,d=Math.hypot(dx,dz);
  q.x=z.x;q.z=z.z;
  if(d>2){q.speed=0;q.heading=z.figure.rotation.y}
  else{
   q.speed=dzRel30Smooth(q.speed,Math.min(10,d/Math.max(.008,dt)),dt,12);
   const target=d>.012&&(z.attack||0)<=.63&&(z.hit||0)<.1?Math.atan2(dx,dz):z.figure.rotation.y;
   const delta=target-q.heading;
   q.heading+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*(d>.012?13:8)));
  }
  z.figure.rotation.y=q.heading;
  const obj=z.figure.userData.dzRel30Rig;
  if(!obj)continue;
  if(z.dz528Details)z.dz528Details.visible=false;
  const p=obj.userData.dzRel30Pivots,move=Math.min(1,q.speed/2),runner=z.kind==='runner',stagger=z.dz528Variant??1;
  q.phase+=(runner?2.45:2.9)*Math.min(d,.42);
  q.attack=dzRel30Smooth(q.attack,z.attack>.63?1:0,dt,16);
  q.hit=dzRel30Smooth(q.hit,Math.min(1,(z.hit||0)*6),dt,15);
  const a=Math.sin(q.phase),b=Math.sin(q.phase+Math.PI),breath=Math.sin(now*.003+stagger),arm=runner?.45:.29;
  const draw=runner?.59:.43;
  p.LHip.rotation.x=a*draw*move-.06;
  p.RHip.rotation.x=b*(draw-(stagger===1?.12:0))*move-.07;
  p.LKnee.rotation.x=.06+Math.max(0,-a)*move*(runner?.7:.47);
  p.RKnee.rotation.x=.06+Math.max(0,-b)*move*(runner?.7:.47);
  p.LShoulder.rotation.x=-.16-a*arm*move-q.attack*.94+q.hit*.38;
  p.RShoulder.rotation.x=-.22-b*arm*move-q.attack*.74+q.hit*.31;
  p.LElbow.rotation.x=-.2-Math.max(0,a)*.23*move-q.attack*.12;
  p.RElbow.rotation.x=-.18-Math.max(0,b)*.24*move-q.attack*.14;
  p.spine.rotation.x=(runner?.15:.07)*move+.21*q.attack-.28*q.hit+.025*breath;
  p.spine.rotation.y=a*.13*move;
  p.spine.rotation.z=a*(stagger===1?.16:.085)*move+q.hit*.20;
  p.head.rotation.x=-.05+q.attack*.14+breath*.039;
  p.head.rotation.y=-p.spine.rotation.y*.55;
  p.head.rotation.z=-p.spine.rotation.z*.52+(stagger-1.5)*.043;
  p.jaw.rotation.x=.04+q.attack*.28+Math.max(0,breath)*.035;
  obj.position.y=obj.userData.dz536BasePosY+Math.abs(a)*.035*move;
  obj.rotation.z=a*.026*move;obj.rotation.x=0;
  DZREL30.animated++;
 }
}
// Render inexpensive reusable flashes and fragments only on successful simulated shots/impacts.
const dzRel30MuzzleGeo=new THREE.IcosahedronGeometry(.15,0),dzRel30ChipGeo=new THREE.BoxGeometry(.05,.05,.11);
function dzRel30Fx(x,y,z,angle,flash){
 const max=MOBILE_MODE?(qualityMode==='low'?9:20):36;
 const i=DZREL30.fxCursor++%max;
 let item=DZREL30.fx[i];
 if(!item){
  const material=new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending});
  const mesh=new THREE.Mesh(dzRel30MuzzleGeo,material);mesh.visible=false;mesh.renderOrder=12;scene.add(mesh);
  item=DZREL30.fx[i]={mesh};
 }
 item.mesh.geometry=flash?dzRel30MuzzleGeo:dzRel30ChipGeo;
 item.mesh.position.set(x,y,z);item.mesh.rotation.set(0,angle,0);item.mesh.material.color.setHex(flash?0xffbe66:0xe9a86b);
 item.mesh.visible=true;item.mesh.material.opacity=1;item.mesh.scale.set(flash?1.05:1,flash?.9:1,flash?2.1:1);
 item.ttl=flash?.07:.23;item.max=item.ttl;item.flash=flash;
 item.vx=Math.sin(angle)*(flash?0:3);item.vz=Math.cos(angle)*(flash?0:3);item.vy=1.4;
 DZREL30.fxTotal++;
}
const dzRel30PriorShoot=shoot;
shoot=function(...args){
 const last=DZ546.verifiedShots,ret=dzRel30PriorShoot(...args);
 const category=weapon()?.category;
 if(last!==DZ546.verifiedShots&&category!=='Cuerpo a cuerpo'&&category!=='Armas especiales'){
  const ang=player.angle;
  dzRel30Fx(player.x+Math.sin(ang)*1.02,1.48,player.z+Math.cos(ang)*1.02,ang,true);
 }
 return ret;
};
const dzRel30PriorImpact=dz56ImpactFx;
dz56ImpactFx=function(b,z){
 const result=dzRel30PriorImpact(b,z);
 if(qualityMode!=='low'&&playing&&b&&z?.figure)dzRel30Fx(b.x,1.12,b.z,Math.atan2(b.dx||0,b.dz||1)+Math.PI,false);
 return result;
};
const dzRel30PriorZombieFrame=dz536ZombieFrame;
dz536ZombieFrame=function(){
 // The base owns fallback visuals and online smoothing. Add presentation after it,
 // before rendering, without changing collision, damage or transmitted coordinates.
 dzRel30PriorZombieFrame();
 const now=performance.now(),dt=Math.max(.008,Math.min(.055,(now-(DZREL30.now||now))/1000));
 DZREL30.now=now;
 dzRel30Refresh(now);dzRel30Pose(now,dt);
 for(const f of DZREL30.fx){
  if(!f?.mesh.visible)continue;
  if(!playing||paused||!((f.ttl-=dt)>0)){f.mesh.visible=false;continue}
  f.mesh.material.opacity=f.ttl/f.max;
  if(!f.flash){
   f.mesh.position.x+=f.vx*dt;f.mesh.position.z+=f.vz*dt;
   f.mesh.position.y=Math.max(.04,f.mesh.position.y+f.vy*dt);f.vy-=7*dt;f.mesh.rotation.x+=dt*14;
  }
 }
 if(!DZREL30.lastInfo||now-DZREL30.lastInfo>300){
  DZREL30.lastInfo=now;
  window.__DZREL30_STATUS={version:DZREL30.ver,ready:!!DZREL30.asset,rigged:DZREL30.active.size,meshParts:DZREL30.asset?.groups.length||0,
   originalParts:DZREL30.asset?.original||0,animatedFrames:DZREL30.animated,effects:DZREL30.fxTotal,quality:qualityMode};
 }
};
