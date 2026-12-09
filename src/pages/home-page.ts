// Start screen: greeting with today's numbers, then shortcuts to each learning mode.
import { api } from "../api";
import { esc } from "../dom";
import { EXAM_LABELS, getSelection } from "../exams";
import { icons, type IconName } from "../icons";

const MODES: [href: string, icon: IconName, color: string, title: string, desc: string][] = [
  ["#/study", "cards", "", "Học thẻ", "Học từ mới và ôn từ cũ đúng lúc sắp quên"],
  ["#/grammar", "grammar", "jade", "Ngữ pháp", "Mẫu câu HSK, ví dụ có tiếng đọc và bài tập"],
  ["#/write", "write", "amber", "Luyện viết", "Tập viết chữ Hán đúng thứ tự nét"],
  ["#/quiz", "quiz", "indigo", "Thi thử", "Trắc nghiệm từ vựng có hẹn giờ như thi thật"],
  ["#/words", "words", "jade", "Từ vựng", "Tra từ theo đề và cấp, bấm để nghe"],
  ["#/stats", "stats", "amber", "Thống kê", "Tiến độ từng cấp và chuỗi ngày học"],
];

export async function homePage(view: HTMLElement) {
  const exam = getSelection().exam;
  view.innerHTML = `
    <section class="hero-card">
      <div class="hero-copy">
        <span class="hero-eyebrow">${icons.flame(14)} ${esc(EXAM_LABELS[exam])}</span>
        <h1 class="hero-title">Mỗi ngày một chút, chữ Hán sẽ thành quen</h1>
        <p class="hero-sub">Ôn đúng thẻ đến hạn, học thêm vài từ mới, rồi luyện viết hoặc thi thử.</p>
        <div class="hero-actions">
          <a class="btn primary" href="#/study">${icons.cards(17)} Bắt đầu học hôm nay</a>
          <a class="btn" href="#/quiz">${icons.quiz(17)} Thi thử</a>
        </div>
      </div>
      <div class="hero-seal-block" aria-hidden="true">
        <div class="hanzi-hero">学而<br>时习</div>
        <div class="hero-seal-py">xué ér shí xí</div>
      </div>
    </section>
    <div class="home-summary" id="summary"></div>
    <div class="menu">${MODES.map(
      ([href, icon, color, title, desc]) => `
      <a class="card-link" href="${href}">
        <div class="card-link-head"><span class="card-badge ${color}">${icons[icon](20)}</span>${icons.arrowRight(16)}</div>
        <div><b>${title}</b><span>${desc}</span></div>
      </a>`,
    ).join("")}</div>`;

  try {
    const s = await api.stats(exam);
    view.querySelector("#summary")!.innerHTML = (
      [
        [icons.clock(20), s.due_now, "thẻ cần ôn"],
        [icons.check(20), s.reviewed_today, "lượt học hôm nay"],
        [icons.flame(20), s.streak_days, "ngày học liên tục"],
      ] as const
    )
      .map(([ico, n, label]) => `<div class="summary-pill">${ico}<div><b>${n}</b><span>${label}</span></div></div>`)
      .join("");
  } catch {
    // The numbers are a nicety; the menu works without them.
  }
}
