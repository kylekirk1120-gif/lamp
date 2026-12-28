/* Lamp — a personal Bible learning app. Berean Standard Bible (public domain).
   Everything is stored on this device (localStorage); there are no accounts and nothing is sent anywhere. */
'use strict';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const DAY = 86400000;
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const TOKEN = /[^\s—]+—?|—/g; // same word rule as tools/make_audio.py
const ICON = {
  heart: '<svg viewBox="0 0 24 24"><path d="M12 20s-7.5-4.6-7.5-10.3A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 7.5 2.7C19.5 15.4 12 20 12 20z"/></svg>',
  brain: '<svg viewBox="0 0 24 24"><path d="M12 21s-7-4.4-7-10.2A4.3 4.3 0 0 1 12 8a4.3 4.3 0 0 1 7 2.8C19 16.6 12 21 12 21z"/><path d="M9 12.5l2 2 4-4"/></svg>',
  book: '<svg viewBox="0 0 24 24"><path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z"/><path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg>',
  copy: '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
  down: '<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg>',
  close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  flame: '<svg viewBox="0 0 24 24"><path d="M12 2.5c1.5 1.7 2.3 2.9 2.3 4.1a2.3 2.3 0 0 1-4.6 0c0-1.2.8-2.4 2.3-4.1z"/><path d="M12 9v1.8"/><rect x="8.5" y="10.8" width="7" height="8.7" rx="1"/><path d="M6 21.3h12"/></svg>',
  mic: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>',
  speaker: '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/></svg>',
  share: '<svg viewBox="0 0 24 24"><path d="M12 3.5v11M8 7.5l4-4 4 4"/><path d="M8 10.5H6.5a1.5 1.5 0 0 0-1.5 1.5v7a1.5 1.5 0 0 0 1.5 1.5h11a1.5 1.5 0 0 0 1.5-1.5v-7a1.5 1.5 0 0 0-1.5-1.5H16"/></svg>',
};

// ---------------------------------------------------------------- state (saved on this device)
const DEFAULT_STATE = {
  v: 1,
  saved: {},        // key -> { added }
  mem: {},          // key -> { box, due, added, reps, lapses }
  seen: {},         // feed id -> times shown
  likes: {},        // topic -> count (steers "For You")
  days: [],         // dates (YYYY-MM-DD) with any activity, for the streak
  last: { b: 43, c: 1 },
  plans: {},       // plan id -> { started, done: [day indexes], last }
  settings: { voice: 'af_heart', speed: 1, autoplay: true, size: 27, topic: 'For You' },
};
const S = loadState();
function loadState() {
  try {
    const s = JSON.parse(localStorage.getItem('lamp') || 'null');
    if (s && s.v === 1) {
      const st = { ...DEFAULT_STATE, ...s, settings: { ...DEFAULT_STATE.settings, ...s.settings } };
      if (st.settings.voice === 'am_michael') st.settings.voice = 'am_adam'; // Michael was replaced by Adam
      return st;
    }
  } catch (e) { /* fall through to a fresh state */ }
  return structuredClone(DEFAULT_STATE);
}
let saveTimer;
function save() { clearTimeout(saveTimer); saveTimer = setTimeout(() => localStorage.setItem('lamp', JSON.stringify(S)), 150); }
function markActive() {
  const d = today();
  if (S.days[S.days.length - 1] !== d) { S.days.push(d); S.days = S.days.slice(-400); save(); renderStreak(); }
}
function streak() {
  const set = new Set(S.days);
  let n = 0;
  let d = new Date(today() + 'T12:00:00');
  if (!set.has(today())) d = new Date(d - DAY); // today not done yet: streak still counts through yesterday
  while (set.has(d.toISOString().slice(0, 10))) { n++; d = new Date(d - DAY); }
  return n;
}

// ---------------------------------------------------------------- Bible data
let INDEX = [];           // [{id, n, r, ch:[verse counts]}]
let FEED = [];            // [{id, ref, topic, b, c, v1, v2}]
const books = new Map();  // id -> Promise<book>
function book(id) {
  if (!books.has(id)) books.set(id, fetch(`data/books/${String(id).padStart(2, '0')}.json`).then((r) => r.json()));
  return books.get(id);
}
const key = (b, c, v1, v2 = v1) => `${b}.${c}.${v1}-${v2}`;
function parseKey(k) { const [b, c, r] = k.split('.'); const [v1, v2] = r.split('-').map(Number); return { b: +b, c: +c, v1, v2 }; }
function refOf({ b, c, v1, v2 }) {
  const name = INDEX[b - 1].r;
  return `${name} ${c}:${v1}${v2 && v2 !== v1 ? '–' + v2 : ''}`;
}
async function textOf({ b, c, v1, v2 }) {
  const bk = await book(b);
  const out = [];
  for (let v = v1; v <= (v2 || v1); v++) { const t = bk.c[c - 1][v - 1]; if (t) out.push(t); }
  return out.join(' ');
}
// "LORD" is printed in small caps in the BSB; say it as a word, not letters (same length, so char offsets still line up).
const speakable = (t) => t.replace(/\b([A-Z]{2,})\b/g, (m) => m[0] + m.slice(1).toLowerCase());

// Reference search: "john 3:16", "1 cor 13", "ps 23:1-3", "rev".
const ALIASES = { ps: 'Psalm', psa: 'Psalm', pss: 'Psalm', jn: 'John', jhn: 'John', mt: 'Matthew', mk: 'Mark', lk: 'Luke', jas: 'James', phil: 'Philippians', php: 'Philippians', phm: 'Philemon', song: 'Song of Solomon', sos: 'Song of Solomon', jud: 'Jude', judg: 'Judges', jdg: 'Judges', dt: 'Deuteronomy', ezk: 'Ezekiel', eze: 'Ezekiel' };
function parseRef(q) {
  const m = q.trim().toLowerCase().replace(/\s+/g, ' ').match(/^([1-3]?\s?[a-z][a-z .]*?)\.?\s*(\d+)?(?:\s*[:.]\s*(\d+)(?:\s*[-–]\s*(\d+))?)?$/);
  if (!m) return null;
  const name = m[1].replace(/\s+/g, ' ').trim();
  const flat = name.replace(/\s/g, '');
  let bk = null;
  const alias = ALIASES[flat];
  if (alias) bk = INDEX.find((b) => b.r === alias);
  if (!bk && flat.length >= 2) bk = INDEX.find((b) => b.r.toLowerCase().replace(/\s/g, '').startsWith(flat) || b.n.toLowerCase().replace(/\s/g, '').startsWith(flat));
  if (!bk) return null;
  const c = Math.min(+(m[2] || 1), bk.ch.length);
  const v1 = m[3] ? Math.min(+m[3], bk.ch[c - 1]) : null;
  const v2 = m[4] ? Math.min(+m[4], bk.ch[c - 1]) : v1;
  return { b: bk.id, c, v1, v2 };
}

// ---------------------------------------------------------------- audio (narrated feed + device voice for the rest)
const audio = new Audio();
audio.preload = 'auto';
let unlocked = false;   // iOS only lets audio start after a tap; after that the same element can play on its own
const timingCache = {};
function timings(voice) {
  if (!timingCache[voice]) timingCache[voice] = fetch(`audio/${voice}/timings.json`).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  return timingCache[voice];
}
// Narrated chapters for the guided plans (Heart, made by tools/make_plan_audio.py): {p: pause_ms, ch: {"43.1": {d, s: [verse start ms]}}}.
// Loaded at start, so a tap on 🔈 can start the MP3 straight away (iOS only plays audio started right inside a tap).
const NARR_VOICE = 'af_heart';
const narr = new Audio();
let NARR = null;
function loadNarration() {
  return fetch(`audio/${NARR_VOICE}/chapters.json`).then((r) => (r.ok ? r.json() : null)).then((j) => { NARR = j; }).catch(() => {});
}

// Device text-to-speech (Bible reader, memorize). Highlights words when the browser reports word boundaries.
// onend(ok, why): why is 'silent' when the voice never really spoke. Some iOS versions do that inside home-screen
// apps: speak() is accepted but nothing plays, so watch for it instead of failing without a word.
const tts = {
  voice: null,
  u: null,
  pick() {
    const vs = speechSynthesis.getVoices().filter((v) => /^en[-_]/i.test(v.lang));
    const score = (v) => (/premium|enhanced|natural|neural/i.test(v.name) ? 4 : 0) + (/en[-_]US/i.test(v.lang) ? 2 : 0) + (/samantha|ava|aria|jenny|guy|alex/i.test(v.name) ? 1 : 0);
    this.voice = vs.sort((a, b) => score(b) - score(a))[0] || null;
  },
  speak(text, { onword, onend } = {}) {
    if (!('speechSynthesis' in window)) { onend && onend(false, 'silent'); return; }
    if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel();
    if (!this.voice) this.pick();
    const u = new SpeechSynthesisUtterance(speakable(text));
    if (this.voice) { u.voice = this.voice; u.lang = this.voice.lang; } else u.lang = 'en-US';
    u.rate = 0.95 * S.settings.speed;
    const t0 = performance.now();
    let began = false, over = false;
    const finish = (ok, why) => { if (over) return; over = true; clearTimeout(watch); if (this.u === u) this.u = null; onend && onend(ok, why); };
    u.onstart = () => { began = true; };
    u.onboundary = (e) => { began = true; if (e.name === 'word' || e.name === undefined) onword && onword(e.charIndex); };
    // Real speech takes ~70 ms a character; "finished" far sooner than that means nothing was heard.
    u.onend = () => (performance.now() - t0 < text.length * 15 ? finish(false, 'silent') : finish(true));
    u.onerror = (e) => finish(false, e.error === 'interrupted' || e.error === 'canceled' ? 'stopped' : 'silent');
    const watch = setTimeout(() => { if (!began) { if (this.u === u) this.stop(); finish(false, 'silent'); } }, 5000);
    this.u = u; // hold on to it: an utterance that gets garbage-collected can lose its end event
    speechSynthesis.speak(u);
  },
  stop() { if ('speechSynthesis' in window) speechSynthesis.cancel(); },
};
if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = () => tts.pick();

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2200);
}

// Sending a verse to someone: the phone's share sheet (Messages, WhatsApp, Mail, Copy…), or copy where there is none.
// Call these straight from a tap, before any await: iOS only opens the share sheet in direct response to a tap.
const verseMessage = (text, ref) => `${text}\n— ${ref} (BSB)`;
async function shareVerse(text, ref) {
  const msg = verseMessage(text, ref);
  if (navigator.share) {
    try { await navigator.share({ text: msg }); return; } catch (e) { if (e.name === 'AbortError') return; } // AbortError: share sheet closed
  }
  copyVerse(text, ref);
}
async function copyVerse(text, ref) {
  const msg = verseMessage(text, ref);
  let ok;
  try { await navigator.clipboard.writeText(msg); ok = true; } catch { ok = legacyCopy(msg); }
  toast(ok ? 'Copied. Paste it into a message' : 'Copy not available');
}
function legacyCopy(s) { // for browsers that refuse the clipboard API
  const ta = document.createElement('textarea');
  ta.value = s; ta.readOnly = true; // readonly: no keyboard pops up on iPhone
  ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px';
  document.body.appendChild(ta);
  ta.select(); ta.setSelectionRange(0, s.length);
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { /* not supported */ }
  ta.remove();
  return ok;
}

