"""Read one passage in every English Kokoro voice -> samples/voices/<voice>.mp3 and samples/index.html (not published)."""
import html, pathlib, sys, time
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from make_audio import to_mp3, speech_text
from kokoro_onnx import Kokoro

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "samples/voices"
TEXT = ("The LORD is my shepherd; I shall not want. He makes me lie down in green pastures; "
        "He leads me beside quiet waters. He restores my soul.")
NAMES = {"a": "American", "b": "British"}
k = Kokoro(str(ROOT / "models/kokoro-v1.0.int8.onnx"), str(ROOT / "models/voices-v1.0.bin"))
voices = sorted(v for v in k.get_voices() if v[:2] in ("af", "am", "bf", "bm"))
rows = []
for v in voices:
    t = time.time()
    audio, sr = k.create(speech_text(TEXT), voice=v, speed=0.95, lang="en-us" if v[0] == "a" else "en-gb")
    to_mp3(audio, sr, OUT / f"{v}.mp3")
    who = f"{NAMES[v[0]]} {'woman' if v[1] == 'f' else 'man'}"
    rows.append((v, v[3:].title(), who))
    print(f"{v}: {time.time() - t:.1f}s", flush=True)
cards = "\n".join(
    f'<div class="c"><div><b>{html.escape(n)}</b> <span>{who}</span>{" <i>current</i>" if v in ("af_heart", "am_michael") else ""}</div>'
    f'<audio controls preload="none" src="voices/{v}.mp3"></audio><code>{v}</code></div>' for v, n, who in rows)
(ROOT / "samples/index.html").write_text(f"""<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Lamp voices</title><style>body{{font:15px system-ui;background:#0f1420;color:#f3efe6;margin:0;padding:18px;max-width:640px}}
h1{{font:600 24px Georgia}}p{{color:#a7adbb}}.c{{background:#182032;border:1px solid #2a3348;border-radius:12px;padding:10px 12px;margin:8px 0;display:grid;gap:6px}}
span{{color:#a7adbb;font-size:13px}}i{{color:#f0b85a;font-size:12px;font-style:normal;border:1px solid #f0b85a;border-radius:8px;padding:0 6px}}
audio{{width:100%;height:36px}}code{{color:#6f778a;font-size:11px}}</style>
<h1>Pick a narrator</h1><p>Every voice reads Psalm 23:1–3. Tell Claude the name(s) you like; two can be offered in Settings.</p>
{cards}""", encoding="utf-8")
print(len(rows), "voices")
