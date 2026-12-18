"""source/bsb.txt -> data/books/NN.json (one per book) + data/index.json.

Each book file: {"n": "Genesis", "c": [[verse text, ...], ...]} where c[ch-1][v-1] is the text
(null for verse numbers the BSB leaves out, e.g. Matthew 17:21).
"""
import json, re, pathlib, sys
from collections import OrderedDict

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from psalm_titles import split_title

ROOT = pathlib.Path(__file__).resolve().parents[1]
books = OrderedDict()
for line in (ROOT / "source" / "bsb.txt").read_text(encoding="utf-8-sig").splitlines():
    m = re.match(r"^(.+?) (\d+):(\d+)\t(.*)$", line)
    if not m:
        continue
    name, ch, v, text = m.group(1), int(m.group(2)), int(m.group(3)), m.group(4).strip()
    chs = books.setdefault(name, {})
    chs.setdefault(ch, {})[v] = text

out = ROOT / "data" / "books"
out.mkdir(parents=True, exist_ok=True)
index, total, gaps = [], 0, []
for i, (name, chs) in enumerate(books.items(), 1):
    chapters = []
    for c in range(1, max(chs) + 1):
        vs = chs.get(c, {})
        arr = [vs.get(v) for v in range(1, max(vs) + 1)] if vs else []
        gaps += [f"{name} {c}:{v+1}" for v, t in enumerate(arr) if t is None]
        total += sum(t is not None for t in arr)
        chapters.append(arr)
    # Book list says "Psalms"; references say "Psalm 23:1" ("r" = name used in references).
    book = {"n": "Psalms" if name == "Psalm" else name, "r": name, "c": chapters}
    if name == "Psalm":  # titles become headings: {"3": "A Psalm of David, when he fled..."}
        book["t"] = {}
        for c, arr in enumerate(chapters, 1):
            title, rest = split_title(arr[0])
            if title:
                book["t"][str(c)] = title
                arr[0] = rest
    (out / f"{i:02d}.json").write_text(json.dumps(book, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    index.append({"id": i, "n": book["n"], "r": name, "ch": [len(c) for c in chapters]})
(ROOT / "data" / "index.json").write_text(json.dumps(index, separators=(",", ":")), encoding="utf-8")
print(len(books), "books,", total, "verses,", len(gaps), "omitted verse numbers:", ", ".join(gaps))
