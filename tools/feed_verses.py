"""Verses for the swipe feed, by topic. Text always comes from the BSB data, never from here.

Run: python tools/feed_verses.py  -> checks every reference and writes data/feed.json
"""
import json, pathlib, re

TOPICS = {
    "Peace & Worry": [
        "Philippians 4:6-7", "Matthew 6:34", "John 14:27", "1 Peter 5:7", "Isaiah 26:3",
        "Psalm 4:8", "Matthew 11:28-30", "Psalm 94:19", "John 16:33", "Colossians 3:15",
        "Psalm 55:22", "Isaiah 41:10", "Psalm 46:10", "2 Thessalonians 3:16", "Psalm 23:1-3",
    ],
    "Strength & Courage": [
        "Joshua 1:9", "Isaiah 40:31", "Philippians 4:13", "2 Timothy 1:7", "Deuteronomy 31:6",
        "Psalm 27:1", "Ephesians 6:10", "Psalm 46:1", "2 Corinthians 12:9", "Nehemiah 8:10",
        "Psalm 73:26", "Isaiah 40:29", "1 Corinthians 16:13", "Psalm 18:2", "Exodus 14:14",
    ],
    "Hope": [
        "Jeremiah 29:11", "Romans 15:13", "Romans 8:28", "Lamentations 3:22-23", "Hebrews 6:19",
        "Psalm 42:11", "Romans 5:3-5", "Isaiah 43:19", "Psalm 31:24", "Romans 12:12",
        "Hebrews 10:23", "1 Peter 1:3", "Psalm 130:5", "Revelation 21:4", "Micah 7:7",
    ],
    "Love": [
        "John 3:16", "1 Corinthians 13:4-5", "1 Corinthians 13:6-7", "1 John 4:7-8", "Romans 8:38-39",
        "1 John 4:18", "John 15:12-13", "Romans 5:8", "1 John 4:19", "Zephaniah 3:17",
        "1 Peter 4:8", "Colossians 3:14", "1 Corinthians 16:14", "Ephesians 3:17-19", "1 John 3:1",
    ],
    "Faith & Trust": [
        "Proverbs 3:5-6", "Hebrews 11:1", "Hebrews 11:6", "Psalm 37:5", "Isaiah 26:4",
        "Mark 11:24", "2 Corinthians 5:7", "Psalm 56:3", "Romans 10:17", "Psalm 9:10",
        "Jeremiah 17:7-8", "Psalm 20:7", "Mark 9:23", "James 1:5-6", "Psalm 62:8",
    ],
    "Wisdom": [
        "James 1:5", "Proverbs 1:7", "Proverbs 9:10", "Proverbs 2:6", "Proverbs 4:23",
        "Proverbs 16:3", "Proverbs 16:9", "Colossians 3:23", "Proverbs 27:17", "Ecclesiastes 3:1",
        "Proverbs 15:1", "James 1:19-20", "Proverbs 19:21", "Psalm 90:12", "Proverbs 12:15",
    ],
    "Grace & Forgiveness": [
        "Ephesians 2:8-9", "1 John 1:9", "Ephesians 4:32", "Colossians 3:13", "Psalm 103:12",
        "Romans 3:23-24", "Isaiah 1:18", "Micah 7:18", "Matthew 6:14-15", "Romans 6:23",
        "Titus 3:5", "Psalm 51:10", "Hebrews 4:16", "2 Corinthians 5:17", "Romans 8:1",
    ],
    "Prayer": [
        "1 Thessalonians 5:16-18", "Matthew 7:7-8", "Jeremiah 33:3", "Philippians 4:19", "James 5:16",
        "Matthew 6:6", "1 John 5:14", "Psalm 145:18", "Romans 8:26", "Matthew 6:9-10",
        "Matthew 6:11-13", "Psalm 17:6", "Mark 1:35", "Colossians 4:2", "Psalm 5:3",
    ],
    "Purpose & Calling": [
        "Ephesians 2:10", "Micah 6:8", "Matthew 5:14-16", "Romans 12:1", "Romans 12:2",
        "Matthew 28:19-20", "1 Peter 2:9", "Galatians 6:9", "Colossians 3:17", "Matthew 6:33",
        "Psalm 37:4", "1 Corinthians 10:31", "Philippians 1:6", "Matthew 22:37-39", "Isaiah 6:8",
    ],
    "Comfort in Hard Times": [
        "Psalm 34:18", "Psalm 23:4", "2 Corinthians 4:16-18", "Matthew 5:4", "Psalm 147:3",
        "Isaiah 43:2", "2 Corinthians 1:3-4", "Psalm 30:5", "John 11:25-26", "Psalm 121:1-2",
        "Isaiah 61:1", "Romans 8:18", "James 1:2-4", "Psalm 119:50", "Deuteronomy 31:8",
    ],
    "Joy & Gratitude": [
        "Psalm 118:24", "Psalm 16:11", "Philippians 4:4", "Psalm 100:4-5", "Psalm 107:1",
        "James 1:17", "Psalm 28:7", "Galatians 5:22-23", "Psalm 126:3", "Habakkuk 3:17-18",
        "Psalm 136:1", "Psalm 9:1-2", "John 15:11", "Psalm 95:1-2", "Isaiah 12:2",
    ],
    "Who God Says You Are": [
        "Psalm 139:13-14", "2 Corinthians 5:21", "Galatians 2:20", "John 1:12", "Romans 8:16-17",
        "1 Corinthians 6:19-20", "Colossians 3:3", "Isaiah 43:1", "John 15:15", "Ephesians 1:4-5",
        "Genesis 1:27", "Romans 8:37", "1 John 5:4", "Philippians 3:20", "Jeremiah 1:5",
    ],
    "Who Jesus Is": [
        "John 1:1", "John 1:14", "John 14:6", "John 8:12", "John 10:11",
        "Colossians 1:15-16", "Hebrews 13:8", "Isaiah 9:6", "Philippians 2:5-8", "Revelation 22:13",
        "John 11:25", "Matthew 16:15-16", "Hebrews 1:3", "Isaiah 53:5", "Mark 10:45",
    ],
}

