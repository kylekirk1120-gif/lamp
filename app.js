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
  settings: { voice: 'af_heart', speed: 1, autoplay: true, size: 27, topic: 'For You' },
};
const S = loadState();
function loadState() {
  try {
    const s = JSON.parse(localStorage.getItem('lamp') || 'null');
    if (s && s.v === 1) return { ...DEFAULT_STATE, ...s, settings: { ...DEFAULT_STATE.settings, ...s.settings } };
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

// Device text-to-speech (Bible reader, memorize). Highlights words when the browser reports word boundaries.
const tts = {
  voice: null,
  pick() {
    const vs = speechSynthesis.getVoices().filter((v) => /^en[-_]/i.test(v.lang));
    const score = (v) => (/premium|enhanced|natural|neural/i.test(v.name) ? 4 : 0) + (/en[-_]US/i.test(v.lang) ? 2 : 0) + (/samantha|ava|aria|jenny|guy|alex/i.test(v.name) ? 1 : 0);
    this.voice = vs.sort((a, b) => score(b) - score(a))[0] || null;
  },
  speak(text, { onword, onend } = {}) {
    speechSynthesis.cancel();
    if (!this.voice) this.pick();
    const u = new SpeechSynthesisUtterance(speakable(text));
    if (this.voice) u.voice = this.voice;
    u.rate = 0.95 * S.settings.speed;
    u.onboundary = (e) => { if (e.name === 'word' || e.name === undefined) onword && onword(e.charIndex); };
    u.onend = () => onend && onend(true);
    u.onerror = () => onend && onend(false);
    speechSynthesis.speak(u);
  },
  stop() { speechSynthesis.cancel(); },
};
if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = () => tts.pick();

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2200);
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
      </div>
      <div class="bar"></div>
    </section>`;
  }).join('');
  list.scrollTop = 0;
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting && e.intersectionRatio > 0.6) activateCard(e.target);
  }, { root: list, threshold: [0.6] });
  $$('.card', list).forEach((c) => io.observe(c));
}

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

async function openReader(b, c, v1, v2) {
  R.b = b; R.c = c; R.sel = new Set(); R.mode = 'read';
  S.last = { b, c }; save();
  go('bible');
  await renderBible();
  if (v1) {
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
  const savedSet = new Set(Object.keys(S.saved).map(parseKey).filter((k) => k.b === R.b && k.c === R.c).flatMap((k) => Array.from({ length: k.v2 - k.v1 + 1 }, (_, i) => k.v1 + i)));
  view.innerHTML = `<div class="scroll" id="reader-scroll">
    <div class="head">
      <button class="pickbtn" data-act="books">${esc(meta.n)} ${R.c}${ICON.down}</button><div style="flex:1"></div>
      <button class="iconbtn" data-act="listen" aria-label="Listen to chapter">${ICON.speaker}</button>
      <button class="iconbtn" data-act="search" aria-label="Search">${ICON.search}</button>
    </div>
    <div class="reader">
      ${title ? `<p class="ptitle">${esc(title)}</p>` : ''}
      ${verses.map((t, i) => (t ? `<span class="v ${savedSet.has(i + 1) ? 'saved' : ''}" data-v="${i + 1}"><sup>${i + 1}</sup>${esc(t)}</span> ` : '')).join('')}
      <div class="chnav">
        <button class="btn" data-act="prev" ${R.b === 1 && R.c === 1 ? 'disabled' : ''}>${ICON.back} Previous</button>
        <button class="btn" data-act="next" ${R.b === 66 && R.c === meta.ch.length ? 'disabled' : ''}>Next ›</button>
      </div>
      <p class="muted small" style="margin-top:26px">Berean Standard Bible · public domain</p>
    </div>
  </div>`;
  markActive();
}

function renderBooks(view) {
  const ot = INDEX.slice(0, 39), nt = INDEX.slice(39);
  const list = (arr) => `<div class="books">${arr.map((b) => `<button data-book="${b.id}" class="${b.id === R.b ? 'cur' : ''}">${esc(b.n)}</button>`).join('')}</div>`;
  view.innerHTML = `<div class="scroll">
    <div class="head"><button class="iconbtn" data-act="back">${ICON.back}</button><h1>Books</h1><button class="iconbtn" data-act="search">${ICON.search}</button></div>
    <div class="sec">Old Testament</div>${list(ot)}<div class="sec">New Testament</div>${list(nt)}</div>`;
}
function renderChapters(view) {
  const meta = INDEX[R.pickBook - 1];
  view.innerHTML = `<div class="scroll">
    <div class="head"><button class="iconbtn" data-act="books">${ICON.back}</button><h1>${esc(meta.n)}</h1></div>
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

// Reading a chapter aloud with the device voice, verse by verse.
function startReading(fromV = 1) {
  const els = $$('#view-bible .v').filter((el) => +el.dataset.v >= fromV);
  if (!els.length) return;
  R.reading = { i: 0, els };
  renderPlayer();
  readNext();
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
    onend: (ok) => { if (R.reading === r && ok) { r.i++; readNext(); } },
  });
  const lbl = $('.player .lbl');
  if (lbl) lbl.textContent = `Reading verse ${el.dataset.v}`;
}
function stopReading() {
  if (R.reading) tts.stop();
  R.reading = null;
  $$('#view-bible .v.reading').forEach((x) => x.classList.remove('reading'));
  const p = $('#view-bible .player'); if (p) p.remove();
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
    if (a === 'listen') { if (R.reading) stopReading(); else startReading(1); return; }
    if (a === 'stop-reading') { stopReading(); return; }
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
  sheet(`<h2>${esc(ref)}</h2>
    <div class="acts">
      <button data-sact="save" class="${S.saved[k] ? 'on' : ''}">${ICON.heart}${S.saved[k] ? 'Saved' : 'Save'}</button>
      <button data-sact="mem" class="${S.mem[k] ? 'on' : ''}">${ICON.brain}${S.mem[k] ? 'Memorizing' : 'Memorize'}</button>
      <button data-sact="listen">${ICON.speaker}Listen</button>
      <button data-sact="copy">${ICON.copy}Copy</button>
    </div>`, async (a) => {
    if (a === 'save') { toggleSaved(k); await renderBible(); }
    if (a === 'mem') toggleMem(k);
    if (a === 'listen') { const from = nums[0]; closeSheet(); R.sel.clear(); $$('#view-bible .v.sel').forEach((x) => x.classList.remove('sel')); startReading(from); return; }
    if (a === 'copy') { const txt = `${await textOf(parseKey(k))}\n— ${ref} (BSB)`; try { await navigator.clipboard.writeText(txt); toast('Copied'); } catch { toast('Copy not available'); } }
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
    <div class="setting"><span>Narrator voice</span>${seg('voice', [['af_heart', 'Heart'], ['am_michael', 'Michael']], st.voice)}</div>
    <div class="setting"><span>Speed</span>${seg('speed', [[0.85, 'Slow'], [1, 'Normal'], [1.15, 'Fast']], st.speed)}</div>
    <div class="setting"><span>Text size</span>${seg('size', [[23, 'A'], [27, 'A+'], [31, 'A++']], st.size)}</div>
    <div class="setting"><span>Play each verse as you swipe</span><button class="switch ${st.autoplay ? 'on' : ''}" data-sact="autoplay"></button></div>
    <p class="muted small" style="margin-top:14px">Feed verses are narrated by a voice made on your PC (Kokoro). The Bible reader and Memorize use your phone's own voice. Everything you save stays on this device.</p>`,
  (a, el) => {
    const [k, v] = a.split(':');
    if (k === 'autoplay') { st.autoplay = !st.autoplay; el.classList.toggle('on', st.autoplay); }
    else {
      st[k] = k === 'voice' ? v : +v;
      $$(`[data-sact^="${k}:"]`).forEach((b) => b.classList.toggle('on', b === el));
      if (k === 'size') applySize();
      if (k === 'speed') audio.playbackRate = st.speed;
    }
    save();
  });
}
function applySize() { document.documentElement.style.setProperty('--verse-size', S.settings.size + 'px'); }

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
    ${keys.length && SR ? `<button class="btn block" data-act="recite" style="margin-top:10px">${ICON.mic} Recite out loud</button>` : ''}
    <div style="margin-top:12px">${keys.map((k, i) => `<div class="item" data-k="${k}"><div class="r">${esc(refOf(parseKey(k)))} ${dueLabel(S.mem[k])}</div><div class="t">${esc(texts[i])}</div></div>`).join('') ||
      `<div class="empty">Tap <b>Memorize</b> on any verse in the feed or the Bible to add it here.<br><br>Lamp then has you practise it with fill-in-the-blank, word order and reciting it out loud, and brings it back just before you'd forget it.</div>`}</div>
  </div>`;
}
$('#view-memorize').addEventListener('click', (e) => {
  const act = e.target.closest('[data-act]');
  if (act && act.dataset.act === 'practice') { startPractice(); return; }
  if (act && act.dataset.act === 'recite') { startPractice(null, 'recite'); return; }
  if (P) return onPracticeClick(e);
  const it = e.target.closest('[data-k]');
  if (it) {
    const k = it.dataset.k;
    sheet(`<h2>${esc(refOf(parseKey(k)))}</h2><div class="acts">
      <button data-sact="practice">${ICON.brain}Practice</button><button data-sact="read">${ICON.book}Chapter</button>
      ${SR ? `<button data-sact="recite">${ICON.mic}Recite</button>` : ''}
      <button data-sact="listen">${ICON.speaker}Listen</button><button data-sact="remove">${ICON.close}Remove</button></div>`, async (a) => {
      closeSheet();
      if (a === 'practice') startPractice([k]);
      if (a === 'recite') startPractice([k], 'recite');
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
  const mode = P.force || (m.box <= 1 ? 'fill' : m.box <= 3 ? 'order' : SR ? 'recite' : 'recall');
  P.card = { k, text, words, mode, mistakes: 0, step: 0, revealed: false, rec: { state: 'idle', hit: new Set(), heard: '' } };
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
    if (x === 'quit' || x === 'done') { stopListening(); tts.stop(); P = null; updateBadge(); renderMemorize(); return; }
    if (x === 'hear') { tts.speak(c.text); return; }
    if (x === 'reveal') { c.revealed = true; renderPractice(); return; }
    if (x === 'rec-start') { startListening(); return; }
    if (x === 'rec-stop') { stopListening(); return; }
    if (x === 'rec-retry') { c.rec = { state: 'idle', hit: new Set(), heard: '' }; renderPractice(); return; }
    if (x === 'rec-show') { stopListening(); c.mode = 'recall'; c.revealed = true; renderPractice(); return; }
    if (x === 'hit' || x === 'miss') { stopListening(); grade(c.k, x === 'hit'); P.results.push(x === 'hit'); P.i++; if (P.i >= P.keys.length) { P.finished = true; markActive(); } else await loadCard(); renderPractice(); return; }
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

// ================================================================ navigation & start
let tab = 'feed';
function go(t) {
  if (t !== 'feed') stopFeedAudio();
  if (t !== 'bible') stopReading();
  tab = t;
  $$('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === t));
  $$('.view').forEach((v) => v.classList.toggle('active', v.id === 'view-' + t));
  closeSheet();
  if (t === 'memorize') { P = null; renderMemorize(); }
  if (t === 'saved') renderSaved();
  if (t === 'bible' && !$('#view-bible').innerHTML) renderBible();
}
$('#tabs').addEventListener('click', (e) => {
  const b = e.target.closest('[data-tab]');
  if (!b) return;
  if (b.dataset.tab === 'bible' && tab === 'bible' && R.mode !== 'read') { R.mode = 'read'; renderBible(); }
  go(b.dataset.tab);
});

async function start() {
  applySize();
  [INDEX, FEED] = await Promise.all([fetch('data/index.json').then((r) => r.json()), fetch('data/feed.json').then((r) => r.json())]);
  timings(S.settings.voice);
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
window.Lamp = { S, parseRef, refOf, streak, go, startPractice, matchSpoken }; // for testing in the browser console
