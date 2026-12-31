(() => {
"use strict";
const root=new URL("../",document.currentScript.src),cacheName="korean-offline:"+root.pathname+":book-01",metaKey=cacheName+":version";
const url=p=>new URL(p,root).href;
const el=(tag,t)=>{const n=document.createElement(tag);if(t)n.textContent=t;return n;};
async function init(){
 const header=document.querySelector(".md-header__inner");if(!header)return;
 const gear=el("button","⚙");gear.className="md-header__button offline-gear";gear.type="button";gear.setAttribute("aria-label","Cài đặt offline");header.append(gear);
 const dialog=el("dialog");dialog.className="offline-settings";
 const close=el("button","Đóng"),title=el("h2","Cài đặt"),notice=el("p"),status=el("p"),progress=el("progress"),download=el("button","Tải toàn bộ để học offline"),clear=el("button","Clear Cache");
 notice.setAttribute("role","status");status.setAttribute("aria-live","polite");progress.max=1;progress.value=0;
 dialog.append(title,el("h3","Tiếng Hàn Tổng Hợp – Sơ cấp 1"),notice,status,progress,download,clear,close);document.body.append(dialog);
 let manifest=null,busy=false,reg=null;
 const mib=n=>(n/1048576).toFixed(1)+" MiB";
 const stored=()=>localStorage.getItem(metaKey);
 async function refresh(){
  try{const r=await fetch(url("offline-manifest.json")+"?t="+Date.now(),{cache:"no-store"});if(!r.ok)throw Error();manifest=await r.json();}catch{}
  const c=await caches.open(cacheName),keys=await c.keys();
  let bytes=0,count=0;for(const k of keys){const r=await c.match(k);if(r)bytes+=(await r.blob()).size;}
  if(manifest){for(const f of manifest.files)if(await c.match(url(f.path)))count++;progress.max=manifest.files.length;progress.value=count;}
  const outdated=manifest&&stored()&&stored()!==manifest.version;
  notice.textContent=outdated?"Có bản cập nhật mới. Clear Cache rồi tải lại.":"";
  status.textContent=manifest&&stored()===manifest.version&&count===manifest.files.length?"Sẵn sàng học offline · "+mib(bytes):"Đã lưu "+mib(bytes)+(manifest?" / "+mib(manifest.files.reduce((s,f)=>s+f.size,0)):"");
  download.disabled=busy||!manifest||!!outdated||!reg;clear.disabled=busy||!reg;
 }
 gear.onclick=()=>{dialog.showModal();refresh().catch(()=>{status.textContent="Không kiểm tra được bộ nhớ.";});};close.onclick=()=>dialog.close();
 if(!("serviceWorker" in navigator)||!("caches" in window)){status.textContent="Trình duyệt không hỗ trợ offline.";download.disabled=clear.disabled=true;return;}
 try{reg=await navigator.serviceWorker.register(url("sw.js"),{scope:root.href,updateViaCache:"none"});await navigator.serviceWorker.ready;}catch{status.textContent="Không khởi tạo được offline.";download.disabled=clear.disabled=true;return;}
 async function clearCache(){
  const worker=reg.active;if(!worker)throw Error("Service Worker chưa sẵn sàng");
  await new Promise((resolve,reject)=>{const ch=new MessageChannel(),timer=setTimeout(()=>reject(Error("Timeout")),30000);ch.port1.onmessage=()=>{clearTimeout(timer);resolve();};worker.postMessage("clear",[ch.port2]);});
  localStorage.removeItem(metaKey);
 }
 clear.onclick=async()=>{if(busy)return;if(!navigator.onLine){status.textContent="Vui lòng kết nối Internet trước khi xóa cache.";return;}if(!confirm("Xóa dữ liệu offline và cache của ứng dụng?"))return;busy=true;download.disabled=clear.disabled=true;try{await clearCache();window.location.reload();}catch{status.textContent="Không xóa được cache.";busy=false;download.disabled=clear.disabled=false;}};
 download.onclick=async()=>{
  if(busy||!manifest)return;busy=true;download.disabled=clear.disabled=true;
  const m=manifest;
  try{
   if(stored()&&stored()!==m.version)throw Error("Clear Cache rồi tải lại.");
   const c=await caches.open(cacheName);let done=0,bytes=0;
   for(const f of m.files){
    const k=url(f.path);let r=await c.match(k);
    if(!r||r.status!==200){
     r=await fetch(k+"?offline_version="+m.version,{cache:"no-store"});
     if(r.status!==200)throw Error("Không tải được: "+f.path+" (HTTP "+r.status+")");
     await c.put(k,r);
    }
    done++;bytes+=f.size;progress.max=m.files.length;progress.value=done;status.textContent="Đang tải "+done+"/"+m.files.length+" · "+mib(bytes);
   }
   localStorage.setItem(metaKey,m.version);
  }catch(err){status.textContent="Tải chưa hoàn tất. Mở lại và bấm tải để tiếp tục. "+err.message;busy=false;download.disabled=clear.disabled=false;return;}
  busy=false;await refresh();
 };
 window.addEventListener("online",()=>{if(dialog.open&&!busy)refresh();});
 document.addEventListener("visibilitychange",()=>{if(!document.hidden&&dialog.open&&!busy)refresh();});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
