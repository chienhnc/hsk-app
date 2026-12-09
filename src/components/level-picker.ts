// Exam + level selector; remembers the choice and calls onChange.
import { api, type Exam, type LevelInfo } from "../api";
import { esc } from "../dom";
import { EXAM_LABELS, getSelection, levelLabel, setSelection, type Selection } from "../exams";

let cache: LevelInfo[] | undefined;

export async function renderLevelPicker(host: HTMLElement, onChange: (s: Selection) => void) {
  cache ??= await api.listLevels();
  const levels = cache;
  const sel = getSelection();

  const draw = () => {
    const opts = levels.filter((l) => l.exam === sel.exam);
    if (!opts.some((l) => l.level === sel.level)) sel.level = opts[0]?.level ?? 1;
    host.innerHTML = `
      <div class="picker">
        <select data-k="exam">${(Object.keys(EXAM_LABELS) as Exam[])
          .map((e) => `<option value="${e}" ${e === sel.exam ? "selected" : ""}>${esc(EXAM_LABELS[e])}</option>`)
          .join("")}</select>
        <select data-k="level">${opts
          .map(
            (l) =>
              `<option value="${l.level}" ${l.level === sel.level ? "selected" : ""}>${esc(
                levelLabel(l.exam, l.level),
              )} (${l.count} từ)</option>`,
          )
          .join("")}</select>
      </div>`;
    host.querySelectorAll("select").forEach((s) =>
      s.addEventListener("change", () => {
        if (s.dataset.k === "exam") sel.exam = s.value as Exam;
        else sel.level = Number(s.value);
        draw();
        setSelection(sel);
        onChange({ ...sel });
      }),
    );
  };
  draw();
  setSelection(sel);
  onChange({ ...sel });
}