ROOT = pathlib.Path(__file__).resolve().parents[1]
index = json.loads((ROOT / "data" / "index.json").read_text(encoding="utf-8"))
by_name = {b["r"]: b for b in index}
cache = {}


def text_of(ref):
    m = re.match(r"^(.+?) (\d+):(\d+)(?:-(\d+))?$", ref)
    if not m:
        raise ValueError(f"bad reference {ref!r}")
    name, ch, v1, v2 = m.group(1), int(m.group(2)), int(m.group(3)), int(m.group(4) or m.group(3))
    if name not in by_name:
        raise ValueError(f"unknown book in {ref!r}")
    b = by_name[name]
    if b["id"] not in cache:
        cache[b["id"]] = json.loads((ROOT / "data" / "books" / f"{b['id']:02d}.json").read_text(encoding="utf-8"))
    chapters = cache[b["id"]]["c"]
    if ch > len(chapters) or v2 > len(chapters[ch - 1]) or v1 > v2:
        raise ValueError(f"{ref!r} is past the end of the chapter")
    verses = [chapters[ch - 1][v - 1] for v in range(v1, v2 + 1)]  # Psalm titles already split off
    return {"b": b["id"], "c": ch, "v1": v1, "v2": v2, "words": sum(len(t.split()) for t in verses), "text": " ".join(verses)}


if __name__ == "__main__":
    feed, seen, problems = [], set(), []
    for topic, refs in TOPICS.items():
        for ref in refs:
            if ref in seen:
                problems.append(f"duplicate {ref}")
                continue
            seen.add(ref)
            try:
                info = text_of(ref)
            except ValueError as e:
                problems.append(str(e))
                continue
            if info["words"] > 75:  # long passages don't fit on one card
                problems.append(f"{ref} is long ({info['words']} words)")
            info.pop("words")
            feed.append({"id": re.sub(r"\W+", "-", ref.lower()).strip("-"), "ref": ref, "topic": topic, **info})
    (ROOT / "data" / "feed.json").write_text(json.dumps(feed, separators=(",", ":")), encoding="utf-8")
    print(len(feed), "feed verses in", len(TOPICS), "topics; avg", round(sum(len(f["text"].split()) for f in feed) / len(feed)), "words")
    print("\n".join(problems) or "no problems")
