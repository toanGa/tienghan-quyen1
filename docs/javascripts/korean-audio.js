(() => {
  "use strict";
  const script = document.currentScript;
  const assetRoot = new URL("../assets/audio/", script.src);
  const files = new Map();
  const widgets = [];
  let onlineTracks = new Set();
  function checkOnline() {
    return fetch(new URL('manifest.json', assetRoot), {cache:'no-cache'})
      .then(r=>{if(!r.ok)throw new Error('Audio manifest unavailable');return r.json();})
      .then(m=>{if(m.version!==1||!Array.isArray(m.tracks))throw new Error('Invalid manifest');onlineTracks=new Set(m.tracks.filter(n=>typeof n==='string'&&/^\d{3}$/.test(n)));})
      .catch(()=>{onlineTracks=new Set();});
  }
  const fmt = n => String(n).padStart(3,"0");
  function el(tag, text, attrs={}) {
    const x=document.createElement(tag);
    if(text) x.textContent=text;
    Object.entries(attrs).forEach(([k,v])=>x.setAttribute(k,v));
    return x;
  }
  function init() {
    document.querySelectorAll(".korean-audio:not([data-ready])").forEach(root=>{
      root.dataset.ready="1";
      const start=Number(root.dataset.start), end=Number(root.dataset.end);
      if(!Number.isInteger(start)||!Number.isInteger(end)||start<1||end>153||start>end)return;
      const chooser=el("input",null,{type:"file",accept:".mp3,audio/mpeg",multiple:"", "aria-label":"Chọn các file MP3 cá nhân"});
      const select=el("select",null,{"aria-label":"Track"});
      for(let n=start;n<=end;n++) select.append(el("option","Track "+fmt(n),{value:fmt(n)}));
      const speed=el("select",null,{"aria-label":"Tốc độ"});
      [0.75,1,1.25,1.5].forEach(n=>speed.append(el("option",n+"×",{value:n}))); speed.value="1";
      const audio=el("audio",null,{controls:"",preload:"none","aria-label":"Trình phát audio"});
      audio.style.width="100%";
      const status=el("p","Chưa chọn audio.",{role:"status","aria-live":"polite"});
      const remote=el("button","Dùng audio trên website",{type:"button",class:"md-button"});
      const replay=el("button","Nghe lại",{type:"button",class:"md-button"});
      let objectUrl=null, mode="auto";
      function clear(){audio.pause(); audio.removeAttribute("src");audio.load();if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl=null;}}
      function load(){
        clear();
        const name=select.value;
        const file=files.get(name);
        if(mode!=="local"&&onlineTracks.has(name)){audio.src=new URL(name+".mp3",assetRoot).href;status.textContent="Audio trên website: "+name+".mp3";}
        else if(file){objectUrl=URL.createObjectURL(file);audio.src=objectUrl;status.textContent="Audio cá nhân: "+file.name;}
        else status.textContent="Track "+name+" chưa có trên website. Chọn MP3 cá nhân để nghe.";
        audio.playbackRate=Number(speed.value);
      }
      chooser.addEventListener("change",()=>{
        for(const file of chooser.files){const m=file.name.match(/^(\d{1,3})\.mp3$/i);if(m&&Number(m[1])>=1&&Number(m[1])<=153)files.set(fmt(Number(m[1])),file);}
        widgets.forEach(w=>w.refresh());
      });
      select.addEventListener("change",load);
      speed.addEventListener("change",()=>audio.playbackRate=Number(speed.value));
      remote.addEventListener("click",()=>{mode="auto";load();});
      replay.addEventListener("click",()=>{if(audio.hasAttribute("src")){audio.currentTime=0;audio.play().catch(()=>{status.textContent="Không phát được. Kiểm tra file MP3 hoặc bấm Play.";});}});
      audio.addEventListener("play",()=>widgets.forEach(w=>{if(w.audio!==audio)w.audio.pause();}));
      audio.addEventListener("error",()=>{if(audio.hasAttribute("src"))status.textContent="Không tìm thấy hoặc không đọc được audio. Hãy chọn MP3 cá nhân.";});
      widgets.push({audio,refresh:()=>{mode="local";load();}});
      const controls=el("div");controls.style.cssText="display:flex;flex-wrap:wrap;gap:.6rem;align-items:center;margin:.6rem 0";
      [select,speed,replay,remote].forEach(x=>controls.append(x));
      root.style.cssText="border:1px solid var(--md-default-fg-color--lightest);border-radius:.4rem;padding:.8rem;margin:1rem 0";
      const info=root.querySelector("p");if(info)info.textContent="Track "+fmt(start)+"–"+fmt(end)+". Chọn track và bấm Play.";
      const local=el("details");local.append(el("summary","Dùng file MP3 cá nhân (tùy chọn)"),chooser);
      root.append(controls,audio,status,local);
      load();
    });
  }
  function boot(){if(document.querySelector(".korean-audio"))checkOnline().then(init);}
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot);else boot();
  window.addEventListener("pagehide",()=>widgets.forEach(w=>w.audio.pause()));
})();
