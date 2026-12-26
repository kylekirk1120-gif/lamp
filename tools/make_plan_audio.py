"""Narrate the chapters the guided reading plans use, with Kokoro: one MP3 per chapter.

Writes audio/<voice>/ch/<book>.<chapter>.mp3 and audio/<voice>/chapters.json:
  {"p": pad_ms, "ch": {"43.1": {"d": duration_ms, "s": [start_ms of each verse]}}}
Each verse's speech ends pad_ms before the next verse starts, so the app can play any verse range of a chapter.
Only the guided plans (Start here, topics, stories & people) are narrated: the through-the-Bible plans cover the
whole Bible, which would be ~1.3 GB a voice. Their chapters fall back to the phone's own voice.

Resumable: chapters already made are skipped, so it can be stopped and run again.
Usage: .venv/Scripts/python.exe tools/make_plan_audio.py [--voice af_heart] [--shard 0/2] [--only 43.1,19.23] [--merge]
"""
import argparse, json, os, pathlib, sys, time
import numpy as np

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from make_audio import ROOT, SPEED, speech_text  # same voice speed and LORD -> Lord rule as the feed

SHELVES = ("start", "topics", "stories")
SR = 24000
PAD = 0.45  # seconds of silence after each verse
KBPS = 32   # speech-only, mono: plenty, and keeps the 187 chapters to ~150 MB
SIDE = ROOT / "build" / "ch_timings"  # per-chapter timings while runs are going (not published)


def plan_chapters():
    d = json.loads((ROOT / "data" / "plans.json").read_text(encoding="utf-8"))
    seen, out = set(), []
    for p in d["plans"]:
        if p["shelf"] not in SHELVES:
            continue
        for day in p["days"]:
            for r in day:
                b, c = (int(x) for x in r.split(".")[:2])
                if (b, c) not in seen:
                    seen.add((b, c)); out.append((b, c))
    return out


def to_mp3(audio, path):
    import lameenc
    enc = lameenc.Encoder()
    enc.set_bit_rate(KBPS); enc.set_in_sample_rate(SR); enc.set_channels(1); enc.set_quality(2)
    pcm = (np.clip(audio, -1, 1) * 32767).astype(np.int16).tobytes()
    tmp = path.with_suffix(".part")
    tmp.write_bytes(enc.encode(pcm) + enc.flush())
    os.replace(tmp, path)  # a stopped run never leaves a cut-off MP3 behind


def merge(voice):
    out = ROOT / "audio" / voice
    ch = {}
    for f in sorted(SIDE.glob(f"{voice}.*.json")):
        k = f.name[len(voice) + 1:-5]
        if (out / "ch" / f"{k}.mp3").exists():
            ch[k] = json.loads(f.read_text(encoding="utf-8"))
    ch = dict(sorted(ch.items(), key=lambda kv: tuple(int(x) for x in kv[0].split("."))))
    (out / "chapters.json").write_text(json.dumps({"p": int(PAD * 1000), "ch": ch}, separators=(",", ":")), encoding="utf-8")
    return len(ch)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--voice", default="af_heart")
    ap.add_argument("--shard", default="0/1", help="i/n: do every n-th chapter starting at i (run n of these at once)")
    ap.add_argument("--only", help="comma-separated chapters, e.g. 43.1,19.23")
    ap.add_argument("--merge", action="store_true", help="only rebuild chapters.json from finished chapters")
    a = ap.parse_args()
    if a.merge:
        print(f"chapters.json: {merge(a.voice)} chapters"); return

    from kokoro_onnx import Kokoro
    tts = Kokoro(str(ROOT / "models" / "kokoro-v1.0.int8.onnx"), str(ROOT / "models" / "voices-v1.0.bin"))
    chapters = plan_chapters()
    if a.only:
        chapters = [tuple(int(x) for x in k.split(".")) for k in a.only.split(",")]
    i, n = (int(x) for x in a.shard.split("/"))
    chapters = chapters[i::n]
    out = ROOT / "audio" / a.voice / "ch"
    out.mkdir(parents=True, exist_ok=True); SIDE.mkdir(parents=True, exist_ok=True)
    books, t0, done_audio = {}, time.time(), 0.0
    todo = [(b, c) for b, c in chapters if not ((out / f"{b}.{c}.mp3").exists() and (SIDE / f"{a.voice}.{b}.{c}.json").exists())]
    print(f"shard {i}/{n}: {len(chapters)} chapters, {len(chapters) - len(todo)} already made, {len(todo)} to go", flush=True)
    for m, (b, c) in enumerate(todo, 1):
        bk = books.setdefault(b, json.loads((ROOT / "data" / "books" / f"{b:02d}.json").read_text(encoding="utf-8")))
        verses = bk["c"][c - 1]
        parts, starts, pos = [], [], 0
        for v in verses:
            starts.append(int(pos * 1000 / SR))
            if not v:  # a few verses are footnote-only in the BSB: nothing to say
                continue
            audio, sr = tts.create(speech_text(v), voice=a.voice, speed=SPEED, lang="en-us")
            assert sr == SR, sr
            parts += [audio.astype(np.float32), np.zeros(int(SR * PAD), np.float32)]
            pos += len(audio) + int(SR * PAD)
        full = np.concatenate(parts)
        to_mp3(full, out / f"{b}.{c}.mp3")
        (SIDE / f"{a.voice}.{b}.{c}.json").write_text(json.dumps({"d": int(len(full) * 1000 / SR), "s": starts}), encoding="utf-8")
        done_audio += len(full) / SR
        el = time.time() - t0
        print(f"  {m}/{len(todo)} {bk['n']} {c}: {len(full) / SR:.0f}s audio · {done_audio / el:.1f}x realtime · {el / 60:.0f} min so far", flush=True)
    count = merge(a.voice)
    size = sum(f.stat().st_size for f in out.glob("*.mp3")) / 1e6
    print(f"shard {i}/{n} done in {(time.time() - t0) / 60:.0f} min. chapters.json now has {count} chapters, {size:.0f} MB of MP3s", flush=True)


if __name__ == "__main__":
    main()
