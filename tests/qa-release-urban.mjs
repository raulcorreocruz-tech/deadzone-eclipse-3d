import playwright from 'playwright';
import assert from 'node:assert/strict';
const {chromium}=playwright;
const base=process.env.DZ_URL||'http://127.0.0.1:18822/';
const executablePath=process.env.DZ_CHROME_PATH||undefined;
const expected=['street-light','traffic-barrier','broken-pallet','fire-hydrant'];
const browser=await chromium.launch({executablePath,headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage']});
try {
 for(const mode of ['desktop','android','urban-fallback']){
  const mobile=mode==='android',fallback=mode==='urban-fallback';
  const context=await browser.newContext({viewport:mobile?{width:915,height:412}:{width:1280,height:720},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:mobile?2:1,serviceWorkers:'block'});
  try {
   // Local QA must not open production rooms or mutate live data.
   await context.routeWebSocket(/^wss?:\/\//,route=>route.close());
   const page=await context.newPage(),errors=[],served=new Set();
   page.on('pageerror',e=>errors.push(String(e)));
   page.on('response',r=>{if(r.status()===200&&r.headers()['content-type']==='model/gltf-binary')served.add(new URL(r.url()).pathname);});
   if(fallback)await page.route('**/assets/cc0-urban/**',route=>route.abort());
   await page.goto(base,{waitUntil:'domcontentloaded'});
   const start=page.locator('#start');
   if(mobile)await start.tap();else await start.click();
   await page.waitForFunction(()=>document.querySelector('#mainMenu')?.classList.contains('hidden')&&!!document.querySelector('#game canvas'),null,{timeout:15000});
   await page.waitForFunction(()=>window.__DZ528_STATUS?.installed&&window.__DZ528_STATUS?.visibleProps>0,null,{timeout:15000});
   if(fallback)await page.waitForTimeout(3800);
   else await page.waitForFunction(()=>window.__DZ528_STATUS?.importedProps>=4,null,{timeout:15000});
   const world=await page.evaluate(()=>window.__DZ528_STATUS);
   assert.equal(world.importedProps>0,!fallback);
   if(!fallback)for(const model of expected)assert.ok(served.has('/assets/cc0-urban/'+model+'.glb'),model+' not served');
   if(mobile){
    await page.waitForFunction(()=>typeof window.__DZ546_STATUS?.shots==='number');
    const before=await page.evaluate(()=>window.__DZ546_STATUS.shots);
    const [move,fire]=await Promise.all([page.locator('#movestick').boundingBox(),page.locator('#fire').boundingBox()]);
    assert.ok(move?.width&&fire?.width,'mobile controls missing');
    const cdp=await context.newCDPSession(page);
    const a={x:Math.round(move.x+move.width/2),y:Math.round(move.y+move.height/2),id:11};
    const b={x:Math.round(fire.x+fire.width/2),y:Math.round(fire.y+fire.height/2),id:12};
    const moveTo={...a,x:a.x+16,y:a.y-23};
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[a]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[moveTo]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[moveTo,b]});
    try{
     await page.waitForFunction(n=>window.__DZ546_STATUS.shots>n,before,{timeout:5000});
    }finally{
     await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
     await cdp.detach();
    }
   }
   assert.deepEqual(errors,[]);
   console.log(JSON.stringify({mode,importedProps:world.importedProps,visibleProps:world.visibleProps,version:world.version}));
  }finally{await context.close();}
 }
}finally{await browser.close();}
