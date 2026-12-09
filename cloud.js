/* Revision-aware sync, independent of the SDK and DOM so races can be tested. */
(function(global){
'use strict';
const canonical=value=>JSON.stringify(value,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
function meaningful(s){return !!s.characterName||s.starter!=='BULBASAUR'||['caught','items','steps','trainers','visited','skipped','capabilities','badges','bagDelta'].some(k=>Object.keys(s[k]||{}).length);}
function createSync({read,write,get,apply,onStatus}){
 let disposed=false,ready=false,revision=0,baseline='',pending=false,running=null,remote=null,loadNumber=0;
 const status=(mode,message)=>{if(!disposed)onStatus({mode,message,remote});};
 const valid=raw=>global.LG.validate(raw);
 async function load({inspect=false}={}){
  if(disposed)return;
  if(running)await running;
  if(disposed)return;
  const number=++loadNumber;ready=false;status('loading','Checking your cloud progress…');
  try{
   const row=await read();if(disposed||number!==loadNumber)return;
   remote=row?{...row,progress:valid(row.progress)}:null;
   revision=remote?.revision||0;
   if(inspect){status('choose',remote?'Your saved journey is ready.':'Start a new journey or import a backup.');return;}
   const current=valid(get());
   if(remote&&canonical(remote.progress)!==canonical(current)&&meaningful(current)){
    status('conflict','This device and your account have different progress. Choose which save to continue. Export a backup first if you want to keep both.');return;
   }
   if(remote){apply(remote.progress);baseline=canonical(remote.progress);ready=true;status('saved','Progress saved to your account');}
   else {baseline='';ready=true;await save();}
  }catch(error){if(!disposed&&number===loadNumber)status('error','Cloud unavailable. Your progress is kept on this device. '+error.message);}
 }
 async function pump(){
  while(pending&&ready&&!disposed){
   pending=false;const snapshot=valid(get()),fingerprint=canonical(snapshot);
   if(fingerprint===baseline){status('saved','Progress saved to your account');continue;}
   status('saving','Saving to your account…');
   try{
    const row=await write(snapshot,revision);if(disposed)return;
    revision=row.revision;baseline=fingerprint;remote={...row,progress:snapshot};
    if(canonical(get())!==baseline)pending=true;
    status('saved','Progress saved to your account');
   }catch(error){if(disposed)return;ready=false;
    status(error.code==='40001'?'stale':'error',error.code==='40001'?'Your cloud save changed on another device. Check cloud progress to choose which save to use.':'Cloud save failed. Your progress is kept on this device. '+error.message);
   }
  }
 }
 async function save(){if(!ready||disposed)return;pending=true;if(!running){running=pump();try{await running;}finally{running=null;}}else await running;}
 async function resolve(choice){
  if(disposed||!remote)return;
  if(choice==='cloud'){apply(remote.progress);baseline=canonical(remote.progress);ready=true;status('saved','Cloud progress restored on this device');}
  else if(choice==='device'){baseline='';ready=true;await save();}
 }
 function continueCloud(){
  if(disposed||!remote)return false;
  apply(remote.progress);baseline=canonical(remote.progress);ready=true;status('saved','Progress saved to your account');return true;
 }
 async function replaceSave(progress){
  if(disposed)return false;if(running)await running;if(disposed)return false;
  const snapshot=valid(progress);ready=false;status('saving','Saving your journey…');
  try{const row=await write(snapshot,revision);if(disposed)return false;
   remote={...row,progress:snapshot};revision=row.revision;baseline=canonical(snapshot);apply(snapshot);ready=true;status('saved','Progress saved to your account');return true;
  }catch(error){if(!disposed)status(error.code==='40001'?'stale':'error',error.code==='40001'?'Your cloud save changed. Check for saves again before replacing it.':'Could not save your journey. Please try again. '+error.message);return false;}
 }
 return {load,save,resolve,continueCloud,replaceSave,get remote(){return remote;},dispose(){disposed=true;ready=false;loadNumber++;},get ready(){return ready;}};
}
global.LGCloud={createSync,canonical,meaningful};
})(typeof window!=='undefined'?window:globalThis);
