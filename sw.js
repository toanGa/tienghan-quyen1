"use strict";
const ROOT=new URL(self.registration.scope);
const PREFIX="korean-offline:"+ROOT.pathname+":";
const CACHE=PREFIX+"book-01";
const url=p=>new URL(p,ROOT).href;
const key=u=>{const x=new URL(u);x.search="";x.hash="";if(x.pathname.endsWith("/"))x.pathname+="index.html";return x.href;};
self.addEventListener("install",e=>e.waitUntil(self.skipWaiting()));
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
async function ranged(response,range){
 const b=await response.blob(),n=b.size,m=/^bytes=(\d*)-(\d*)$/.exec(range);
 if(!m||(!m[1]&&!m[2]))return new Response(null,{status:416,headers:{"Content-Range":"bytes */"+n}});
 let start=m[1]?Number(m[1]):Math.max(0,n-Number(m[2])),end=m[1]&&m[2]?Math.min(n-1,Number(m[2])):n-1;
 if(start>=n||start>end)return new Response(null,{status:416,headers:{"Content-Range":"bytes */"+n}});
 return new Response(b.slice(start,end+1),{status:206,headers:{"Content-Type":response.headers.get("Content-Type")||"audio/mpeg","Content-Range":"bytes "+start+"-"+end+"/"+n,"Content-Length":String(end-start+1),"Accept-Ranges":"bytes"}});
}
const pending=new Map();
let generation=0;
async function audioFull(u){
 if(pending.has(u))return pending.get(u);
 const g=generation;
 const p=(async()=>{const r=await fetch(u,{cache:"no-cache"});if(r.status===200&&g===generation)await (await caches.open(CACHE)).put(u,r);})().finally(()=>pending.delete(u));
 pending.set(u,p);return p;
}
self.addEventListener("message",e=>{
 if(e.data==="clear"){generation++;e.waitUntil((async()=>{await Promise.allSettled([...pending.values()]);await caches.delete(CACHE);e.ports[0]?.postMessage("ok");})());}
});
self.addEventListener("fetch",e=>{
 const r=e.request,u=new URL(r.url);
 if(r.method!=="GET"||u.origin!==ROOT.origin||!u.pathname.startsWith(ROOT.pathname)||u.pathname.endsWith("/offline-manifest.json")||u.pathname.endsWith("/sw.js")||u.searchParams.has("offline_version"))return;
 const k=key(u),audio=u.pathname.endsWith(".mp3");
 if(audio){
  const task=(async()=>{const c=await caches.open(CACHE),hit=await c.match(k);if(hit)return {response:r.headers.has("Range")?await ranged(hit,r.headers.get("Range")):hit,save:Promise.resolve()};const response=await fetch(r);return {response,save:response.status===200||response.status===206?audioFull(k).catch(()=>{}):Promise.resolve()};})();
  e.respondWith(task.then(x=>x.response));e.waitUntil(task.then(x=>x.save).catch(()=>{}));return;
 }
 e.respondWith((async()=>{
  const c=await caches.open(CACHE),g=generation;
  const hit=await c.match(k);
  if(hit)return hit;
  if(r.mode==="navigate"&&!u.pathname.endsWith("/")&&await c.match(k+"/index.html")){
   const target=new URL(r.url);target.pathname+="/";return Response.redirect(target.href,302);
  }
  try{
   const response=await fetch(r,{cache:"no-cache"});
   if(response.status===200&&g===generation)await c.put(key(response.url||r.url),response.clone()).catch(()=>{});
   return response;
  }catch{
   return new Response("Chưa có dữ liệu offline. Vui lòng kết nối Internet.",{status:503,headers:{"Content-Type":"text/plain; charset=utf-8"}});
  }
 })());
});
