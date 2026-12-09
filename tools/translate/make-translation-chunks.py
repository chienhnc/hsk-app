"""Split HSK words into chunks for one-off English -> Vietnamese meaning translation.

Lowest level first, so easy levels get translated (and reviewed) first.
Usage: python make-translation-chunks.py <complete.json> <out_dir> <chunk_size>
"""
import json
import os
import sys

src, out_dir, size = sys.argv[1], sys.argv[2], int(sys.argv[3])
words = json.load(open(src, encoding="utf-8"))


def min_level(w):
    return min(int(l.split("-")[1]) for l in w["level"])


# frequency is a rank: smaller = more common.
words.sort(key=lambda w: (min_level(w), w["frequency"] or 10**9))
os.makedirs(out_dir, exist_ok=True)
rows = [
    {
        "w": w["simplified"],
        "p": w["forms"][0]["transcriptions"]["pinyin"],
        # Cap at 5 senses: learners need the main meanings, not every dictionary gloss.
        "en": "; ".join(m for f in w["forms"] for m in f["meanings"][:5])[:300],
    }
    for w in words
]
for i in range(0, len(rows), size):
    with open(os.path.join(out_dir, f"{i // size:02d}.json"), "w", encoding="utf-8") as f:
        json.dump(rows[i : i + size], f, ensure_ascii=False, indent=0)
print(len(rows), "words ->", (len(rows) + size - 1) // size, "chunks")
