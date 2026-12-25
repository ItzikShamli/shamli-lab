// Run with: node tests/fun-with-english.test.js   (plain Node, no npm needed)
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const L = require('../learning-lab/fun-with-english/logic.js');
const DIR = path.join(__dirname, '../learning-lab/fun-with-english');

let passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('ok   ' + name); }
  catch (e) { console.error('FAIL ' + name + '\n     ' + e.message); process.exitCode = 1; }
}
function rngFrom(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
const KINDS = ['thing', 'color', 'number', 'feeling', 'action', 'place', 'size', 'temp'];

test('every word is complete and unique', () => {
  const ids = new Set();
  L.WORDS.forEach((w) => {
    assert.ok(!ids.has(w.id), 'duplicate ' + w.id); ids.add(w.id);
    assert.ok(KINDS.includes(w.k), w.id + ' kind');
    assert.ok(L.ROOMS.some((r) => r.id === w.room), w.id + ' room');
    assert.ok(w.lv === 1 || w.lv === 2, w.id + ' level');
    assert.ok(w.he && /[\u0590-\u05FF]/.test(w.he), w.id + ' needs Hebrew');
    if (['thing', 'feeling', 'temp'].includes(w.k)) assert.ok(w.e, w.id + ' needs an emoji');
    if (w.k === 'thing') assert.ok(w.the && w.a, w.id + ' needs the/a');
    if (w.k === 'color') assert.ok(/^#[0-9a-f]{6}$/i.test(w.hex), w.id + ' color');
    if (w.k === 'number') assert.ok(w.n >= 1 && w.n <= 10);
    if (w.k === 'action') assert.ok(w.ing, w.id + ' ing');
    if (w.tint) assert.ok(L.TINTS.includes(w.tint));
  });
  assert.ok(L.WORDS.length >= 100, 'about 100 words, got ' + L.WORDS.length);
  assert.ok(L.levelWords('little').length >= 50);
});

test('every room has words and every kind has at least 2 words per level that uses it', () => {
  L.ROOMS.forEach((r) => assert.ok(L.WORDS.filter((w) => w.room === r.id).length >= 8, r.id));
  ['little', 'big'].forEach((lv) => {
    const pool = L.levelWords(lv);
    KINDS.forEach((k) => {
      const n = pool.filter((w) => w.k === k).length;
      assert.ok(n === 0 || n >= 2, lv + ' ' + k + ' has ' + n);
    });
  });
});

test('voice lines read well for every word', () => {
  L.WORDS.forEach((w) => {
    for (let i = 0; i < 6; i++) {
      const a = L.askLine(w, rngFrom(i));
      assert.ok(a && !/undefined|null/.test(a), w.id + ': ' + a);
      if (w.plu) assert.ok(!/Where is /.test(a), w.id + ' is plural: ' + a);
    }
    const m = L.meetLine(w);
    assert.ok(m && !/undefined|null|  /.test(m), w.id + ': ' + m);
    assert.ok(m.toLowerCase().includes(w.w.toLowerCase()), w.id + ' meet line names the word: ' + m);
    assert.ok(!/undefined/.test(L.rightLine(w, rngFrom(1))));
    assert.ok(!/undefined/.test(L.answerLine(w)) && !/undefined/.test(L.sayLine(w)));
  });
  assert.strictEqual(L.meetLine(L.BY_ID.dog), 'This is a dog. Dog!');
  assert.strictEqual(L.meetLine(L.BY_ID.apple), 'This is an apple. Apple!');
  assert.strictEqual(L.meetLine(L.BY_ID.three), 'One, two, three! Three!');
  assert.ok(L.wrongLine(L.BY_ID.cat, L.BY_ID.dog, rngFrom(2)).startsWith('That is a cat. '));
});

test('grading: right moves up and spaces out, wrong comes back tomorrow', () => {
  const t = 1000;
  let s = L.meet(null, t);
  assert.deepStrictEqual([s.box, s.due], [0, t]);
  s = L.grade(s, true, t); assert.deepStrictEqual([s.box, s.due], [1, t + 1]);
  // asked again the same day (not due): no change
  const same = L.grade(s, true, t); assert.deepStrictEqual([same.box, same.due], [1, t + 1]);
  s = L.grade(s, true, t + 1); assert.deepStrictEqual([s.box, s.due], [2, t + 3]);
  assert.strictEqual(L.status(s), 'learned');
  s = L.grade(s, true, t + 3); s = L.grade(s, true, t + 7);
  assert.strictEqual(s.box, 4); assert.strictEqual(L.status(s), 'star');
  s = L.grade(s, false, t + 15); assert.deepStrictEqual([s.box, s.due], [2, t + 16]);
  for (let i = 0; i < 20; i++) s = L.grade(s, true, s.due);
  assert.strictEqual(s.box, L.MAX_BOX);
  const q1 = L.grade(undefined, true, t, 'quick'); assert.strictEqual(q1.box, L.LEARNED_BOX);
  const q2 = L.grade(undefined, false, t, 'quick'); assert.strictEqual(q2.box, 0);
});

function simulate(level, days, accuracy, seed, mic) {
  const rng = rngFrom(seed);
  const state = L.newState();
  const ls = state.levels[level];
  const lens = [];
  for (let day = 0; day < days; day++) {
    const today = 5000 + day;
    const rounds = L.buildSession(state, level, today, rng, { mic });
    lens.push(rounds.length);
    const metThisSession = new Set();
    rounds.forEach((r, i) => {
      assert.ok(['meet', 'find', 'quick', 'say', 'combo'].includes(r.t));
      if (r.t === 'meet') { ls.words[r.w] = L.meet(ls.words[r.w], today); metThisSession.add(r.w); }
      if (r.t === 'find' || r.t === 'quick') {
        assert.ok(r.opts.includes(r.w), 'answer is an option');
        assert.strictEqual(new Set(r.opts).size, r.opts.length, 'no duplicate options');
        r.opts.forEach((o) => assert.strictEqual(L.BY_ID[o].k, L.BY_ID[r.w].k, 'options of one kind'));
        assert.ok(r.opts.every((o) => L.BY_ID[o].lv <= L.LEVELS[level].maxLv), 'options from this level');
        if (r.t === 'find' && !ls.words[r.w]) assert.fail('find before meet: ' + r.w);
        ls.words[r.w] = L.grade(ls.words[r.w], rng() < accuracy, today, r.t);
      }
      if (r.t === 'combo') {
        assert.ok(r.say && !/undefined/.test(r.say), r.say);
        assert.strictEqual(r.items.filter((x) => x.ok).length, 1, 'one right answer');
        const keys = r.items.map((x) => JSON.stringify([x.n, x.c, x.s, x.e]));
        assert.strictEqual(new Set(keys).size, keys.length, 'combo pictures differ: ' + r.say);
      }
      if (r.t === 'say') assert.ok(ls.words[r.w].box >= L.LEARNED_BOX);
    });
    // a new word is never asked right after it was shown
    rounds.forEach((r, i) => { if (r.t === 'meet' && rounds[i + 1]) assert.ok(!(rounds[i + 1].t === 'find' && rounds[i + 1].w === r.w)); });
  }
  return { state, lens };
}

test('little level: short sessions, words pile up in the house over 30 days', () => {
  const { state, lens } = simulate('little', 30, 0.85, 7);
  lens.forEach((n) => assert.ok(n >= 4 && n <= 12, 'session length ' + n));
  const ws = state.levels.little.words;
  const learned = Object.values(ws).filter((s) => s.box >= 2).length;
  assert.ok(learned >= 25, 'learned ' + learned);
  assert.ok(Object.keys(ws).every((id) => L.BY_ID[id].lv === 1), 'little only meets little words');
});

test('big level: quick checks skip known words, phrases and say-it rounds show up', () => {
  const { state, lens } = simulate('big', 30, 0.9, 11, true);
  lens.forEach((n) => assert.ok(n >= 4 && n <= 20, 'session length ' + n));
  const ws = state.levels.big.words;
  assert.ok(Object.keys(ws).length >= 80, 'big level reached ' + Object.keys(ws).length + ' words');
  // run one more day and look at the round kinds
  const rounds = L.buildSession(state, 'big', 5030, rngFrom(3), { mic: true });
  assert.ok(rounds.some((r) => r.t === 'combo'), 'has phrases');
  assert.ok(rounds.some((r) => r.t === 'say'), 'has say-it');
});

test('a bad child (all wrong) still gets short sessions, never a pile-up', () => {
  const { lens } = simulate('little', 20, 0.1, 5);
  lens.forEach((n) => assert.ok(n <= 12, 'session length ' + n));
});

test('session length setting', () => {
  const s = L.newState(); s.len = 'short';
  const a = L.buildSession(s, 'big', 1, rngFrom(1)).length;
  s.len = 'long'; s.levels.big = L.loadState(null).levels.big;
  const b = L.buildSession(s, 'big', 1, rngFrom(1)).length;
  assert.ok(a < b, a + ' < ' + b);
});

test('saved data loads safely', () => {
  assert.deepStrictEqual(L.loadState('not json').levels.little.words, {});
  const s = L.newState(); s.levels.big.words.dog = { box: 3, due: 7, met: 1, r: 4, x: 1 }; s.levels.big.words.zzz = { box: 1 };
  s.mic = false; s.len = 'short';
  const back = L.loadState(JSON.stringify(s));
  assert.strictEqual(back.levels.big.words.dog.box, 3);
  assert.ok(!back.levels.big.words.zzz, 'unknown words dropped');
  assert.strictEqual(back.mic, false); assert.strictEqual(back.len, 'short');
  assert.strictEqual(L.houseStatus(back, 'dog'), 'learned');
});

test('voice picker prefers a good English voice', () => {
  const v = [
    { name: 'Carmit', lang: 'he-IL', voiceURI: 'he' },
    { name: 'Zarvox', lang: 'en-US', voiceURI: 'z' },
    { name: 'Daniel', lang: 'en-GB', voiceURI: 'd' },
    { name: 'Samantha (Enhanced)', lang: 'en-US', voiceURI: 's' }
  ];
  assert.strictEqual(L.pickVoice(v).voiceURI, 's');
  assert.strictEqual(L.pickVoice(v, 'd').voiceURI, 'd');
  assert.ok(!L.englishVoices(v).some((x) => x.lang === 'he-IL'));
});

test('offline: versions match and every file is cached', () => {
  const sw = fs.readFileSync(path.join(DIR, 'sw.js'), 'utf8');
  const app = fs.readFileSync(path.join(DIR, 'app.js'), 'utf8');
  const v1 = /CACHE_VERSION = '([^']+)'/.exec(sw)[1];
  const v2 = /APP_VERSION = '([^']+)'/.exec(app)[1];
  assert.strictEqual(v1, v2);
  ['index.html', 'style.css', 'logic.js', 'app.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'].forEach((f) => {
    assert.ok(sw.includes("'./" + f + "'"), f + ' cached');
    assert.ok(fs.existsSync(path.join(DIR, f)), f + ' exists');
  });
});

console.log('\n' + passed + ' passed' + (process.exitCode ? ', some FAILED' : ''));
