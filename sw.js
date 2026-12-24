const version='disciplina-v20',files=['./','index.html','plan.dat','unlock.js','features.js','style.css','interface.css','manifest.webmanifest','icon.svg','icon.png','ridge.svg']
self.oninstall=e=>e.waitUntil(caches.open(version).then(c=>c.addAll(files.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(Promise.all([self.clients.claim(),caches.delete('disciplina-v19')]))
self.onfetch=e=>{if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))e.respondWith(caches.open(version).then(async c=>(await c.match(e.request,{ignoreSearch:true}))||await fetch(e.request)))}
