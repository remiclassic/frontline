export const release='1.0.0-alpha.1.6';
let stale=false;
export const needsRefresh=()=>stale;
export function watchRelease(){
 if(!import.meta.env.PROD||location.pathname!=='/play.html')return;
 // Remove only retired invitation caches. Never touch Captain storage.
 if('serviceWorker' in navigator)void navigator.serviceWorker.getRegistrations().then(async registrations=>{
   for(const worker of registrations)if(worker.scope===location.origin+'/alpha/')await worker.unregister();
   if('caches' in window)for(const key of await caches.keys())if(/^frontline-alpha-[a-f0-9]{16}$/.test(key))await caches.delete(key);
 }).catch(()=>{});
 let last=-Infinity;
 async function check(){
   if(document.hidden||stale||performance.now()-last<60000)return;
   last=performance.now();
   try{
     const response=await fetch('./version.json',{cache:'no-store',signal:AbortSignal.timeout(5000)});
     if(!response.ok)return;
     const data=await response.json();
     if(!Number.isSafeInteger(data.protocol)||typeof data.version!=='string'||data.version===release)return;
     stale=data.protocol!==1;
     const button=document.createElement('button');
     button.textContent='Update available · Refresh after play';
     button.style.cssText='position:fixed;right:8px;bottom:8px;z-index:10000;background:#18252a;color:#fff;border:1px solid #d9bc79;padding:10px;border-radius:6px';
     button.onclick=()=>{if(confirm('Refresh Frontline? This will leave your current session.'))location.reload()};
     document.body.append(button);
     clearInterval(timer);
     document.removeEventListener('visibilitychange',check);
   }catch{/* Offline play remains available. */}
 }
 const timer=setInterval(check,300000);
 document.addEventListener('visibilitychange',check);
 void check();
}
