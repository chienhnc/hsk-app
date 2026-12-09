// Timed multiple-choice vocabulary test. Keys 1–4 pick an option.
import { api, type QuizResult, type QuizView } from "../api";
import { renderLevelPicker } from "../components/level-picker";
import { $, errorBox, esc } from "../dom";
import type { Selection } from "../exams";

const ASK: Record<string, string> = {
  meaning: "Chọn nghĩa đúng",
  hanzi: "Chọn chữ Hán đúng",
  pinyin: "Chọn pinyin đúng",
};

let cleanup: (() => void) | null = null; // timer + key handler of the running test

export async function quizPage(view: HTMLElement) {
  cleanup?.();
  view.innerHTML = `<h2>Thi thử</h2>
    <p class="muted">Luyện từ vựng theo cấp: câu hỏi tự sinh từ danh sách từ HSK (chưa phải đề thi thật).</p>
    <div id="picker"></div>
    <div class="picker">
      <select id="count"><option value="20">20 câu</option><option value="50" selected>50 câu</option><option value="100">100 câu</option></select>
      <select id="minutes"><option value="10">10 phút</option><option value="20" selected>20 phút</option><option value="40">40 phút</option></select>
      <button class="primary" id="start">Bắt đầu thi</button>
    </div>
    <div id="quiz"></div>`;
  let sel: Selection;
  await renderLevelPicker($("#picker", view)!, (s) => (sel = s));
  $("#start", view)!.onclick = async () => {
    const host = $("#quiz", view)!;
    try {
      const q = await api.startQuiz(sel.exam, sel.level, Number($<HTMLSelectElement>("#count", view)!.value), Number($<HTMLSelectElement>("#minutes", view)!.value));
      runQuiz(host, q);
    } catch (e) {
      host.innerHTML = errorBox(e);
    }
  };
}

function runQuiz(host: HTMLElement, quiz: QuizView) {
  cleanup?.();
  const chosen: (number | undefined)[] = [];
  let i = 0;
  let finished = false;

  const finish = async () => {
    if (finished) return;
    finished = true;
    cleanup?.();
    try {
      showResult(host, await api.finishQuiz(quiz.attempt_id));
    } catch (e) {
      host.innerHTML = errorBox(e);
    }
  };

  const draw = () => {
    const q = quiz.questions[i];
    const big = q.qtype === "hanzi" ? "meaning-big" : "hz-big";
    host.innerHTML = `
      <div class="flash">
        <div class="flash-meta"><span id="clock"></span> · Câu ${i + 1}/${quiz.questions.length}</div>
        <div class="muted">${ASK[q.qtype]}</div>
        <div class="${big}">${esc(q.prompt)}</div>
        <div class="options">${q.options
          .map((o, k) => `<button data-k="${k}" class="${chosen[i] === k ? "picked" : ""}"><kbd>${k + 1}</kbd> ${esc(o)}</button>`)
          .join("")}</div>
        <div class="nav-row">
          <button id="prev" ${i === 0 ? "disabled" : ""}>← Câu trước</button>
          <button class="primary" id="submit">Nộp bài (${chosen.filter((c) => c !== undefined).length}/${quiz.questions.length})</button>
          <button id="next" ${i === quiz.questions.length - 1 ? "disabled" : ""}>Câu sau →</button>
        </div>
      </div>`;
    tick();
    $(".options", host)!.onclick = (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>("button");
      if (b?.dataset.k) pick(Number(b.dataset.k));
    };
    $("#prev", host)!.onclick = () => (i--, draw());
    $("#next", host)!.onclick = () => (i++, draw());
    $("#submit", host)!.onclick = () => {
      const left = quiz.questions.length - chosen.filter((c) => c !== undefined).length;
      if (!left || confirm(`Còn ${left} câu chưa làm. Nộp bài?`)) finish();
    };
  };

  const pick = (k: number) => {
    chosen[i] = k;
    api.answerQuiz(quiz.attempt_id, i, k).catch(() => {});
    if (i < quiz.questions.length - 1) i++;
    draw();
  };

  const tick = () => {
    const left = Math.max(0, quiz.deadline - Math.floor(Date.now() / 1000));
    const el = document.getElementById("clock");
    if (el) el.textContent = `⏱ ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
    if (left === 0) finish();
  };

  const timer = setInterval(tick, 1000);
  const onKey = (e: KeyboardEvent) => /^[1-4]$/.test(e.key) && pick(Number(e.key) - 1);
  window.addEventListener("keydown", onKey);
  cleanup = () => {
    clearInterval(timer);
    window.removeEventListener("keydown", onKey);
    cleanup = null;
  };
  window.addEventListener("hashchange", () => cleanup?.(), { once: true });
  draw();
}

function showResult(host: HTMLElement, r: QuizResult) {
  const pct = r.total ? Math.round((100 * r.correct) / r.total) : 0;
  const wrong = r.items.filter((it) => it.chosen !== it.answer);
  host.innerHTML = `
    <div class="flash done">
      <div class="hz-big">${pct}%</div>
      <p>Đúng ${r.correct}/${r.total} câu${pct >= 60 ? " — đạt!" : " — cố lên!"}</p>
      ${wrong.length ? `<p class="muted">Các từ làm sai đã được đưa vào lượt ôn "Học thẻ" tiếp theo.</p>` : ""}
    </div>
    ${wrong.length ? `<h3>Câu sai (${wrong.length})</h3><ul class="word-list">${wrong
      .map(
        (it) => `<li class="word-row">
          <span class="hz">${esc(it.hanzi)}</span><span class="py">${esc(it.pinyin)}</span>
          <span class="vi">${esc(it.meaning)}<br><small class="muted">Bạn chọn: ${esc(it.chosen === null ? "(bỏ trống)" : it.options[it.chosen])}</small></span>
        </li>`,
      )
      .join("")}</ul>` : ""}`;
}
