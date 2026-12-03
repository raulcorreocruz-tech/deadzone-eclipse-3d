
// DEAD_ZONE_WORLD_REALISM_528 — atmospheric 3D set dressing and varied infected.
// Static deterministic scene dressing: optional local GLBs, no WebSocket messages,
// no modifications to persistent data, spawn points, doors or co-op authority.
const DZ528={version:'5.25.28',installed:false,props:[],staticCount:0,zombiesStyled:0,
 low:[],medium:[],high:[],lastQuality:'',lastVisualCheck:0,failures:0,importedProps:0};
const dz528Geo={
 box:new THREE.BoxGeometry(1,1,1),
 cylinder:new THREE.CylinderGeometry(1,1,1,10),
 wheel:new THREE.CylinderGeometry(.42,.42,.20,12),
 wedge:new THREE.ConeGeometry(.38,.6,6),
 ring:new THREE.TorusGeometry(.24,.065,6,12),
 shard:new THREE.TetrahedronGeometry(.25,0)
};
const dz528Mat={
 asphalt:new THREE.MeshStandardMaterial({color:0x2d3539,roughness:.98}),
 soot:new THREE.MeshStandardMaterial({color:0x171d20,roughness:.96}),
 rust:new THREE.MeshStandardMaterial({color:0x704831,roughness:.91,metalness:.18}),
 steel:new THREE.MeshStandardMaterial({color:0x4c565a,roughness:.75,metalness:.42}),
 pale:new THREE.MeshStandardMaterial({color:0x9b9d92,roughness:.97}),
 paint:new THREE.MeshStandardMaterial({color:0x52636c,roughness:.72,metalness:.2}),
 olive:new THREE.MeshStandardMaterial({color:0x555c43,roughness:.94}),
 brick:new THREE.MeshStandardMaterial({color:0x77746b,roughness:.98}),
 glass:new THREE.MeshStandardMaterial({color:0x263e49,roughness:.35,metalness:.22,transparent:true,opacity:.87}),
 glow:new THREE.MeshBasicMaterial({color:0xffb762}),
 blood:new THREE.MeshStandardMaterial({color:0x441d21,roughness:1}),
 cloth:new THREE.MeshStandardMaterial({color:0x444e51,roughness:1}),
 yellow:new THREE.MeshStandardMaterial({color:0xb8a16b,roughness:.87}),
 puddle:new THREE.MeshStandardMaterial({color:0x1e333b,transparent:true,opacity:.55,roughness:.27,metalness:.2,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1})
};
function dz528Piece(parent,geometry,material,x,y,z,sx=1,sy=1,sz=1,rot=0){
 const m=new THREE.Mesh(geometry,material);
 m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.y=rot;
 m.castShadow=!MOBILE_MODE&&qualityMode!=='low';
 m.receiveShadow=false;parent.add(m);return m;
}
function dz528Box(g,mat,x,y,z,w,h,d,rot=0){return dz528Piece(g,dz528Geo.box,mat,x,y,z,w,h,d,rot)}
function dz528Cyl(g,mat,x,y,z,r,h){return dz528Piece(g,dz528Geo.cylinder,mat,x,y,z,r,h,r)}
function dz528Car(g){
 // Salvaged emergency vehicle: visibly damaged roof, cabin, wheels and cracked glass.
 const body=dz528Box(g,dz528Mat.paint,0,.62,0,3.8,.72,1.85);
 body.rotation.z=.025;
 dz528Box(g,dz528Mat.rust,-1.07,.62,-.936,.75,.19,.06);
 dz528Box(g,dz528Mat.soot,-.1,1.11,0,2.0,.62,1.72);
 dz528Box(g,dz528Mat.paint,-.25,1.57,0,1.65,.16,1.5);
 dz528Box(g,dz528Mat.glass,-.1,1.22,.91,1.35,.46,.045);
 dz528Box(g,dz528Mat.glass,-.1,1.22,-.91,1.35,.42,.045);
 dz528Box(g,dz528Mat.soot,1.83,.47,0,.16,.28,1.73);
 dz528Box(g,dz528Mat.rust,-1.83,.57,0,.14,.35,1.67);
 for(const x of [-1.22,1.18])for(const z of [-.93,.93]){
  const wheel=dz528Piece(g,dz528Geo.wheel,dz528Mat.soot,x,.42,z,1,1,1);
  wheel.rotation.x=Math.PI/2;
  dz528Piece(g,dz528Geo.wheel,dz528Mat.steel,x,.42,z+(z>0?.11:-.11),.40,.4,.4).rotation.x=Math.PI/2;
 }
 for(const z of [-.62,.62])dz528Box(g,dz528Mat.yellow,-1.92,.68,z,.06,.12,.28);
 dz528Box(g,dz528Mat.pale,.65,1.68,0,.68,.035,.25,.13);
}
function dz528Dumpster(g){
 dz528Box(g,dz528Mat.rust,0,.76,0,2,1.39,1.14);
 dz528Box(g,dz528Mat.olive,0,1.48,-.07,2.12,.15,1.22,-.05);
 dz528Box(g,dz528Mat.steel,0,.84,.59,1.68,.22,.07);
 for(const x of [-.79,.79]){
  dz528Box(g,dz528Mat.soot,x,.21,-.46,.19,.43,.21);
  dz528Box(g,dz528Mat.soot,x,.21,.46,.19,.43,.21);
 }
 dz528Box(g,dz528Mat.pale,.48,.94,.583,.55,.30,.015);
}
function dz528Lamp(g){
 dz528Cyl(g,dz528Mat.steel,0,2.65,0,.11,5.3);
 dz528Box(g,dz528Mat.steel,.65,5.07,0,1.3,.13,.15);
 dz528Box(g,dz528Mat.soot,1.12,4.96,0,.74,.15,.55);
 dz528Box(g,dz528Mat.glow,1.12,4.86,0,.59,.045,.45);
 dz528Cyl(g,dz528Mat.rust,0,.20,0,.25,.38);
}
function dz528Barrier(g){
 dz528Box(g,dz528Mat.brick,0,.55,0,2.25,1.04,.46);
 dz528Box(g,dz528Mat.pale,0,1.11,0,2.24,.15,.48);
 for(const x of [-.61,.14,.91])dz528Box(g,dz528Mat.yellow,x,.6,.246,.2,.48,.018,-.22);
 dz528Box(g,dz528Mat.rust,-.64,.09,0,.52,.18,.7);
 dz528Box(g,dz528Mat.rust,.64,.09,0,.52,.18,.7);
}
function dz528Bench(g){
 for(const x of [-.83,.83]){
  dz528Box(g,dz528Mat.steel,x,.40,0,.1,.79,.93);
  dz528Box(g,dz528Mat.steel,x,.47,-.42,.09,.8,.11);
 }
 for(let z=-.34;z<=.35;z+=.23)dz528Box(g,dz528Mat.olive,0,.86,z,2,.10,.19);
 for(let y=.95;y<=1.55;y+=.20)dz528Box(g,dz528Mat.rust,0,y,-.46,2,.10,.12);
}
function dz528Pallet(g){
 for(let z=-.56;z<=.56;z+=.56)for(let y of [.11,.43])
  dz528Box(g,dz528Mat.rust,0,y,z,1.8,.12,.24);
 for(let x=-.62;x<=.63;x+=.42)dz528Box(g,dz528Mat.rust,x,.30,0,.2,.26,1.52);
 dz528Box(g,dz528Mat.brick,-.39,.69,-.02,.68,.6,.69,.08);
 dz528Box(g,dz528Mat.olive,.39,.61,-.16,.52,.44,.49,-.16);
}
function dz528Crate(g){
 dz528Box(g,dz528Mat.rust,0,.46,0,.96,.92,.92);
 for(const x of [-.42,.42])dz528Box(g,dz528Mat.soot,x,.48,.48,.07,.87,.045);
 for(const z of [-.40,.40])dz528Box(g,dz528Mat.steel,0,.46,z,.89,.06,.045);
 dz528Box(g,dz528Mat.steel,0,.92,0,1,.08,1);
}
const DZ528_URBAN_MODELS={
 lamp:['street-light',5.3],barrier:['traffic-barrier',1.18],
 pallet:['broken-pallet',.48],hydrant:['fire-hydrant',.78]
};
function dz528Hydrant(g){
 dz528Cyl(g,dz528Mat.rust,0,.33,0,.18,.66);
 dz528Cyl(g,dz528Mat.pale,0,.69,0,.19,.12);
 dz528Box(g,dz528Mat.steel,0,.44,0,.53,.17,.19);
}
function dz528LoadUrbanModels(){
 const loader=new GLTFLoader();
 for(const [kind,[name,height]] of Object.entries(DZ528_URBAN_MODELS)){
  const entries=DZ528.props.filter(p=>p.kind===kind);
  if(!entries.length)continue;
  loader.load('/assets/cc0-urban/'+name+'.glb',({scene:model})=>{
   if(!model)return;
   try{
    model.updateMatrixWorld(true);
    const box=new THREE.Box3().setFromObject(model),size=box.getSize(new THREE.Vector3());
    if(!Number.isFinite(size.y)||size.y<.01)return;
    const center=box.getCenter(new THREE.Vector3()),scale=height/size.y;
    const wrapper=new THREE.Group();
    wrapper.name='dz528-urban-'+kind;
    model.position.x-=center.x;model.position.y-=box.min.y;model.position.z-=center.z;
    wrapper.scale.setScalar(scale);wrapper.add(model);
    wrapper.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});
    for(const entry of entries){
     // Reuse loaded geometry/materials; do not keep both visual representations.
     const replacement=wrapper.clone(true);
     entry.group.clear();entry.group.add(replacement);
     DZ528.importedProps++;
    }
   }catch(err){console.warn('Urban prop kept its procedural fallback',kind,err);}
  },undefined,()=>{/* The procedural prop stays visible if the GLB is unavailable. */});
 }
}
function dz528SpawnProp(kind,x,z,rotation,tier){
 // blocked() checks map walls/doors. Decorations are visual only in this first release.
 if(typeof blocked==='function'&&blocked(x,z,1.35))return false;
 const g=new THREE.Group();g.name='dz528-'+kind;g.position.set(x,0,z);g.rotation.y=rotation||0;
 if(kind==='car')dz528Car(g);
 else if(kind==='dumpster')dz528Dumpster(g);
 else if(kind==='lamp')dz528Lamp(g);
 else if(kind==='barrier')dz528Barrier(g);
 else if(kind==='bench')dz528Bench(g);
 else if(kind==='pallet')dz528Pallet(g);
 else if(kind==='hydrant')dz528Hydrant(g);
 else dz528Crate(g);
 scene.add(g);DZ528.props.push({group:g,x,z,tier,kind});
 (tier===0?DZ528.low:tier===1?DZ528.medium:DZ528.high).push(g);
 DZ528.staticCount++;
 return true;
}
function dz528Seeded(seed){
 let x=seed>>>0;
 return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296};
}
function dz528GroundDetails(){
 // Instanced decals: two draw calls instead of hundreds of separate draw calls.
 const rng=dz528Seeded(0x5282026);
 const puddles=[],debris=[];
 for(const r of roomData){
  const count=r.id==='football'?8:r.id==='yard'?10:5;
  for(let i=0;i<count*3;i++){
   const x=r.x+(rng()-.5)*(r.w-6),z=r.z+(rng()-.5)*(r.d-6);
   if(blocked(x,z,.75)||Math.hypot(x+23,z+32)<5)continue;
   (i%3===0?puddles:debris).push({x,z,s:.36+rng()*1.1,a:rng()*Math.PI*2});
  }
 }
 const create=(entries,geo,mat,y,pitch)=>{
  const mesh=new THREE.InstancedMesh(geo,mat,entries.length);
  const object=new THREE.Object3D();
  entries.forEach((v,i)=>{object.position.set(v.x,y,v.z);object.rotation.set(pitch,v.a,0);object.scale.set(v.s,.018,pitch?Math.max(.32,v.s*.72):v.s);object.updateMatrix();mesh.setMatrixAt(i,object.matrix)});
  mesh.instanceMatrix.needsUpdate=true;mesh.frustumCulled=false;mesh.castShadow=false;scene.add(mesh);return mesh;
 };
 if(puddles.length){
  // CircleGeometry is in XY; rotate instances onto the ground and keep normal scaling.
  const geo=new THREE.CircleGeometry(1,12);
  const mesh=new THREE.InstancedMesh(geo,dz528Mat.puddle,puddles.length);
  const o=new THREE.Object3D();
  puddles.forEach((p,i)=>{o.position.set(p.x,.083,p.z);o.rotation.set(-Math.PI/2,0,p.a);o.scale.set(p.s,p.s*.56,1);o.updateMatrix();mesh.setMatrixAt(i,o.matrix)});
  mesh.instanceMatrix.needsUpdate=true;mesh.frustumCulled=false;scene.add(mesh);DZ528.low.push(mesh);
 }
 if(debris.length){
  const geo=dz528Geo.shard,mesh=new THREE.InstancedMesh(geo,dz528Mat.rust,debris.length);
  const o=new THREE.Object3D();
  debris.forEach((p,i)=>{o.position.set(p.x,.13,p.z);o.rotation.set(0,p.a,0);o.scale.set(p.s*.7,.28,p.s*.55);o.updateMatrix();mesh.setMatrixAt(i,o.matrix)});
  mesh.instanceMatrix.needsUpdate=true;mesh.frustumCulled=false;scene.add(mesh);DZ528.medium.push(mesh);
 }
 DZ528.staticCount+=puddles.length+debris.length;
}
function dz528ApplyBudget(){
 const q=qualityMode==='auto'?(MOBILE_MODE?'medium':'high'):qualityMode;
 const max=q==='low'?0:q==='medium'?1:2;
 const sight=MOBILE_MODE?39:62;
 for(const entry of DZ528.props){
  const dist=Math.hypot(entry.x-player.x,entry.z-player.z);
  entry.group.visible=entry.tier<=max&&(entry.tier===0||dist<sight+(entry.tier===2?0:16));
  if(!MOBILE_MODE){
   entry.group.traverse(o=>{if(o.isMesh)o.castShadow=max>=2&&renderer.shadowMap.enabled});
  }
 }
 for(const m of DZ528.medium)if(m.isInstancedMesh)m.visible=max>=1;
 for(const m of DZ528.high)if(m.isInstancedMesh)m.visible=max>=2;
 DZ528.lastQuality=q;
 window.__DZ528_STATUS={version:DZ528.version,installed:DZ528.installed,props:DZ528.staticCount,visibleProps:DZ528.props.filter(p=>p.group.visible).length,importedProps:DZ528.importedProps,zombieVariants:4,activeStyledZombies:zombies.filter(z=>z.dz528Variant!==undefined).length,quality:q};
}
function dz528InstallWorld(){
 if(DZ528.installed)return;
 DZ528.installed=true;
 const layout=[
 ['car',-43,-46, .14,0],['car',48,-12,.34,0],['dumpster',-14,8,-.4,0],
 ['lamp',-38,-46,0,0],['barrier',51,42,.35,0],['bench',-51,43,0,0],
 ['pallet',44,-18,-.2,0],['crate',31,-8,.5,0],
 ['hydrant',-27,-38,.17,0],['hydrant',46,33,-.37,1],
 ['car',-49,9,-.6,1],['dumpster',47,37,.4,1],['lamp',54,5,.3,1],
 ['barrier',-33,44,.4,1],['bench',-34,20,1.15,1],['pallet',53,-36,.6,1],
 ['crate',-18,9,.2,1],['crate',29,8,.35,1],['lamp',5,42,.3,1],
 ['dumpster',-35,40,.5,2],['car',50,18,.2,2],['bench',6,35,.5,2],
 ['barrier',38,-36,.3,2],['crate',-11,-9,.45,2],['pallet',-33,18,0,2]
 ];
 for(const [kind,x,z,a,tier] of layout)dz528SpawnProp(kind,x,z,a,tier);
 dz528GroundDetails();
 dz528ApplyBudget();
 // Fetch non-critical scenery after first paint; keep offline-safe procedural props.
 if(typeof requestIdleCallback==='function')requestIdleCallback(dz528LoadUrbanModels,{timeout:3500});
 else setTimeout(dz528LoadUrbanModels,900);
}
function dz528VariantOf(z){
 // Deterministic across browsers: a given host-spawned infected keeps its appearance.
 const id=(Math.floor((z.x+60)*17)+Math.floor((z.z+55)*29)+(z.kind||'').length*7);
 return ((id%4)+4)%4;
}
const DZ528_COLORS=[0x69705d,0x4a565d,0x756453,0x535748];
const DZ528_SKIN=[0x89917e,0x8e8477,0x6f8579,0x908679];
const DZ528_PATCH_MATS=[
 new THREE.MeshStandardMaterial({color:0x47535d,roughness:.94}),
 new THREE.MeshStandardMaterial({color:0x686459,roughness:.96}),
 new THREE.MeshStandardMaterial({color:0x3e463f,roughness:.93}),
 new THREE.MeshStandardMaterial({color:0x625b54,roughness:.96})
];
function dz528Uniform(z){
 if(!z||!z.figure||z.dz528Variant!==undefined)return;
 const v=dz528VariantOf(z);z.dz528Variant=v;DZ528.zombiesStyled++;
 // Small distinctive clothing details, shared geometries/materials, no expensive textures.
 const detail=new THREE.Group();detail.name='dz528-infected-variant';detail.userData.dz528Decoration=true;
 const size=z.size||1;
 detail.scale.setScalar(size);
 if(v===0){
  dz528Box(detail,DZ528_PATCH_MATS[0],0,1.53,.27,.68,.44,.075);
  dz528Box(detail,dz528Mat.pale,-.18,1.54,.315,.13,.15,.015);
 }else if(v===1){
  dz528Box(detail,DZ528_PATCH_MATS[1],0,1.05,.26,.74,.14,.12);
  dz528Box(detail,dz528Mat.blood,.19,1.67,.33,.32,.14,.02,.28);
 }else if(v===2){
  dz528Box(detail,DZ528_PATCH_MATS[2],0,1.67,-.29,.70,.42,.07);
  dz528Box(detail,dz528Mat.blood,-.20,1.63,.32,.17,.4,.02,-.26);
 }else{
  dz528Box(detail,DZ528_PATCH_MATS[3],.24,1.64,.24,.22,.33,.09,.16);
  dz528Box(detail,dz528Mat.pale,.21,1.85,.25,.3,.06,.11,.21);
 }
 // Very cheap details on low-end mobiles: hide them when quality is set to LOW.
 detail.visible=qualityMode!=='low';
 z.figure.add(detail);z.dz528Details=detail;
}
const dz528OldSpawnZombie=spawnZombie;
spawnZombie=function(...args){
 const z=dz528OldSpawnZombie(...args);
 if(z&&z.figure)try{dz528Uniform(z)}catch(err){DZ528.failures++;if(DZ528.failures<4)console.warn('Zombie detail fallback',err)}
 return z;
};
const dz528OldZombieStyle=dz52ZombieStyle;
dz52ZombieStyle=function(z,actor){
 dz528OldZombieStyle(z,actor);
 const i=z.dz528Variant??dz528VariantOf(z),tone=new THREE.Color(DZ528_COLORS[i]),skin=new THREE.Color(DZ528_SKIN[i]);
 actor.traverse(mesh=>{
  if(!mesh.isMesh&&!mesh.isSkinnedMesh)return;
  const mats=Array.isArray(mesh.material)?mesh.material:[mesh.material];
  for(const mat of mats){
   if(!mat?.color)continue;
   const name=String(mesh.name+' '+mat.name).toLowerCase();
   mat.color.lerp(/skin|face|head|hand|arm|body/.test(name)?skin:tone,.24);
   if('roughness'in mat)mat.roughness=Math.max(.82,mat.roughness||.82);
  }
 });
};
const dz528PreviousFrame=dz540FrameMonitor;
dz540FrameMonitor=function(now,dt){
 const result=dz528PreviousFrame(now,dt);
 if(now-DZ528.lastVisualCheck>1200){
  DZ528.lastVisualCheck=now;
  for(const z of zombies)if(z.dz528Details)z.dz528Details.visible=qualityMode!=='low';
  dz528ApplyBudget();
 }
 return result;
};
queueMicrotask(()=>{try{dz528InstallWorld()}catch(e){DZ528.failures++;console.warn('World realism fallback',e)}});
