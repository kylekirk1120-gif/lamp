# Lamp

A personal Bible learning app for iPhone (a web app you add to your home screen).
Scripture is the **Berean Standard Bible**, which is dedicated to the public domain.
No accounts and no social features. Everything you save stays on your phone.

## What's in it

- **Feed:** swipe up through about 200 verses grouped into 13 topics, plus a verse of the day. Each verse is read
  aloud in a natural voice (Heart or Michael) and every word lights up as it's spoken. Tap to pause.
  You can save a verse, add it to Memorize, or open its chapter.
- **Bible:** all 66 books and 31,102 verses. Psalm titles show as headings. Search covers every verse, or
  type a reference ("john 3:16", "1 cor 13", "ps 23"). Tap verses to save, memorize, copy or listen. 🔈 reads the
  chapter aloud with the phone's own voice.
- **Memorize:** spaced review. New verses start with fill-in-the-blank, then put-the-words-in-order, then recall
  from first letters. Verses come back just before you'd forget them (1, 2, 4, 7, 14, 30… days). A missed verse
  returns sooner.
- **Saved:** your saved verses, day streak and settings (voice, speed, text size, auto-play).

## Run it on this PC

The `lamp` entry in the sessions `launch.json` starts `python -m http.server 5181` in this folder.
Open http://localhost:5181/?nosw (`?nosw` skips the offline cache while developing).

## Rebuilding the data

```powershell
python tools\build_bible.py            # source\bsb.txt -> data\books\NN.json + data\index.json
python tools\feed_verses.py            # checks the feed references -> data\feed.json
.venv\Scripts\python.exe tools\make_audio.py   # narrates the feed (Kokoro) and times each word (Whisper)
```

- `source/bsb.txt` comes from https://bereanbible.com/bsb.txt.
- `make_audio.py` needs the Kokoro model in `models/` (not in git) and reuses Murmur's Whisper model.
- Edit the verse list in `tools/feed_verses.py`, then rerun the last two commands.
- After changing app files, bump `VERSION` in `sw.js` so installed phones update.

## Files

- `app.js`, `styles.css`, `index.html`: the app
- `sw.js`: offline support. Bible books and narration are cached as they're used, and the whole Bible downloads in the background after the first visit.
- `data/`: Bible text, feed list
- `audio/<voice>/`: narrated feed verses (MP3) + `timings.json` (start time of each word)
