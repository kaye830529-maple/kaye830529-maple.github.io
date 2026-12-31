/* 只快取畫面檔和字型，不快取任何帳本資料 */
const V='ledger-40',SHELL=['./','style.css?v=8fe4d33ebe','app.js?v=8674fe6ce5','manifest.webmanifest','icons/cat-192.png','icons/cat-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL.map(x=>new Request(x,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('ledger-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET')return;
  const font=/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if(u.origin!==location.origin&&!font)return;
  const key=e.request.mode==='navigate'?'./':e.request;
  if(font||u.pathname.includes('/fest/')){e.respondWith(caches.match(e.request).then(h=>h||fetch(e.request).then(r=>{if(r.ok||font){const c=r.clone();caches.open(V).then(x=>x.put(e.request,c))}return r})));return}
  e.respondWith(fetch(u.href,{cache:'no-cache'}).then(r=>{if(r.ok){const c=r.clone();e.waitUntil(caches.open(V).then(x=>x.put(key,c)))}return r}).catch(()=>caches.match(key)))});
