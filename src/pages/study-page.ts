// Flashcard session with FSRS grading. Keys: Space = show answer, 1–4 = grade.
import { icons } from "../icons";
import { api, type CardKind, type StudyItem } from "../api";
import { renderLevelPicker } from "../components/level-picker";
import { $, errorBox, esc } from "../dom";
import type { Selection } from "../exams";
import { formatInterval } from "../format";
import { speak } from "../speech";

const RATINGS = ["Quên", "Khó", "Được", "Dễ"];
const REQUEUE_WITHIN_SECS = 20 * 60; // learning steps due soon are repeated in this session

// One keyboard handler at a time, across sessions: replaced per card, cleared on leave/restart.
let onKey: ((e: KeyboardEvent) => void) | null = null;
function setKey(fn: typeof onKey) {
  if (onKey) window.removeEventListener("keydown", onKey);
  onKey = fn;
  if (fn) window.addEventListener("keydown", fn);
}

export async function studyPage(view: HTMLElement) {
  view.innerHTML = `<h2>Học thẻ</h2><div id="picker"></div>
    <div class="picker">
      <select id="kind">
        <option value="read">Nhìn chữ Hán → nhớ nghĩa</option>
        <option value="recall">Nhìn nghĩa → nhớ chữ Hán</option>
      </select>
      <button class="primary" id="start">Bắt đầu học</button>
    </div>
    <div id="session"></div>`;
  let sel: Selection;
  await renderLevelPicker($("#picker", view)!, (s) => (sel = s));
  const kindEl = $<HTMLSelectElement>("#kind", view)!;
  kindEl.value = localStorage.getItem("hsk.kind") ?? "read";
  kindEl.onchange = () => localStorage.setItem("hsk.kind", kindEl.value);
  $("#start", view)!.onclick = () => runSession($("#session", view)!, sel, kindEl.value as CardKind);
}

async function runSession(host: HTMLElement, sel: Selection, kind: CardKind) {
  let queue: StudyItem[];
  try {
    queue = await api.studyQueue(sel.exam, sel.level, kind, 200);
  } catch (e) {
    host.innerHTML = errorBox(e);
    return;
  }
  let done = 0;
  setKey(null); // a restarted session must not leave the old session's keys active
  window.addEventListener("hashchange", () => setKey(null), { once: true });

  const next = async () => {
    const item = queue.shift();
    if (!item) {
      setKey(null);
      host.innerHTML = queue.length || done
        ? `<div class="flash done"><div class="done-icon">${icons.check(28)}</div><p>Xong! Hôm nay đã học ${done} lượt.</p><a class="btn" href="#/stats">${icons.stats(17)} Xem thống kê</a></div>`
        : `<div class="flash done"><p>Không còn thẻ nào cần học ở cấp này hôm nay.</p>
           <p class="muted">Có thể tăng số từ mới mỗi ngày ở trang Thống kê, hoặc chọn cấp khác.</p></div>`;
      return;
    }
    const w = item.word;
    const front =
      kind === "recall"
        ? `<div class="meaning-big">${esc(w.meaning_vi || w.meaning_en)}</div>`
        : `<div class="hz-big">${esc(w.simplified)}</div>`;
    host.innerHTML = `
      <div class="flash">
        <div class="flash-meta">${item.is_new ? '<span class="tag">Từ mới</span>' : ""} Còn ${queue.length + 1} thẻ</div>
        ${front}
        <div id="back" hidden>
          ${kind === "recall" ? `<div class="hz-big">${esc(w.simplified)}</div>` : ""}
          <div class="py-big">${esc(w.pinyin)}</div>
          ${kind === "read" ? `<div class="meaning-big">${esc(w.meaning_vi || w.meaning_en)}</div>` : ""}
          ${w.traditional !== w.simplified ? `<div class="muted">Phồn thể: ${esc(w.traditional)}</div>` : ""}
        </div>
        <button class="primary wide" id="show">Hiện đáp án (Space)</button>
        <div class="grade" id="grade" hidden></div>
      </div>`;

    const show = async () => {
      $("#back", host)!.hidden = false;
      $("#show", host)!.hidden = true;
      speak(w.simplified);
      const iv = await api.previewCard(w.id, kind).catch(() => [0, 0, 0, 0]);
      const grade = $("#grade", host)!;
      grade.hidden = false;
      grade.innerHTML = RATINGS.map(
        (r, i) => `<button data-r="${i + 1}"><b>${r}</b><small>${formatInterval(iv[i])}</small><kbd>${i + 1}</kbd></button>`,
      ).join("");
      grade.onclick = (e) => {
        const b = (e.target as HTMLElement).closest<HTMLElement>("button");
        if (b?.dataset.r) answer(Number(b.dataset.r));
      };
      setKey((e) => /^[1-4]$/.test(e.key) && answer(Number(e.key)));
    };

    let answered = false;
    const answer = async (rating: number) => {
      if (answered) return;
      answered = true;
      try {
        const due = await api.gradeCard(w.id, kind, rating);
        done++;
        if (due - Date.now() / 1000 < REQUEUE_WITHIN_SECS) queue.push({ word: w, is_new: false });
        next();
      } catch (e) {
        host.insertAdjacentHTML("beforeend", errorBox(e));
        answered = false;
      }
    };

    $("#show", host)!.onclick = show;
    setKey((e) => e.code === "Space" && (e.preventDefault(), show()));
  };
  next();
}
