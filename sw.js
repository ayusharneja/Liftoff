// App files: network first so updates arrive, cache when offline. Form model and fonts: cache first.
const V='dugout-2',BIG='dugout-model-1';
const SHELL=['./','index.html','style.css','manifest.webmanifest','js/app.js','js/ranks.js','js/program.js','js/form.js','js/camera.js','js/body.js','data/exercises.json','icons/icon-180.png','icons/icon-192.png','fonts/barlow-latin-400-normal.woff2','fonts/barlow-latin-600-normal.woff2','fonts/barlow-condensed-latin-600-normal.woff2','fonts/barlow-condensed-latin-800-normal.woff2'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('dugout-')&&n!==V&&n!==BIG).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const big=/\/(vendor|fonts)\//.test(u.pathname);
  e.respondWith((async()=>{
    const c=await caches.open(big?BIG:V),hit=await caches.match(e.request,{ignoreSearch:true});
    if(big&&hit)return hit;
    try{const ctl=new AbortController(),tm=!big&&hit?setTimeout(()=>ctl.abort(),2500):0;const r=await fetch(e.request,{signal:ctl.signal});clearTimeout(tm);if(r.ok)c.put(e.request,r.clone());return r}
    catch(err){if(hit)return hit;if(e.request.mode==='navigate')return caches.match('index.html');throw err}
  })());
});
