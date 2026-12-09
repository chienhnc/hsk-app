// Progress overview per level for the chosen exam, plus the daily new-word setting.
import { api, type Exam } from "../api";
import { $, errorBox, esc } from "../dom";
import { EXAM_LABELS, getSelection, levelLabel } from "../exams";
import { icons } from "../icons";

export async function statsPage(view: HTMLElement) {
  const exam = getSelection().exam;
  view.innerHTML = `<h2>Thống kê · ${esc(EXAM_LABELS[exam])}</h2><div id="body">Đang tải…</div>`;
  const body = $("#body", view)!;
  try {
    const [s, perDay, quizzes] = await Promise.all([api.stats(exam), api.getNewPerDay(), api.quizHistory(exam)]);
    body.innerHTML = `
      <div class="tiles">
        <div class="tile"><div class="tile-ico">${icons.clock(22)}</div><b>${s.due_now}</b><span>thẻ cần ôn</span></div>
        <div class="tile"><div class="tile-ico jade">${icons.check(22)}</div><b>${s.reviewed_today}</b><span>lượt học hôm nay</span></div>
        <div class="tile"><div class="tile-ico amber">${icons.flame(22)}</div><b>${s.streak_days}</b><span>ngày học liên tục</span></div>
        <div class="tile"><div class="tile-ico">${icons.stats(22)}</div><b>${s.total_reviews}</b><span>tổng lượt học</span></div>
      </div>
      <h3>Tiến độ theo cấp</h3>
      <div class="panel-card">${s.levels
        .map((l) => {
          const pct = l.total ? Math.round((100 * l.learned) / l.total) : 0;
          return `<div class="progress-row">
            <span>${esc(levelLabel(exam as Exam, l.level))}</span>
            <div class="bar"><div style="width:${pct}%"></div></div>
            <span class="muted">${l.learned}/${l.total} đã thuộc · ${l.seen} đã học</span>
          </div>`;
        })
        .join("")}</div>
      <h3>Lịch sử thi thử</h3>
      ${quizzes.length ? `<ul class="word-list">${quizzes
        .map((q) => `<li class="word-row"><span>${esc(levelLabel(exam, q.level))}</span>
          <span class="py">${Math.round((100 * q.correct) / q.total)}%</span>
          <span class="muted">${q.correct}/${q.total} câu · ${new Date(q.finished_at * 1000).toLocaleString("vi-VN")}</span></li>`)
        .join("")}</ul>` : `<p class="muted">Chưa thi lần nào.</p>`}
      <h3>Cài đặt</h3>
      <label>Số từ mới mỗi ngày (mỗi kiểu thẻ):
        <input type="number" id="per-day" min="0" max="200" value="${perDay}" /></label>
      <span id="saved" class="muted"></span>`;
    const input = $<HTMLInputElement>("#per-day", body)!;
    input.onchange = async () => {
      await api.setNewPerDay(Number(input.value) || 0);
      $("#saved", body)!.textContent = "Đã lưu";
    };
  } catch (e) {
    body.innerHTML = errorBox(e);
  }
}
