// Writing practice: draw each character of due "write" cards; result is graded into FSRS automatically.
import { icons } from "../icons";
import { api, type StudyItem } from "../api";
import { animateChar, isHan, quizChar } from "../components/hanzi-stroke-canvas";
import { renderLevelPicker } from "../components/level-picker";
import { $, errorBox, esc } from "../dom";
import type { Selection } from "../exams";
import { speak } from "../speech";

export async function writingPage(view: HTMLElement) {
  view.innerHTML = `<h2>Luyện viết</h2>
    <p class="muted">Viết từng nét bằng chuột theo đúng thứ tự. Sai 3 lần một nét sẽ hiện gợi ý.</p>
    <div id="picker"></div>
    <div class="picker">
      <label><input type="checkbox" id="outline" /> Hiện chữ mờ để tô theo</label>
      <button class="primary" id="start">Bắt đầu luyện viết</button>
    </div>
    <div id="session"></div>`;
  let sel: Selection;
  await renderLevelPicker($("#picker", view)!, (s) => (sel = s));
  $("#start", view)!.onclick = async () => {
    const host = $("#session", view)!;
    try {
      const queue = await api.studyQueue(sel.exam, sel.level, "write", 200);
      run(host, queue, $<HTMLInputElement>("#outline", view)!.checked);
    } catch (e) {
      host.innerHTML = errorBox(e);
    }
  };
}

function run(host: HTMLElement, queue: StudyItem[], outline: boolean) {
  let done = 0;
  const next = async () => {
    const item = queue.shift();
    if (!item) {
      host.innerHTML = `<div class="flash done"><div class="done-icon">${icons.check(28)}</div><p>${done ? `Xong! Đã luyện viết ${done} từ.` : "Không còn từ nào cần luyện viết ở cấp này hôm nay."}</p></div>`;
      return;
    }
    const w = item.word;
    const chars = [...w.simplified].filter(isHan);
    host.innerHTML = `
      <div class="flash">
        <div class="flash-meta">${item.is_new ? '<span class="tag">Từ mới</span>' : ""} Còn ${queue.length + 1} từ</div>
        <div class="meaning-big">${esc(w.meaning_vi || w.meaning_en)}</div>
        <div class="py-big">${esc(w.pinyin)}</div>
        <div class="write-row" id="row">${chars.map(() => `<div class="write-box"></div>`).join("")}</div>
        <div id="after"></div>
      </div>`;
    const boxes = [...host.querySelectorAll<HTMLElement>(".write-box")];
    let mistakes = 0;
    let hinted = false;
    try {
      for (let k = 0; k < chars.length; k++) {
        boxes[k].classList.add("active");
        const r = await quizChar(boxes[k], chars[k], outline);
        boxes[k].classList.remove("active");
        mistakes += r.mistakes;
        hinted ||= r.hinted;
      }
    } catch (e) {
      host.insertAdjacentHTML("beforeend", errorBox(e));
    }
    // No mistakes = Good, needed a hint = Again, a few slips = Hard.
    const rating = hinted ? 1 : mistakes === 0 ? 3 : 2;
    speak(w.simplified);
    await api.gradeCard(w.id, "write", rating).catch(() => {});
    done++;
    if (rating === 1) queue.push({ word: w, is_new: false });
    $("#after", host)!.innerHTML = `
      <p>${esc(w.simplified)} · ${rating === 3 ? `<span class="ok">${icons.check(17)} Viết đúng</span>` : rating === 2 ? `<span style="color:var(--amber)">${icons.warn(17)} Sai ${mistakes} nét</span>` : `<span class="error">${icons.xCircle(17)} Cần luyện lại</span>`}</p>
      <div class="nav-row"><button id="replay">Xem cách viết</button><button class="primary" id="go">Từ tiếp theo →</button></div>`;
    $("#replay", host)!.onclick = async () => {
      for (let k = 0; k < chars.length; k++) await animateChar(boxes[k], chars[k]);
    };
    $("#go", host)!.onclick = next;
  };
  next();
}