// ================================================================ FEED
const TOPIC_COLORS = {
  'Peace & Worry': ['#2f6f8f', '#3b4f9a', '#163049'], 'Strength & Courage': ['#a2482b', '#6b2f6b', '#3a1c22'],
  'Hope': ['#c98b2c', '#4a6fa8', '#2b2418'], 'Love': ['#b23a5b', '#7a3c8c', '#33152a'],
  'Faith & Trust': ['#2f7f6a', '#2f5f8f', '#132e2c'], 'Wisdom': ['#7a6a2b', '#3d5a7a', '#25231a'],
  'Grace & Forgiveness': ['#5a7fb8', '#8a5aa8', '#1c2440'], 'Prayer': ['#4a5ab8', '#2f8f8f', '#191c3a'],
  'Purpose & Calling': ['#c0602b', '#a8843a', '#2e1d14'], 'Comfort in Hard Times': ['#3f6f9a', '#5a4a8a', '#16202e'],
  'Joy & Gratitude': ['#d0902a', '#c0503a', '#2f2010'], 'Who God Says You Are': ['#8a4ab0', '#3a7ab0', '#22163a'],
  'Who Jesus Is': ['#b0802a', '#7a3a3a', '#2a1c12'],
};
let feedOrder = [];
let current = null;          // { el, item, words, t }
let rafId = 0;

function buildFeedOrder() {
  const topic = S.settings.topic;
  let items = topic === 'For You' ? FEED.slice() : FEED.filter((f) => f.topic === topic);
  // Day-seeded shuffle, then: unseen first, topics you save more often a little higher.
  let seed = [...today()].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
  items = items.map((f) => ({ f, r: rnd() - (S.likes[f.topic] || 0) * 0.04 + (S.seen[f.id] || 0) * 0.6 }))
    .sort((a, b) => a.r - b.r).map((x) => x.f);
  feedOrder = items;
}

function renderFeedShell() {
  const topics = ['For You', ...Object.keys(TOPIC_COLORS)];
  $('#view-feed').innerHTML = `
    <div id="feed-list"></div>
    <div id="feed-top">
      <div class="row">
        <div class="brand">${ICON.flame}Lamp</div><div class="spacer"></div>
        <div class="streak" id="streak"></div>
        <button class="iconbtn" data-act="settings" aria-label="Settings">${ICON.gear}</button>
      </div>
      <div class="chips">${topics.map((t) => `<button class="chip ${t === S.settings.topic ? 'on' : ''}" data-topic="${esc(t)}">${esc(t)}</button>`).join('')}</div>
    </div>`;
  renderStreak();
  renderFeed();
}
function renderStreak() {
  const el = $('#streak');
  if (!el) return;
  const n = streak();
  el.innerHTML = n ? `${ICON.flame}<span>${n} day${n === 1 ? '' : 's'}</span>` : '';
}

async function renderFeed() {
  stopFeedAudio();
  buildFeedOrder();
  const list = $('#feed-list');
  const texts = feedOrder.map((f) => f.text); // feed.json carries its own text, so no book downloads here
  const dailyId = FEED.length ? FEED[Math.floor(Date.parse(today()) / DAY) % FEED.length].id : null;
  if (S.settings.topic === 'For You' && dailyId) {
    const i = feedOrder.findIndex((f) => f.id === dailyId);
    if (i > 0) { const [d] = feedOrder.splice(i, 1); feedOrder.unshift(d); const [t] = texts.splice(i, 1); texts.unshift(t); }
  }
  list.innerHTML = feedOrder.map((f, i) => {
    const [c1, c2, c3] = TOPIC_COLORS[f.topic] || ['#345', '#435', '#123'];
    const words = texts[i].match(TOKEN) || [];
    const len = words.length > 55 ? 'xlong' : words.length > 34 ? 'long' : '';
    const k = key(f.b, f.c, f.v1, f.v2);
    return `<section class="card" data-i="${i}" style="--c1:${c1}66;--c2:${c2}55;--c3:${c3}">
      <div class="bg"></div>
      <div class="content">
        ${i === 0 && S.settings.topic === 'For You' ? '<div class="daily">Verse of the day</div>' : `<div class="topic-tag">${esc(f.topic)}</div>`}
        <p class="verse ${len}">${words.map((w, j) => `<span class="w" data-j="${j}">${esc(w)}</span>`).join(' ')}</p>
        <div class="ref">${esc(refOf(f))}<small>BSB</small></div>
        <div class="hint">${ICON.play}<span>Tap to listen</span></div>
      </div>
      <div class="rail">
        <button data-act="save" class="${S.saved[k] ? 'on' : ''}">${ICON.heart}<span>Save</span></button>
        <button data-act="mem" class="mem ${S.mem[k] ? 'on' : ''}">${ICON.brain}<span>Memorize</span></button>
        <button data-act="read">${ICON.book}<span>Chapter</span></button>
        <button data-act="share">${ICON.share}<span>Share</span></button>
      </div>
      <div class="bar"></div>
    </section>`;
  }).join('');
  fitVerses();
  list.scrollTop = 0;
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting && e.intersectionRatio > 0.6) activateCard(e.target);
  }, { root: list, threshold: [0.6] });
  $$('.card', list).forEach((c) => io.observe(c));
}

// Keep every card's text below the feed header and inside the card: tell the CSS how tall the header is,
// then shrink the text of any verse that is still too tall for the space left.
function fitVerses() {
  const cards = $$('#feed-list .card');
  if (!cards.length || !cards[0].clientHeight) return; // feed not on screen; go('feed') fits it when shown
  document.documentElement.style.setProperty('--feed-head', $('#feed-top').offsetHeight + 'px');
  const pad = getComputedStyle(cards[0]);
  const room = cards[0].clientHeight - parseFloat(pad.paddingTop) - parseFloat(pad.paddingBottom);
  const verses = cards.map((c) => $('.verse', c));
  verses.forEach((v) => { v.style.fontSize = ''; });
  for (const v of verses.filter((v) => v.parentNode.offsetHeight > room)) {
    let px = parseFloat(getComputedStyle(v).fontSize);
    while (v.parentNode.offsetHeight > room && px > 14) v.style.fontSize = --px + 'px';
  }
}
addEventListener('resize', fitVerses);

function activateCard(el) {
  if (current && current.el === el) return;
  stopFeedAudio();
  const item = feedOrder[+el.dataset.i];
  current = { el, item, words: $$('.w', el) };
  S.seen[item.id] = (S.seen[item.id] || 0) + 1; save();
  if (S.settings.autoplay && unlocked) playCard();
}

async function playCard() {
  if (!current) return;
  const { el, item } = current;
  const voice = S.settings.voice;
  const t = (await timings(voice))[item.id];
  if (current.el !== el) return;
  markActive();
  if (!t) { // no narration file for this voice: fall back to the device voice
    el.classList.add('playing');
    tts.speak(current.words.map((w) => w.textContent).join(' '), {
      onword: (ci) => highlightByChar(current, ci),
      onend: () => { el.classList.remove('playing'); setHint(el, false); },
    });
    setHint(el, true);
    return;
  }
  current.t = t;
  audio.src = `audio/${voice}/${item.id}.mp3`;
  audio.playbackRate = S.settings.speed;
  try {
    await audio.play();
    unlocked = true;
  } catch (e) { setHint(el, false); return; }
  el.classList.add('playing');
  setHint(el, true);
  cancelAnimationFrame(rafId);
  const tick = () => {
    if (!current || current.el !== el) return;
    const ms = audio.currentTime * 1000;
    const starts = current.t.t;
    let j = -1;
    for (let k = 0; k < starts.length && starts[k] <= ms + 40; k++) j = k;
    current.words.forEach((w, k) => { w.classList.toggle('said', k < j); w.classList.toggle('now', k === j); });
    $('.bar', el).style.width = `${Math.min(100, (ms / current.t.d) * 100)}%`;
    if (!audio.paused) rafId = requestAnimationFrame(tick);
  };
  rafId = requestAnimationFrame(tick);
}
function highlightByChar(cur, ci) {
  let pos = 0;
  cur.words.forEach((w) => {
    const len = w.textContent.length;
    w.classList.toggle('said', pos + len <= ci);
    w.classList.toggle('now', ci >= pos && ci < pos + len + 1);
    pos += len + 1;
  });
}
function setHint(el, playing) {
  const h = $('.hint', el);
  if (h) h.innerHTML = playing ? `${ICON.pause}<span>Tap to pause</span>` : `${ICON.play}<span>Tap to listen</span>`;
}
function stopFeedAudio() {
  audio.pause();
  tts.stop();
  cancelAnimationFrame(rafId);
  if (current) {
    current.el.classList.remove('playing');
    current.words.forEach((w) => w.classList.remove('said', 'now'));
    const bar = $('.bar', current.el); if (bar) bar.style.width = '0';
    setHint(current.el, false);
  }
  current = null;
}
audio.addEventListener('ended', () => {
  if (!current) return;
  current.words.forEach((w) => { w.classList.add('said'); w.classList.remove('now'); });
  current.el.classList.remove('playing');
  setHint(current.el, false);
});

function toggleCardAudio(el) {
  if (!current || current.el !== el) activateCard(el);
  if (!audio.paused || speechSynthesis.speaking) {
    audio.pause(); tts.stop();
    current.el.classList.remove('playing'); setHint(current.el, false);
  } else if (audio.src && current.t && audio.currentTime > 0 && !audio.ended) {
    audio.play().then(() => { current.el.classList.add('playing'); setHint(current.el, true); playLoop(); });
  } else {
    playCard();
  }
}
function playLoop() { // resume the highlight loop after a pause
  const el = current.el;
  const tick = () => {
    if (!current || current.el !== el) return;
    const ms = audio.currentTime * 1000;
    let j = -1;
    for (let k = 0; k < current.t.t.length && current.t.t[k] <= ms + 40; k++) j = k;
    current.words.forEach((w, k) => { w.classList.toggle('said', k < j); w.classList.toggle('now', k === j); });
    $('.bar', el).style.width = `${Math.min(100, (ms / current.t.d) * 100)}%`;
    if (!audio.paused) rafId = requestAnimationFrame(tick);
  };
  rafId = requestAnimationFrame(tick);
}

$('#view-feed').addEventListener('click', (e) => {
  const chip = e.target.closest('[data-topic]');
  if (chip) { S.settings.topic = chip.dataset.topic; save(); $$('.chip').forEach((c) => c.classList.toggle('on', c === chip)); chip.scrollIntoView({ inline: 'center', behavior: 'smooth' }); renderFeed(); return; }
  if (e.target.closest('[data-act=settings]')) { openSettings(); return; }
  const card = e.target.closest('.card');
  if (!card) return;
  const item = feedOrder[+card.dataset.i];
  const k = key(item.b, item.c, item.v1, item.v2);
  const act = e.target.closest('[data-act]');
  if (act) {
    const a = act.dataset.act;
    if (a === 'save') { const on = toggleSaved(k); act.classList.toggle('on', on); if (on) { S.likes[item.topic] = (S.likes[item.topic] || 0) + 1; save(); } }
    if (a === 'mem') { const on = toggleMem(k); act.classList.toggle('on', on); }
    if (a === 'read') { stopFeedAudio(); openReader(item.b, item.c, item.v1, item.v2); }
    if (a === 'share') shareVerse(item.text, refOf(item));
    return;
  }
  toggleCardAudio(card);
});

