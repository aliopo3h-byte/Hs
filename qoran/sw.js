const VERSION='qoran-web-d0cfaad930', READER='qoran-reader-text-v1', OFFLINE='qoran-v2-downloads';
const BASE='/qoran/';
const PRECACHE=["/qoran/edition/shrine.svg","/qoran/edition/book.svg","/qoran/edition/dusk.svg","/qoran/edition/tiles.svg","/qoran/_next/static/chunks/4253-99318b8e4bd40c4c.js","/qoran/_next/static/chunks/735-700b1738e4bb7621.js","/qoran/_next/static/chunks/app/(ar)/page-3b12b405b7ac5f6b.js","/qoran/_next/static/chunks/5292-6a4c63e86514eb5b.js","/qoran/_next/static/chunks/2439-c46650d8385c5cef.js","/qoran/_next/static/chunks/9375.8541c4d96a7dcfc4.js","/qoran/_next/static/chunks/webpack-8557c248c126285f.js","/qoran/_next/static/chunks/4144-51dc8363e9d4c1a7.js","/qoran/_next/static/chunks/5970-f542be2e6729d0ad.js","/qoran/_next/static/chunks/9035-a40ea9de1395c447.js","/qoran/_next/static/chunks/2071-06f35fbf08b36c91.js","/qoran/_next/static/chunks/7374-c8003695ca0685a6.js","/qoran/_next/static/css/e079ad5b2fa3f7ca.css","/qoran/fonts/Tajawal-Bold.ttf","/qoran/fonts/Tajawal-Black.ttf","/qoran/images/icon-192.png","/qoran/videos/","/qoran/duas/","/qoran/poems/","/qoran/edition/LICENSE-duas.txt","/qoran/fonts/Amiri-Regular.ttf","/qoran/fonts/Tajawal-Regular.ttf","/qoran/_next/static/l95oYgWx3FGMj9x393idH/_buildManifest.js","/qoran/_next/static/l95oYgWx3FGMj9x393idH/_ssgManifest.js","/qoran/_next/static/css/a350dd0958803a68.css","/qoran/_next/static/css/1ba3cb4f560ca65d.css","/qoran/_next/static/chunks/5970-7eb645626f33a2b8.js","/qoran/_next/static/chunks/53c13509-d0388bd282b8fb8a.js","/qoran/_next/static/chunks/2439-cb6264d5341391f4.js","/qoran/_next/static/chunks/795d4814-b12f3ed643e7e408.js","/qoran/_next/static/chunks/4987-d49020eb36cc9303.js","/qoran/_next/static/chunks/2619-38012e79151e370a.js","/qoran/_next/static/chunks/framework-40b3a18ec967a9d5.js","/qoran/_next/static/chunks/735-9b7926c84afba5ab.js","/qoran/_next/static/chunks/5649-29ae98f23c256100.js","/qoran/_next/static/chunks/1356-af7611ec5e0e0ee3.js","/qoran/_next/static/chunks/main-5fa52447ff0375d4.js","/qoran/_next/static/chunks/9c4e2130-ef6140a71fff1be2.js","/qoran/_next/static/chunks/9035-e31ce74d9aad93b5.js","/qoran/_next/static/chunks/4878-58fd33107c9d89ca.js","/qoran/_next/static/chunks/4144-a702a5b0cab4992c.js","/qoran/_next/static/chunks/9375.b805e45d65eea8a5.js","/qoran/_next/static/chunks/5376-9379c07669d2c28f.js","/qoran/_next/static/chunks/231-89817fe040795767.js","/qoran/_next/static/chunks/4253-77c30a4aa461f1db.js","/qoran/_next/static/chunks/3d47b92a-e7e5bac6f5a34b52.js","/qoran/_next/static/chunks/webpack-cfcf28c2f58648e5.js","/qoran/_next/static/chunks/5292-14febe8a4da93e05.js","/qoran/_next/static/chunks/2240.25b4a2e754983c57.js","/qoran/_next/static/chunks/7374-317fd9ead51b5006.js","/qoran/_next/static/chunks/3501-b0e71f201511ac44.js","/qoran/_next/static/chunks/main-app-3b6f66a90460f583.js","/qoran/_next/static/chunks/8e1d74a4-59aeac2bdfb489ca.js","/qoran/_next/static/chunks/1255-f75e7bcf1a314cd1.js","/qoran/_next/static/chunks/2071-f9ad1e6008626064.js","/qoran/_next/static/chunks/0e762574-9e8d881713f2cfb2.js","/qoran/_next/static/chunks/4bd1b696-f785427dddbba9fb.js","/qoran/_next/static/chunks/ee560e2c-e75ac429f6ed6d18.js","/qoran/_next/static/chunks/polyfills-42372ed130431b0a.js","/qoran/_next/static/chunks/9665-1acddc120d95d7fc.js","/qoran/_next/static/chunks/1880-0ad3194e8db7aec9.js","/qoran/_next/static/media/fullscreen-exit.62bd1028.svg","/qoran/_next/static/media/music-shuffle-disabled.7f19d12a.svg","/qoran/_next/static/media/error.b470a2cf.svg","/qoran/_next/static/media/music-playlist.d3e718be.svg","/qoran/_next/static/media/home.159a70d2.svg","/qoran/_next/static/media/mail.0a63f111.svg","/qoran/_next/static/media/music-backward.03f5b220.svg","/qoran/_next/static/media/music-shuffle.dd4b736b.svg","/qoran/_next/static/media/close.daf6535a.svg","/qoran/_next/static/media/sleep.c9ecddc8.svg","/qoran/_next/static/media/fail.94ac1b18.svg","/qoran/_next/static/media/music-forward.c93c8cab.svg","/qoran/_next/static/chunks/app/error-d9f3be56657dfda7.js","/qoran/_next/static/chunks/app/global-error-9f57f4667486f4b7.js","/qoran/_next/static/chunks/pages/_app-6c8c2371b16a04b8.js","/qoran/_next/static/chunks/pages/_error-94812ad32cad7365.js","/qoran/_next/static/chunks/app/(ar)/not-found-1a942bc57549a41c.js","/qoran/_next/static/chunks/app/(ar)/page-107667b1603b56a2.js","/qoran/_next/static/chunks/app/(ar)/layout-d45835ba55efb9df.js","/qoran/_next/static/chunks/app/robots.txt/route-8533808b28b2a30c.js","/qoran/_next/static/chunks/app/manifest.webmanifest/route-8533808b28b2a30c.js","/qoran/_next/static/chunks/app/_not-found/page-7ec6f1877945590e.js","/qoran/_next/static/chunks/app/sitemap.xml/route-8533808b28b2a30c.js","/qoran/_next/static/chunks/app/(ar)/read/page-068a38fbfc4ce132.js","/qoran/_next/static/chunks/app/(ar)/reciter/page-0b308896682419f6.js","/qoran/_next/static/chunks/app/(ar)/contact/loading-8533808b28b2a30c.js","/qoran/_next/static/chunks/app/(ar)/contact/page-6b8291d083fab9a8.js","/qoran/_next/static/chunks/app/(ar)/offline/page-506ae2c31fe669e4.js","/qoran/_next/static/chunks/app/(ar)/settings/layout-8533808b28b2a30c.js","/qoran/_next/static/chunks/app/(ar)/settings/page-8ef48a5c5de14bc9.js","/qoran/_next/static/chunks/app/(ar)/settings/loading-8533808b28b2a30c.js","/qoran/_next/static/chunks/app/(en)/en/layout-1035d4d8ada0796c.js","/qoran/_next/static/chunks/app/(en)/en/not-found-1a942bc57549a41c.js","/qoran/_next/static/chunks/app/(en)/en/page-107667b1603b56a2.js","/qoran/_next/static/chunks/app/(en)/en/read/page-32d6d5519fab7c45.js","/qoran/_next/static/chunks/app/(en)/en/reciter/page-3f2e27a1578fd5ce.js","/qoran/_next/static/chunks/app/(en)/en/contact/page-6b8291d083fab9a8.js","/qoran/_next/static/chunks/app/(en)/en/offline/page-679f27f311cef332.js","/qoran/_next/static/chunks/app/(en)/en/settings/page-72e196600648f7e4.js","/qoran/_next/static/chunks/app/(de)/de/layout-2a4f98151e6277ac.js","/qoran/_next/static/chunks/app/(de)/de/not-found-1a942bc57549a41c.js","/qoran/_next/static/chunks/app/(de)/de/page-107667b1603b56a2.js","/qoran/_next/static/chunks/app/(de)/de/read/page-23243fd5e3936b51.js","/qoran/_next/static/chunks/app/(de)/de/reciter/page-243564cbfbc6b1c0.js","/qoran/_next/static/chunks/app/(de)/de/contact/page-6b8291d083fab9a8.js","/qoran/_next/static/chunks/app/(de)/de/offline/page-f0de5c87c0ab29e2.js","/qoran/_next/static/chunks/app/(de)/de/settings/page-72e196600648f7e4.js","/qoran/","/qoran/en/","/qoran/read/","/qoran/reciter/","/qoran/contact/","/qoran/de/","/qoran/offline/","/qoran/settings/","/qoran/en/read/","/qoran/en/reciter/","/qoran/en/contact/","/qoran/en/offline/","/qoran/en/settings/","/qoran/de/read/","/qoran/de/reciter/","/qoran/de/contact/","/qoran/de/offline/","/qoran/de/settings/","/qoran/index.txt","/qoran/en/index.txt","/qoran/read/index.txt","/qoran/reciter/index.txt","/qoran/contact/index.txt","/qoran/de/index.txt","/qoran/offline/index.txt","/qoran/settings/index.txt","/qoran/en/read/index.txt","/qoran/en/reciter/index.txt","/qoran/en/contact/index.txt","/qoran/en/offline/index.txt","/qoran/en/settings/index.txt","/qoran/de/read/index.txt","/qoran/de/reciter/index.txt","/qoran/de/contact/index.txt","/qoran/de/offline/index.txt","/qoran/de/settings/index.txt","/qoran/fonts/digitalkhatt-madina.otf","/qoran/data/quran/pack-1.gz","/qoran/data/mushaf/lines/pack-1.gz"]; // Filled by finalize-export.py after Next.js build.
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(VERSION);
 const urls=[...new Set([...PRECACHE,BASE+'data/catalog-ar.gz',BASE+'data/catalog-en.gz',BASE+'data/catalog-de.gz',BASE+'manifest.webmanifest',BASE+'images/logo-384.webp'])];
 for(let i=0;i<urls.length;i+=8)await Promise.allSettled(urls.slice(i,i+8).map(url=>cache.add(url)));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const reader=await caches.open(READER);
 for(const key of await caches.keys()){
  if(key.startsWith('qoran-web-')&&key!==VERSION){
   const previous=await caches.open(key);
   for(const request of await previous.keys()){
    const url=new URL(request.url);
    if(url.pathname.startsWith(BASE+'data/quran/')||url.pathname.startsWith(BASE+'data/mushaf/')){
     const hit=await previous.match(request);if(hit&&!await reader.match(request))await reader.put(request,hit);
    }
   }
   await caches.delete(key);
  }
 }
 await self.clients.claim();
})()));
self.addEventListener('message',event=>{if(event.data?.type==='SKIP_WAITING')self.skipWaiting()});
async function offlineAudio(request){
 const cache=await caches.open(OFFLINE),stored=await cache.match(request.url);
 if(!stored)return fetch(request);
 const range=request.headers.get('range');if(!range)return stored;
 const blob=await stored.blob(),match=/^bytes=(\d*)-(\d*)$/.exec(range);
 if(!match)return stored;
 const start=match[1]?Number(match[1]):Math.max(0,blob.size-Number(match[2]));
 const end=match[1]&&match[2]?Math.min(Number(match[2]),blob.size-1):blob.size-1;
 if(start>end||start>=blob.size)return new Response(null,{status:416,headers:{'Content-Range':`bytes */${blob.size}`}});
 const headers=new Headers(stored.headers);
 headers.set('Content-Range',`bytes ${start}-${end}/${blob.size}`);
 headers.set('Content-Length',String(end-start+1));headers.set('Accept-Ranges','bytes');
 return new Response(blob.slice(start,end+1),{status:206,headers});
}
self.addEventListener('fetch',event=>{
 const request=event.request;if(request.method!=='GET')return;
 const url=new URL(request.url);
 if(request.destination==='audio'||(request.headers.has('range')&&url.origin!==location.origin)){event.respondWith(offlineAudio(request));return;}
 if(url.origin!==location.origin||!url.pathname.startsWith(BASE))return;
 event.respondWith((async()=>{
  const cache=await caches.open(VERSION);
  const scripture=url.pathname.startsWith(BASE+'data/quran/')||url.pathname.startsWith(BASE+'data/mushaf/');
  if(scripture){
   const reader=await caches.open(READER),hit=await reader.match(request);
   if(hit)return hit;
  }
  if(url.pathname.includes('/_next/static/')){const hit=await cache.match(request);if(hit)return hit;}
  try{const response=await fetch(request);if(response.ok&&url.pathname!==BASE+'offline-check.txt')await cache.put(request,response.clone());return response;}
  catch{const hit=await cache.match(request,{ignoreSearch:request.mode==='navigate'||url.pathname.endsWith('.txt')});return hit||new Response('Offline',{status:503});}
 })());
});
