# Lamp

A personal Bible learning app for iPhone (a web app you add to your home screen).
Scripture is the **Berean Standard Bible**, which is dedicated to the public domain.
No accounts and no social features. Everything you save stays on your phone.

## What's in it

- **Feed:** swipe up through about 200 verses grouped into 13 topics, plus a verse of the day. Each verse is read
  aloud in a natural voice (Heart or Adam) and every word lights up as it's spoken. Tap to pause.
  You can save a verse, add it to Memorize, open its chapter, or share it (the phone's share sheet: Messages, Mail, Copy…).
- **Plans:** guided reading so you always know where to read next. Shelves: Start here (John, The Big Story, Who Is Jesus?),
  topics for what you're going through (anxiety, prayer, hard times, identity, forgiveness, wisdom, love, courage,
  gratitude, purpose), stories and people (Joseph, Exodus, David, Elijah, the Sermon on the Mount, parables, Acts),
  through the Bible (in a year, New Testament in 90 days, the Gospels, Psalms & Proverbs) and section by section.
  Any book can also be read as a chapter-a-day plan. Plans are self-paced: "Day 5" is the next day you haven't
  finished. A bar in the reader takes you through each day's readings; its 🔈 reads that day's verses aloud.
  Every chapter in the guided plans (Start here, topics, stories & people: 187 chapters) is narrated by Heart, made on the PC.
  The through-the-Bible plans and other chapters use the phone's own voice: narrating the whole Bible would be ~1.3 GB a voice.
- **Bible:** all 66 books and 31,102 verses, listed by section with a one-line description of each book. Psalm titles show as headings. Search covers every verse, or
  type a reference ("john 3:16", "1 cor 13", "ps 23"). Tap verses to save, memorize, listen, share or copy. 🔈 reads the
  chapter aloud with the phone's own voice. If that voice plays nothing (some iOS versions mute it in home-screen apps),
  Lamp says so instead of failing silently.
- **Memorize:** spaced review. A new verse starts with **listen & repeat** (hear a phrase, say it back, phrases build
  up into the whole verse), then fill-in-the-blank, then put-the-words-in-order, then **recite out loud** (speech
  recognition checks each word). Verses come back just before you'd forget them (1, 2, 4, 7, 14, 30… days). A missed verse
  returns sooner.
- **Saved:** your saved verses, day streak and settings (voice, speed, text size, auto-play).

## Run it on this PC

The `lamp` entry in the sessions `launch.json` starts `python -m http.server 5181` in this folder.
Open http://localhost:5181/?nosw (`?nosw` skips the offline cache while developing).

## Rebuilding the data

```powershell
python tools\build_bible.py            # source\bsb.txt -> data\books\NN.json + data\index.json
python tools\feed_verses.py            # checks the feed references -> data\feed.json
python tools\build_plans.py            # reading plans, book groups, book descriptions -> data\plans.json
.venv\Scripts\python.exe tools\make_audio.py   # narrates the feed (Kokoro) and times each word (Whisper)
.venv\Scripts\python.exe tools\make_plan_audio.py   # narrates the guided plans' chapters with Heart (~2 h; resumable)
```

- `source/bsb.txt` comes from https://bereanbible.com/bsb.txt.
- `make_audio.py` needs the Kokoro model in `models/` (not in git) and reuses Murmur's Whisper model.
- Edit the verse list in `tools/feed_verses.py`, then rerun `feed_verses.py` and `make_audio.py`.
- After adding chapters to a guided plan, rerun `make_plan_audio.py`: it only makes the chapters that are missing.
- After changing app files, bump `VERSION` in `sw.js` so installed phones update.

## Files

- `app.js`, `styles.css`, `index.html`: the app
- `sw.js`: offline support. Bible books and narration are cached as they're used, and the whole Bible downloads in the background after the first visit.
- `data/`: Bible text, feed list
- `audio/<voice>/`: narrated feed verses (MP3) + `timings.json` (start time of each word)
- `audio/af_heart/ch/`: narrated plan chapters (MP3, one per chapter) + `audio/af_heart/chapters.json` (start time of each verse)
