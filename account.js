(function(){
'use strict';
const $=s=>document.querySelector(s),dialog=$('#account-dialog'),J=window.JOURNAL,C=window.LG;
let client=null,userId,sessionGeneration=0,sync=null,unsubscribe=null,timer=null,busy=false,selected=false,checked=false,remoteRow=null,authQueue=Promise.resolve();
const login=$('#account-signin');$('#entry-login').appendChild(login);login.hidden=false;
$('#entry-sprite').src='data:image/png;base64,'+window.SPRITES[133];
$('#starter-choices').innerHTML=[['BULBASAUR',1,'Bulbasaur'],['CHARMANDER',4,'Charmander'],['SQUIRTLE',7,'Squirtle']].map(([key,id,name])=>'<label class="starter-choice"><input type="radio" name="run-starter" value="'+key+'" required><img src="data:image/png;base64,'+window.SPRITES[id]+'" width="80" height="80" alt=""><strong>'+name+'</strong></label>').join('');
const setMessage=text=>{$('#account-status').textContent=text;$('#entry-status').textContent=text;};
function open(){if(selected&&!dialog.open)dialog.showModal();}
function closeDialogs(){document.querySelectorAll('dialog[open]').forEach(el=>el.close());}
function gate(){selected=false;J.setActive(false);$('#entry-screen').hidden=false;closeDialogs();document.title='Your journey · LeafGreen';}
function enter(){selected=true;J.setActive(true);$('#entry-screen').hidden=true;closeDialogs();}
function enabled(value){for(const id of ['account-email-send','account-google','account-github'])$('#'+id).disabled=!value;}
function saveButtons(){for(const id of ['save-new','save-import'])$('#'+id).disabled=!checked||busy;$('#save-continue').disabled=!checked||!remoteRow||busy;$('#entry-retry').disabled=busy;}
function rememberRoute(){try{sessionStorage.setItem('leafgreen.auth.return.release1',location.hash);}catch(_){}return location.origin+location.pathname;}
function showSync({mode,message,remote}){
 remoteRow=remote;
 $('#account-sync-status').textContent=message;
 $('#account-conflict').hidden=mode!=='conflict';
 $('#account-sync').disabled=mode==='loading'||mode==='saving';
 $('#account-use-cloud').disabled=mode!=='conflict';$('#account-use-device').disabled=mode!=='conflict';
 $('#account-open').textContent=mode==='error'||mode==='stale'?'Account · sync paused':'Account';
 if(!selected){
  $('#entry-status').textContent=message;
  if(mode==='choose'){checked=true;$('#continue-description').textContent=remote?((remote.progress.characterName||'Your saved journey')+' · '+remote.progress.starter.toLowerCase()):'No saved journey yet.';}
  if(['loading','saving','error','stale'].includes(mode))checked=false;
  saveButtons();
 }
 if(mode==='conflict')open();
}
function restoreRoute(){try{const previous=sessionStorage.getItem('leafgreen.auth.return.release1');sessionStorage.removeItem('leafgreen.auth.return.release1');if(previous&&/^#(walkthrough(?:\/[A-Z0-9_]+)?|bag|summary|pokemon(?:\/\d+)?)$/.test(previous))location.hash=previous;}catch(_){} }
async function sessionChanged(session){
 const nextId=session?.user?.id||null;if(nextId===userId)return;
 const generation=++sessionGeneration;
 clearTimeout(timer);sync?.dispose();unsubscribe?.();sync=null;unsubscribe=null;checked=false;remoteRow=null;userId=nextId;
 gate();J.selectAccount(nextId);
 login.hidden=!!nextId;$('#entry-saves').hidden=!nextId;$('#account-signedin').hidden=!nextId;$('#account-conflict').hidden=true;
 $('#entry-title').textContent=nextId?'Your next chapter.':'Your journey starts here.';
 $('#entry-description').textContent=nextId?'Continue your adventure, start fresh, or bring a backup along.':'Sign in to keep every catch, discovery and little adventure together.';
 if(!nextId){setMessage('Choose email, Google or GitHub to continue.');$('#account-open').textContent='Sign in';saveButtons();return;}
 $('#account-identity').textContent='Signed in as '+(session.user.email||'a player');$('#account-status').textContent='';
 const engine=window.LGCloud.createSync({
  get:J.snapshot,apply:J.replace,onStatus:showSync,
  async read(){const {data,error}=await client.from('leafgreen_saves').select('progress,revision,updated_at').eq('user_id',nextId).maybeSingle();if(error)throw error;return data;},
  async write(progress,revision){const {data,error}=await client.rpc('save_leafgreen_progress',{p_progress:progress,p_expected_revision:revision}).single();if(error)throw error;return data;}
 });
 sync=engine;unsubscribe=J.subscribe(()=>{clearTimeout(timer);if(selected)timer=setTimeout(()=>{if(generation===sessionGeneration)engine.save();},600);});
 // Checking for a save must never create one or upload a browser's old guest progress.
 await engine.load({inspect:true});
}
async function action(fn){if(busy||!client)return false;busy=true;enabled(false);saveButtons();$('#account-status').textContent='';try{return await fn();}catch(error){setMessage(error.message||'Could not complete this action. Please try again.');return false;}finally{busy=false;enabled(true);saveButtons();}}
async function signout(){await action(async()=>{clearTimeout(timer);if(selected&&sync?.ready)await sync.save();const {error}=await client.auth.signOut({scope:'local'});if(error)throw error;await sessionChanged(null);});}
$('#account-open').addEventListener('click',open);
$('#account-email-form').addEventListener('submit',event=>{event.preventDefault();if(!$('#account-email-form').reportValidity())return;action(async()=>{const email=$('#account-email').value.trim();const {error}=await client.auth.signInWithOtp({email,options:{emailRedirectTo:rememberRoute()}});if(error)throw error;setMessage('Check your email for a sign-in link. Open it in this browser to continue.');});});
for(const provider of ['google','github'])$('#account-'+provider).addEventListener('click',()=>action(async()=>{const {error}=await client.auth.signInWithOAuth({provider,options:{redirectTo:rememberRoute()}});if(error)throw error;}));
$('#account-signout').addEventListener('click',signout);$('#entry-signout').addEventListener('click',signout);
$('#account-sync').addEventListener('click',()=>action(()=>sync?.load()));
$('#account-use-cloud').addEventListener('click',()=>action(()=>sync?.resolve('cloud')));
$('#account-use-device').addEventListener('click',()=>action(()=>sync?.resolve('device')));
$('#account-save-menu').addEventListener('click',()=>action(async()=>{clearTimeout(timer);if(sync?.ready)await sync.save();if(!sync?.ready)return;gate();await sync.load({inspect:true});}));
$('#entry-retry').addEventListener('click',()=>action(()=>sync?.load({inspect:true})));
$('#save-continue').addEventListener('click',()=>action(async()=>{if(!sync||!checked)return;await sync.load({inspect:true});if(checked&&sync.continueCloud()){enter();restoreRoute();}}));
$('#save-new').addEventListener('click',()=>{if(!userId||!checked||busy)return;$('#new-save-form').reset();$('#new-save-message').textContent='';$('#new-save-dialog').showModal();});
$('#new-save-form').addEventListener('submit',event=>{event.preventDefault();if(!userId||!sync||!checked||!$('#new-save-form').reportValidity())return;
 const name=$('#character-name').value.trim(),starter=document.querySelector('input[name="run-starter"]:checked')?.value;
 if(!name||name.length>24||/[\u0000-\u001f\u007f]/.test(name)){ $('#new-save-message').textContent='Enter a character name of 1–24 characters.';return;}
 if(!['BULBASAUR','CHARMANDER','SQUIRTLE'].includes(starter))return;
 if(remoteRow&&!confirm('Start a new journey? This will overwrite the existing save in your account. Export a backup first if you want to keep it.'))return;
 action(async()=>{const fresh=C.EMPTY();fresh.characterName=name;fresh.starter=starter;$('#new-save-confirm').disabled=true;
  try{if(await sync.replaceSave(fresh)){location.hash='walkthrough/PALLET_TOWN';enter();}else $('#new-save-message').textContent=$('#entry-status').textContent;}
  finally{$('#new-save-confirm').disabled=false;}
 });
});
async function importFile(file){
 if(!file)return false;if(!userId||!sync)throw Error('Sign in before importing.');
 const generation=sessionGeneration;if(file.size>2000000)throw Error('That file is too large for a tracker save.');
 const incoming=C.validate(JSON.parse(await file.text()));if(generation!==sessionGeneration)return false;
 return action(async()=>{
  const engine=sync;if(selected&&engine.ready){clearTimeout(timer);await engine.save();}
  if(!selected&&!checked)throw Error('Check for existing saves before importing.');
  if(remoteRow&&!confirm('Import this backup? This will overwrite the existing save in your account. Export a backup first if you want to keep it.'))return false;
  const saved=await engine.replaceSave(incoming);if(generation!==sessionGeneration)return false;
  if(saved){enter();$('#backup-message').textContent='Backup imported and saved to your account.';return true;}
  $('#backup-message').textContent=$('#account-sync-status').textContent;return false;
 });
}
window.ACCOUNT_FLOW={importFile};
$('#save-import').addEventListener('click',()=>{if(userId&&checked&&!busy)$('#entry-import-file').click();});
$('#entry-import-file').addEventListener('change',async event=>{try{await importFile(event.target.files[0]);}catch(error){setMessage('Could not import: '+error.message);}finally{event.target.value='';}});
window.addEventListener('online',()=>sync?.load({inspect:!selected}));
function loadSDK(){return new Promise((resolve,reject)=>{if(window.supabase?.createClient){resolve(window.supabase);return;}const script=document.createElement('script');script.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/dist/umd/supabase.js';script.crossOrigin='anonymous';const timeout=setTimeout(()=>reject(Error('Sign-in could not load. Check your connection and refresh to try again.')),20000);script.onload=()=>{clearTimeout(timeout);window.supabase?.createClient?resolve(window.supabase):reject(Error('Sign-in is unavailable. Please refresh to try again.'));};script.onerror=()=>{clearTimeout(timeout);reject(Error('Sign-in could not load. Please check your connection and refresh.'));};document.head.appendChild(script);});}
async function start(){
 J.setActive(false);enabled(false);
 const config=window.SUPABASE_CONFIG||{};
 if(!config.url||!config.publishableKey){setMessage('Sign-in is being set up. Please check back soon.');return;}
 try{
  const url=new URL(config.url);if(url.protocol!=='https:')throw Error('Account service requires HTTPS.');const key=config.publishableKey;
  if(!key.startsWith('sb_publishable_')){let role;try{role=JSON.parse(atob(key.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).role;}catch(_){}if(role!=='anon')throw Error('Account service needs a public publishable key.');}
  const sdk=await loadSDK();client=sdk.createClient(config.url,key,{auth:{flowType:'pkce',persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,storageKey:'leafgreen.supabase.auth.release1'}});
  client.auth.onAuthStateChange((event,session)=>{setTimeout(()=>{authQueue=authQueue.then(()=>sessionChanged(session)).catch(error=>setMessage(error.message));},0);});
  const {data,error}=await client.auth.getSession();if(error)throw error;await sessionChanged(data.session);enabled(true);
 }catch(error){setMessage(error.message||'Sign-in is unavailable. Please refresh to try again.');}
}
start();
})();
