// Runs a grammar point's exercises one by one; resolves with how many were right on the first try.
import { $, esc } from "../dom";
import { icons } from "../icons";
import type { GrammarExercise } from "../grammar-data";

function shuffled<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

function runOne(host: HTMLElement, ex: GrammarExercise, n: number, total: number): Promise<boolean> {
  return new Promise((resolve) => {
    const feedback = (ok: boolean) => {
      $(".ex-feedback", host)!.innerHTML = `<div class="feedback-box ${ok ? "ok" : "error"}">${ok ? icons.check(18) + " Đúng!" : icons.xCircle(18) + " Chưa đúng."} ${esc(ex.explain_vi)}</div>
        ${ok ? "" : `<p>Đáp án: <b class="hz-mid">${esc(ex.type === "choice" ? ex.options[ex.answer] : ex.answer)}</b></p>`}
        <button class="primary" id="ex-next">Tiếp →</button>`;
      $("#ex-next", host)!.onclick = () => resolve(ok);
    };

    if (ex.type === "choice") {
      host.innerHTML = `<p class="muted">Bài tập ${n}/${total}: chọn từ điền vào chỗ trống</p>
        <div class="hz-mid">${esc(ex.prompt)}</div>
        <div class="options">${ex.options.map((o, k) => `<button data-k="${k}">${esc(o)}</button>`).join("")}</div>
        <div class="ex-feedback"></div>`;
      $(".options", host)!.onclick = (e) => {
        const b = (e.target as HTMLElement).closest<HTMLButtonElement>("button");
        if (!b?.dataset.k || $(".ex-feedback", host)!.innerHTML) return;
        b.classList.add("picked");
        feedback(Number(b.dataset.k) === ex.answer);
      };
      return;
    }

    // order: click tokens to build the sentence; click a placed token to put it back.
    const pool = shuffled(ex.tokens.map((t, i) => ({ t, i })));
    const placed: typeof pool = [];
    const draw = () => {
      host.innerHTML = `<p class="muted">Bài tập ${n}/${total}: sắp xếp thành câu đúng</p>
        <div class="order-line">${placed.map((p, k) => `<button data-p="${k}">${esc(p.t)}</button>`).join("") || '<span class="muted">Bấm các từ bên dưới theo thứ tự</span>'}</div>
        <div class="order-pool">${pool.map((p, k) => `<button data-k="${k}">${esc(p.t)}</button>`).join("")}</div>
        <button class="primary" id="check" ${pool.length ? "disabled" : ""}>Kiểm tra</button>
        <div class="ex-feedback"></div>`;
      $(".order-pool", host)!.onclick = (e) => {
        const k = (e.target as HTMLElement).closest<HTMLElement>("button")?.dataset.k;
        if (k !== undefined) (placed.push(pool.splice(Number(k), 1)[0]), draw());
      };
      $(".order-line", host)!.onclick = (e) => {
        const k = (e.target as HTMLElement).closest<HTMLElement>("button")?.dataset.p;
        if (k !== undefined) (pool.push(placed.splice(Number(k), 1)[0]), draw());
      };
      $("#check", host)!.onclick = () => {
        ($("#check", host) as HTMLButtonElement).disabled = true;
        const built = placed.map((p) => p.t).join("");
        feedback(built === ex.answer || !!ex.alt?.includes(built));
      };
    };
    draw();
  });
}

export async function runExercises(host: HTMLElement, list: GrammarExercise[]): Promise<number> {
  let right = 0;
  for (let i = 0; i < list.length; i++) if (await runOne(host, list[i], i + 1, list.length)) right++;
  return right;
}
