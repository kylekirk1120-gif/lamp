"""Narrate the feed verses with Kokoro and time every word with Whisper.

Writes audio/<voice>/<id>.mp3 and audio/<voice>/timings.json:
  {id: {"d": duration_ms, "t": [start_ms for each display word]}}
Display words follow the app's rule: runs of non-space text, split after an em dash.
Usage: .venv/Scripts/python.exe tools/make_audio.py [voice ...]   (default: af_heart am_michael)
"""
import difflib, json, os, pathlib, re, sys, time
import numpy as np

os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")
ROOT = pathlib.Path(__file__).resolve().parents[1]
WHISPER_MODELS = pathlib.Path("C:/Users/kylek/dev/murmur/models")  # reuse Murmur's downloaded model
SPEED = 0.95
TOKEN = re.compile(r"[^\s—]+—?|—")


def display_words(text):
    return TOKEN.findall(text)


def norm(w):
    return re.sub(r"[^a-z0-9]", "", w.lower())


def speech_text(text):
    # LORD / GOD are printed in small caps in the BSB; say them as words, not letters.
    return re.sub(r"\b([A-Z]{2,})\b", lambda m: m.group(1).capitalize() if m.group(1) not in ("I",) else m.group(1), text)


def verse_text(item, books):
    b = books.setdefault(item["b"], json.loads((ROOT / "data" / "books" / f"{item['b']:02d}.json").read_text(encoding="utf-8")))
    return " ".join(b["c"][item["c"] - 1][v - 1] for v in range(item["v1"], item["v2"] + 1))


def align(disp, heard, dur_ms):
    """Start time (ms) for each display word, from Whisper's word times."""
    a = [norm(w) for w in disp]
    b = [norm(w.word) for w in heard]
    starts = [None] * len(disp)
    for blk in difflib.SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks():
        for k in range(blk.size):
            starts[blk.a + k] = int(heard[blk.b + k].start * 1000)
    # Words Whisper heard differently: spread them evenly between their known neighbours.
    known = [(i, s) for i, s in enumerate(starts) if s is not None]
    if not known:
        return [int(i * dur_ms / len(disp)) for i in range(len(disp))], 0.0
    bounds = [(-1, 0)] + known + [(len(disp), dur_ms)]
    for (i0, s0), (i1, s1) in zip(bounds, bounds[1:]):
        for i in range(i0 + 1, i1):
            starts[i] = int(s0 + (s1 - s0) * (i - i0) / (i1 - i0))
    for i in range(1, len(starts)):  # keep them in order
        starts[i] = max(starts[i], starts[i - 1])
    return starts, len(known) / len(disp)


def to_mp3(audio, sr, path):
    import lameenc
    enc = lameenc.Encoder()
    enc.set_bit_rate(48); enc.set_in_sample_rate(sr); enc.set_channels(1); enc.set_quality(2)
    pcm = (np.clip(audio, -1, 1) * 32767).astype(np.int16).tobytes()
    path.write_bytes(enc.encode(pcm) + enc.flush())


def main(voices):
    from kokoro_onnx import Kokoro
    from faster_whisper import WhisperModel
    tts = Kokoro(str(ROOT / "models" / "kokoro-v1.0.int8.onnx"), str(ROOT / "models" / "voices-v1.0.bin"))
    asr = WhisperModel("small.en", device="cpu", compute_type="int8", download_root=str(WHISPER_MODELS), local_files_only=True)
    feed = json.loads((ROOT / "data" / "feed.json").read_text(encoding="utf-8"))
    books = {}
    for voice in voices:
        out = ROOT / "audio" / voice
        out.mkdir(parents=True, exist_ok=True)
        timings, weak, t0 = {}, [], time.time()
        for n, item in enumerate(feed, 1):
            text = verse_text(item, books)
            audio, sr = tts.create(speech_text(text), voice=voice, speed=SPEED, lang="en-us")
            audio = np.concatenate([audio, np.zeros(int(sr * 0.25), np.float32)])  # small tail of silence
            dur = int(len(audio) / sr * 1000)
            a16 = np.interp(np.linspace(0, len(audio) - 1, int(len(audio) * 16000 / sr)), np.arange(len(audio)), audio).astype(np.float32)
            segs, _ = asr.transcribe(a16, language="en", word_timestamps=True, beam_size=5, condition_on_previous_text=False)
            heard = [w for s in segs for w in s.words]
            disp = display_words(text)
            starts, matched = align(disp, heard, dur)
            if matched < 0.9:
                weak.append(f"{item['ref']} ({matched:.0%} of words matched): heard {' '.join(w.word.strip() for w in heard)}")
            to_mp3(audio, sr, out / f"{item['id']}.mp3")
            timings[item["id"]] = {"d": dur, "t": starts}
            if n % 25 == 0:
                print(f"  {voice}: {n}/{len(feed)} ({time.time() - t0:.0f}s)", flush=True)
        (out / "timings.json").write_text(json.dumps(timings, separators=(",", ":")), encoding="utf-8")
        size = sum(f.stat().st_size for f in out.glob("*.mp3")) / 1e6
        print(f"{voice}: {len(feed)} clips, {size:.1f} MB, {time.time() - t0:.0f}s; weak matches: {len(weak)}")
        for w in weak:
            print("   ", w.encode("ascii", "replace").decode())


if __name__ == "__main__":
    main(sys.argv[1:] or ["af_heart", "am_michael"])
