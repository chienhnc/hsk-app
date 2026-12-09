// Browse vocabulary of one exam/level, loading more as the user scrolls.
import { api, type Word } from "../api";
import { renderLevelPicker } from "../components/level-picker";
import { $, errorBox, esc } from "../dom";
import type { Selection } from "../exams";
import { speak } from "../speech";

const PAGE = 100;

const row = (w: Word) => `
  <li class="word-row" data-hz="${esc(w.simplified)}" title="Bấm để nghe">
    <span class="hz">${esc(w.simplified)}</span>
    <span class="py">${esc(w.pinyin)}</span>
    <span class="vi">${w.meaning_vi ? esc(w.meaning_vi) : `<i class="muted">(chưa dịch) ${esc(w.meaning_en)}</i>`}</span>
  </li>`;

export async function wordListPage(view: HTMLElement) {
  view.innerHTML = `<h2>Từ vựng</h2><div id="picker"></div><ul class="word-list" id="list"></ul>
    <button id="more" hidden>Tải thêm</button>`;
  const list = $("#list", view)!;
  const more = $<HTMLButtonElement>("#more", view)!;
  let sel: Selection;
  let offset = 0;
  let gen = 0; // drops results of a load started before the level changed

  const load = async () => {
    const my = gen;
    try {
      const words = await api.listWords(sel.exam, sel.level, offset, PAGE);
      if (my !== gen) return;
      list.insertAdjacentHTML("beforeend", words.map(row).join(""));
      offset += words.length;
      more.hidden = words.length < PAGE;
    } catch (e) {
      list.insertAdjacentHTML("beforeend", errorBox(e));
    }
  };

  list.addEventListener("click", (e) => {
    const li = (e.target as HTMLElement).closest<HTMLElement>(".word-row");
    if (li?.dataset.hz) speak(li.dataset.hz);
  });
  more.addEventListener("click", load);

  await renderLevelPicker($("#picker", view)!, (s) => {
    sel = s;
    gen++;
    offset = 0;
    list.innerHTML = "";
    load();
  });
}
