const VERSION='qoran-web-v4', READER='qoran-reader-text-v1', OFFLINE='qoran-v2-downloads';
const BASE='/qoran/';
const PRECACHE=["/qoran/_next/static/css/a350dd0958803a68.css","/qoran/_next/static/css/985dca41323f2ab7.css","/qoran/_next/static/chunks/5970-7eb645626f33a2b8.js","/qoran/_next/static/chunks/53c13509-d0388bd282b8fb8a.js","/qoran/_next/static/chunks/795d4814-b12f3ed643e7e408.js","/qoran/_next/static/chunks/4987-d49020eb36cc9303.js","/qoran/_next/static/chunks/2619-38012e79151e370a.js","/qoran/_next/static/chunks/framework-40b3a18ec967a9d5.js","/qoran/_next/static/chunks/735-9b7926c84afba5ab.js","/qoran/_next/static/chunks/5649-29ae98f23c256100.js","/qoran/_next/static/chunks/1356-af7611ec5e0e0ee3.js","/qoran/_next/static/chunks/main-5fa52447ff0375d4.js","/qoran/_next/static/chunks/9c4e2130-ef6140a71fff1be2.js","/qoran/_next/static/chunks/9035-47498decad7b88c1.js","/qoran/_next/static/chunks/4878-58fd33107c9d89ca.js","/qoran/_next/static/chunks/4144-a702a5b0cab4992c.js","/qoran/_next/static/chunks/9375.b805e45d65eea8a5.js","/qoran/_next/static/chunks/5376-9379c07669d2c28f.js","/qoran/_next/static/chunks/webpack-b4d1f5383a126b3f.js","/qoran/_next/static/chunks/231-89817fe040795767.js","/qoran/_next/static/chunks/4253-77c30a4aa461f1db.js","/qoran/_next/static/chunks/3d47b92a-e7e5bac6f5a34b52.js","/qoran/_next/static/chunks/2240.25b4a2e754983c57.js","/qoran/_next/static/chunks/7374-317fd9ead51b5006.js","/qoran/_next/static/chunks/3501-b0e71f201511ac44.js","/qoran/_next/static/chunks/main-app-3b6f66a90460f583.js","/qoran/_next/static/chunks/8e1d74a4-59aeac2bdfb489ca.js","/qoran/_next/static/chunks/1255-f75e7bcf1a314cd1.js","/qoran/_next/static/chunks/2071-f9ad1e6008626064.js","/qoran/_next/static/chunks/0e762574-9e8d881713f2cfb2.js","/qoran/_next/static/chunks/4bd1b696-f785427dddbba9fb.js","/qoran/_next/static/chunks/ee560e2c-e75ac429f6ed6d18.js","/qoran/_next/static/chunks/polyfills-42372ed130431b0a.js","/qoran/_next/static/chunks/9665-1acddc120d95d7fc.js","/qoran/_next/static/chunks/5292-ab8b096e231f9033.js","/qoran/_next/static/chunks/1880-0ad3194e8db7aec9.js","/qoran/_next/static/chunks/2439-248ab7be61f52248.js","/qoran/_next/static/media/fullscreen-exit.62bd1028.svg","/qoran/_next/static/media/music-shuffle-disabled.7f19d12a.svg","/qoran/_next/static/media/privacy.fd5137c1.svg","/qoran/_next/static/media/error.b470a2cf.svg","/qoran/_next/static/media/music-playlist.d3e718be.svg","/qoran/_next/static/media/home.159a70d2.svg","/qoran/_next/static/media/mail.0a63f111.svg","/qoran/_next/static/media/music-backward.03f5b220.svg","/qoran/_next/static/media/music-shuffle.dd4b736b.svg","/qoran/_next/static/media/close.daf6535a.svg","/qoran/_next/static/media/sleep.c9ecddc8.svg","/qoran/_next/static/media/info.dc9b8332.svg","/qoran/_next/static/media/fail.94ac1b18.svg","/qoran/_next/static/media/music-forward.c93c8cab.svg","/qoran/_next/static/pTrqxznyRaHuE0KgFIrwd/_buildManifest.js","/qoran/_next/static/pTrqxznyRaHuE0KgFIrwd/_ssgManifest.js","/qoran/_next/static/chunks/app/error-d9f3be56657dfda7.js","/qoran/_next/static/chunks/app/global-error-9f57f4667486f4b7.js","/qoran/_next/static/chunks/pages/_app-6c8c2371b16a04b8.js","/qoran/_next/static/chunks/pages/_error-94812ad32cad7365.js","/qoran/_next/static/chunks/app/(ar)/not-found-1a942bc57549a41c.js","/qoran/_next/static/chunks/app/(ar)/page-107667b1603b56a2.js","/qoran/_next/static/chunks/app/(ar)/layout-d45835ba55efb9df.js","/qoran/_next/static/chunks/app/robots.txt/route-8533808b28b2a30c.js","/qoran/_next/static/chunks/app/manifest.webmanifest/route-8533808b28b2a30c.js","/qoran/_next/static/chunks/app/_not-found/page-7ec6f1877945590e.js","/qoran/_next/static/chunks/app/sitemap.xml/route-8533808b28b2a30c.js","/qoran/_next/static/chunks/app/(ar)/privacy/page-05b357516bc30ca4.js","/qoran/_next/static/chunks/app/(ar)/privacy/loading-8533808b28b2a30c.js","/qoran/_next/static/chunks/app/(ar)/read/page-068a38fbfc4ce132.js","/qoran/_next/static/chunks/app/(ar)/reciter/page-0b308896682419f6.js","/qoran/_next/static/chunks/app/(ar)/contact/loading-8533808b28b2a30c.js","/qoran/_next/static/chunks/app/(ar)/contact/page-6b8291d083fab9a8.js","/qoran/_next/static/chunks/app/(ar)/offline/page-506ae2c31fe669e4.js","/qoran/_next/static/chunks/app/(ar)/about/loading-8533808b28b2a30c.js","/qoran/_next/static/chunks/app/(ar)/about/page-cb45c0446d3d0941.js","/qoran/_next/static/chunks/app/(ar)/settings/layout-8533808b28b2a30c.js","/qoran/_next/static/chunks/app/(ar)/settings/page-8ef48a5c5de14bc9.js","/qoran/_next/static/chunks/app/(ar)/settings/loading-8533808b28b2a30c.js","/qoran/_next/static/chunks/app/(en)/en/layout-1035d4d8ada0796c.js","/qoran/_next/static/chunks/app/(en)/en/not-found-1a942bc57549a41c.js","/qoran/_next/static/chunks/app/(en)/en/page-107667b1603b56a2.js","/qoran/_next/static/chunks/app/(en)/en/privacy/page-05b357516bc30ca4.js","/qoran/_next/static/chunks/app/(en)/en/read/page-32d6d5519fab7c45.js","/qoran/_next/static/chunks/app/(en)/en/reciter/page-3f2e27a1578fd5ce.js","/qoran/_next/static/chunks/app/(en)/en/contact/page-6b8291d083fab9a8.js","/qoran/_next/static/chunks/app/(en)/en/offline/page-679f27f311cef332.js","/qoran/_next/static/chunks/app/(en)/en/about/page-14cccc846f610709.js","/qoran/_next/static/chunks/app/(en)/en/settings/page-72e196600648f7e4.js","/qoran/_next/static/chunks/app/(de)/de/layout-2a4f98151e6277ac.js","/qoran/_next/static/chunks/app/(de)/de/not-found-1a942bc57549a41c.js","/qoran/_next/static/chunks/app/(de)/de/page-107667b1603b56a2.js","/qoran/_next/static/chunks/app/(de)/de/privacy/page-05b357516bc30ca4.js","/qoran/_next/static/chunks/app/(de)/de/read/page-23243fd5e3936b51.js","/qoran/_next/static/chunks/app/(de)/de/reciter/page-243564cbfbc6b1c0.js","/qoran/_next/static/chunks/app/(de)/de/contact/page-6b8291d083fab9a8.js","/qoran/_next/static/chunks/app/(de)/de/offline/page-f0de5c87c0ab29e2.js","/qoran/_next/static/chunks/app/(de)/de/about/page-0cab770c6ff9d10b.js","/qoran/_next/static/chunks/app/(de)/de/settings/page-72e196600648f7e4.js","/qoran/","/qoran/en/","/qoran/privacy/","/qoran/read/","/qoran/reciter/","/qoran/contact/","/qoran/de/","/qoran/offline/","/qoran/about/","/qoran/settings/","/qoran/en/privacy/","/qoran/en/read/","/qoran/en/reciter/","/qoran/en/contact/","/qoran/en/offline/","/qoran/en/about/","/qoran/en/settings/","/qoran/de/privacy/","/qoran/de/read/","/qoran/de/reciter/","/qoran/de/contact/","/qoran/de/offline/","/qoran/de/about/","/qoran/de/settings/","/qoran/index.txt","/qoran/en/index.txt","/qoran/privacy/index.txt","/qoran/read/index.txt","/qoran/reciter/index.txt","/qoran/contact/index.txt","/qoran/de/index.txt","/qoran/offline/index.txt","/qoran/about/index.txt","/qoran/settings/index.txt","/qoran/en/privacy/index.txt","/qoran/en/read/index.txt","/qoran/en/reciter/index.txt","/qoran/en/contact/index.txt","/qoran/en/offline/index.txt","/qoran/en/about/index.txt","/qoran/en/settings/index.txt","/qoran/de/privacy/index.txt","/qoran/de/read/index.txt","/qoran/de/reciter/index.txt","/qoran/de/contact/index.txt","/qoran/de/offline/index.txt","/qoran/de/about/index.txt","/qoran/de/settings/index.txt","/qoran/fonts/Tajawal-Regular.ttf","/qoran/fonts/Amiri-Regular.ttf","/qoran/fonts/digitalkhatt-madina.otf","/qoran/data/quran/pack-1.gz","/qoran/data/mushaf/lines/pack-1.gz"]; // Filled by finalize-export.py after Next.js build.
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