// ================================================================ saved & memorize actions
function toggleSaved(k) {
  if (S.saved[k]) { delete S.saved[k]; toast('Removed from Saved'); } else { S.saved[k] = { added: Date.now() }; toast('Saved'); markActive(); }
  save(); return !!S.saved[k];
}
function toggleMem(k) {
  if (S.mem[k]) { delete S.mem[k]; toast('Removed from Memorize'); } else { S.mem[k] = { box: 0, due: Date.now(), added: Date.now(), reps: 0, lapses: 0 }; toast('Added to Memorize'); markActive(); }
  save(); updateBadge(); return !!S.mem[k];
}

// ================================================================ BIBLE
const R = { b: S.last.b, c: S.last.c, sel: new Set(), mode: 'read', q: '', reading: null };

async function openReader(b, c, v1, v2, fromPlan) {
  R.b = b; R.c = c; R.sel = new Set(); R.mode = 'read';
  if (!fromPlan) R.plan = null;
  S.last = { b, c }; save();
  go('bible');
  await renderBible();
  if (fromPlan) {
    const el = v1 && $(`#view-bible .v[data-v="${v1}"]`);
    if (el) el.scrollIntoView({ block: 'start' }); else $('#reader-scroll').scrollTop = 0;
  } else if (v1) {
    for (let v = v1; v <= (v2 || v1); v++) { const el = $(`.v[data-v="${v}"]`); if (el) el.classList.add('sel'); }
    const el = $(`.v[data-v="${v1}"]`);
    if (el) el.scrollIntoView({ block: 'center' });
    setTimeout(() => $$('.v.sel').forEach((x) => x.classList.remove('sel')), 2500);
  }
}

async function renderBible() {
  const view = $('#view-bible');
  stopReading();
  if (R.mode === 'books') return renderBooks(view);
  if (R.mode === 'chapters') return renderChapters(view);
  if (R.mode === 'search') return renderSearch(view);
  const bk = await book(R.b);
  const meta = INDEX[R.b - 1];
  const verses = bk.c[R.c - 1];
  const title = bk.t && bk.t[String(R.c)];
  const pr = R.plan && parseReading(R.plan.readings[R.plan.idx]);
  const inPlan = (v) => pr && pr.v1 && pr.b === R.b && pr.c === R.c && v >= pr.v1 && v <= pr.v2;
  const savedSet = new Set(Object.keys(S.saved).map(parseKey).filter((k) => k.b === R.b && k.c === R.c).flatMap((k) => Array.from({ length: k.v2 - k.v1 + 1 }, (_, i) => k.v1 + i)));
  view.innerHTML = `<div class="scroll" id="reader-scroll">
    <div class="head">
      <button class="pickbtn" data-act="books">${esc(meta.n)} ${R.c}${ICON.down}</button><div style="flex:1"></div>
      <button class="iconbtn" data-act="listen" aria-label="Listen to chapter">${ICON.speaker}</button>
      <button class="iconbtn" data-act="search" aria-label="Search">${ICON.search}</button>
    </div>
    <div class="reader">
      ${title ? `<p class="ptitle">${esc(title)}</p>` : ''}
      ${verses.map((t, i) => (t ? `<span class="v ${savedSet.has(i + 1) ? 'saved' : ''} ${inPlan(i + 1) ? 'inplan' : ''}" data-v="${i + 1}"><sup>${i + 1}</sup>${esc(t)}</span> ` : '')).join('')}
      <div class="chnav">
        <button class="btn" data-act="prev" ${R.b === 1 && R.c === 1 ? 'disabled' : ''}>${ICON.back} Previous</button>
        <button class="btn" data-act="next" ${R.b === 66 && R.c === meta.ch.length ? 'disabled' : ''}>Next ›</button>
      </div>
      <p class="muted small" style="margin-top:26px">Berean Standard Bible · public domain</p>
    </div>
  </div>${planBar()}`;
  view.classList.toggle('has-plan', !!R.plan);
  markActive();
}

