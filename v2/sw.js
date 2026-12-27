// Guarda la pàgina al mòbil perquè s'obri sense cobertura. Primer prova la xarxa. No desa mai cap dada de ningú.
const N='pf-v13',F=['./','index.html','app.css?v=13','figs.js?v=13','core.js?v=13','player.js?v=13','coach.js?v=13','dies.js?v=13','sessio.js?v=13','staff.js?v=13','start.js?v=13','exercicis.json?v=13','icon.png','icon-512.png','escut.png','escut-blanc.png','manifest.json','fonts/barlow-latin-400-normal.woff2','fonts/barlow-latin-600-normal.woff2','fonts/barlow-condensed-latin-700-normal.woff2'];
self.addEventListener('install',e=>e.waitUntil(caches.open(N).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('pf-v')&&x!=N).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!='GET'||new URL(e.request.url).origin!=location.origin)return;
  const saved=()=>caches.match(e.request,{ignoreSearch:e.request.mode=='navigate'}).then(r=>r||Promise.reject());
  const net=fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const c=r.clone();e.waitUntil(caches.open(N).then(x=>x.put(e.request,c)))}return r});
  const slow=new Promise(r=>setTimeout(r,4000)).then(saved);
  e.respondWith(Promise.any([net,slow]).catch(()=>saved()).catch(()=>Response.error()));
});
