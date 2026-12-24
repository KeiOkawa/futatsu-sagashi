// オフライン用。ゲーム本体を端末に保存し、次からは通信なしで開く
const GAME='futatsu-game-8083261821', FONTS='futatsu-fonts';
const FILES=['./','manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable.png','apple-touch-icon.png'];
const isFont=u=>/^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(u);
self.addEventListener('install',e=>e.waitUntil(caches.open(GAME).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
// 同じ github.io にある ほかのアプリの保存には触らない
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('futatsu-game-')&&n!==GAME).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request; if(r.method!=='GET')return;
  if(isFont(r.url)){
    e.respondWith(caches.open(FONTS).then(async c=>{const hit=await c.match(r.url);if(hit)return hit;const f=await fetch(r);if(f.ok)c.put(r.url,f.clone());return f}));
  }else if(r.url.startsWith(self.registration.scope)){
    e.respondWith(caches.open(GAME).then(async c=>(await c.match(r.mode==='navigate'?'./':r,{ignoreSearch:true}))||fetch(r)));
  }
});
// 最初に開いたときに使った文字の形も保存する。終わったら知らせる
self.addEventListener('message',e=>{
  if(!Array.isArray(e.data?.fonts))return;
  e.waitUntil(caches.open(FONTS).then(async c=>{
    const done=await Promise.all(e.data.fonts.filter(isFont).map(async u=>{if(await c.match(u))return true;try{const f=await fetch(u,{mode:'cors'});if(!f.ok)return false;await c.put(u,f);return true}catch{return false}}));
    e.ports[0]?.postMessage(done.every(Boolean));
  }));
});
