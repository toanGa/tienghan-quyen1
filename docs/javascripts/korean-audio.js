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
      const title = el("p", "🎧 Audio • Track " + fmt(start) + "–" + fmt(end), {class: "ka-title"});
      const select = el("select", null, {"aria-label": "Chọn track"});
      for (let n = start; n <= end; n++) select.append(el("option", "Track " + fmt(n), {value: fmt(n)}));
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

      function report(message, state = "") {
        status.textContent = message;
        status.dataset.state = state;
      }

      function load() {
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
      audio.addEventListener("ended", () => report("✅ Đã nghe xong Track " + select.value));
      audio.addEventListener("error", () => report("⚠️ Không tải được Track " + select.value + ". Kiểm tra mạng rồi thử nghe lại.", "error"));

      players.add(audio);
      root.replaceChildren(title, controls, audio, status);
      load();
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
  window.addEventListener("pagehide", () => players.forEach(audio => audio.pause()));
})();
