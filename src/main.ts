// Hash router + shell initialization (navigation icons & light/dark theme toggle).
import { errorBox } from "./dom";
import { icons, type IconName } from "./icons";
import { aboutPage } from "./pages/about-page";
import { grammarPage } from "./pages/grammar-page";
import { homePage } from "./pages/home-page";
import { quizPage } from "./pages/quiz-page";
import { statsPage } from "./pages/stats-page";
import { studyPage } from "./pages/study-page";
import { wordListPage } from "./pages/word-list-page";
import { writingPage } from "./pages/writing-page";
import { checkForUpdate } from "./update-check";

type Page = (view: HTMLElement) => void | Promise<void>;

const routes: Record<string, Page> = {
  "": homePage,
  words: wordListPage,
  study: studyPage,
  stats: statsPage,
  quiz: quizPage,
  write: writingPage,
  grammar: grammarPage,
  about: aboutPage,
};

function initShell() {
  document.querySelectorAll<HTMLElement>("[data-icon]").forEach((el) => {
    const key = el.dataset.icon as IconName | undefined;
    if (key && icons[key] && !el.querySelector("svg")) {
      el.insertAdjacentHTML("afterbegin", icons[key](18));
    }
  });

  const btn = document.getElementById("theme-toggle");
  const syncThemeLabel = () => {
    if (!btn) return;
    const isDark = document.documentElement.dataset.theme === "dark";
    const ico = btn.querySelector(".theme-icon");
    const lbl = btn.querySelector(".theme-label");
    if (ico) ico.innerHTML = isDark ? icons.sun(17) : icons.moon(17);
    if (lbl) lbl.textContent = isDark ? "Giao diện sáng" : "Giao diện tối";
    btn.setAttribute("aria-pressed", String(isDark));
  };
  syncThemeLabel();
  btn?.addEventListener("click", () => {
    const nextDark = document.documentElement.dataset.theme !== "dark";
    if (nextDark) document.documentElement.dataset.theme = "dark";
    else delete document.documentElement.dataset.theme;
    localStorage.setItem("hsk.theme", nextDark ? "dark" : "light");
    syncThemeLabel();
  });
}

async function render() {
  const view = document.getElementById("view")!;
  const name = location.hash.replace(/^#\/?/, "").split("/")[0];
  document.querySelectorAll<HTMLAnchorElement>(".sidebar a[href^='#/']").forEach((a) =>
    a.classList.toggle("active", a.getAttribute("href") === `#/${name}`),
  );
  try {
    await (routes[name] ?? homePage)(view);
  } catch (e) {
    view.innerHTML = errorBox(e);
  }
}

window.addEventListener("hashchange", render);
window.addEventListener("DOMContentLoaded", () => {
  initShell();
  render();
  // Quiet startup check: only reveals the sidebar badge; offline or errors are ignored.
  checkForUpdate()
    .then((u) => {
      const badge = document.getElementById("update-badge");
      if (!u.newer || !badge) return;
      badge.querySelector("span")!.textContent = `Có bản mới ${u.latest}`;
      badge.hidden = false;
    })
    .catch(() => {});
});
