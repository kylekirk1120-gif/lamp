"""Build data/plans.json: reading plans, book groups and a short description of every book.

Readings are encoded as "book.chapter" or "book.chapter.v1-v2" (book = 1..66).
Every reference is checked against data/index.json, so a typo fails the build.

Usage: python tools/build_plans.py
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
INDEX = json.loads((ROOT / "data/index.json").read_text(encoding="utf-8"))
BY_NAME = {b["r"].lower(): b for b in INDEX}
CH = {b["id"]: b["ch"] for b in INDEX}  # book id -> verse count per chapter


def ref(s):
    """'Philippians 4:4-13' -> '50.4.4-13'; 'Psalm 23' -> '19.23'."""
    m = re.fullmatch(r"(.+?) (\d+)(?::(\d+)-(\d+))?", s.strip())
    if not m:
        raise SystemExit(f"bad reference: {s}")
    name, c, v1, v2 = m.group(1).lower(), int(m.group(2)), m.group(3), m.group(4)
    b = BY_NAME.get(name)
    if not b:
        raise SystemExit(f"unknown book in: {s}")
    if not 1 <= c <= len(b["ch"]):
        raise SystemExit(f"no chapter {c} in {b['r']}: {s}")
    if v1:
        v1, v2 = int(v1), int(v2)
        if not 1 <= v1 <= v2 <= b["ch"][c - 1]:
            raise SystemExit(f"verses out of range ({b['ch'][c - 1]} in chapter): {s}")
        return f"{b['id']}.{c}.{v1}-{v2}"
    return f"{b['id']}.{c}"


def days(*items):
    """Each item is one day: a reference string, or several separated by ' + '."""
    return [[ref(x) for x in item.split(" + ")] for item in items]


def chapters(book, first=1, last=None):
    b = BY_NAME[book.lower()]
    last = last or len(b["ch"])
    return [f"{b['id']}.{c}" for c in range(first, last + 1)]


def book_range(first, last):
    """All chapters of books first..last (by id)."""
    return [f"{b}.{c}" for b in range(first, last + 1) for c in range(1, len(CH[b]) + 1)]


def verses_in(r):
    p = r.split(".")
    if len(p) == 3:
        a, b = map(int, p[2].split("-"))
        return b - a + 1
    return CH[int(p[0])][int(p[1]) - 1]


def spread(chs, n_days):
    """Split a chapter list into n_days days of roughly equal length (by verses), at least one chapter a day."""
    assert len(chs) >= n_days
    vs = [verses_in(c) for c in chs]
    total = sum(vs)
    out, i, done = [], 0, 0
    for d in range(n_days):
        left_after = n_days - d - 1           # days still to fill after this one
        day = [chs[i]]; done += vs[i]; i += 1  # every day gets at least one chapter
        target = total * (d + 1) / n_days
        while i < len(chs) and len(chs) - i > left_after and done + vs[i] / 2 <= target:
            day.append(chs[i]); done += vs[i]; i += 1
        out.append(day)
    out[-1].extend(chs[i:])
    return out


def one_a_day(chs):
    return [[c] for c in chs]


def interleave(a, b):
    """Merge two chapter lists so b is spread evenly through a."""
    tagged = [(i / len(a), 0, x) for i, x in enumerate(a)] + [((j + 0.5) / len(b), 1, x) for j, x in enumerate(b)]
    return [x for _, _, x in sorted(tagged)]


def zip_tracks(*tracks):
    n = len(tracks[0])
    return [sum((t[d] for t in tracks), []) for d in range(n)]


PLANS = []


def plan(shelf, pid, title, blurb, day_list):
    PLANS.append({"id": pid, "shelf": shelf, "title": title, "blurb": blurb, "days": day_list})


# ------------------------------------------------------------------ Start here
plan("start", "john", "The Gospel of John",
     "The best first book for most people: who Jesus is, in the words of one of his closest friends. One chapter a day.",
     one_a_day(chapters("John")))
plan("start", "big-story", "The Big Story",
     "The whole Bible in 30 days through its turning points, from creation to the new creation. Read this to see how it all fits together.",
     days("Genesis 1", "Genesis 2", "Genesis 3", "Genesis 12:1-9 + Genesis 15", "Genesis 22:1-19", "Genesis 50:15-26",
          "Exodus 3:1-15", "Exodus 12:1-32", "Exodus 14", "Exodus 20:1-21", "Deuteronomy 6", "Joshua 1",
          "1 Samuel 16", "2 Samuel 7", "1 Kings 18", "2 Kings 17:6-23", "Isaiah 9:1-7 + Isaiah 53", "Jeremiah 31:31-34 + Ezekiel 37:1-14",
          "Nehemiah 8", "Luke 2:1-40", "Mark 1", "Matthew 5", "John 3:1-21", "Luke 15", "Mark 15", "Luke 24",
          "Acts 2", "Romans 8", "Ephesians 2", "Revelation 21 + Revelation 22"))
plan("start", "who-is-jesus", "Who Is Jesus?",
     "Fourteen short readings on who Jesus said he was and what his first followers came to believe.",
     days("John 1:1-18", "Mark 4:35-41", "John 6:25-51", "Matthew 16:13-28", "John 10:1-18", "John 11:17-44",
          "John 14:1-14", "Isaiah 53", "Philippians 2:1-11", "Colossians 1:15-23", "Hebrews 1", "Luke 24:13-35",
          "John 20:19-31", "Revelation 1:9-20"))

# ------------------------------------------------------------------ Feelings & topics (7 days each)
TOPICS = [
    ("anxiety", "Anxiety & Peace", "For worried, restless seasons.",
     ["Philippians 4:4-13", "Matthew 6:25-34", "Psalm 23", "Psalm 46", "Isaiah 41:8-13", "John 14:15-31", "1 Peter 5:6-11"]),
    ("prayer", "Learning to Pray", "How Jesus and others prayed, and what he taught about it.",
     ["Matthew 6:5-15", "Luke 11:1-13", "Psalm 51", "Luke 18:1-14", "Ephesians 3:14-21", "James 5:13-18", "John 17"]),
    ("hard-times", "Hope in Hard Times", "For grief, pain and long waits.",
     ["Psalm 42", "Lamentations 3:19-33", "Romans 5:1-11", "Romans 8:18-39", "2 Corinthians 4:7-18", "James 1:2-18", "Revelation 21:1-7"]),
    ("identity", "Who God Says You Are", "What the Bible says about you when you doubt your worth.",
     ["Psalm 139", "Ephesians 1:3-14", "Ephesians 2:1-10", "Romans 8:1-17", "1 Peter 2:4-10", "Galatians 4:1-7", "1 John 3:1-10"]),
    ("forgiveness", "Forgiveness", "Being forgiven, and forgiving others.",
     ["Psalm 32", "Psalm 103", "Luke 15:11-32", "Luke 7:36-50", "Matthew 18:21-35", "Colossians 3:12-17", "1 John 1"]),
    ("wisdom", "Wisdom for Everyday Life", "Practical wisdom for decisions, words, work and money.",
     ["Psalm 1", "Proverbs 3", "Proverbs 16", "James 1:2-8 + James 3:13-18", "Ecclesiastes 3:1-15", "Matthew 7:24-29", "Proverbs 4"]),
    ("love", "Love", "God's love, and how to love other people.",
     ["1 Corinthians 13", "1 John 4:7-21", "John 15:9-17", "Romans 12:9-21", "Luke 10:25-37", "John 13:1-17", "Ruth 1"]),
    ("courage", "Courage", "For when you're afraid of what's ahead.",
     ["Joshua 1:1-9", "1 Samuel 17:32-50", "Psalm 27", "Isaiah 40:27-31", "Daniel 3", "Daniel 6", "Ephesians 6:10-20"]),
    ("gratitude", "Joy & Gratitude", "Learning to give thanks in every season.",
     ["Psalm 100", "Psalm 103:1-5 + Psalm 136:1-9", "Luke 17:11-19", "Philippians 4:4-9", "1 Thessalonians 5:12-24", "Habakkuk 3:17-19", "Psalm 16"]),
    ("purpose", "Purpose & Calling", "What you're made for and how to live it.",
     ["Genesis 1:26-31", "Micah 6:6-8", "Matthew 22:34-40", "Matthew 28:16-20", "Romans 12:1-8", "Ephesians 2:8-10 + Colossians 3:17-24", "1 Corinthians 12:12-27"]),
]
for pid, title, blurb, refs in TOPICS:
    plan("topics", pid, title, blurb, days(*refs))

# ------------------------------------------------------------------ Stories & people
plan("stories", "joseph", "Joseph", "A family betrayal turned into a rescue. Genesis' great story, in 11 days.",
     days(*[f"Genesis {c}" for c in (37, 39, 40, 41, 42, 43, 44, 45, 46, 47, 50)]))
plan("stories", "exodus", "Out of Egypt", "Moses, the plagues, the Red Sea and Mount Sinai: Exodus 1–20.",
     one_a_day(chapters("Exodus", 1, 20)))
plan("stories", "david", "The Life of David", "Shepherd, giant-slayer, king and sinner, in 13 days.",
     days("1 Samuel 16", "1 Samuel 17", "1 Samuel 18", "1 Samuel 20", "1 Samuel 24", "2 Samuel 5", "2 Samuel 6",
          "2 Samuel 7", "2 Samuel 9", "2 Samuel 11", "2 Samuel 12", "Psalm 51", "1 Kings 2:1-12"))
plan("stories", "elijah", "Elijah & Elisha", "Two prophets, fire from heaven and a widow's oil. One week.",
     days("1 Kings 17", "1 Kings 18", "1 Kings 19", "1 Kings 21", "2 Kings 2", "2 Kings 4", "2 Kings 5"))
plan("stories", "sermon", "The Sermon on the Mount", "Jesus' best-known teaching (Matthew 5–7), slowly, in 6 days.",
     days("Matthew 5:1-16", "Matthew 5:17-48", "Matthew 6:1-18", "Matthew 6:19-34", "Matthew 7:1-14", "Matthew 7:15-29"))
plan("stories", "parables", "Parables of Jesus", "Ten of the stories Jesus told, one a day.",
     days("Matthew 13:1-23", "Matthew 13:24-52", "Luke 10:25-37", "Luke 15", "Luke 16:19-31", "Matthew 18:21-35",
          "Matthew 20:1-16", "Luke 18:1-14", "Matthew 25:1-30", "Matthew 25:31-46"))
plan("stories", "early-church", "The Early Church", "Acts: how a few frightened followers carried the news across the Roman world.",
     one_a_day(chapters("Acts")))

# ------------------------------------------------------------------ Through the Bible
psalms = chapters("Psalm")
ot_no_psalms = [c for c in book_range(1, 39) if not c.startswith("19.")]
nt = book_range(40, 66)
plan("through", "bible-year", "The Bible in a Year",
     "Every chapter in 365 days. Each day has an Old Testament reading plus a New Testament or Psalm reading, about 15 minutes.",
     zip_tracks(spread(ot_no_psalms, 365), spread(interleave(nt, psalms), 365)))
plan("through", "nt-90", "New Testament in 90 Days", "All 27 books from Matthew to Revelation, about 10 minutes a day.",
     spread(nt, 90))
plan("through", "gospels", "The Four Gospels", "The life of Jesus as told by Matthew, Mark, Luke and John, one chapter a day.",
     one_a_day(book_range(40, 43)))
psalm_prov = []
for d in range(31):
    day = [f"20.{d + 1}"]
    if d < 30:
        day += [f"19.{d * 5 + i + 1}" for i in range(5)]
    psalm_prov.append(day)
plan("through", "psalms-proverbs", "Psalms & Proverbs in a Month", "The Bible's songbook and its book of wisdom: a Proverb and five Psalms a day.",
     psalm_prov)

# ------------------------------------------------------------------ Book groups (also used by the Bible tab's book list)
GROUPS = [
    ("Law", "The beginning: creation, the first families, and God's covenant with Israel.", range(1, 6)),
    ("History", "Israel's story from entering the promised land to exile and return.", range(6, 18)),
    ("Wisdom & Poetry", "Prayers, songs and wisdom for real life.", range(18, 23)),
    ("Major Prophets", "Long books of God's messages to Israel: warning, comfort and promise.", range(23, 28)),
    ("Minor Prophets", "Twelve shorter prophetic books.", range(28, 40)),
    ("Gospels", "Four accounts of the life, death and resurrection of Jesus.", range(40, 44)),
    ("Acts", "The first church, from Jerusalem to Rome.", range(44, 45)),
    ("Paul's Letters", "Letters to churches and friends about faith and everyday life.", range(45, 58)),
    ("Other Letters", "Letters from other early Christian leaders.", range(58, 66)),
    ("Prophecy", "John's vision of the end of the story.", range(66, 67)),
]
for name, desc, ids in GROUPS:
    ids = list(ids)
    if name in ("Gospels", "Acts"):
        continue  # already on other shelves ("The Four Gospels", "The Early Church")
    plan("books", "group-" + re.sub(r"\W+", "-", name.lower()).strip("-"), name, desc + " One chapter a day.",
         one_a_day(book_range(ids[0], ids[-1])))

BLURBS = {
    1: "Creation, the fall, the flood, and Abraham's family.", 2: "Slavery in Egypt, Moses, and the covenant at Sinai.",
    3: "Laws for worship, sacrifice and holy living.", 4: "Forty years in the wilderness.",
    5: "Moses' farewell speeches before the promised land.", 6: "Israel enters and settles the land.",
    7: "Cycles of failure and rescue under Israel's judges.", 8: "A short story of loyalty, love and redemption.",
    9: "Samuel, Saul, and young David.", 10: "David's reign: triumphs and failures.",
    11: "Solomon, the temple, and a kingdom split in two.", 12: "The kings of Israel and Judah, ending in exile.",
    13: "Israel's history retold, focusing on David.", 14: "Judah's kings and the temple, to the exile.",
    15: "The return from exile and the rebuilt temple.", 16: "Rebuilding Jerusalem's walls.",
    17: "A Jewish queen saves her people.", 18: "Why do good people suffer? A man wrestles with God.",
    19: "150 prayers and songs for every emotion.", 20: "Short sayings of practical wisdom.",
    21: "Searching for meaning in a fleeting life.", 22: "A love poem.",
    23: "Judgment and comfort, and the promise of a coming Servant.", 24: "A prophet's warnings before Jerusalem falls.",
    25: "Poems of grief over Jerusalem.", 26: "Visions of God's glory, exile and restoration.",
    27: "Faithfulness in Babylon, and visions of the future.", 28: "God's faithful love for an unfaithful people.",
    29: "A locust plague and the promise of the Spirit.", 30: "A call for justice.",
    31: "A short warning to Edom.", 32: "A reluctant prophet and God's mercy.",
    33: "Do justice, love mercy, walk humbly.", 34: "The fall of Nineveh.",
    35: "A prophet asks God hard questions.", 36: "The day of the Lord, and joy after it.",
    37: "A call to rebuild the temple.", 38: "Visions of hope and a coming king.",
    39: "The last word of the Old Testament.", 40: "Jesus as the promised King; includes the Sermon on the Mount.",
    41: "The shortest, fastest-moving gospel.", 42: "A careful account, with many parables and the outsiders Jesus welcomed.",
    43: "Who Jesus is, in signs and conversations. A great place to start.", 44: "The church is born and spreads.",
    45: "The fullest explanation of the gospel.", 46: "Advice to a divided church, including the love chapter.",
    47: "Strength in weakness.", 48: "Freedom by grace, not rules.",
    49: "Our place in Christ and in his church.", 50: "Joy from a prison cell.",
    51: "Christ above all.", 52: "Encouragement to a young church.",
    53: "Living faithfully while waiting for Jesus' return.", 54: "Advice to a young church leader.",
    55: "Paul's last letter.", 56: "Sound teaching and good works.",
    57: "A personal plea for a runaway slave.", 58: "Jesus is greater; faith that endures.",
    59: "Faith that shows in everyday actions.", 60: "Hope while suffering.",
    61: "Grow in faith; watch for false teachers.", 62: "Love, light, and assurance.",
    63: "Walk in truth and love.", 64: "Hospitality and faithfulness.",
    65: "Contend for the faith.", 66: "A vision of Jesus' victory and the new creation.",
}
assert sorted(BLURBS) == list(range(1, 67))

SHELVES = [
    ("start", "Start here", "Not sure where to begin? Pick one of these."),
    ("topics", "For what you're going through", "A week of short readings on one theme."),
    ("stories", "Stories & people", "Follow one story or one person from start to finish."),
    ("through", "Through the Bible", "Bigger plans that cover whole sections."),
    ("books", "Section by section", "Read one part of the Bible straight through."),
]

for p in PLANS:
    assert all(p["days"]) and all(all(day) for day in p["days"]), p["id"]
ids = [p["id"] for p in PLANS]
assert len(ids) == len(set(ids)), "duplicate plan id"

# The whole-Bible plans must cover every chapter exactly once.
everything = {f"{b}.{c}" for b in CH for c in range(1, len(CH[b]) + 1)}
year = [r for d in next(p for p in PLANS if p["id"] == "bible-year")["days"] for r in d]
assert len(year) == len(everything) and set(year) == everything, "Bible in a year doesn't cover every chapter once"
nt90 = [r for d in next(p for p in PLANS if p["id"] == "nt-90")["days"] for r in d]
assert nt90 == nt

out = {
    "shelves": [{"id": s, "title": t, "sub": sub} for s, t, sub in SHELVES],
    "plans": PLANS,
    "groups": [{"name": n, "desc": d, "books": list(ids_)} for n, d, ids_ in GROUPS],
    "blurbs": {str(k): v for k, v in BLURBS.items()},
}
(ROOT / "data/plans.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
for p in PLANS:
    vs = [sum(verses_in(r) for r in d) for d in p["days"]]
    print(f"{p['shelf']:8} {p['id']:16} {len(p['days']):3} days  verses/day {min(vs)}-{max(vs)} (avg {sum(vs) // len(vs)})")
print("wrote data/plans.json,", (ROOT / "data/plans.json").stat().st_size // 1024, "KB")
