/* node tests/cloud-checks.js — mock service, no network or credentials required. */
(async function(){
'use strict';
const fs=await import('node:fs/promises'),vm=await import('node:vm'),assert=(await import('node:assert/strict')).default;
const root=process.cwd(),read=p=>fs.readFile(root+'/'+p,'utf8'),context={window:{}};
for(const file of ['data/game.js','data/supplement.js','core.js','cloud.js'])vm.runInNewContext(await read(file),context);
const {LG:C,LGCloud:Cloud}=context.window;
const clone=v=>JSON.parse(JSON.stringify(v));
const empty=()=>clone(C.EMPTY());
const caught=id=>{const s=empty();s.caught[id]=true;return s;};
let count=0;
async function test(name,fn){try{await fn();count++;}catch(error){error.message=name+': '+error.message;throw error;}}
function fixture(local=empty(),row=null){let current=local,remote=row,statuses=[],writes=[];const opts={get:()=>clone(current),apply:s=>{current=clone(s);},read:async()=>clone(remote),write:async(progress,expected)=>{writes.push({progress:clone(progress),expected});remote={progress:clone(progress),revision:expected+1};return remote;},onStatus:s=>statuses.push(s)};return {opts,create:()=>Cloud.createSync({...opts,read:(...a)=>opts.read(...a),write:(...a)=>opts.write(...a)}),get:()=>current,set:s=>{current=s;},remote:s=>{remote=s;},statuses,writes};}
await test('New accounts save existing guest progress',async()=>{const f=fixture(caught(25)),s=f.create();await s.load();assert.equal(f.writes.length,1);assert(f.writes[0].progress.caught[25]);assert.equal(f.writes[0].expected,0);});
await test('Cloud restores onto an empty device without uploading an empty save',async()=>{const f=fixture(empty(),{progress:caught(133),revision:4}),s=f.create();await s.load();assert(f.get().caught[133]);assert.equal(f.writes.length,0);assert(s.ready);});
await test('Different nonempty saves require an explicit choice',async()=>{const f=fixture(caught(25),{progress:caught(133),revision:4}),s=f.create();await s.load();assert.equal(f.statuses.at(-1).mode,'conflict');await s.save();assert.equal(f.writes.length,0);await s.resolve('cloud');assert(f.get().caught[133]);assert(!f.get().caught[25]);});
await test('Choosing device progress uses the fetched revision',async()=>{const f=fixture(caught(25),{progress:caught(133),revision:4}),s=f.create();await s.load();await s.resolve('device');assert(f.writes[0].progress.caught[25]);assert.equal(f.writes[0].expected,4);});
await test('Repeated saves serialize and retain edits made during a request',async()=>{const f=fixture(empty(),{progress:empty(),revision:2}),s=f.create();await s.load();let finish,started;const gate=new Promise(r=>started=r);f.opts.write=async(progress,expected)=>{f.writes.push({progress:clone(progress),expected});if(f.writes.length===1){started();await new Promise(r=>finish=r);}return {progress,revision:expected+1};};f.set(caught(25));const first=s.save();await gate;f.set(caught(133));const second=s.save();finish();await Promise.all([first,second]);assert.equal(f.writes.length,2);assert.equal(f.writes[0].expected,2);assert.equal(f.writes[1].expected,3);assert(f.writes[1].progress.caught[133]);});
await test('An initial read error never overwrites the cloud',async()=>{const f=fixture(caught(25));f.opts.read=async()=>{throw Error('Offline');};const s=f.create();await s.load();await s.save();assert.equal(f.writes.length,0);assert.equal(f.statuses.at(-1).mode,'error');assert(f.get().caught[25]);});
await test('A revision conflict pauses autosave',async()=>{const f=fixture(empty(),{progress:empty(),revision:2}),s=f.create();await s.load();f.opts.write=async()=>{throw Object.assign(Error('Newer save'),{code:'40001'});};f.set(caught(25));await s.save();assert(!s.ready);assert.equal(f.statuses.at(-1).mode,'stale');assert(f.get().caught[25]);});
await test('Disposed sessions ignore in-flight cloud results',async()=>{const f=fixture(),s=f.create();let finish;f.opts.read=()=>new Promise(r=>finish=r);const load=s.load();s.dispose();finish({progress:caught(150),revision:4});await load;assert(!f.get().caught[150]);assert.equal(f.writes.length,0);});
await test('Malformed cloud saves do not replace local progress',async()=>{const f=fixture(caught(25),{progress:{version:2},revision:1}),s=f.create();await s.load();assert.equal(f.statuses.at(-1).mode,'error');assert(f.get().caught[25]);assert.equal(f.writes.length,0);});
await test('Property insertion order does not trigger false conflicts',async()=>{const a=caught(25);a.caught[133]=true;const b=caught(133);b.caught[25]=true;const f=fixture(a,{progress:b,revision:1}),s=f.create();await s.load();assert.equal(f.statuses.at(-1).mode,'saved');assert.equal(f.writes.length,0);});
await test('Edits made while loading are preserved for conflict resolution',async()=>{const f=fixture(),s=f.create();let finish;f.opts.read=()=>new Promise(r=>finish=r);const load=s.load();f.set(caught(25));finish({progress:caught(133),revision:3});await load;assert.equal(f.statuses.at(-1).mode,'conflict');assert(f.get().caught[25]);});
console.log(JSON.stringify({passed:count,suite:'cloud sync and authentication'}));
})();
