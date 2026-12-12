const V="v60",SHELL_C="shell-"+V,DATA="lernapp-data";
const SHELL=["./","index.html","manifest.webmanifest","icons/icon-192.png","icons/icon-512.png","icons/apple-touch-icon.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(SHELL_C).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:"reload"})))));self.skipWaiting()});
// alte Shell-Caches löschen, Inhalte (lernapp-data) bleiben erhalten
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==SHELL_C&&k!==DATA).map(k=>caches.delete(k)))));self.clients.claim()});
const timeout=(p,ms)=>Promise.race([p,new Promise((_,j)=>setTimeout(()=>j(new Error("timeout")),ms))]);
self.addEventListener("fetch",e=>{
  const r=e.request;if(r.method!=="GET")return;
  const u=new URL(r.url);if(u.origin!==location.origin)return;
  // frische Kopie vom Abgleich: immer Netz
  if(u.searchParams.has("fresh"))return;
  const isContent=u.pathname.includes("/content/")&&!u.pathname.endsWith("/files.json");
  if(isContent){
    // Inhalte: zuerst aus dem Offline-Speicher, sonst Netz (und merken)
    e.respondWith(caches.open(DATA).then(c=>c.match(u.origin+u.pathname).then(hit=>hit||fetch(r).then(res=>{if(res.ok)c.put(u.origin+u.pathname,res.clone());return res}))));
    return;
  }
  // App selbst und files.json: Netz zuerst (max. 4 s), sonst Cache
  e.respondWith(timeout(fetch(u.href,{cache:"no-cache",credentials:"same-origin"}),4000).then(res=>{if(res.ok){const cp=res.clone();caches.open(u.pathname.endsWith("/files.json")?DATA:SHELL_C).then(c=>c.put(u.origin+u.pathname,cp))}return res})
    .catch(()=>caches.match(u.origin+u.pathname,{ignoreSearch:true}).then(h=>h||caches.match(r,{ignoreSearch:true}))));
});
