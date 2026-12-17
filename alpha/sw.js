const tag='6d0da6df38a5ccb8',cacheName='frontline-alpha-'+tag;
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url);
 if(e.request.method!=='GET'||url.origin!==self.location.origin||!url.href.startsWith(self.registration.scope))return;
 const path=url.pathname.slice(new URL(self.registration.scope).pathname.length);
 if(!path||path==='index.html'||path.startsWith('game-')||path==='sw.js')return;
 e.respondWith((async()=>{
   const cache=await caches.open(cacheName);
   const hit=await cache.match(new URL(path,self.registration.scope).href);
   if(hit)return hit;
   if(path==='play.html')return Response.redirect(self.registration.scope+url.search);
   if(path.startsWith('assets/')||path.startsWith('community/'))return new Response('Reopen your alpha invitation.',{status:403});
   return fetch(new URL('/'+path+url.search,self.location.origin));
 })());
});
