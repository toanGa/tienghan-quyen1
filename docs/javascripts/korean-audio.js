(() => {
  "use strict";
  const assetRoot = new URL("../assets/audio/", document.currentScript.src);
  const players = new Set();
  const fmt = n => String(n).padStart(3, "0");

  function el(tag, text, attrs = {}) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
    return node;
  }

  function init() {
    document.querySelectorAll(".korean-audio:not([data-ready])").forEach(root => {
      const start = Number(root.dataset.start);
      const end = Number(root.dataset.end);
      if (!Number.isInteger(start) || !Number.isInteger(end) || start < 1 || end > 153 || start > end) return;
      root.dataset.ready = "1";
      const playlist = root.dataset.playlist === "1";
      const groups = root.dataset.groups ? JSON.parse(root.dataset.groups) : null;
      const tracks = groups ? groups.flatMap(g => Array.from({length:g[1]-g[0]+1},(_,i)=>g[0]+i)) : Array.from({length:end-start+1},(_,i)=>start+i);
      let queue = tracks;
      const title = el("p", playlist ? "🎧 Luyện nghe liên tục" : "🎧 Audio • Track " + fmt(start) + "–" + fmt(end), {class: "ka-title"});
      const select = el("select", null, {"aria-label": "Chọn track"});
      function fill() { select.replaceChildren(...queue.map(n => el("option", "Track " + fmt(n), {value: fmt(n)}))); }
      fill();
      const speed = el("select", null, {"aria-label": "Tốc độ phát"});
      [0.75, 1, 1.25, 1.5].forEach(n => speed.append(el("option", n + "×", {value: n})));
      speed.value = "1";

      const replay = el("button", "🔁 Nghe lại", {type: "button", class: "ka-replay"});
      const audio = el("audio", null, {controls: "", preload: "none", "aria-label": "Trình phát audio"});
      const status = el("p", "", {class: "ka-status", role: "status", "aria-live": "polite"});
      const controls = el("div", null, {class: "ka-controls"});
      const trackField = el("label", "🎵 Bài nghe");
      const speedField = el("label", "⚡ Tốc độ");
      trackField.append(select);
      speedField.append(speed);
      controls.append(trackField, speedField, replay);

      const repeat = el("select", null, {"aria-label":"Lặp lại"});
      [["off","Không lặp"],["one","Track hiện tại"],["all","Toàn danh sách"]].forEach(([v,t])=>repeat.append(el("option",t,{value:v})));
      const auto = el("input",null,{type:"checkbox"});
      auto.checked = true;
      const actions = el("div",null,{class:"ka-actions"});
      const footer = el("div",null,{class:"ka-footer"});
      const progress = el("span",null,{class:"ka-progress"});
      const prev = el("button","⏮ Trước",{type:"button",class:"ka-replay"});
      const next = el("button","Tiếp ⏭",{type:"button",class:"ka-replay"});
      if (playlist) {
        const repeatField = el("label","Lặp lại");
        repeatField.append(repeat);
        const autoField = el("label",null,{class:"ka-auto"});
        autoField.append(auto,el("span","Tự động phát tiếp"));
        prev.addEventListener("click",()=>step(-1,false));
        next.addEventListener("click",()=>step(1,false));
        controls.append(repeatField);
        actions.append(prev,replay,next);
        footer.append(autoField,progress);
        if(groups) {
          const scope = el("select",null,{"aria-label":"Chọn bài"});
          scope.append(el("option","Toàn giáo trình",{value:"all"}));
          groups.forEach((g,i)=>scope.append(el("option","Bài "+fmt(i+1).slice(1),{value:String(i)})));
          const field = el("label","Phạm vi",{class:"ka-scope"});
          field.append(scope);
          controls.prepend(field);
          scope.addEventListener("change",()=>{
            const g=groups[Number(scope.value)];
            queue=g?tracks.filter(n=>n>=g[0]&&n<=g[1]):tracks;
            fill(); load();
          });
        }
      }

      async function play() {
        try { await audio.play(); }
        catch { report("⚠️ Chưa phát được. Bấm Play để thử lại.", "error"); }
      }
      function step(delta, wrap) {
        let i=queue.indexOf(Number(select.value))+delta;
        if(wrap) i=(i+queue.length)%queue.length;
        if(i<0||i>=queue.length) return false;
        select.value=fmt(queue[i]); load(); play(); return true;
      }

      function report(message, state = "") {
        status.textContent = message;
        status.dataset.state = state;
      }

      function load() {
        if (playlist) {
          const index = queue.indexOf(Number(select.value));
          prev.disabled = index <= 0;
          next.disabled = index >= queue.length - 1;
          progress.textContent = "Track " + select.value + " · " + (index+1) + "/" + queue.length;
        }
        audio.pause();
        audio.src = new URL(select.value + ".mp3", assetRoot).href;
        audio.playbackRate = Number(speed.value);
        report("🎵 Track " + select.value + " · Bấm Play để nghe.");
      }

      select.addEventListener("change", load);
      speed.addEventListener("change", () => { audio.playbackRate = Number(speed.value); });
      audio.addEventListener("loadedmetadata", () => { audio.playbackRate = Number(speed.value); });
      replay.addEventListener("click", async () => {
        try {
          if (audio.error) { audio.load(); }
          if (audio.readyState > 0) audio.currentTime = 0;
          await audio.play();
        } catch {
          report("⚠️ Chưa phát được. Kiểm tra kết nối rồi thử lại.", "error");
        }
      });
      audio.addEventListener("playing", () => report("🔊 Đang phát Track " + select.value, "playing"));
      audio.addEventListener("play", () => players.forEach(other => { if (other !== audio) other.pause(); }));
      audio.addEventListener("pause", () => {
        if (!audio.ended && !audio.error) report("⏸️ Tạm dừng · Track " + select.value);
      });
      audio.addEventListener("ended", () => {
        if (playlist && repeat.value === "one") { audio.currentTime=0; play(); return; }
        if (playlist && auto.checked && step(1,repeat.value==="all")) return;
        report("✅ Đã nghe xong Track " + select.value);
      });
      audio.addEventListener("error", () => report("⚠️ Không tải được Track " + select.value + ". Kiểm tra mạng rồi thử nghe lại.", "error"));

      players.add(audio);
      if (playlist) root.replaceChildren(title, controls, audio, actions, footer, status);
      else root.replaceChildren(title, controls, audio, status);
      load();
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
  window.addEventListener("pagehide", () => players.forEach(audio => audio.pause()));
})();
