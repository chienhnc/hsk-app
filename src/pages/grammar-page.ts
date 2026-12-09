// Grammar: list points per level (due first), lesson detail, exercises graded into FSRS.
import { api } from "../api";
import { runExercises } from "../components/grammar-exercises";
import { $, errorBox, esc } from "../dom";
import { formatInterval } from "../format";
import { GRAMMAR, grammarItemId, grammarLevels, type GrammarPoint } from "../grammar-data";
import { speak } from "../speech";

const LEVEL_KEY = "hsk.grammarLevel";

export async function grammarPage(view: HTMLElement) {
  const levels = grammarLevels();
  if (!levels.length) {
    view.innerHTML = `<h2>Ngữ pháp</h2><p class="muted">Chưa có nội dung ngữ pháp.</p>`;
    return;
  }
  let level = Number(localStorage.getItem(LEVEL_KEY)) || levels[0];
  if (!levels.includes(level)) level = levels[0];
  const points = GRAMMAR.filter((p) => p.level === level);
  const states = new Map((await api.cardStates("grammar", points.map(grammarItemId))).map((s) => [s.item_id, s]));
  const now = Date.now() / 1000;
  const status = (p: GrammarPoint) => {
    const s = states.get(grammarItemId(p));
    if (!s) return { rank: 1, html: '<span class="tag">Mới</span>' };
    if (s.due <= now) return { rank: 0, html: '<span class="tag due">Cần ôn</span>' };
    return { rank: 2, html: `<span class="muted">Ôn lại sau ${formatInterval(s.due - now)}</span>` };
  };
  const sorted = [...points].sort((a, b) => status(a).rank - status(b).rank || a.id.localeCompare(b.id));

  view.innerHTML = `<h2>Ngữ pháp</h2>
    <p class="muted">Ngữ pháp theo chuẩn HSK 3.0. Nội dung tự soạn, có thể còn sai sót.</p>
    <div class="picker"><select id="lv">${levels.map((l) => `<option value="${l}" ${l === level ? "selected" : ""}>Cấp ${l}</option>`).join("")}</select></div>
    <ul class="word-list">${sorted
      .map((p) => `<li class="word-row grammar-row" data-id="${esc(p.id)}"><span>${status(p).html}</span>
        <span><b>${esc(p.title)}</b><br><small class="muted">${esc(p.pattern)}</small></span></li>`)
      .join("")}</ul>`;
  $<HTMLSelectElement>("#lv", view)!.onchange = (e) => {
    localStorage.setItem(LEVEL_KEY, (e.target as HTMLSelectElement).value);
    grammarPage(view);
  };
  $(".word-list", view)!.onclick = (e) => {
    const id = (e.target as HTMLElement).closest<HTMLElement>(".grammar-row")?.dataset.id;
    const p = GRAMMAR.find((g) => g.id === id);
    if (p) lesson(view, p);
  };
}

function lesson(view: HTMLElement, p: GrammarPoint) {
  view.innerHTML = `
    <button id="back">← Danh sách</button>
    <div class="flash lesson">
      <h2>${esc(p.title)}</h2>
      <div class="pattern">${esc(p.pattern)}</div>
      <p>${esc(p.explain_vi)}</p>
      <h3>Ví dụ <small class="muted">(bấm để nghe)</small></h3>
      ${p.examples.map((x) => `<div class="example" data-zh="${esc(x.zh)}"><div class="hz-mid">${esc(x.zh)}</div><div class="py">${esc(x.pinyin)}</div><div>${esc(x.vi)}</div></div>`).join("")}
      <button class="primary wide" id="practice">Làm bài tập</button>
      <div id="ex"></div>
    </div>`;
  $("#back", view)!.onclick = () => grammarPage(view);
  view.querySelectorAll<HTMLElement>(".example").forEach((el) => (el.onclick = () => speak(el.dataset.zh!)));
  $("#practice", view)!.onclick = async () => {
    $("#practice", view)!.hidden = true;
    const host = $("#ex", view)!;
    const right = await runExercises(host, p.exercises);
    // All right = Good, half = Hard, none = Again.
    const rating = right === p.exercises.length ? 3 : right > 0 ? 2 : 1;
    try {
      const due = await api.gradeCard(grammarItemId(p), "grammar", rating);
      host.innerHTML = `<p>Đúng ${right}/${p.exercises.length} bài. Sẽ ôn lại sau ${formatInterval(due - Date.now() / 1000)}.</p>
        <button class="primary" id="done">Về danh sách</button>`;
      $("#done", view)!.onclick = () => grammarPage(view);
    } catch (e) {
      host.innerHTML = errorBox(e);
    }
  };
}
