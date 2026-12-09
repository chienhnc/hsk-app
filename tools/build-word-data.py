"""Build the compact word list the app embeds: src-tauri/data/words.json.

Merges the HSK source (complete.json) with Vietnamese meanings (tools/translate/out/*.json).
Re-run after editing any translation; the content hash becomes data_version, so the app
re-imports on next start without losing study progress.
Usage: python tools/build-word-data.py
"""
import glob
import hashlib
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = json.load(open(os.path.join(ROOT, "src-tauri/data/complete.json"), encoding="utf-8"))

vi = {}
for f in sorted(glob.glob(os.path.join(ROOT, "tools/translate/out/*.json"))):
    vi.update(json.load(open(f, encoding="utf-8")))

words = []
for w in src:
    form = w["forms"][0]
    words.append(
        {
            "s": w["simplified"],
            "t": form["traditional"],
            "p": form["transcriptions"]["pinyin"],
            "vi": vi.get(w["simplified"], ""),
            "en": "; ".join(form["meanings"][:4]),
            "f": w["frequency"] or 999999,  # rank: smaller = more common; new cards go common-first
            "lv": sorted(set(w["level"])),  # source repeats some tags, e.g. 得 has old-2 twice
        }
    )

body = json.dumps(words, ensure_ascii=False, separators=(",", ":"))
version = hashlib.sha256(body.encode("utf-8")).hexdigest()[:16]
out = os.path.join(ROOT, "src-tauri/data/words.json")
with open(out, "w", encoding="utf-8") as f:
    f.write('{"version":"%s","words":%s}' % (version, body))

missing = sum(1 for w in words if not w["vi"])
print(f"{len(words)} words, {len(words) - missing} with Vietnamese, version {version}")
