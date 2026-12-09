// Grammar lessons bundled from src-tauri/data/grammar/level-*.json (authored content, see phase 7).
export interface GrammarExample {
  zh: string;
  pinyin: string;
  vi: string;
}

export type GrammarExercise =
  | { type: "choice"; prompt: string; options: string[]; answer: number; explain_vi: string }
  | { type: "order"; tokens: string[]; answer: string; alt?: string[]; explain_vi: string }; // alt: other valid orders

export interface GrammarPoint {
  id: string; // "L1-05"
  level: number;
  title: string;
  pattern: string;
  explain_vi: string;
  examples: GrammarExample[];
  exercises: GrammarExercise[];
}

const files = import.meta.glob<GrammarPoint[]>("../src-tauri/data/grammar/level-*.json", {
  eager: true,
  import: "default",
});

export const GRAMMAR: GrammarPoint[] = Object.values(files)
  .flat()
  .sort((a, b) => a.id.localeCompare(b.id));

export const grammarLevels = () => [...new Set(GRAMMAR.map((p) => p.level))].sort((a, b) => a - b);

/** Stable numeric id for the FSRS card table: "L2-07" -> 2007. */
export const grammarItemId = (p: GrammarPoint) => {
  const [, lv, n] = p.id.match(/^L(\d+)-(\d+)$/) ?? [];
  return Number(lv) * 1000 + Number(n);
};
