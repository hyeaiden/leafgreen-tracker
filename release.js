/* Discard development-only browser saves and sessions before the first public release.
   Production writes use progress.v2 and auth.release1, so this never clears a public save. */
(function(){
'use strict';
try{
 const keys=[];for(let i=0;i<localStorage.length;i++)keys.push(localStorage.key(i));
 for(const key of keys)if(key&&(key==='hyeaiden.leafgreen.progress.v1'||key.startsWith('hyeaiden.leafgreen.progress.v1.')||/^leafgreen\.supabase\.auth(?:$|-)/.test(key)))localStorage.removeItem(key);
 sessionStorage.removeItem('leafgreen.auth.return');
}catch(_){/* The sign-in page reports unavailable storage if persistence fails. */}
})();
