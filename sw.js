const CACHE='italy-demo-v37';
const ASSETS=['./','./index.html','./src/guide.css?v=20270101-26','./src/expenses.css?v=20270101-26','./src/journal.css?v=20270101-26','./src/theme.css?v=20270101-26','./src/app-shell.css?v=20270101-26','./src/bridge.css?v=20270101-26','./src/place-language.mjs?v=20270101-26','./src/app-shell.mjs?v=20270101-26','./src/album.mjs?v=20270101-26','./src/expense-scope.mjs?v=20270101-26','./src/app.mjs?v=20270101-26','./src/trip-tools.mjs?v=20270101-26','./src/dashboard.mjs?v=20270101-4','./src/guide.mjs?v=20261231-9','./src/timeline.mjs?v=20261231-9','./src/travel.mjs?v=20270101-26','./src/expense.mjs?v=20270101-26','./src/preferences.mjs?v=20270101-26','./src/assistant.mjs?v=20270101-26','./manifest.webmanifest','./icon.svg'];
const urls=ASSETS.map(a=>new URL(a,self.registration.scope).href);
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('italy-demo-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==self.location.origin)return;
const navigation=e.request.mode==='navigate'&&[new URL('./',self.registration.scope).pathname,new URL('./index.html',self.registration.scope).pathname,...['expenses','login','booking','journal'].map(n=>new URL('./'+n+'.html',self.registration.scope).pathname)].includes(u.pathname);
if(navigation){e.respondWith(fetch(e.request).catch(()=>caches.open(CACHE).then(c=>c.match(new URL('./index.html',self.registration.scope).href)).then(r=>r||Response.error())));return;}
if(!urls.includes(u.href))return;
e.respondWith(caches.open(CACHE).then(c=>c.match(e.request)).then(r=>r||fetch(e.request)));
});
