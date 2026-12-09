// Hash router: each route renders one page into #view.
import { errorBox } from "./dom";
import { aboutPage } from "./pages/about-page";
import { grammarPage } from "./pages/grammar-page";
import { homePage } from "./pages/home-page";
import { quizPage } from "./pages/quiz-page";
import { statsPage } from "./pages/stats-page";
import { studyPage } from "./pages/study-page";
import { wordListPage } from "./pages/word-list-page";
import { writingPage } from "./pages/writing-page";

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

async function render() {
  const view = document.getElementById("view")!;
  const name = location.hash.replace(/^#\/?/, "").split("/")[0];
  document.querySelectorAll<HTMLAnchorElement>("nav a").forEach((a) =>
    a.classList.toggle("active", a.getAttribute("href") === `#/${name}`),
  );
  try {
    await (routes[name] ?? homePage)(view);
  } catch (e) {
    view.innerHTML = errorBox(e);
  }
}

window.addEventListener("hashchange", render);
window.addEventListener("DOMContentLoaded", render);