async function renderBooks(view) {
  const d = await plansData();
  view.classList.remove('has-plan');
  const testament = (from, to, name) => `<div class="testament">${name}</div>` + d.groups.filter((g) => g.books[0] >= from && g.books[0] <= to).map((g) => `
    <div class="sec">${esc(g.name)}</div><p class="muted small shelfsub">${esc(g.desc)}</p>
    ${g.books.map((id) => { const b = INDEX[id - 1]; return `<button class="bookrow ${id === R.b ? 'cur' : ''}" data-book="${id}"><b>${esc(b.n)}</b><span>${esc(d.blurbs[id] || '')}</span><i>${b.ch.length}</i></button>`; }).join('')}`).join('');
  view.innerHTML = `<div class="scroll">
    <div class="head"><button class="iconbtn" data-act="back">${ICON.back}</button><h1>Books</h1><button class="iconbtn" data-act="search">${ICON.search}</button></div>
    <p class="muted small" style="margin-top:-6px">The number is how many chapters each book has.</p>
    ${testament(1, 39, 'Old Testament')}${testament(40, 66, 'New Testament')}</div>`;
}
async function renderChapters(view) {
  const meta = INDEX[R.pickBook - 1];
  const d = await plansData();
  const pid = 'book-' + meta.id;
  view.innerHTML = `<div class="scroll">
    <div class="head"><button class="iconbtn" data-act="books">${ICON.back}</button><h1>${esc(meta.n)}</h1></div>
    <p class="pb" style="margin-top:-4px">${esc(d.blurbs[meta.id] || '')}</p>
    <button class="btn block" data-act="book-plan" style="margin:6px 0 16px">${S.plans[pid] ? 'Continue reading as a plan' : `Read it as a plan: ${meta.ch.length} day${meta.ch.length === 1 ? '' : 's'}, a chapter a day`}</button>
    <div class="grid">${meta.ch.map((_, i) => `<button data-ch="${i + 1}">${i + 1}</button>`).join('')}</div></div>`;
}
function renderSearch(view) {
  view.innerHTML = `<div class="scroll">
    <div class="head"><button class="iconbtn" data-act="back">${ICON.back}</button><h1>Search</h1></div>
    <div class="search">${ICON.search}<input id="q" type="search" placeholder="Words, or a reference like John 3:16" value="${esc(R.q)}" autocomplete="off" enterkeyhint="search"></div>
    <div id="results" class="muted small">Search every verse of the Bible, or type a reference to jump to it.</div></div>`;
  const input = $('#q');
  let h;
  input.addEventListener('input', () => { clearTimeout(h); h = setTimeout(() => runSearch(input.value), 250); });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { input.blur(); runSearch(input.value); } });
  setTimeout(() => input.focus(), 50);
  if (R.q) runSearch(R.q);
}
let allLoaded = null;
function loadAll() { return (allLoaded ||= Promise.all(INDEX.map((b) => book(b.id)))); }
async function runSearch(q) {
  R.q = q;
  const out = $('#results');
  if (!out) return;
  q = q.trim();
  if (q.length < 2) { out.innerHTML = '<span class="muted small">Type at least 2 letters.</span>'; return; }
  const ref = /\d/.test(q) || q.split(' ').length <= 2 ? parseRef(q) : null;
  let html = '';
  if (ref) html += `<button class="item" data-jump="${ref.b}.${ref.c}.${ref.v1 || ''}-${ref.v2 || ''}"><div class="r">Go to ${esc(INDEX[ref.b - 1].n)} ${ref.c}${ref.v1 ? ':' + ref.v1 + (ref.v2 && ref.v2 !== ref.v1 ? '–' + ref.v2 : '') : ''} ›</div></button>`;
  out.innerHTML = html + '<p class="muted small">Searching…</p>';
  const all = await loadAll();
  if (R.q !== q && R.q.trim() !== q) return;
  const terms = q.toLowerCase().split(/\s+/).filter((t) => t.length > 1);
  const hits = [];
  let total = 0;
  outer: for (let bi = 0; bi < all.length; bi++) {
    const chs = all[bi].c;
    for (let c = 0; c < chs.length; c++) {
      for (let v = 0; v < chs[c].length; v++) {
        const t = chs[c][v];
        if (!t) continue;
        const low = t.toLowerCase();
        if (terms.every((x) => low.includes(x))) { total++; if (hits.length < 150) hits.push({ b: bi + 1, c: c + 1, v: v + 1, t }); else if (total > 2000) break outer; }
      }
    }
  }
  const re = new RegExp(`(${terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
  html += `<p class="muted small">${total ? `${total > 2000 ? '2000+' : total} verse${total === 1 ? '' : 's'}${total > hits.length ? ` · showing the first ${hits.length}` : ''}` : 'No verses found.'}</p>`;
  html += hits.map((h) => `<button class="item" data-jump="${h.b}.${h.c}.${h.v}-${h.v}"><div class="r">${esc(INDEX[h.b - 1].r)} ${h.c}:${h.v}</div><div class="t">${esc(h.t).replace(re, '<mark>$1</mark>')}</div></button>`).join('');
  out.innerHTML = html;
}

// Reading a chapter aloud: the narrated MP3 when this chapter has one, otherwise the device voice, verse by verse.
function startReading(fromV = 1, toV = Infinity, deviceVoice = false) {
  const els = $$('#view-bible .v').filter((el) => +el.dataset.v >= fromV && +el.dataset.v <= toV);
  if (!els.length) return;
  const n = !deviceVoice && NARR && NARR.ch[`${R.b}.${R.c}`];
  if (n) { startNarration(n, els); return; }
  R.reading = { i: 0, els };
  renderPlayer();
  setListenIcons();
  readNext();
}
function startNarration(n, els) {
  const first = +els[0].dataset.v, last = +els[els.length - 1].dataset.v;
  const from = n.s[first - 1];
  // Stop as the pause after the last verse begins (its speech ends NARR.p ms before the next verse starts). timeupdate
  // only fires every ~250 ms, so it can stop a little late: that lands in the pause, not on the next verse's first word.
  const end = last < n.s.length ? n.s[last] - NARR.p : Infinity;
  const r = { mp3: true, els, n, end, i: -1 };
  R.reading = r;
  renderPlayer();
  setListenIcons();
  markActive();
  narr.src = `audio/${NARR_VOICE}/ch/${R.b}.${R.c}.mp3${from ? `#t=${from / 1000}` : ''}`;
  narr.playbackRate = S.settings.speed;
  // #t= starts it at the verse; this is the backup for browsers that ignore it. (R.reading === r: a stale listener from a
  // reading stopped before it loaded must not move the next one.)
  if (from) narr.addEventListener('loadedmetadata', () => { if (R.reading === r && narr.currentTime < from / 1000 - 0.3) narr.currentTime = from / 1000; }, { once: true });
  const fail = () => { if (R.reading !== r) return; stopReading(); startReading(first, last, true); }; // e.g. offline before it was cached
  narr.play().then(narrTick).catch(fail);
  narr.onerror = fail;
}
function narrTick() {
  const r = R.reading;
  if (!r || !r.mp3) return;
  const ms = narr.currentTime * 1000;
  if (ms >= r.end) { stopReading(); return; }
  let j = 0;
  for (let k = 0; k < r.els.length; k++) if (r.n.s[+r.els[k].dataset.v - 1] <= ms + 80) j = k;
  if (j === r.i) return;
  r.i = j;
  const el = r.els[j];
  $$('#view-bible .v.reading').forEach((x) => x.classList.remove('reading'));
  el.classList.add('reading');
  el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  const lbl = $('.player .lbl');
  if (lbl) lbl.textContent = `Reading verse ${el.dataset.v}`;
}
narr.addEventListener('timeupdate', narrTick);
narr.addEventListener('ended', () => { if (R.reading && R.reading.mp3) stopReading(); });
// 🔈 in the header or the plan bar. In a plan, read just today's verses when the reading is part of a chapter.
function toggleListen() {
  if (R.reading) { stopReading(); return; }
  const pr = R.plan && parseReading(R.plan.readings[R.plan.idx]);
  if (pr && pr.v1 && pr.b === R.b && pr.c === R.c) startReading(pr.v1, pr.v2); else startReading(1);
}
function setListenIcons() {
  $$('#view-bible [data-act=listen]').forEach((b) => { b.innerHTML = R.reading ? ICON.pause : ICON.speaker; b.setAttribute('aria-label', R.reading ? 'Stop reading' : 'Listen'); });
}
function voiceTrouble() {
  sheet(`<h2>No sound from your phone's voice</h2>
    <p class="muted">Reading aloud here uses your phone's built-in voice. Some iPhone updates mute that voice inside apps added to the home screen. The narrated Feed isn't affected.</p>
    <p class="muted">Things to try: turn the volume up, or open ${esc(location.host + location.pathname)} in Safari and tap 🔈 there.</p>
    <button class="btn primary block" data-sact="ok" style="margin-top:8px">OK</button>`, () => closeSheet());
}
function readNext() {
  const r = R.reading;
  if (!r) return;
  $$('#view-bible .v.reading').forEach((x) => x.classList.remove('reading'));
  const el = r.els[r.i];
  if (!el) { stopReading(); return; }
  el.classList.add('reading');
  el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  const text = el.lastChild.textContent; // the verse text, without its <sup> number
  markActive();
  tts.speak(text, {
    onend: (ok, why) => {
      if (R.reading !== r) return;
      if (ok) { r.i++; readNext(); return; }
      stopReading();
      if (why === 'silent') voiceTrouble();
    },
  });
  const lbl = $('.player .lbl');
  if (lbl) lbl.textContent = `Reading verse ${el.dataset.v}`;
}
function stopReading() {
  if (R.reading) { if (R.reading.mp3) { narr.onerror = null; narr.pause(); } else tts.stop(); }
  R.reading = null;
  $$('#view-bible .v.reading').forEach((x) => x.classList.remove('reading'));
  const p = $('#view-bible .player'); if (p) p.remove();
  setListenIcons();
}
function renderPlayer() {
  const p = document.createElement('div');
  p.className = 'player';
  p.innerHTML = `${ICON.speaker}<div class="lbl">Reading…</div><button class="btn" data-act="stop-reading">Stop</button>`;
  $('#view-bible').appendChild(p);
}

$('#view-bible').addEventListener('click', async (e) => {
  const t = e.target;
  const act = t.closest('[data-act]');
  if (act) {
    const a = act.dataset.act;
    if (a === 'books') { R.mode = 'books'; return renderBible(); }
    if (a === 'back') { R.mode = 'read'; return renderBible(); }
    if (a === 'search') { R.mode = 'search'; return renderBible(); }
    if (a === 'prev' || a === 'next') {
      const d = a === 'next' ? 1 : -1;
      let b = R.b, c = R.c + d;
      if (c < 1) { b--; c = INDEX[b - 1].ch.length; }
      if (c > INDEX[b - 1].ch.length) { b++; c = 1; }
      R.b = b; R.c = c; S.last = { b, c }; save();
      await renderBible(); $('#reader-scroll').scrollTop = 0; return;
    }
    if (a === 'listen') { toggleListen(); return; }
    if (a === 'stop-reading') { stopReading(); return; }
    if (a === 'plan-exit') { R.plan = null; renderBible(); return; }
    if (a === 'plan-next') { planNext(); return; }
    if (a === 'plan-back') { readPlanDay(R.plan.id, R.plan.day, R.plan.idx); return; }
    if (a === 'book-plan') { const id = 'book-' + R.pickBook; R.mode = 'read'; readPlanDay(id); return; }
  }
  const bk = t.closest('[data-book]');
  if (bk) { R.pickBook = +bk.dataset.book; if (INDEX[R.pickBook - 1].ch.length === 1) { R.b = R.pickBook; R.c = 1; R.mode = 'read'; S.last = { b: R.b, c: 1 }; save(); return renderBible(); } R.mode = 'chapters'; return renderBible(); }
  const ch = t.closest('[data-ch]');
  if (ch) { R.b = R.pickBook; R.c = +ch.dataset.ch; R.mode = 'read'; S.last = { b: R.b, c: R.c }; save(); await renderBible(); $('#reader-scroll').scrollTop = 0; return; }
  const jump = t.closest('[data-jump]');
  if (jump) { const [b, c, r] = jump.dataset.jump.split('.'); const [v1, v2] = r.split('-').map((x) => (x ? +x : null)); return openReader(+b, +c, v1, v2); }
  const v = t.closest('.v');
  if (v) {
    const n = +v.dataset.v;
    if (R.sel.has(n)) R.sel.delete(n); else R.sel.add(n);
    // Keep the selection one continuous range.
    const nums = [...R.sel].sort((a, b) => a - b);
    if (nums.length > 1) { R.sel = new Set(); for (let i = nums[0]; i <= nums[nums.length - 1]; i++) R.sel.add(i); }
    $$('#view-bible .v').forEach((el) => el.classList.toggle('sel', R.sel.has(+el.dataset.v)));
    if (R.sel.size) openVerseSheet(); else closeSheet();
  }
});

function openVerseSheet() {
  const nums = [...R.sel].sort((a, b) => a - b);
  const k = key(R.b, R.c, nums[0], nums[nums.length - 1]);
  const ref = refOf(parseKey(k));
  // Read the text off the page so Share runs right inside the tap (see shareVerse).
  const text = $$('#view-bible .v').filter((el) => R.sel.has(+el.dataset.v)).map((el) => el.lastChild.textContent).join(' ');
  sheet(`<h2>${esc(ref)}</h2>
    <div class="acts five">
      <button data-sact="save" class="${S.saved[k] ? 'on' : ''}">${ICON.heart}${S.saved[k] ? 'Saved' : 'Save'}</button>
      <button data-sact="mem" class="${S.mem[k] ? 'on' : ''}">${ICON.brain}Memorize</button>
      <button data-sact="listen">${ICON.speaker}Listen</button>
      <button data-sact="share">${ICON.share}Share</button>
      <button data-sact="copy">${ICON.copy}Copy</button>
    </div>`, async (a) => {
    if (a === 'save') { toggleSaved(k); await renderBible(); }
    if (a === 'mem') toggleMem(k);
    if (a === 'listen') { const from = nums[0]; closeSheet(); R.sel.clear(); $$('#view-bible .v.sel').forEach((x) => x.classList.remove('sel')); startReading(from); return; }
    if (a === 'share') shareVerse(text, ref);
    if (a === 'copy') copyVerse(text, ref);
    closeSheet(); R.sel.clear(); $$('#view-bible .v.sel').forEach((x) => x.classList.remove('sel'));
  }, () => { R.sel.clear(); $$('#view-bible .v.sel').forEach((x) => x.classList.remove('sel')); });
}

// ================================================================ sheets & settings
let sheetClose = null;
function sheet(html, onAct, onDismiss) {
  closeSheet();
  const root = $('#sheet-root');
  root.innerHTML = `<div class="overlay"><div class="sheet"><div class="grab"></div>${html}</div></div>`;
  const ov = $('.overlay', root);
  sheetClose = onDismiss || null;
  ov.addEventListener('click', (e) => {
    if (e.target === ov) { closeSheet(true); return; }
    const b = e.target.closest('[data-sact]');
    if (b && onAct) onAct(b.dataset.sact, b);
  });
}
function closeSheet(dismissed) {
  const cb = sheetClose; sheetClose = null;
  $('#sheet-root').innerHTML = '';
  if (dismissed && cb) cb();
}

function openSettings() {
  const st = S.settings;
  const seg = (name, opts, cur) => `<div class="seg">${opts.map(([v, l]) => `<button data-sact="${name}:${v}" class="${String(cur) === String(v) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  sheet(`<h2>Settings</h2>
    <div class="setting"><span>Narrator voice</span>${seg('voice', [['af_heart', 'Heart'], ['am_adam', 'Adam']], st.voice)}</div>
    <div class="setting"><span>Speed</span>${seg('speed', [[0.85, 'Slow'], [1, 'Normal'], [1.15, 'Fast']], st.speed)}</div>
    <div class="setting"><span>Text size</span>${seg('size', [[23, 'A'], [27, 'A+'], [31, 'A++']], st.size)}</div>
    <div class="setting"><span>Play each verse as you swipe</span><button class="switch ${st.autoplay ? 'on' : ''}" data-sact="autoplay"></button></div>
    <p class="muted small" style="margin-top:14px">Feed verses are narrated by a voice made on your PC (Kokoro). So are the chapters in the guided plans (Start here, topics, stories &amp; people), always in Heart's voice. Other chapters and Memorize use your phone's own voice. Everything you save stays on this device.</p>`,
  (a, el) => {
    const [k, v] = a.split(':');
    if (k === 'autoplay') { st.autoplay = !st.autoplay; el.classList.toggle('on', st.autoplay); }
    else {
      st[k] = k === 'voice' ? v : +v;
      $$(`[data-sact^="${k}:"]`).forEach((b) => b.classList.toggle('on', b === el));
      if (k === 'size') applySize();
      if (k === 'speed') { audio.playbackRate = st.speed; narr.playbackRate = st.speed; }
    }
    save();
  });
}
function applySize() { document.documentElement.style.setProperty('--verse-size', S.settings.size + 'px'); fitVerses(); }

// ================================================================ MEMORIZE
const INTERVALS = [0, 1, 2, 4, 7, 14, 30, 60, 120]; // days until next review, by box
const MASTERED = 6;
function dueKeys() { const now = Date.now(); return Object.keys(S.mem).filter((k) => S.mem[k].due <= now).sort((a, b) => S.mem[a].due - S.mem[b].due); }
function updateBadge() {
  const n = dueKeys().length;
  const b = $('#due-badge');
  b.hidden = !n; b.textContent = n;
}
function dueLabel(m) {
  const d = m.due - Date.now();
  if (d <= 0) return '<span class="pill due">Due now</span>';
  const day0 = (t) => { const x = new Date(t); x.setHours(0, 0, 0, 0); return +x; };
  const days = Math.round((day0(m.due) - day0(Date.now())) / DAY);
  const when = days <= 0 ? 'later today' : days === 1 ? 'tomorrow' : `in ${days} days`;
  return `<span class="pill ${m.box >= MASTERED ? 'ok' : ''}">${m.box >= MASTERED ? 'Mastered · ' : ''}${when}</span>`;
}

let P = null; // practice session
async function renderMemorize() {
  const view = $('#view-memorize');
  if (P) return renderPractice();
  const keys = Object.keys(S.mem).sort((a, b) => S.mem[a].due - S.mem[b].due);
  const due = dueKeys();
  const mastered = keys.filter((k) => S.mem[k].box >= MASTERED).length;
  const texts = await Promise.all(keys.map((k) => textOf(parseKey(k))));
  view.innerHTML = `<div class="scroll">
    <div class="head"><h1>Memorize</h1></div>
    <div class="stats"><div><b>${keys.length}</b><span>verses</span></div><div><b>${due.length}</b><span>due today</span></div><div><b>${mastered}</b><span>mastered</span></div></div>
    ${keys.length ? `<button class="btn primary block" data-act="practice">${due.length ? `Practice ${due.length} due verse${due.length === 1 ? '' : 's'}` : 'Practice anyway'}</button>` : ''}
    ${keys.length && SR ? `<div class="row2b"><button class="btn block" data-act="repeat">${ICON.speaker} Listen &amp; repeat</button><button class="btn block" data-act="recite">${ICON.mic} Recite</button></div>` : ''}
    <div style="margin-top:12px">${keys.map((k, i) => `<div class="item" data-k="${k}"><div class="r">${esc(refOf(parseKey(k)))} ${dueLabel(S.mem[k])}</div><div class="t">${esc(texts[i])}</div></div>`).join('') ||
      `<div class="empty">Tap <b>Memorize</b> on any verse in the feed or the Bible to add it here.<br><br>Lamp then has you practise it with fill-in-the-blank, word order and reciting it out loud, and brings it back just before you'd forget it.</div>`}</div>
  </div>`;
}
$('#view-memorize').addEventListener('click', (e) => {
  const act = e.target.closest('[data-act]');
  if (act && act.dataset.act === 'practice') { startPractice(); return; }
  if (act && act.dataset.act === 'recite') { startPractice(null, 'recite'); return; }
  if (act && act.dataset.act === 'repeat') { startPractice(null, 'repeat'); return; }
  if (P) return onPracticeClick(e);
  const it = e.target.closest('[data-k]');
  if (it) {
    const k = it.dataset.k;
    sheet(`<h2>${esc(refOf(parseKey(k)))}</h2><div class="acts">
      <button data-sact="practice">${ICON.brain}Practice</button><button data-sact="read">${ICON.book}Chapter</button>
      ${SR ? `<button data-sact="repeat">${ICON.speaker}Repeat</button><button data-sact="recite">${ICON.mic}Recite</button>` : ''}
      <button data-sact="listen">${ICON.speaker}Listen</button><button data-sact="remove">${ICON.close}Remove</button></div>`, async (a) => {
      closeSheet();
      if (a === 'practice') startPractice([k]);
      if (a === 'recite') startPractice([k], 'recite');
      if (a === 'repeat') startPractice([k], 'repeat');
      if (a === 'read') { const p = parseKey(k); openReader(p.b, p.c, p.v1, p.v2); }
      if (a === 'listen') tts.speak(await textOf(parseKey(k)));
      if (a === 'remove') { toggleMem(k); renderMemorize(); }
    });
  }
});

const STOP = new Set('the a an and or but of to in on at for with by is are was were be been his her he she it they them their my me i you your we us our that this these those as so not no from into will shall has have had do did who whom which what when then than'.split(' '));
async function startPractice(keys, force) {
  keys = keys || (dueKeys().length ? dueKeys() : Object.keys(S.mem).sort((a, b) => (S.mem[a].last || 0) - (S.mem[b].last || 0))).slice(0, 8);
  if (!keys.length) return;
  P = { keys, i: 0, results: [], force };
  await loadCard();
  renderPractice();
}
async function loadCard() {
  const k = P.keys[P.i];
  const m = S.mem[k];
  const text = await textOf(parseKey(k));
  const words = text.match(TOKEN) || [];
  const mode = P.force || (m.box === 0 && SR ? 'repeat' : m.box <= 1 ? 'fill' : m.box <= 3 ? 'order' : SR ? 'recite' : 'recall');
  P.card = { k, text, words, mode, mistakes: 0, step: 0, revealed: false, rec: { state: 'idle', hit: new Set(), heard: '' } };
  if (mode === 'repeat') P.card.rep = { steps: repeatSteps(words), i: 0, stage: 'idle', hit: new Set(), heard: '', tries: 0, skips: 0, hideNew: false };
  if (mode === 'fill') {
    const cand = words.map((w, i) => ({ w, i, n: w.toLowerCase().replace(/[^a-z']/g, '') })).filter((x) => x.n.length >= 3 && !STOP.has(x.n));
    const count = Math.max(1, Math.round(cand.length * (m.box === 0 ? 0.3 : 0.5)));
    const pick = cand.sort(() => Math.random() - 0.5).slice(0, count).map((x) => x.i).sort((a, b) => a - b);
    P.card.blanks = pick;
    P.card.done = new Set();
  }
  if (mode === 'order') {
    const size = words.length <= 12 ? 1 : words.length <= 30 ? 2 : 3;
    const chunks = [];
    for (let i = 0; i < words.length; i += size) chunks.push(words.slice(i, i + size).join(' '));
    P.card.chunks = chunks;
    P.card.shuffled = chunks.map((c, i) => ({ c, i })).sort(() => Math.random() - 0.5);
    P.card.placed = 0;
  }
}
function choicesFor(card) {
  const ans = card.words[card.blanks[card.step]];
  const clean = (w) => w.replace(/[^\w'’]/g, '');
  const pool = [...new Set(card.words.map(clean).filter((w) => w.length >= 3 && w.toLowerCase() !== clean(ans).toLowerCase()))];
  const extra = ['grace', 'heart', 'peace', 'light', 'strength', 'mercy', 'truth', 'spirit', 'faith', 'glory', 'world', 'word'];
  const opts = new Set([clean(ans)]);
  for (const w of pool.sort(() => Math.random() - 0.5)) { if (opts.size >= 3) break; opts.add(w); }
  for (const w of extra) { if (opts.size >= 3) break; if (w !== clean(ans).toLowerCase()) opts.add(w); }
  return [...opts].sort(() => Math.random() - 0.5);
}
function renderPractice() {
  const view = $('#view-memorize');
  const c = P.card;
  const prog = `${((P.i) / P.keys.length) * 100}%`;
  let body = '';
  const ref = refOf(parseKey(c.k));
  if (P.finished) {
    const good = P.results.filter(Boolean).length;
    body = `<div class="result"><div style="font-size:44px">✨</div><div class="big">${good} of ${P.results.length} remembered</div>
      <p class="muted">${good === P.results.length ? 'Well done. They\'ll come back for review right before you\'d forget them.' : 'The ones you missed will come back sooner.'}</p>
      <button class="btn primary block" data-pact="done" style="margin-top:20px">Finish</button></div>`;
  } else if (c.mode === 'fill') {
    const cur = c.blanks[c.step];
    body = `<div class="mode">Fill in the missing words</div><div class="pref">${esc(ref)}</div>
      <div class="cloze">${c.words.map((w, i) => (c.blanks.includes(i) ? `<span class="blank ${i === cur && !c.complete ? 'cur' : ''} ${c.done.has(i) ? 'done' : ''}">${esc(w)}</span>` : esc(w))).join(' ')}</div>
      ${c.complete ? resultButtons(c) : `<div class="choices">${choicesFor(c).map((o) => `<button data-choice="${esc(o)}">${esc(o)}</button>`).join('')}</div>`}`;
  } else if (c.mode === 'order') {
    body = `<div class="mode">Put the words in order</div><div class="pref">${esc(ref)}</div>
      <div class="built">${esc(c.chunks.slice(0, c.placed).join(' '))}</div>
      ${c.complete ? resultButtons(c) : `<div class="choices">${c.shuffled.map((s) => `<button data-chunk="${s.i}" class="${s.i < c.placed ? 'used' : ''}">${esc(s.c)}</button>`).join('')}</div>`}`;
  } else if (c.mode === 'repeat') {
    body = repeatBody(c, ref);
  } else if (c.mode === 'recite') {
    body = reciteBody(c, ref);
  } else {
    const firsts = c.words.map((w) => w.replace(/^([“‘"(]*)([A-Za-z])[A-Za-z'’-]*/, '$1$2')).join(' ');
    body = `<div class="mode">Say it from memory</div><div class="pref">${esc(ref)}</div>
      ${c.revealed ? `<div class="cloze">${esc(c.text)}</div><p class="muted small" style="margin-top:16px">Did you remember it?</p>
        <div style="display:flex;gap:10px"><button class="btn block" data-pact="miss">Not quite</button><button class="btn primary block" data-pact="hit">I had it</button></div>`
      : `<p class="muted small">Only the first letter of each word is shown. Say the verse, out loud or in your head, then check.</p><div class="firsts">${esc(firsts)}</div>
        <button class="btn primary block" data-pact="reveal" style="margin-top:24px">Show the verse</button>`}`;
  }
  view.innerHTML = `<div class="practice">
    <div class="top"><button class="iconbtn" data-pact="quit">${ICON.close}</button><div class="prog"><i style="width:${P.finished ? 100 : prog}"></i></div>
      <button class="iconbtn" data-pact="hear" aria-label="Hear it">${ICON.speaker}</button></div>
    <div class="body">${body}</div></div>`;
  if (!P.finished && c.mode === 'recite') paintRecite(c);
}
// ---------------------------------------------------------------- recite out loud (speech recognition)
// Words stay hidden and appear as you say them. What you said is lined up against the verse
// (longest common subsequence), so a skipped or wrong word doesn't throw off the rest.
const SR = window.SpeechRecognition || window.webkitSpeechRecognition || null;
let listener = null;
const NUMS = { 0: 'zero', 1: 'one', 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six', 7: 'seven', 8: 'eight', 9: 'nine', 10: 'ten', 11: 'eleven', 12: 'twelve', 20: 'twenty', 30: 'thirty', 40: 'forty', 50: 'fifty', 100: 'hundred', 1000: 'thousand' };
const normWord = (w) => { const n = w.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]/g, ''); return NUMS[n] || n; };
function editDist(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 3;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}
// Close enough counts: recognisers mishear endings ("shepherds"/"shepherd") and spell names their own way.
const sameWord = (a, b) => a === b || (a.length >= 4 && b.length >= 4 && editDist(a, b) <= (Math.min(a.length, b.length) >= 7 ? 2 : 1));
function matchSpoken(words, heard) {
  const A = [];
  words.forEach((w, i) => w.split(/[-—]/).map(normWord).filter(Boolean).forEach((n) => A.push({ i, n })));
  const B = heard.split(/[\s—-]+/).map(normWord).filter(Boolean);
  const L = Array.from({ length: A.length + 1 }, () => new Uint16Array(B.length + 1));
  for (let x = A.length - 1; x >= 0; x--) {
    for (let y = B.length - 1; y >= 0; y--) L[x][y] = sameWord(A[x].n, B[y]) ? L[x + 1][y + 1] + 1 : Math.max(L[x + 1][y], L[x][y + 1]);
  }
  const hit = new Set();
  for (let x = 0, y = 0; x < A.length && y < B.length;) {
    if (sameWord(A[x].n, B[y]) && L[x][y] === L[x + 1][y + 1] + 1) { hit.add(A[x].i); x++; y++; } else if (L[x + 1][y] >= L[x][y + 1]) x++; else y++;
  }
  return hit;
}
function paintRecite(c) {
  const box = $('#recite');
  if (!box) return;
  const r = c.rec;
  const last = r.hit.size ? Math.max(...r.hit) : -1;
  $$('.rw', box).forEach((el, i) => { el.className = 'rw ' + (r.hit.has(i) ? 'ok' : (r.state === 'done' || i < last) ? 'miss' : 'hid'); });
}
function reciteBody(c, ref) {
  const r = c.rec;
  let ctl = '';
  if (r.state === 'idle') {
    ctl = `<p class="muted small">Tap the microphone and say the verse from memory. Each word appears when you get it right.</p>
      <button class="mic" data-pact="rec-start" aria-label="Start reciting">${ICON.mic}</button>
      <button class="link" data-pact="rec-show">Show the verse instead</button>`;
  } else if (r.state === 'listening') {
    ctl = `<p class="muted small">Listening… tap when you're finished.</p>
      <button class="mic on" data-pact="rec-stop" aria-label="Stop">${ICON.mic}</button>
      <p class="heard" id="rec-heard">${esc(r.heard)}</p>`;
  } else if (r.state === 'done') {
    const n = r.hit.size, total = c.words.length, ok = n / total >= 0.9;
    ctl = `<p class="score ${ok ? 'good' : ''}">${n === total ? 'Word perfect!' : `${n} of ${total} words`}</p>
      ${n < total ? '<p class="muted small">Missed words are shown in red.</p>' : ''}
      <div style="display:flex;gap:10px;margin-top:6px;width:100%"><button class="btn block ${ok ? '' : 'primary'}" data-pact="miss">Not quite</button><button class="btn block ${ok ? 'primary' : ''}" data-pact="hit">I had it</button></div>
      <button class="link" data-pact="rec-retry">Try again</button>`;
  } else {
    ctl = `<p class="muted small">${esc(r.msg)}</p>
      <button class="btn primary block" data-pact="rec-retry">Try again</button><button class="link" data-pact="rec-show">Show the verse instead</button>`;
  }
  return `<div class="mode">Recite from memory</div><div class="pref">${esc(ref)}</div>
    <div class="recite" id="recite">${c.words.map((w) => `<span class="rw hid">${esc(w)}</span>`).join(' ')}</div><div class="recctl">${ctl}</div>`;
}
const REC_ERRORS = {
  'not-allowed': 'Lamp needs microphone permission. Allow it for this site in Settings, then try again.',
  'service-not-allowed': 'Speech recognition is turned off on this device (Settings › General › Keyboard › Enable Dictation).',
  'no-speech': "I didn't hear anything. Try again a little closer to the phone.",
  network: 'Speech recognition needs an internet connection on this device.',
  'audio-capture': 'No microphone was found.',
};
function startListening() {
  const c = P.card;
  tts.stop();
  stopListening();
  const rec = new SR();
  rec.lang = 'en-US'; rec.continuous = true; rec.interimResults = true; rec.maxAlternatives = 1;
  c.rec = { state: 'listening', hit: new Set(), heard: '' };
  listener = rec;
  let finishTimer;
  rec.onresult = (e) => {
    if (!P || P.card !== c) return;
    let t = '';
    for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript + ' ';
    c.rec.heard = t.trim();
    c.rec.hit = matchSpoken(c.words, c.rec.heard);
    paintRecite(c);
    const h = $('#rec-heard'); if (h) h.textContent = c.rec.heard;
    clearTimeout(finishTimer);
    if (c.rec.hit.has(c.words.length - 1)) finishTimer = setTimeout(stopListening, 700); // reached the end of the verse
  };
  rec.onerror = (e) => {
    if (!P || P.card !== c || e.error === 'aborted') return;
    if (e.error === 'no-speech' && c.rec.hit.size) return; // a pause after speaking is fine; onend finishes up
    c.rec = { state: 'error', hit: new Set(), heard: '', msg: REC_ERRORS[e.error] || `Speech recognition stopped (${e.error}).` };
    if (listener === rec) listener = null;
    renderPractice();
  };
  rec.onend = () => {
    if (listener === rec) listener = null;
    if (!P || P.card !== c || c.rec.state !== 'listening') return;
    c.rec.state = 'done';
    markActive();
    renderPractice();
  };
  renderPractice();
  try { rec.start(); } catch (err) { c.rec = { state: 'error', hit: new Set(), heard: '', msg: 'Speech recognition could not start.' }; renderPractice(); }
}
function stopListening() { if (listener) { try { listener.stop(); } catch (e) { /* already stopped */ } } }

// ---------------------------------------------------------------- listen & repeat
// The verse is learned a phrase at a time: hear a phrase, say it back, and the phrases build up
// until you're saying the whole verse. Earlier phrases are hidden so you recall them, not read them.
const PHRASE_STARTS = new Set('that but for so who whom which because when where while if though yet nor then'.split(' '));
const WEAK_STARTS = new Set('and or to in with from'.split(' '));
function splitPhrases(words) {
  const out = [];
  let cur = [];
  words.forEach((w, i) => {
    cur.push(i);
    const pause = /[,;:.!?—”’)]$/.test(w);
    const next = (words[i + 1] || '').toLowerCase().replace(/[^a-z]/g, '');
    // Break at punctuation, or before a word that starts a new clause, or (last resort) at 10 words.
    if ((pause && cur.length >= 3) || (cur.length >= 5 && PHRASE_STARTS.has(next)) || (cur.length >= 7 && WEAK_STARTS.has(next)) || cur.length >= 10) { out.push(cur); cur = []; }
  });
  if (cur.length) { if (cur.length < 3 && out.length) out[out.length - 1].push(...cur); else out.push(cur); }
  return out;
}
function repeatSteps(words) {
  const ph = splitPhrases(words);
  const steps = [];
  let blockStart = 0; // once the build-up gets long, start a new block so you're not repeating 60 words each time
  ph.forEach((p, i) => {
    if (p[p.length - 1] - ph[blockStart][0] + 1 > 30 && i > blockStart) blockStart = i - 1;
    steps.push({ hear: [p[0], p[p.length - 1]], say: [ph[blockStart][0], p[p.length - 1]] });
  });
  if (blockStart > 0) steps.push({ hear: null, say: [0, words.length - 1], whole: true });
  return steps;
}
const feedFor = (k) => { const p = parseKey(k); return FEED.find((f) => f.b === p.b && f.c === p.c && f.v1 === p.v1 && f.v2 === p.v2); };

// Play words w0..w1 of a memorized verse: from the narration when this verse has one, else the phone's voice.
let segToken = 0;
async function playWords(c, w0, w1) {
  const token = ++segToken;
  tts.stop(); audio.pause();
  const f = feedFor(c.k);
  const t = f && (await timings(S.settings.voice))[f.id];
  if (token !== segToken) return false;
  if (!t || t.t.length !== c.words.length) {
    return new Promise((res) => tts.speak(c.words.slice(w0, w1 + 1).join(' '), { onend: () => res(token === segToken) }));
  }
  const src = new URL(`audio/${S.settings.voice}/${f.id}.mp3`, location.href).href;
  if (audio.src !== src) {
    audio.src = src;
    await new Promise((res) => { audio.addEventListener('loadedmetadata', res, { once: true }); audio.addEventListener('error', res, { once: true }); audio.load(); });
  }
  if (token !== segToken) return false;
  const end = w1 + 1 < t.t.length ? t.t[w1 + 1] / 1000 - 0.04 : t.d / 1000 + 0.2;
  audio.currentTime = Math.max(0, t.t[w0] / 1000 - 0.08);
  audio.playbackRate = Math.min(S.settings.speed, 1);
  try { await audio.play(); unlocked = true; } catch (e) { return false; }
  // A timer, not animation frames: those stop when the tab is in the background or the screen dims.
  return new Promise((res) => {
    const iv = setInterval(() => {
      if (token !== segToken) { clearInterval(iv); res(false); return; }
      if (audio.currentTime >= end || audio.ended || audio.paused) { clearInterval(iv); audio.pause(); res(true); }
    }, 25);
  });
}

function repeatBody(c, ref) {
  const r = c.rep;
  if (r.i >= r.steps.length) {
    return `<div class="mode">Listen &amp; repeat</div><div class="pref">${esc(ref)}</div>
      <div class="cloze">${esc(c.text)}</div>${resultButtons(c)}`;
  }
  const st = r.steps[r.i];
  const [s0, s1] = st.say;
  const words = c.words.map((w, i) => {
    if (i < s0 || i > s1) return '';
    const isNew = st.hear && i >= st.hear[0] && i <= st.hear[1];
    let cls = 'hid';
    if (r.hit.has(i)) cls = 'ok';
    else if (r.stage === 'failed') cls = 'miss';
    else if (r.stage === 'listen' ? isNew : (isNew && !r.hideNew)) cls = 'new';
    return `<span class="rw ${cls}">${esc(w)}</span>`;
  }).filter(Boolean).join(' ');
  const stepLbl = `<div class="steps">${r.steps.map((_, i) => `<i class="${i < r.i ? 'd' : i === r.i ? 'c' : ''}"></i>`).join('')}</div>`;
  let ctl = '';
  if (r.stage === 'idle') ctl = `<p class="muted small">You'll hear the verse a phrase at a time. Say each phrase back, and they build up until you can say the whole verse.</p>
      <button class="btn primary block" data-pact="rep-start">${ICON.play} Start</button>`;
  else if (r.stage === 'listen') ctl = `<p class="muted small">Listen…</p>`;
  else if (r.stage === 'ready') ctl = `<p class="muted small">${st.whole ? 'Now say the whole verse.' : r.i === 0 ? 'Say it back.' : 'Your turn: say it from the start of the highlighted part.'}</p>
      <button class="mic" data-pact="rep-mic" aria-label="Start speaking">${ICON.mic}</button>
      <div class="row2">${st.hear ? '<button class="link" data-pact="rep-hear">Hear it again</button>' : ''}<button class="link" data-pact="rep-hide">${r.hideNew ? 'Show words' : 'Hide words'}</button></div>`;
  else if (r.stage === 'speak') ctl = `<p class="muted small">Listening… tap when you're finished.</p>
      <button class="mic on" data-pact="rep-stop" aria-label="Stop">${ICON.mic}</button><p class="heard" id="rep-heard">${esc(r.heard)}</p>`;
  else if (r.stage === 'passed') ctl = `<p class="score good">${r.hit.size === s1 - s0 + 1 ? 'Perfect' : 'Good'} ✓</p>`;
  else if (r.stage === 'failed') ctl = `<p class="score">Not quite. Missed words are in red.</p>
      <div style="display:flex;gap:10px;width:100%"><button class="btn block" data-pact="rep-skip">Skip</button><button class="btn primary block" data-pact="rep-retry">Try again</button></div>
      ${st.hear ? '<button class="link" data-pact="rep-hear">Hear it again</button>' : ''}`;
  else if (r.stage === 'manual') ctl = `<p class="muted small">Say it out loud, then tap Next.</p>
      <div style="display:flex;gap:10px;width:100%">${st.hear ? '<button class="btn block" data-pact="rep-hear">Hear again</button>' : ''}<button class="btn primary block" data-pact="rep-next">Next</button></div>`;
  else if (r.stage === 'error') ctl = `<p class="muted small">${esc(r.msg)}</p><button class="btn primary block" data-pact="rep-retry">Try again</button>`;
  return `<div class="mode">Listen &amp; repeat</div><div class="pref">${esc(ref)}</div>${stepLbl}
    <div class="recite">${words}</div><div class="recctl">${ctl}</div>`;
}

async function repeatHear() {
  const c = P.card, r = c.rep, st = r.steps[r.i];
  stopListening();
  r.stage = 'listen'; r.hit = new Set(); r.heard = '';
  renderPractice();
  const ok = await playWords(c, st.hear[0], st.hear[1]);
  if (P?.card !== c || r.stage !== 'listen') return;
  if (!ok) { r.stage = SR ? 'ready' : 'manual'; renderPractice(); return; }
  if (!SR) { r.stage = 'manual'; renderPractice(); return; }
  r.stage = 'ready';
  renderPractice();
  repeatListen(true); // try to start the mic straight away; if the phone wants a tap, the mic button is there
}
function repeatBegin() {
  const c = P.card, r = c.rep, st = r.steps[r.i];
  if (!st) { c.mistakes = r.tries + 2 * r.skips; renderPractice(); return; }
  if (st.hear) repeatHear();
  else { r.stage = SR ? 'ready' : 'manual'; r.hit = new Set(); renderPractice(); if (SR) repeatListen(true); }
}
function repeatListen(auto) {
  const c = P.card, r = c.rep, st = r.steps[r.i];
  const [s0, s1] = st.say;
  const target = c.words.slice(s0, s1 + 1);
  tts.stop(); audio.pause(); stopListening();
  const rec = new SR();
  rec.lang = 'en-US'; rec.continuous = true; rec.interimResults = true;
  listener = rec;
  let finishTimer, started = false;
  r.hit = new Set(); r.heard = '';
  rec.onstart = () => { started = true; if (P?.card === c) { r.stage = 'speak'; renderPractice(); } };
  rec.onresult = (e) => {
    if (P?.card !== c) return;
    let t = '';
    for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript + ' ';
    r.heard = t.trim();
    r.hit = new Set([...matchSpoken(target, r.heard)].map((i) => i + s0));
    $$('#view-memorize .rw').forEach((el, j) => { if (r.hit.has(s0 + j)) el.className = 'rw ok'; });
    const h = $('#rep-heard'); if (h) h.textContent = r.heard;
    clearTimeout(finishTimer);
    if (r.hit.has(s1)) finishTimer = setTimeout(stopListening, 600);
  };
  rec.onerror = (e) => {
    if (P?.card !== c || e.error === 'aborted') return;
    if (e.error === 'no-speech' && r.hit.size) return;
    if (auto && !started) { r.stage = 'ready'; renderPractice(); return; } // the phone wanted a tap first
    r.stage = 'error'; r.msg = REC_ERRORS[e.error] || `Speech recognition stopped (${e.error}).`;
    renderPractice();
  };
  rec.onend = () => {
    if (listener === rec) listener = null;
    if (P?.card !== c || r.stage !== 'speak') return;
    const need = Math.ceil((s1 - s0 + 1) * 0.8);
    if (r.hit.size >= need) {
      r.stage = 'passed'; renderPractice();
      setTimeout(() => { if (P?.card === c && r.stage === 'passed') { r.i++; repeatBegin(); } }, 900);
    } else { r.stage = 'failed'; r.tries++; renderPractice(); }
  };
  try { rec.start(); } catch (err) { r.stage = 'ready'; renderPractice(); }
}
function onRepeatAction(x) {
  const c = P.card, r = c.rep;
  if (x === 'rep-start') { repeatBegin(); return true; }
  if (x === 'rep-hear') { repeatHear(); return true; }
  if (x === 'rep-mic' || x === 'rep-retry') { repeatListen(false); return true; }
  if (x === 'rep-stop') { stopListening(); return true; }
  if (x === 'rep-hide') { r.hideNew = !r.hideNew; renderPractice(); return true; }
  if (x === 'rep-skip') { r.skips++; r.i++; repeatBegin(); return true; }
  if (x === 'rep-next') { r.i++; repeatBegin(); return true; }
  return false;
}

function resultButtons(c) {
  const ok = c.mistakes <= 1;
  return `<p style="margin-top:20px" class="${ok ? '' : 'muted'}">${ok ? (c.mistakes ? 'Nice, just one slip.' : 'Perfect!') : `${c.mistakes} mistakes. It'll come back sooner.`}</p>
    <button class="btn primary block" data-pact="${ok ? 'hit' : 'miss'}">Next</button>`;
}
async function onPracticeClick(e) {
  const c = P.card;
  const a = e.target.closest('[data-pact]');
  if (a) {
    const x = a.dataset.pact;
    if (x === 'quit' || x === 'done') { stopListening(); segToken++; audio.pause(); tts.stop(); P = null; updateBadge(); renderMemorize(); return; }
    if (x === 'hear') { segToken++; audio.pause(); tts.speak(c.text); return; }
    if (c.mode === 'repeat' && onRepeatAction(x)) return;
    if (x === 'reveal') { c.revealed = true; renderPractice(); return; }
    if (x === 'rec-start') { startListening(); return; }
    if (x === 'rec-stop') { stopListening(); return; }
    if (x === 'rec-retry') { c.rec = { state: 'idle', hit: new Set(), heard: '' }; renderPractice(); return; }
    if (x === 'rec-show') { stopListening(); c.mode = 'recall'; c.revealed = true; renderPractice(); return; }
    if (x === 'hit' || x === 'miss') { stopListening(); segToken++; audio.pause(); grade(c.k, x === 'hit'); P.results.push(x === 'hit'); P.i++; if (P.i >= P.keys.length) { P.finished = true; markActive(); } else await loadCard(); renderPractice(); return; }
  }
  const ch = e.target.closest('[data-choice]');
  if (ch && c.mode === 'fill' && !c.complete) {
    const ans = c.words[c.blanks[c.step]].replace(/[^\w'’]/g, '');
    if (ch.dataset.choice.toLowerCase() === ans.toLowerCase()) {
      c.done.add(c.blanks[c.step]); c.step++;
      if (c.step >= c.blanks.length) c.complete = true;
      renderPractice();
    } else { c.mistakes++; ch.classList.remove('bad'); void ch.offsetWidth; ch.classList.add('bad'); }
    return;
  }
  const ck = e.target.closest('[data-chunk]');
  if (ck && c.mode === 'order' && !c.complete) {
    if (+ck.dataset.chunk === c.placed) { c.placed++; if (c.placed >= c.chunks.length) c.complete = true; renderPractice(); }
    else { c.mistakes++; ck.classList.remove('bad'); void ck.offsetWidth; ck.classList.add('bad'); }
  }
}
function grade(k, ok) {
  const m = S.mem[k];
  if (!m) return;
  m.reps++; m.last = Date.now();
  if (ok) m.box = Math.min(m.box + 1, INTERVALS.length - 1);
  else { m.box = Math.max(0, m.box - 2); m.lapses++; }
  m.due = ok ? startOfToday() + INTERVALS[m.box] * DAY : Date.now() + 10 * 60000;
  save();
  updateBadge();
}
function startOfToday() { const d = new Date(); d.setHours(4, 0, 0, 0); return +d; }

// ================================================================ SAVED
async function renderSaved() {
  const keys = Object.keys(S.saved).sort((a, b) => S.saved[b].added - S.saved[a].added);
  const texts = await Promise.all(keys.map((k) => textOf(parseKey(k))));
  const n = streak();
  $('#view-saved').innerHTML = `<div class="scroll">
    <div class="head"><h1>Saved</h1><button class="iconbtn" data-act="settings">${ICON.gear}</button></div>
    <div class="stats"><div><b>${n}</b><span>day streak</span></div><div><b>${keys.length}</b><span>saved</span></div><div><b>${Object.keys(S.mem).length}</b><span>memorizing</span></div></div>
    ${keys.map((k, i) => `<button class="item" data-k="${k}"><div class="r">${esc(refOf(parseKey(k)))}</div><div class="t">${esc(texts[i])}</div></button>`).join('') ||
      '<div class="empty">Verses you save from the feed or the Bible show up here.</div>'}
    <p class="muted small" style="margin-top:30px">Scripture: Berean Standard Bible (BSB), dedicated to the public domain.</p>
  </div>`;
}
$('#view-saved').addEventListener('click', (e) => {
  if (e.target.closest('[data-act=settings]')) return openSettings();
  const it = e.target.closest('[data-k]');
  if (it) { const p = parseKey(it.dataset.k); openReader(p.b, p.c, p.v1, p.v2); }
});

// ================================================================ PLANS
// Self-paced reading plans: "Day 4" is simply the next day you haven't finished, so there's no falling behind.
let PLAN_DATA = null;
function plansData() { return (PLAN_DATA ||= fetch('data/plans.json').then((r) => r.json())); }
async function getPlan(id) {
  const d = await plansData();
  const m = /^book-(\d+)$/.exec(id);
  if (m) {
    const b = INDEX[+m[1] - 1];
    return { id, shelf: 'book', title: b.n, blurb: d.blurbs[b.id] || '', days: b.ch.map((_, i) => [`${b.id}.${i + 1}`]) };
  }
  return d.plans.find((p) => p.id === id);
}
function parseReading(r) { const [b, c, v] = r.split('.'); const [v1, v2] = v ? v.split('-').map(Number) : [null, null]; return { b: +b, c: +c, v1, v2 }; }
function readingLabel(r) {
  const x = parseReading(r);
  return `${INDEX[x.b - 1].r} ${x.c}${x.v1 ? `:${x.v1}–${x.v2}` : ''}`;
}
function dayLabel(day) {
  // "Genesis 1–3" when a day is consecutive chapters of one book, otherwise a list.
  const xs = day.map(parseReading);
  const groups = [];
  for (const x of xs) {
    const g = groups[groups.length - 1];
    if (g && !x.v1 && !g.v && g.b === x.b && g.c2 === x.c - 1) g.c2 = x.c;
    else groups.push({ b: x.b, c1: x.c, c2: x.c, v: x.v1 ? `:${x.v1}–${x.v2}` : '' });
  }
  return groups.map((g) => `${INDEX[g.b - 1].r} ${g.c1}${g.c2 !== g.c1 ? '–' + g.c2 : ''}${g.v}`).join(', ');
}
function readingVerses(r) { const x = parseReading(r); return x.v1 ? x.v2 - x.v1 + 1 : INDEX[x.b - 1].ch[x.c - 1]; }
const minutes = (verses) => Math.max(1, Math.round(verses * 0.13)); // ~26 words a verse at ~200 words a minute
function planMeta(p) {
  const avg = p.days.reduce((a, d) => a + d.reduce((s, r) => s + readingVerses(r), 0), 0) / p.days.length;
  return `${p.days.length} day${p.days.length === 1 ? '' : 's'} · ~${minutes(avg)} min a day`;
}
const planState = (id) => S.plans[id];
function nextDay(p) { const st = planState(p.id); const done = new Set(st ? st.done : []); const i = p.days.findIndex((_, d) => !done.has(d)); return i; }

const PV = { mode: 'home', id: null };
async function renderPlans() {
  const view = $('#view-plans');
  const d = await plansData();
  if (PV.mode === 'plan') return renderPlanDetail(view, await getPlan(PV.id));
  const active = await Promise.all(Object.keys(S.plans).sort((a, b) => (S.plans[b].last || 0) - (S.plans[a].last || 0)).map(getPlan));
  const activeHtml = active.filter(Boolean).map((p) => {
    const st = planState(p.id), n = nextDay(p), pct = Math.round((st.done.length / p.days.length) * 100);
    return `<div class="plancard" data-plan="${p.id}">
      <div class="t">${esc(p.title)}</div>
      <div class="bar2"><i style="width:${pct}%"></i></div>
      ${n < 0 ? `<div class="muted small">Finished. Well done!</div>`
        : `<div class="muted small">Day ${n + 1} of ${p.days.length} · ${esc(dayLabel(p.days[n]))}</div>
           <button class="btn primary" data-pread="${p.id}">${ICON.book} Read day ${n + 1}</button>`}
    </div>`;
  }).join('');
  const shelf = (s) => {
    const ps = d.plans.filter((p) => p.shelf === s.id);
    return `<div class="sec">${esc(s.title)}</div><p class="muted small shelfsub">${esc(s.sub)}</p>
      ${ps.map((p) => `<button class="prow" data-plan="${p.id}"><div class="pt">${esc(p.title)}${S.plans[p.id] ? ' <span class="pill ok">Reading</span>' : ''}</div>
        <div class="pm">${planMeta(p)}</div><div class="pb">${esc(p.blurb)}</div></button>`).join('')}
      ${s.id === 'books' ? '<button class="link" data-act="pick-book">Or read any single book, a chapter a day ›</button>' : ''}`;
  };
  view.innerHTML = `<div class="scroll">
    <div class="head"><h1>Plans</h1></div>
    ${activeHtml ? `<div class="sec">Your plans</div>${activeHtml}`
      : `<div class="intro">A plan gives you a path: a short reading each day, and Lamp keeps your place. Go at your own pace: miss a day and it simply waits for you.</div>`}
    ${d.shelves.map(shelf).join('')}
  </div>`;
}
function renderPlanDetail(view, p) {
  const st = planState(p.id);
  const done = new Set(st ? st.done : []);
  const n = nextDay(p);
  view.innerHTML = `<div class="scroll">
    <div class="head"><button class="iconbtn" data-act="plans-home">${ICON.back}</button><h1 style="font-size:22px">${esc(p.title)}</h1></div>
    <p class="pb" style="margin-top:0">${esc(p.blurb)}</p>
    <p class="muted small">${planMeta(p)}${st ? ` · ${done.size} of ${p.days.length} days done` : ''}</p>
    ${st ? (n >= 0 ? `<button class="btn primary block" data-pread="${p.id}">${ICON.book} Read day ${n + 1}</button>` : '<p class="score good">Plan finished ✓</p>')
      : `<button class="btn primary block" data-pstart="${p.id}">Start this plan</button>`}
    <div class="days">${p.days.map((day, i) => `<div class="dayrow ${done.has(i) ? 'done' : ''} ${i === n && st ? 'next' : ''}">
      <button class="chk" data-ptoggle="${i}" aria-label="Mark day ${i + 1} ${done.has(i) ? 'not done' : 'done'}">${done.has(i) ? '✓' : ''}</button>
      <button class="dl" data-pday="${i}"><b>Day ${i + 1}</b><span>${esc(dayLabel(day))}</span></button></div>`).join('')}</div>
    ${st ? `<button class="link" data-pstop="${p.id}" style="margin-top:18px">Stop this plan</button>` : ''}
  </div>`;
  if (st && n > 3) { const el = $('.dayrow.next', view); if (el) el.scrollIntoView({ block: 'center' }); }
}
function startPlan(id) {
  if (!S.plans[id]) S.plans[id] = { started: Date.now(), done: [], last: Date.now() };
  save();
}
async function readPlanDay(id, day, idx = 0) {
  const p = await getPlan(id);
  if (!S.plans[id]) startPlan(id);
  if (day == null) day = nextDay(p);
  if (day < 0) return;
  S.plans[id].last = Date.now(); save();
  R.plan = { id, day, idx, title: p.title, readings: p.days[day], total: p.days.length };
  const x = parseReading(p.days[day][idx]);
  openReader(x.b, x.c, x.v1, x.v2, true);
}
function planBar() {
  const pl = R.plan;
  if (!pl) return '';
  const here = parseReading(pl.readings[pl.idx]);
  const onIt = here.b === R.b && here.c === R.c;
  const last = pl.idx === pl.readings.length - 1;
  return `<div class="planbar">
    <button class="iconbtn" data-act="plan-exit" aria-label="Leave plan">${ICON.close}</button>
    <div class="lbl"><b>${esc(pl.title)} · Day ${pl.day + 1}</b><span>${onIt ? `${esc(readingLabel(pl.readings[pl.idx]))}${pl.readings.length > 1 ? ` · ${pl.idx + 1} of ${pl.readings.length}` : ''}` : 'Tap to go back to today\'s reading'}</span></div>
    ${onIt ? `<button class="iconbtn" data-act="listen" aria-label="Listen">${ICON.speaker}</button><button class="btn primary" data-act="plan-next">${last ? 'Done ✓' : 'Next ›'}</button>` : `<button class="btn" data-act="plan-back">Back</button>`}
  </div>`;
}
async function planNext() {
  const pl = R.plan;
  if (pl.idx < pl.readings.length - 1) { readPlanDay(pl.id, pl.day, pl.idx + 1); return; }
  const st = S.plans[pl.id];
  if (!st.done.includes(pl.day)) st.done.push(pl.day);
  st.last = Date.now();
  save(); markActive();
  const p = await getPlan(pl.id);
  const n = nextDay(p);
  R.plan = null;
  stopReading();
  renderBible();
  sheet(`<div class="result"><div style="font-size:40px">✨</div><div class="big">Day ${pl.day + 1} done</div>
    <p class="muted">${n < 0 ? `You've finished ${esc(p.title)}!` : `${st.done.length} of ${p.days.length} days of ${esc(p.title)}. Next up: ${esc(dayLabel(p.days[n]))}.`}</p>
    <div style="display:flex;gap:10px;margin-top:14px">${n >= 0 ? `<button class="btn block" data-sact="more">Read day ${n + 1}</button>` : ''}<button class="btn primary block" data-sact="plans">Back to plans</button></div></div>`,
  (a) => {
    closeSheet();
    if (a === 'more') readPlanDay(pl.id, n);
    if (a === 'plans') { PV.mode = 'plan'; PV.id = pl.id; go('plans'); }
  });
}

$('#view-plans').addEventListener('click', async (e) => {
  const t = e.target;
  const act = t.closest('[data-act]');
  if (act && act.dataset.act === 'plans-home') { PV.mode = 'home'; renderPlans(); return; }
  if (act && act.dataset.act === 'pick-book') { R.mode = 'books'; go('bible'); renderBible(); return; }
  const rd = t.closest('[data-pread]');
  if (rd) { readPlanDay(rd.dataset.pread); return; }
  const stt = t.closest('[data-pstart]');
  if (stt) { startPlan(stt.dataset.pstart); toast('Plan started'); renderPlans(); return; }
  const stop = t.closest('[data-pstop]');
  if (stop) {
    sheet(`<h2>Stop this plan?</h2><p class="muted">Your progress in it will be cleared.</p>
      <div style="display:flex;gap:10px"><button class="btn block" data-sact="keep">Keep it</button><button class="btn primary block" data-sact="stop">Stop plan</button></div>`, (a) => {
      closeSheet();
      if (a === 'stop') { delete S.plans[stop.dataset.pstop]; save(); PV.mode = 'home'; renderPlans(); }
    });
    return;
  }
  const tg = t.closest('[data-ptoggle]');
  if (tg) {
    if (!S.plans[PV.id]) startPlan(PV.id);
    const st = S.plans[PV.id], d = +tg.dataset.ptoggle;
    st.done = st.done.includes(d) ? st.done.filter((x) => x !== d) : [...st.done, d];
    save(); renderPlans(); return;
  }
  const dy = t.closest('[data-pday]');
  if (dy) { readPlanDay(PV.id, +dy.dataset.pday); return; }
  const pc = t.closest('[data-plan]');
  if (pc) { PV.mode = 'plan'; PV.id = pc.dataset.plan; renderPlans(); $('#view-plans .scroll').scrollTop = 0; }
});

// ================================================================ navigation & start
let tab = 'feed';
function go(t) {
  if (t !== 'feed') stopFeedAudio();
  if (t !== 'bible') stopReading();
  tab = t;
  $$('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === t));
  $$('.view').forEach((v) => v.classList.toggle('active', v.id === 'view-' + t));
  closeSheet();
  if (t === 'feed') fitVerses();
  if (t === 'memorize') { P = null; renderMemorize(); }
  if (t === 'saved') renderSaved();
  if (t === 'plans') renderPlans();
  if (t === 'bible' && !$('#view-bible').innerHTML) renderBible();
}
$('#tabs').addEventListener('click', (e) => {
  const b = e.target.closest('[data-tab]');
  if (!b) return;
  if (b.dataset.tab === 'bible' && tab === 'bible' && R.mode !== 'read') { R.mode = 'read'; renderBible(); }
  if (b.dataset.tab === 'plans' && tab === 'plans') PV.mode = 'home';
  go(b.dataset.tab);
});

async function start() {
  applySize();
  [INDEX, FEED] = await Promise.all([fetch('data/index.json').then((r) => r.json()), fetch('data/feed.json').then((r) => r.json())]);
  timings(S.settings.voice);
  loadNarration();
  renderFeedShell();
  updateBadge();
  if ('serviceWorker' in navigator && !/[?&]nosw/.test(location.search)) {
    navigator.serviceWorker.register('sw.js').then(() => {
      // Once the app is cached, fetch the whole Bible in the background so the reader and search work offline.
      setTimeout(() => INDEX.forEach((b) => book(b.id)), 4000);
    }).catch(() => {});
  }
}
start();
window.Lamp = { S, parseRef, refOf, streak, go, startPractice, matchSpoken, repeatSteps }; // for testing in the browser console
