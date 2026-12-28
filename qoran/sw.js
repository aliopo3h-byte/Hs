const VERSION='qoran-web-v1', OFFLINE='qoran-offline-downloads-v1';
const BASE='/qoran/';
self.addEventListener('install', event => {
  event.waitUntil(caches.open(VERSION).then(async cache => {
    for(const url of [BASE,BASE+'data/mp3quran-ar.json',BASE+'data/mp3quran-en.json',BASE+'data/itqan.json',BASE+'manifest.webmanifest',BASE+'images/logo.png']){
      try{await cache.add(url)}catch{}
    }
    await self.skipWaiting();
  }));
});
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith('qoran-web-')&&key!==VERSION)await caches.delete(key);
  await self.clients.claim();
})()));
async function offlineAudio(request){
  const cache=await caches.open(OFFLINE), stored=await cache.match(request.url);
  if(!stored)return fetch(request);
  const range=request.headers.get('range');
  if(!range)return stored;
  const blob=await stored.blob(), match=/^bytes=(\d*)-(\d*)$/.exec(range);
  if(!match)return stored;
  let start=match[1]?Number(match[1]):Math.max(0,blob.size-Number(match[2]));
  let end=match[1]&&match[2]?Math.min(Number(match[2]),blob.size-1):blob.size-1;
  if(start> end||start>=blob.size)return new Response(null,{status:416,headers:{'Content-Range':`bytes */${blob.size}`}});
  const headers=new Headers(stored.headers);
  headers.set('Content-Range',`bytes ${start}-${end}/${blob.size}`);
  headers.set('Content-Length',String(end-start+1));headers.set('Accept-Ranges','bytes');
  return new Response(blob.slice(start,end+1),{status:206,headers});
}
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const url=new URL(event.request.url);
  if((url.hostname.endsWith('.mp3quran.net')||url.hostname.endsWith('.itqan.dev'))&&url.pathname.endsWith('.mp3')){
    event.respondWith(offlineAudio(event.request));return;
  }
  if(url.origin!==location.origin||!url.pathname.startsWith(BASE))return;
  event.respondWith((async()=>{
    const cache=await caches.open(VERSION);
    if(url.pathname.includes('/_next/static/')){const hit=await cache.match(event.request);if(hit)return hit}
    try{const response=await fetch(event.request);if(response.ok)await cache.put(event.request,response.clone());return response}
    catch{const hit=await cache.match(event.request,{ignoreSearch:url.pathname===BASE});return hit||new Response('Offline',{status:503})}
  })());
});
