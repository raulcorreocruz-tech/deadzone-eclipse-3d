import {chromium} from 'playwright';
import fs from 'node:fs/promises';
const BASE=process.env.DZ_URL||'https://deadzone-rubo-eclipse-3d.onrender.com/';
const RELEASE=JSON.parse(await fs.readFile(new URL('../package.json',import.meta.url),'utf8')).version;
const browser=await chromium.launch({headless:true,executablePath:'/usr/bin/google-chrome',args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--no-sandbox','--disable-dev-shm-usage']});
const errors=[];const results=[];
for(const mobile of [false,true]){
 const ctx=await browser.newContext({viewport:mobile?{width:915,height:412}:{width:1280,height:720},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:mobile?2:1,ignoreHTTPSErrors:true});
 await ctx.addInitScript(isMobile=>{try{localStorage.setItem('deadzone_skin_v43',isMobile?'hermano_personal':'rubo_personal')}catch{}},mobile);
 const page=await ctx.newPage(),fatal=[],network=[],consoles=[];
 page.on('console',msg=>{if(msg.type()==='error')consoles.push(msg.text().slice(0,360))});
 page.on('requestfailed',req=>network.push(req.url()+' '+req.failure()?.errorText));
 page.on('response',resp=>{if(resp.status()>=400)network.push('HTTP '+resp.status()+' '+resp.url())});
 page.on('pageerror',err=>fatal.push(err.message));
 try{
  await page.goto(BASE+'?smoke='+Date.now(),{waitUntil:'domcontentloaded',timeout:85000});
  await page.locator('#start').waitFor({timeout:20000});
  // Select the actual skin from the in-game UI, as players do. A browser's
  // initial localStorage can be overwritten by site bootstrap/login.
  await page.locator('#dz43SkinsButton').click();
  const requestedSkin=mobile?'hermano':'rubo';
  await page.locator('#dz43SkinsPanel [data-playable-character="'+requestedSkin+'"]').click({timeout:15000});
  await page.locator('#dz43SkinsPanel button').filter({hasText:'CERRAR'}).click();
  const selected=await page.evaluate(()=>localStorage.getItem('deadzone_skin_v43'));
  if(selected!==(mobile?'hermano_personal':'rubo_personal'))throw Error('Skin selection not saved '+selected);
  const meta=await page.locator('meta[name="deadzone-build"]').getAttribute('content');
  if(!meta?.startsWith(RELEASE+'-'))throw Error('Incorrect build '+meta);
  const vars=await page.evaluate(()=>({status:typeof window.__DZ544_STATUS,canvas:!!document.querySelector('#game canvas'),menu:!!document.querySelector('#mainMenu')}));
  if(!vars.menu)throw Error('Game main menu missing');
  await page.locator('#start').click({timeout:15000});
  await page.waitForFunction(()=>window.__DZ544_STATUS?.version==='5.25.24',null,{timeout:13000}).catch(async e=>{const diag=await page.evaluate(()=>({status:window.__DZ544_STATUS,rubo:window.__DZ545_STATUS,started:document.querySelector('#mainMenu')?.className,feedback:document.querySelector('#dz-start-feedback')?.textContent,canvas:!!document.querySelector('canvas'),script:[...document.querySelectorAll('script')].map(e=>({type:e.type,src:e.src})).slice(0,6)}));throw Error('Game engine did not start '+JSON.stringify(diag)+' console '+JSON.stringify(consoles.slice(0,7))+' network '+JSON.stringify(network.slice(0,12))+' '+e.message)});
  if(mobile)await page.waitForFunction(()=>window.__DZ546_STATUS?.atlas===true&&window.__DZ546_STATUS?.visible===true,null,{timeout:19000}).catch(async e=>{const diag=await page.evaluate(()=>({status:window.__DZ546_STATUS,build:document.querySelector('meta[name=deadzone-build]')?.content}));throw Error('Brother atlas/skin unavailable '+JSON.stringify(diag)+' '+e.message)});
  else await page.waitForFunction(()=>window.__DZ545_STATUS?.atlas===true&&window.__DZ545_STATUS?.localVisible===true,null,{timeout:17000}).catch(async e=>{const diagnostics=await page.evaluate(()=>({status:window.__DZ545_STATUS,ready:document.readyState,build:document.querySelector('meta[name=deadzone-build]')?.content}));throw Error('Rubo sprite not ready: '+JSON.stringify(diagnostics)+' '+e.message)});
  const selectedCard=page.locator('#dz43SkinsPanel [data-playable-character="rubo"]');
  if(await selectedCard.count()!==1)throw Error('Rubo is not in the selectable skin menu');
  if(await page.locator('#dz43SkinsPanel [data-playable-character="hermano"]').count()!==1)throw Error('Brother not in character selector');
  await page.waitForTimeout(900);
  const report=await page.evaluate(()=>({
   startClosed:document.querySelector('#mainMenu')?.classList.contains('hidden'),
   hudOpen:!document.querySelector('#hud')?.classList.contains('hidden'),
   status:window.__DZ544_STATUS,
   world:window.__DZ528_STATUS,
   upgrades:window.__DZ529_STATUS,
   skinStrict:window.__DZ529_SKINS,
   mask:window.__DZ544_MASK,
   rubo:window.__DZ545_STATUS,
   brother:window.__DZ546_STATUS,
   engine:document.querySelector('#dz-start-feedback')?.textContent||'',
   errors:window.__DZ_ENGINE_ERROR||null
  }));
  if(!report.startClosed||!report.hudOpen)throw Error('Game did not start '+JSON.stringify(report));
  if(!report.status||report.status.version!=='5.25.24')throw Error('v544 runtime missing');
  if(!report.world?.installed||report.world.version!=='5.25.28'||report.world.props<12||report.world.visibleProps<1)throw Error('3D world realism missing: '+JSON.stringify(report.world));
  if(report.world.zombieVariants!==4)throw Error('Zombie variations unavailable '+JSON.stringify(report.world));
  if(report.upgrades?.version!=='5.25.29'||report.upgrades.barSlots!==5||report.upgrades.localPixel!==true||!report.upgrades.soldierHidden)throw Error('Co-op upgrade missing or soldier still overlapping: '+JSON.stringify(report));
  if(report.skinStrict?.localSoldierVisible||report.skinStrict?.localBodyVisible)throw Error('Underlying 3D soldier visible beneath pixel skin: '+JSON.stringify(report.skinStrict));
  if(report.mask?.renderedPixelSkins>0&&report.mask.localLegacyVisible!==0)throw Error('3D soldier visible with sprite '+JSON.stringify(report.mask));
  if(mobile){if(!report.brother?.atlas||!report.brother?.visible||report.brother?.skin!=='hermano_personal')throw Error('Brother sprite not visible '+JSON.stringify(report.brother));}
  else if(!report.rubo?.atlas||!report.rubo?.localVisible||report.rubo?.selected!==true)throw Error('Rubo sprite not visible '+JSON.stringify(report.rubo));
  // Verify movement BEFORE firing; otherwise a valid shoot animation (action=3)
  // can still be active during the movement assertion.
  await page.keyboard.down('KeyW');
  let movementOk=false;
  try{await page.waitForFunction(isMobile=>[1,2].includes(isMobile?window.__DZ546_STATUS?.action:window.__DZ545_STATUS?.localAction),mobile,{timeout:4200,polling:150});movementOk=true}
  finally{await page.keyboard.up('KeyW')}
  if(!movementOk)throw Error('Directional character movement failed on '+(mobile?'mobile':'PC'));

  await page.evaluate(()=>window.dispatchEvent(new Event('dz546-test-fire')));
  const fired=await page.evaluate(()=>window.__DZ546_TEST_SHOT);
  await page.waitForFunction(()=>window.__DZ529_STATUS?.projectiles>0,null,{timeout:5000,polling:125}).catch(async e=>{const fx=await page.evaluate(()=>({status:window.__DZ529_STATUS,shot:window.__DZ546_TEST_SHOT,verified:typeof DZ546!=='undefined'?DZ546.verifiedShots:-1,shotErrors:typeof DZ546!=='undefined'?DZ546.shotErrors:-1}));throw Error('Projectile visuals not emitted: '+JSON.stringify(fx)+' '+e.message)});
  await page.evaluate(()=>window.dispatchEvent(new Event('dz529-smoke-moto')));
  await page.waitForTimeout(160);
  const motorStatus=await page.evaluate(()=>window.__DZ529_STATUS);
  if(!motorStatus?.localMoto||motorStatus.motorsBuilt<1)throw Error('Purchased motorcycle does not have a 3D mesh: '+JSON.stringify(motorStatus));
  if(!fired?.fired||!(fired.after.bullets>fired.before.bullets||fired.after.mag<fired.before.mag))throw Error('Weapon did not fire a real projectile '+JSON.stringify(fired));
  await page.keyboard.press('KeyB');
  await page.waitForTimeout(700);
  const armory=await page.evaluate(()=>({
   open:!document.querySelector('#shopModal')?.classList.contains('hidden'),
   points:document.querySelector('#dz544-shop-points')?.textContent,
   slots:document.querySelectorAll('#dz544-slots button').length
  }));
  if(armory.open&&(!armory.points?.includes('PTS')||armory.slots!==5))throw Error('Armory broken '+JSON.stringify(armory));
  await fs.mkdir('recovery-qa',{recursive:true});
  await page.screenshot({path:'recovery-qa/'+(mobile?'mobile':'desktop')+'.png',fullPage:false}).catch(()=>{});
  if(fatal.length)throw Error('JS runtime error: '+JSON.stringify(fatal.slice(0,12)));
  results.push({mobile,ok:true,report,armory});
 }catch(err){
  errors.push((mobile?'MOBILE ':'PC ')+String(err)+' '+fatal.join('; '));
  results.push({mobile,ok:false,error:String(err),fatal:fatal.slice(0,8),console:consoles.slice(0,8),network:network.slice(0,15)});
 }
 await ctx.close();
}
await browser.close();
console.log('DEAD_ZONE_RECOVERY_BROWSER '+JSON.stringify(results));
if(errors.length){console.error(errors.join('\n'));process.exit(1)}
console.log('DEAD_ZONE_RECOVERY_BROWSER PASSED');
