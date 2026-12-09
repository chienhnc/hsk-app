// Typed wrappers around Rust commands. Keep in sync with src-tauri/src/commands/*.rs.
import { invoke } from "@tauri-apps/api/core";

export type Exam = "old" | "new" | "newest";

export interface LevelInfo {
  exam: Exam;
  level: number;
  count: number;
}

export interface Word {
  id: number;
  simplified: string;
  traditional: string;
  pinyin: string;
  meaning_vi: string;
  meaning_en: string;
}

/** read: hanzi → meaning, recall: meaning → hanzi, write: draw the hanzi. */
export type CardKind = "read" | "recall" | "write" | "grammar";

export interface StudyItem {
  word: Word;
  is_new: boolean;
}

export interface LevelStat {
  level: number;
  total: number;
  learned: number;
  seen: number;
}

export interface Stats {
  levels: LevelStat[];
  due_now: number;
  reviewed_today: number;
  streak_days: number;
  total_reviews: number;
}

export interface QuizQuestion {
  idx: number;
  qtype: "meaning" | "hanzi" | "pinyin";
  prompt: string;
  options: string[];
}

export interface QuizView {
  attempt_id: number;
  deadline: number;
  questions: QuizQuestion[];
}

export interface QuizResultItem {
  qtype: QuizQuestion["qtype"];
  prompt: string;
  options: string[];
  answer: number;
  chosen: number | null;
  hanzi: string;
  pinyin: string;
  meaning: string;
}

export interface QuizResult {
  total: number;
  correct: number;
  items: QuizResultItem[];
}

export interface QuizAttempt {
  id: number;
  level: number;
  finished_at: number;
  total: number;
  correct: number;
}

export const api = {
  startQuiz: (exam: Exam, level: number, count: number, minutes: number) =>
    invoke<QuizView>("start_quiz", { exam, level, count, minutes }),
  answerQuiz: (attemptId: number, idx: number, chosen: number) =>
    invoke<void>("answer_quiz", { attemptId, idx, chosen }),
  finishQuiz: (attemptId: number) => invoke<QuizResult>("finish_quiz", { attemptId }),
  quizHistory: (exam: Exam) => invoke<QuizAttempt[]>("quiz_history", { exam }),
  listLevels: () => invoke<LevelInfo[]>("list_levels"),
  listWords: (exam: Exam, level: number, offset: number, limit: number) =>
    invoke<Word[]>("list_words", { exam, level, offset, limit }),
  studyQueue: (exam: Exam, level: number, kind: CardKind, limit: number) =>
    invoke<StudyItem[]>("study_queue", { exam, level, kind, limit }),
  previewCard: (itemId: number, kind: CardKind) =>
    invoke<[number, number, number, number]>("preview_card", { itemId, kind }),
  gradeCard: (itemId: number, kind: CardKind, rating: number) =>
    invoke<number>("grade_card", { itemId, kind, rating }),
  cardStates: (kind: CardKind, itemIds: number[]) =>
    invoke<{ item_id: number; due: number; state: number }[]>("card_states", { kind, itemIds }),
  getNewPerDay: () => invoke<number>("get_new_per_day"),
  setNewPerDay: (value: number) => invoke<void>("set_new_per_day", { value }),
  stats: (exam: Exam) => invoke<Stats>("stats", { exam }),
};
