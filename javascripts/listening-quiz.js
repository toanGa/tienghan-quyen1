(() => {
  "use strict";
  function init() {
    document.querySelectorAll(".kl-quiz:not([data-quiz-ready])").forEach(form => {
      form.dataset.quizReady = "1";
      const questions = [...form.querySelectorAll(".kl-question")];
      const score = form.querySelector(".kl-score");
      function clear() {
        questions.forEach(q => {
          delete q.dataset.result;
          q.querySelector(".kl-feedback").hidden = true;
        });
        score.textContent = "";
      }
      form.addEventListener("change", clear);
      form.addEventListener("reset", clear);
      form.addEventListener("submit", event => {
        event.preventDefault();
        const selected = questions.map(q => q.querySelector("input[type=radio]:checked"));
        if (selected.some(x => !x)) {
          clear();
          score.textContent = "⚠️ Hãy trả lời tất cả câu hỏi trước khi kiểm tra.";
          const first = questions[selected.findIndex(x => !x)];
          first.querySelector("input").focus();
          return;
        }
        let count = 0;
        questions.forEach((q, index) => {
          const correct = selected[index].value === q.dataset.answer;
          if (correct) count++;
          q.dataset.result = correct ? "correct" : "incorrect";
          q.querySelector(".kl-feedback").hidden = false;
        });
        score.textContent = (count === questions.length ? "🎉 Chính xác!" : "📝 Kết quả:") + " " + count + "/" + questions.length + " câu đúng.";
      });
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
