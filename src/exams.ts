// Exam labels and the user's current exam/level choice (shared by every page).
import type { Exam } from "./api";

export const EXAM_LABELS: Record<Exam, string> = {
  old: "HSK 2.0",
  new: "HSK 3.0 (2021)",
  newest: "HSK 3.0 (2025)",
};

export const levelLabel = (exam: Exam, level: number) =>
  exam !== "old" && level === 7 ? "Cấp 7–9" : `Cấp ${level}`;

export interface Selection {
  exam: Exam;
  level: number;
}

const KEY = "hsk.selection";

export function getSelection(): Selection {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "");
    if (s && s.exam in EXAM_LABELS && Number.isInteger(s.level)) return s;
  } catch {
    /* first run or corrupt value: fall back to default */
  }
  return { exam: "newest", level: 1 };
}

export const setSelection = (s: Selection) => localStorage.setItem(KEY, JSON.stringify(s));
