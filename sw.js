/* Only cache the application shell. Never cache or prefetch third-party maps or private trip files. */
const CACHE = 'roam-shell-12-2';
const root = self.registration.scope;
const shell = ['index.html','manifest.json','icon-192.png','icon-512.png','apple-touch-icon.png'].map(f=>new URL(f,root).href);
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(shell)));
});
self.addEventListener('activate', event => {
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(k=>k.startsWith('roam-shell-')&&k!==CACHE).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const req=event.request, url=new URL(req.url);
  if(req.method!=='GET'||url.origin!==self.location.origin||!url.href.startsWith(root))return;
  if(req.mode==='navigate' && [new URL(root).pathname,new URL('index.html',root).pathname].includes(url.pathname)){
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE);
      // Prefer the versioned shell so the cached HTML and service worker always match.
      const cached=await cache.match(shell[0]);
      return cached||fetch(req);
    })());return;
  }
  if(shell.includes(url.href))event.respondWith(caches.match(req).then(r=>r||fetch(req)));
});
