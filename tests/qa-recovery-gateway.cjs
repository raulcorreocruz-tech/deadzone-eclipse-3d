'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(require('node:path').join(__dirname,'..','rescue-gateway.cjs'),'utf8');
new vm.Script(source,{filename:'rescue-gateway.cjs'});
assert(source.includes('DEAD_ZONE_RECOVERY_GATEWAY_544'));
assert(source.includes("localCoop.attach(ws)"));
assert(source.includes("'/api/live-rooms'"));
assert(source.includes("type:'dz544CashResult'"));
assert(source.includes("type:'dz544Fx'"));
assert(source.includes("const v544=JSON.parse"));
console.log('GATEWAY SOURCE QA PASSED');
// Render must verify real create/join/start/snapshot/FX WebSocket flows before deploying.
const cp=require('node:child_process');
const result=cp.spawnSync(process.execPath,[require('node:path').join(__dirname,'qa-local-coop.cjs')],{stdio:'inherit',timeout:20000});
assert.equal(result.status,0,'Cooperative lobby integration test failed: '+(result.error?.message||result.signal||''));
console.log('GATEWAY MULTIPLAYER QA PASSED');
