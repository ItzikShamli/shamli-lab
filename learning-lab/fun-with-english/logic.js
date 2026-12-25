/* Fun With English — words, levels and the memory (spaced repetition) logic.
 * No screens here, so it can be tested in Node: node tests/fun-with-english.test.js
 *
 * How words stick:
 *  - Every word has a "box" 0..5. Met today = 0. Each right answer on a day the word
 *    is due moves it up one box and pushes the next review further away
 *    (INTERVALS days). A wrong answer moves it down two boxes and brings it back tomorrow.
 *  - Box 2+ = learned: it shows in full color in the house. Box 4+ = gets a star.
 *  - A session = the words that are due today + a few new words, about 5 minutes.
 */
(function (root) {
  'use strict';

  var STORAGE_KEY = 'fun-with-english:v1';
  var DATA_VERSION = 1;
  var INTERVALS = [0, 1, 2, 4, 8, 16]; // days until the next review, by box
  var LEARNED_BOX = 2;
  var STAR_BOX = 4;
  var MAX_BOX = 5;

  var LEVELS = {
    little: { id: 'little', pic: '🐣', maxLv: 1, choices: 2, newPer: 2, quickPer: 0, rounds: 9, combos: 0 },
    big:    { id: 'big',    pic: '🦁', maxLv: 2, choices: 3, newPer: 3, quickPer: 4, rounds: 13, combos: 2 }
  };

  var ROOMS = [
    { id: 'bedroom',  pic: '🛏️', name: 'bedroom',     he: 'חדר שינה' },
    { id: 'bathroom', pic: '🛁', name: 'bathroom',    he: 'אמבטיה' },
    { id: 'playroom', pic: '🧸', name: 'playroom',    he: 'חדר משחקים' },
    { id: 'kitchen',  pic: '🍳', name: 'kitchen',     he: 'מטבח' },
    { id: 'living',   pic: '🛋️', name: 'living room', he: 'סלון' },
    { id: 'yard',     pic: '🌳', name: 'yard',        he: 'חצר' }
  ];

  // Kinds: thing, color, number, feeling, action, place, size, temp.
  // the = how it is said in a question ("the dog", "Mom"); a = "a dog"; pl = plural; plu = the word itself is plural.
  var W = [];
  function add(room, lv, k, id, w, he, e, extra) {
    var o = { id: id, w: w, he: he, k: k, room: room, lv: lv, e: e || '' };
    for (var key in (extra || {})) o[key] = extra[key];
    if (k === 'thing') {
      if (!o.the) o.the = 'the ' + w;
      if (!o.a) o.a = o.plu || o.mass ? w : (/^[aeiou]/.test(w) ? 'an ' : 'a ') + w;
    }
    W.push(o);
  }
  function T(room, lv, id, he, e, extra) { add(room, lv, 'thing', id, (extra && extra.w) || id.replace(/-/g, ' '), he, e, extra); }

  // ---- Unit order = teaching order. Easy, concrete, loved words first. ----
  T('yard', 1, 'dog', 'כלב', '🐶', { pl: 'dogs' });
  T('yard', 1, 'cat', 'חתול', '🐱', { pl: 'cats' });
  T('kitchen', 1, 'apple', 'תפוח', '🍎', { pl: 'apples' });
  T('kitchen', 1, 'banana', 'בננה', '🍌', { pl: 'bananas' });
  T('playroom', 1, 'ball', 'כדור', '⚽', { pl: 'balls', tint: 'ball' });
  T('playroom', 1, 'car', 'מכונית', '🚗', { pl: 'cars' });
  add('playroom', 1, 'color', 'red', 'red', 'אדום', '', { hex: '#ef3b36' });
  add('playroom', 1, 'color', 'blue', 'blue', 'כחול', '', { hex: '#2f7ff0' });
  add('playroom', 1, 'number', 'one', 'one', 'אחת', '', { n: 1 });
  add('playroom', 1, 'number', 'two', 'two', 'שתיים', '', { n: 2 });
  T('living', 1, 'mom', 'אמא', '👩', { w: 'Mom', the: 'Mom', a: 'Mom' });
  T('living', 1, 'dad', 'אבא', '👨', { w: 'Dad', the: 'Dad', a: 'Dad' });
  T('living', 1, 'baby', 'תינוק', '👶', { pl: 'babies' });
  T('bathroom', 1, 'nose', 'אף', '👃', { body: true });
  T('bathroom', 1, 'eyes', 'עיניים', '👀', { plu: true, body: true });
  add('living', 1, 'feeling', 'happy', 'happy', 'שמח', '😀');
  add('living', 1, 'feeling', 'sad', 'sad', 'עצוב', '😢');
  T('yard', 1, 'bird', 'ציפור', '🐦', { pl: 'birds' });
  T('yard', 1, 'fish', 'דג', '🐟', { pl: 'fish' });
  T('kitchen', 1, 'milk', 'חלב', '🥛', { mass: true });
  T('kitchen', 1, 'cookie', 'עוגייה', '🍪', { pl: 'cookies' });
  add('playroom', 1, 'size', 'big', 'big', 'גדול', '');
  add('playroom', 1, 'size', 'small', 'small', 'קטן', '');
  add('playroom', 1, 'color', 'yellow', 'yellow', 'צהוב', '', { hex: '#ffd21f' });
  add('playroom', 1, 'color', 'green', 'green', 'ירוק', '', { hex: '#34b84a' });
  add('playroom', 1, 'number', 'three', 'three', 'שלוש', '', { n: 3 });
  T('bedroom', 1, 'bed', 'מיטה', '🛏️');
  T('bedroom', 1, 'teddy-bear', 'דובי', '🧸', { pl: 'teddy bears' });
  T('bedroom', 1, 'book', 'ספר', '📖', { pl: 'books' });
  T('playroom', 1, 'balloon', 'בלון', '🎈', { pl: 'balloons', tint: 'balloon' });
  T('playroom', 1, 'train', 'רכבת', '🚂', { pl: 'trains' });
  T('bathroom', 1, 'mouth', 'פה', '👄', { body: true });
  T('bathroom', 1, 'hand', 'יד', '✋', { pl: 'hands', body: true });
  T('bathroom', 1, 'ear', 'אוזן', '👂', { pl: 'ears', body: true });
  T('bathroom', 1, 'bath', 'אמבטיה', '🛁');
  T('bathroom', 1, 'duck', 'ברווז', '🦆', { pl: 'ducks' });
  T('living', 1, 'boy', 'ילד', '👦', { pl: 'boys' });
  T('living', 1, 'girl', 'ילדה', '👧', { pl: 'girls' });
  T('kitchen', 1, 'egg', 'ביצה', '🥚', { pl: 'eggs' });
  T('kitchen', 1, 'bread', 'לחם', '🍞', { mass: true });
  T('kitchen', 1, 'carrot', 'גזר', '🥕', { pl: 'carrots' });
  T('kitchen', 1, 'cake', 'עוגה', '🎂', { pl: 'cakes' });
  T('kitchen', 1, 'water', 'מים', '💧', { mass: true });
  add('playroom', 1, 'number', 'four', 'four', 'ארבע', '', { n: 4 });
  add('playroom', 1, 'number', 'five', 'five', 'חמש', '', { n: 5 });
  T('yard', 1, 'rabbit', 'ארנב', '🐰', { pl: 'rabbits' });
  T('yard', 1, 'tree', 'עץ', '🌳', { pl: 'trees' });
  T('yard', 1, 'flower', 'פרח', '🌸', { pl: 'flowers' });
  T('yard', 1, 'sun', 'שמש', '☀️');
  T('bedroom', 1, 'moon', 'ירח', '🌙');
  T('bedroom', 1, 'star', 'כוכב', '⭐', { pl: 'stars', tint: 'star' });
  T('bedroom', 1, 'hat', 'כובע', '🧢', { pl: 'hats' });
  T('bedroom', 1, 'shoes', 'נעליים', '👟', { plu: true });
  T('bedroom', 1, 'shirt', 'חולצה', '👕', { pl: 'shirts' });
  add('living', 1, 'feeling', 'angry', 'angry', 'כועס', '😠');

  // ---- Big level only ----
  add('yard', 2, 'action', 'jump', 'jump', 'לקפוץ', '', { ing: 'jumping' });
  add('yard', 2, 'action', 'run', 'run', 'לרוץ', '', { ing: 'running' });
  add('yard', 2, 'action', 'sleep', 'sleep', 'לישון', '', { ing: 'sleeping' });
  add('playroom', 2, 'place', 'in', 'in', 'בתוך', '');
  add('playroom', 2, 'place', 'on', 'on', 'על', '');
  add('playroom', 2, 'place', 'under', 'under', 'מתחת', '');
  T('playroom', 2, 'box', 'קופסה', '📦', { pl: 'boxes' });
  add('kitchen', 2, 'temp', 'hot', 'hot', 'חם', '🔥');
  add('kitchen', 2, 'temp', 'cold', 'cold', 'קר', '🧊');
  add('playroom', 2, 'color', 'orange', 'orange', 'כתום', '', { hex: '#ff8a1f' });
  add('playroom', 2, 'color', 'purple', 'purple', 'סגול', '', { hex: '#8e4fd8' });
  add('playroom', 2, 'color', 'pink', 'pink', 'ורוד', '', { hex: '#ff7eb6' });
  add('yard', 2, 'action', 'dance', 'dance', 'לרקוד', '', { ing: 'dancing' });
  add('yard', 2, 'action', 'spin', 'spin', 'להסתובב', '', { ing: 'spinning' });
  add('yard', 2, 'action', 'eat', 'eat', 'לאכול', '', { ing: 'eating' });
  T('yard', 2, 'frog', 'צפרדע', '🐸', { pl: 'frogs' });
  T('yard', 2, 'cow', 'פרה', '🐮', { pl: 'cows' });
  T('yard', 2, 'horse', 'סוס', '🐴', { pl: 'horses' });
  T('yard', 2, 'butterfly', 'פרפר', '🦋', { pl: 'butterflies' });
  T('living', 2, 'grandma', 'סבתא', '👵', { w: 'Grandma', the: 'Grandma', a: 'Grandma' });
  T('living', 2, 'grandpa', 'סבא', '👴', { w: 'Grandpa', the: 'Grandpa', a: 'Grandpa' });
  T('living', 2, 'heart', 'לב', '❤️', { pl: 'hearts', tint: 'heart' });
  add('living', 2, 'feeling', 'scared', 'scared', 'מפוחד', '😱');
  add('living', 2, 'feeling', 'tired', 'tired', 'עייף', '🥱');
  add('playroom', 2, 'number', 'six', 'six', 'שש', '', { n: 6 });
  add('playroom', 2, 'number', 'seven', 'seven', 'שבע', '', { n: 7 });
  add('playroom', 2, 'number', 'eight', 'eight', 'שמונה', '', { n: 8 });
  T('bathroom', 2, 'teeth', 'שיניים', '🦷', { plu: true, body: true });
  T('bathroom', 2, 'feet', 'רגליים', '🦶', { plu: true, body: true });
  T('bathroom', 2, 'soap', 'סבון', '🧼', { mass: true });
  T('bathroom', 2, 'toothbrush', 'מברשת שיניים', '🪥', { pl: 'toothbrushes' });
  T('bedroom', 2, 'socks', 'גרביים', '🧦', { plu: true });
  T('bedroom', 2, 'pants', 'מכנסיים', '👖', { plu: true });
  T('bedroom', 2, 'coat', 'מעיל', '🧥', { pl: 'coats' });
  T('bedroom', 2, 'dress', 'שמלה', '👗', { pl: 'dresses' });
  T('bedroom', 2, 'clock', 'שעון', '⏰', { pl: 'clocks' });
  T('kitchen', 2, 'spoon', 'כפית', '🥄', { pl: 'spoons' });
  T('kitchen', 2, 'cheese', 'גבינה', '🧀', { mass: true });
  T('kitchen', 2, 'pizza', 'פיצה', '🍕', { mass: true });
  T('playroom', 2, 'kite', 'עפיפון', '🪁', { pl: 'kites' });
  T('playroom', 2, 'drum', 'תוף', '🥁', { pl: 'drums' });
  add('playroom', 2, 'color', 'black', 'black', 'שחור', '', { hex: '#222222' });
  add('playroom', 2, 'color', 'white', 'white', 'לבן', '', { hex: '#ffffff' });
  add('playroom', 2, 'number', 'nine', 'nine', 'תשע', '', { n: 9 });
  add('playroom', 2, 'number', 'ten', 'ten', 'עשר', '', { n: 10 });
  T('yard', 2, 'rain', 'גשם', '🌧️', { mass: true });
  T('living', 2, 'sofa', 'ספה', '🛋️', { pl: 'sofas' });
  add('yard', 2, 'action', 'swim', 'swim', 'לשחות', '', { ing: 'swimming' });
  add('yard', 2, 'action', 'fly', 'fly', 'לעוף', '', { ing: 'flying' });

  var WORDS = W;
  var BY_ID = {};
  WORDS.forEach(function (w, i) { w.order = i; BY_ID[w.id] = w; });

  // The animal who acts out the action words, and the one who goes in/on/under the box.
  var ACTOR = '🐰';
  var PLACER = '🐱';

  // ---------- Lines the voice says ----------
  var PRAISE = ['Yes!', 'Great job!', 'You got it!', 'Super!', 'Well done!', 'Wow!', 'Good job!', 'Yay!'];

  function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }

  function askLine(w, rng) {
    rng = rng || Math.random;
    switch (w.k) {
      case 'color': return pick(rng, ['Touch ' + w.w + '!', 'Where is ' + w.w + '?', 'Find ' + w.w + '!']);
      case 'number': return pick(rng, ['Show me ' + w.w + '!', 'Find ' + w.w + '!']);
      case 'feeling': return 'Who is ' + w.w + '?';
      case 'action': return 'Who is ' + w.ing + '?';
      case 'place': return 'Where is the cat? ' + cap(w.w) + ' the box!';
      case 'size': return 'Find the ' + w.w + ' one!';
      case 'temp': return 'What is ' + w.w + '?';
      default:
        var lines = ['Touch ' + w.the + '!', 'Find ' + w.the + '!', 'Show me ' + w.the + '!'];
        lines.push((w.plu ? 'Where are ' : 'Where is ') + w.the + '?');
        return pick(rng, lines);
    }
  }

  function meetLine(w) {
    switch (w.k) {
      case 'color': return 'This is ' + w.w + '. ' + cap(w.w) + '!';
      case 'number':
        var c = [];
        for (var i = 1; i <= w.n; i++) c.push(NUMS[i - 1]);
        return w.n === 1 ? 'One! Just one. One!' : cap(c.join(', ')) + '! ' + cap(w.w) + '!';
      case 'feeling': return 'Look! ' + cap(w.w) + '. Can you look ' + w.w + '?';
      case 'action': return cap(w.w) + '! Can you ' + w.w + '? ' + cap(w.w) + '!';
      case 'place': return 'The cat is ' + w.w + ' the box. ' + cap(w.w) + '!';
      case 'size': return 'Look! ' + (w.id === 'big' ? 'Big, big, big!' : 'Small, small, small!');
      case 'temp': return w.id === 'hot' ? 'Ouch! Fire is hot. Hot!' : 'Brrr! Ice is cold. Cold!';
      default:
        if (w.body) return (w.plu ? 'These are my ' : 'This is my ') + w.w + '. Touch your ' + w.w + '!';
        if (w.the === w.w) return 'This is ' + w.w + '. ' + w.w + '!';
        return (w.plu ? 'These are ' : 'This is ') + w.a + '. ' + cap(w.w) + '!';
    }
  }

  // What the voice says after a right answer ("Yes! The dog!")
  function rightLine(w, rng) {
    var p = pick(rng || Math.random, PRAISE);
    if (w.k === 'thing') return p + ' ' + cap(w.the) + '!';
    if (w.k === 'action') return p + ' ' + cap(w.ing) + '!';
    return p + ' ' + cap(w.w) + '!';
  }

  // What the voice says after a wrong tap: names what they touched, then asks again.
  function wrongLine(tapped, target, rng) {
    var name;
    if (!tapped) name = '';
    else if (tapped.k === 'thing') name = 'That is ' + tapped.a + '. ';
    else if (tapped.k === 'action') name = 'That is ' + tapped.ing + '. ';
    else if (tapped.k === 'place') name = 'That is ' + tapped.w + ' the box. ';
    else if (tapped.k === 'number') name = 'That is ' + tapped.w + '. ';
    else name = 'That is ' + tapped.w + '. ';
    return name + askLine(target, rng);
  }

  function sayLine(w) {
    if (w.k === 'action') return 'What is the bunny doing?';
    if (w.k === 'color') return 'What color is it?';
    if (w.k === 'number') return 'How many?';
    if (w.k === 'feeling') return 'How does it feel?';
    return 'What is this?';
  }
  function answerLine(w) {
    if (w.k === 'action') return cap(w.ing) + '!';
    if (w.k === 'thing') return (w.plu ? 'They are ' : (w.the === w.w ? 'It is ' : 'It is ')) + w.a + '!';
    return cap(w.w) + '!';
  }

  var NUMS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }

  // ---------- Days ----------
  function dayNumber(date) {
    var d = date || new Date();
    return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000);
  }

  // ---------- State ----------
  function newLevelState() { return { words: {}, sessions: 0, lastDay: null, days: 0 }; }
  function newState() {
    return { v: DATA_VERSION, mic: true, voiceURI: '', len: 'normal', levels: { little: newLevelState(), big: newLevelState() } };
  }
  function loadState(raw) {
    var s = newState();
    if (!raw) return s;
    try {
      var d = typeof raw === 'string' ? JSON.parse(raw) : raw;
      if (!d || typeof d !== 'object') return s;
      if (typeof d.mic === 'boolean') s.mic = d.mic;
      if (typeof d.voiceURI === 'string') s.voiceURI = d.voiceURI;
      if (d.len === 'short' || d.len === 'normal' || d.len === 'long') s.len = d.len;
      ['little', 'big'].forEach(function (id) {
        var l = d.levels && d.levels[id];
        if (!l) return;
        var t = s.levels[id];
        t.sessions = +l.sessions || 0; t.days = +l.days || 0; t.lastDay = l.lastDay == null ? null : +l.lastDay;
        for (var k in (l.words || {})) {
          var x = l.words[k];
          if (!BY_ID[k] || !x) continue;
          t.words[k] = { box: clamp(+x.box || 0, 0, MAX_BOX), due: +x.due || 0, met: +x.met || 0, r: +x.r || 0, x: +x.x || 0 };
        }
      });
    } catch (e) { /* broken data: start fresh */ }
    return s;
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function levelWords(level) {
    var cfg = LEVELS[level];
    return WORDS.filter(function (w) { return w.lv <= cfg.maxLv; });
  }

  // ---------- Grading ----------
  // ws = the word's state (or undefined). Returns the new state.
  // right: answered right on the first try. kind: 'find' | 'quick'.
  function grade(ws, right, today, kind) {
    var s = ws ? { box: ws.box, due: ws.due, met: ws.met, r: ws.r, x: ws.x } : { box: 0, due: today, met: today, r: 0, x: 0 };
    if (right) s.r++; else s.x++;
    if (kind === 'quick') {
      if (right) { s.box = LEARNED_BOX; s.due = today + INTERVALS[LEARNED_BOX]; }
      else { s.box = 0; s.due = today; }
      return s;
    }
    if (right) {
      if (s.due <= today) {
        s.box = Math.min(MAX_BOX, s.box + 1);
        s.due = today + INTERVALS[s.box];
      }
      // answered early (extra practice): keep the schedule as it is
    } else {
      s.box = Math.max(0, s.box - 2);
      s.due = today + 1;
    }
    return s;
  }

  function meet(ws, today) {
    if (ws) return { box: ws.box, due: Math.min(ws.due, today), met: ws.met || today, r: ws.r, x: ws.x };
    return { box: 0, due: today, met: today, r: 0, x: 0 };
  }

  function status(ws) {
    if (!ws) return 'new';
    if (ws.box >= STAR_BOX) return 'star';
    if (ws.box >= LEARNED_BOX) return 'learned';
    return 'learning';
  }

  // The house is shared by both levels: a word counts with its best box in either level.
  function houseStatus(state, id) {
    var best = null;
    ['little', 'big'].forEach(function (l) {
      var ws = state.levels[l].words[id];
      if (ws && (!best || ws.box > best.box)) best = ws;
    });
    return status(best);
  }

  function roomProgress(state, roomId) {
    var all = WORDS.filter(function (w) { return w.room === roomId; });
    var learned = all.filter(function (w) { var s = houseStatus(state, w.id); return s === 'learned' || s === 'star'; });
    return { total: all.length, learned: learned.length, words: all };
  }

  // ---------- Building a session ----------
  // Returns a list of rounds: {t:'meet'|'find'|'quick'|'say'|'combo', w:id, opts:[ids], ...}
  function buildSession(state, level, today, rng, opts) {
    rng = rng || Math.random;
    opts = opts || {};
    var cfg = LEVELS[level];
    var ls = state.levels[level];
    var pool = levelWords(level);
    var lenMul = state.len === 'short' ? 0.7 : state.len === 'long' ? 1.4 : 1;
    var maxRounds = Math.round(cfg.rounds * lenMul);

    var introduced = pool.filter(function (w) { return ls.words[w.id]; });
    var due = introduced.filter(function (w) { return ls.words[w.id].due <= today; });
    due.sort(function (a, b) {
      var A = ls.words[a.id], B = ls.words[b.id];
      return (A.box - B.box) || (A.due - B.due) || (a.order - b.order);
    });

    var newPer = due.length > 8 ? 1 : cfg.newPer;
    if (state.len === 'short') newPer = Math.max(1, newPer - 1);
    var fresh = [], quick = [];
    pool.forEach(function (w) {
      if (ls.words[w.id]) return;
      // In the big level, easy (little-level) words are checked first: known ones skip the lesson.
      if (cfg.quickPer && w.lv === 1) { if (quick.length < cfg.quickPer) quick.push(w); }
      else if (fresh.length < newPer) fresh.push(w);
    });

    // Very first days (nothing to review yet): one extra new word so the session isn't too short.
    if (due.length + quick.length < 2 && fresh.length === newPer) {
      for (var fi = 0; fi < pool.length; fi++) {
        var fw = pool[fi];
        if (!ls.words[fw.id] && fresh.indexOf(fw) < 0 && quick.indexOf(fw) < 0 && !(cfg.quickPer && fw.lv === 1)) { fresh.push(fw); break; }
      }
    }

    var reviewSlots = Math.max(0, maxRounds - fresh.length * 2 - quick.length);
    var reviews = due.slice(0, reviewSlots);

    // Too little to do (all words learned and nothing due)? Practice the next ones coming up.
    var minRounds = Math.min(6, maxRounds);
    if (fresh.length * 2 + quick.length + reviews.length < minRounds) {
      var soon = introduced.filter(function (w) { return reviews.indexOf(w) < 0; });
      soon.sort(function (a, b) { return ls.words[a.id].due - ls.words[b.id].due; });
      while (fresh.length * 2 + quick.length + reviews.length < minRounds && soon.length) reviews.push(soon.shift());
    }

    var rounds = [];
    var rv = reviews.slice();
    var q = quick.slice();
    function filler() {
      if (q.length) return { t: 'quick', w: q.shift().id };
      if (rv.length) return { t: 'find', w: rv.shift().id };
      return null;
    }
    // meet A, (filler), meet B, find A, (filler), find B, meet C ... so a new word is asked again
    // after a short break, not right away.
    var pendingFinds = [];
    fresh.forEach(function (w) {
      rounds.push({ t: 'meet', w: w.id });
      var f = filler(); if (f) rounds.push(f);
      if (pendingFinds.length) rounds.push(pendingFinds.shift());
      pendingFinds.push({ t: 'find', w: w.id });
    });
    var f2 = filler(); if (f2) rounds.push(f2);
    while (pendingFinds.length) rounds.push(pendingFinds.shift());
    var rest; while ((rest = filler())) rounds.push(rest);

    // Big level extras: phrases built from words already learned, and saying words out loud.
    if (cfg.combos) {
      var combos = makeCombos(ls, rng, cfg.combos);
      combos.forEach(function (c) { rounds.splice(1 + Math.floor(rng() * rounds.length), 0, c); });
    }
    if (opts.mic) {
      var learned = introduced.filter(function (w) { return ls.words[w.id].box >= LEARNED_BOX && w.k !== 'place' && w.k !== 'size'; });
      shuffle(learned, rng);
      var nSay = Math.min(level === 'big' ? 2 : 1, learned.length);
      for (var i = 0; i < nSay; i++) rounds.splice(2 + Math.floor(rng() * Math.max(1, rounds.length - 2)), 0, { t: 'say', w: learned[i].id });
    }

    rounds.forEach(function (r) { if (r.t === 'find' || r.t === 'quick') r.opts = options(r.w, level, ls, rng); });
    return rounds;
  }

  // Wrong answers to show next to the right one: the same kind of word, known ones first.
  function options(id, level, ls, rng) {
    var w = BY_ID[id];
    var cfg = LEVELS[level];
    if (w.k === 'size') return shuffle(['big', 'small'], rng);
    if (w.k === 'temp') return shuffle(['hot', 'cold'], rng);
    if (w.k === 'place') return shuffle(['in', 'on', 'under'], rng);
    var n = cfg.choices;
    var same = levelWords(level).filter(function (x) { return x.k === w.k && x.id !== id && x.room !== undefined; });
    if (w.k === 'number') {
      // Close numbers are harder; for the little level keep them far apart.
      same = same.filter(function (x) { return level === 'big' ? Math.abs(x.n - w.n) <= 3 : Math.abs(x.n - w.n) >= 1; });
    }
    var known = same.filter(function (x) { return ls.words[x.id]; });
    var other = same.filter(function (x) { return !ls.words[x.id]; });
    shuffle(known, rng); shuffle(other, rng);
    var picks = known.concat(other).slice(0, n - 1).map(function (x) { return x.id; });
    picks.push(id);
    return shuffle(picks, rng);
  }

  // Phrase rounds for the big level: "Touch the blue balloon!", "Show me three apples!"
  var TINTS = ['ball', 'balloon', 'star', 'heart'];
  function makeCombos(ls, rng, max) {
    function learned(w) { var s = ls.words[w.id]; return s && s.box >= LEARNED_BOX; }
    var colors = WORDS.filter(function (w) { return w.k === 'color' && learned(w) && w.id !== 'white'; });
    var shapes = WORDS.filter(function (w) { return w.tint && learned(w); });
    var nums = WORDS.filter(function (w) { return w.k === 'number' && w.n >= 2 && w.n <= 6 && learned(w); });
    var things = WORDS.filter(function (w) { return w.k === 'thing' && w.pl && w.e && learned(w); });
    var out = [];
    var kinds = [];
    if (colors.length >= 3 && shapes.length >= 2) kinds.push('color');
    if (nums.length >= 3 && things.length >= 2) kinds.push('count');
    if (colors.length >= 2 && shapes.length >= 1 && nums.length >= 2) kinds.push('colorCount');
    for (var i = 0; i < max && kinds.length; i++) {
      var kind = kinds[i % kinds.length];
      if (kind === 'color') {
        var c = pick(rng, colors), s = pick(rng, shapes);
        var oc = pick(rng, colors.filter(function (x) { return x !== c; }));
        var os = pick(rng, shapes.filter(function (x) { return x !== s; }));
        var o3c = pick(rng, colors.filter(function (x) { return x !== c && x !== oc; }));
        out.push({ t: 'combo', kind: 'color', w: c.id, thing: s.id,
          say: 'Touch the ' + c.w + ' ' + s.w + '!',
          items: shuffle([{ c: c.id, s: s.id, ok: true }, { c: oc.id, s: s.id }, { c: c.id, s: os.id }, { c: o3c.id, s: s.id }], rng) });
      } else if (kind === 'count') {
        var nn = pick(rng, nums), th = pick(rng, things);
        var others = shuffle(nums.filter(function (x) { return x !== nn; }), rng).slice(0, 2);
        out.push({ t: 'combo', kind: 'count', w: nn.id, thing: th.id,
          say: 'Show me ' + nn.w + ' ' + th.pl + '!',
          items: shuffle([{ n: nn.n, e: th.e, ok: true }].concat(others.map(function (x) { return { n: x.n, e: th.e }; })), rng) });
      } else {
        var cc = pick(rng, colors), ss = pick(rng, shapes), n2 = pick(rng, nums);
        var occ = pick(rng, colors.filter(function (x) { return x !== cc; }));
        var on2 = pick(rng, nums.filter(function (x) { return x !== n2; }));
        out.push({ t: 'combo', kind: 'colorCount', w: n2.id, thing: ss.id,
          say: 'Show me ' + n2.w + ' ' + cc.w + ' ' + (ss.pl || ss.w) + '!',
          items: shuffle([{ n: n2.n, c: cc.id, s: ss.id, ok: true }, { n: on2.n, c: cc.id, s: ss.id }, { n: n2.n, c: occ.id, s: ss.id }], rng) });
      }
    }
    return out;
  }

  function shuffle(a, rng) {
    rng = rng || Math.random;
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rng() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  // ---------- Voices: pick the best English one ----------
  function voiceScore(v) {
    if (!v || !v.lang) return 0;
    var lang = v.lang.toLowerCase().replace('_', '-');
    if (lang.indexOf('en') !== 0) return 0;
    var s = 10;
    if (lang === 'en-us') s += 6; else if (lang === 'en-gb') s += 5; else if (lang === 'en-au' || lang === 'en-ie') s += 3;
    var n = (v.name || '').toLowerCase();
    if (/premium/.test(n)) s += 8;
    if (/enhanced/.test(n)) s += 6;
    if (/samantha|ava|allison|susan|karen|serena|kate|siri/.test(n)) s += 4;
    if (/google/.test(n)) s += 2;
    // Novelty voices on Apple devices sound strange for teaching.
    if (/albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|good news|hysterical|jester|organ|superstar|trinoids|whisper|wobble|zarvox|junior|ralph|fred|grandma|grandpa|rocko|shelley|flo|eddy|reed|sandy/.test(n)) s -= 9;
    if (v.localService) s += 1;
    return Math.max(1, s);
  }
  function pickVoice(voices, savedURI) {
    voices = voices || [];
    if (savedURI) for (var i = 0; i < voices.length; i++) if (voices[i].voiceURI === savedURI) return voices[i];
    var best = null, bestScore = 0;
    voices.forEach(function (v) { var s = voiceScore(v); if (s > bestScore) { best = v; bestScore = s; } });
    return best;
  }
  function englishVoices(voices) {
    return (voices || []).filter(function (v) { return voiceScore(v) > 0; })
      .sort(function (a, b) { return voiceScore(b) - voiceScore(a); });
  }

  // Grown-up gate: a multiplication a 5-year-old can't do.
  function adultQuestion(rng) {
    rng = rng || Math.random;
    var a = 3 + Math.floor(rng() * 7), b = 3 + Math.floor(rng() * 7);
    return { a: a, b: b, answer: a * b };
  }

  var api = {
    STORAGE_KEY: STORAGE_KEY, DATA_VERSION: DATA_VERSION, INTERVALS: INTERVALS, LEARNED_BOX: LEARNED_BOX,
    STAR_BOX: STAR_BOX, MAX_BOX: MAX_BOX, LEVELS: LEVELS, ROOMS: ROOMS, WORDS: WORDS, BY_ID: BY_ID,
    ACTOR: ACTOR, PLACER: PLACER, TINTS: TINTS, PRAISE: PRAISE, NUMS: NUMS,
    askLine: askLine, meetLine: meetLine, rightLine: rightLine, wrongLine: wrongLine, sayLine: sayLine, answerLine: answerLine,
    dayNumber: dayNumber, newState: newState, loadState: loadState, levelWords: levelWords,
    grade: grade, meet: meet, status: status, houseStatus: houseStatus, roomProgress: roomProgress,
    buildSession: buildSession, options: options, makeCombos: makeCombos, shuffle: shuffle, pick: pick, cap: cap,
    voiceScore: voiceScore, pickVoice: pickVoice, englishVoices: englishVoices, adultQuestion: adultQuestion
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.FWE = api;
})(typeof self !== 'undefined' ? self : this);
