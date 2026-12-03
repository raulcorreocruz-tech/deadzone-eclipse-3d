import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const url=process.env.DZ_URL||'http://127.0.0.1:17234/';
const executablePath=process.env.DZ_CHROME||undefined;
const browser=await chromium.launch({executablePath,headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage']});
const results=[];
try{
 for(const mobile of [false,true]){
  const context=await browser.newContext({viewport:mobile?{width:915,height:412}:{width:1280,height:720},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1});
  await context.routeWebSocket(/^wss?:\/\//,route=>route.close());
  const page=await context.newPage(),errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  // Browser-test-only access to the actual in-game objects via response instrumentation.
  await page.route(url+'?polish-smoke=1',async route=>{
   const response=await route.fetch(),html=await response.text();
   const marker='dz540FrameMonitor(now,dt)}requestAnimationFrame(frame);';
   assert.ok(html.includes(marker),'Engine entry point moved');
   const code=`
   window.__POLISH_TEST={
    spawn(){const x=player.x,z=player.z;return spawnZombie('runner',x+5,z)},
    quality(q){qualityMode=q;DZREL30.nextBudget=0},
    stats(){
     const e=zombies.find(z=>z.kind==='runner'&&z.dzRel30Rig!==false);
     const r=e?.figure?.userData?.dzRel30Rig,d=e?.figure?.userData?.body;
     return {hips:r?.userData?.dzRel30Pivots?.LHip?.rotation?.x??null,knee:r?.userData?.dzRel30Pivots?.LKnee?.rotation?.x??null,
      stockVisible:d?.visible,pix:renderer.info.render.calls,zombies:zombies.length,quality:qualityMode};
    },
    fire(){
     const shots=DZ546.verifiedShots,fx=DZREL30.fxTotal;
     player.cool=0;shoot();
     return {shots:DZ546.verifiedShots-shots,fx:DZREL30.fxTotal-fx};
    },
    impact(){
     const fx=DZREL30.fxTotal;dz56ImpactFx({x:player.x+.6,z:player.z+.5,kind:'Pistola',damage:10,dx:1,dz:0},{x:player.x+.6,z:player.z+.5,size:1,figure:{},hp:1});
     return DZREL30.fxTotal-fx;
    }
   };`;
   await route.fulfill({response,body:html.replace(marker,marker+'\n'+code)});
  });
  await page.goto(url+'?polish-smoke=1',{waitUntil:'domcontentloaded',timeout:45000});
  await page.waitForFunction(()=>window.__POLISH_TEST&&window.__DZREL30_STATUS,null,{timeout:18000}).catch(e=>{throw Error('Module startup failed: '+errors.join('; '),{cause:e})});
  await page.locator('#start').click();
  await page.evaluate(()=>{window.__POLISH_TEST.quality('high');window.__POLISH_TEST.spawn()});
  try {
   await page.waitForFunction(()=>window.__DZREL30_STATUS?.rigged>0&&window.__POLISH_TEST.stats().hips!==null,null,{timeout:25000});
  }catch(e){
   throw Error('Articulated zombie unavailable '+JSON.stringify(await page.evaluate(()=>({status:window.__DZREL30_STATUS,state:window.__POLISH_TEST.stats()})))+' '+errors.join('; '),{cause:e});
  }
  const first=await page.evaluate(()=>window.__POLISH_TEST.stats());
  assert.equal(first.stockVisible,false,'duplicate fallback and detailed models visible');
  await page.waitForFunction(hip=>Math.abs(window.__POLISH_TEST.stats().hips-hip)>.035,first.hips,{timeout:7000});
  const stats=await page.evaluate(()=>window.__DZREL30_STATUS);
  assert.ok(stats.meshParts>10&&stats.meshParts<stats.originalParts*.6,JSON.stringify(stats));
  assert.ok(stats.animatedFrames>0);
  const flash=await page.evaluate(()=>window.__POLISH_TEST.fire());
  assert.deepEqual(flash,{shots:1,fx:1},'verified shot did not produce exactly one pooled muzzle effect');
  const impact=await page.evaluate(()=>window.__POLISH_TEST.impact());
  assert.equal(impact,1,'impact did not use pooled visual');
  if(mobile){
   await page.evaluate(()=>window.__POLISH_TEST.quality('low'));
   await page.waitForFunction(()=>window.__DZREL30_STATUS?.rigged===0&&window.__POLISH_TEST.stats().stockVisible===true,null,{timeout:5000});
  }
  if(errors.length)throw Error(errors.join('; '));
  results.push({mobile,meshParts:stats.meshParts,originalParts:stats.originalParts,locomotion:true,flash,impact,lowFallback:mobile});
  await context.close();
 }
}finally{await browser.close()}
console.log('DEAD_ZONE_RELEASE_POLISH_QA '+JSON.stringify(results));
