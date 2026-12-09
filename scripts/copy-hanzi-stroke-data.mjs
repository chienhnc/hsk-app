// Copy stroke-order data for every character used in the HSK word list into public/strokes/,
// so writing practice works offline and the app ships ~3k files instead of all ~9.5k.
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "node_modules", "hanzi-writer-data");
const out = join(root, "public", "strokes");
mkdirSync(out, { recursive: true });

const { words } = JSON.parse(readFileSync(join(root, "src-tauri", "data", "words.json"), "utf8"));
const chars = new Set(words.flatMap((w) => [...w.s]).filter((c) => /\p{Script=Han}/u.test(c)));

let copied = 0;
const missing = [];
for (const c of chars) {
  const f = join(src, `${c}.json`);
  if (existsSync(f)) {
    copyFileSync(f, join(out, `${c}.json`));
    copied++;
  } else missing.push(c);
}
// Stroke data is under the Arphic Public License; it must travel with the files.
copyFileSync(join(src, "ARPHICPL.TXT"), join(out, "ARPHICPL.TXT"));
console.log(`strokes: ${copied} copied, ${missing.length} missing${missing.length ? ": " + missing.join("") : ""}`);
