const version='disciplina-v1',files=['./','index.html','plan.dat','unlock.js','style.css','manifest.webmanifest','icon.svg','icon.png','ridge.svg']
self.oninstall=e=>e.waitUntil(caches.open(version).then(c=>c.addAll(files)).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(self.clients.claim())
self.onfetch=e=>{if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))e.respondWith(caches.open(version).then(async c=>(await c.match(e.request,{ignoreSearch:true}))||await fetch(e.request)))}
