/* Fun With English — screens, voice, microphone, house. Word logic lives in logic.js (window.FWE). */
(function () {
  'use strict';

  const L = window.FWE;
  const APP_VERSION = '1.0.0';
  const $ = (id) => document.getElementById(id);

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  // ---------- Saved data ----------
  let data = L.newState();
  function load() {
    try { data = L.loadState(localStorage.getItem(L.STORAGE_KEY)); } catch (e) { data = L.newState(); }
  }
  function save() {
    try { localStorage.setItem(L.STORAGE_KEY, JSON.stringify(data)); } catch (e) { /* storage full or blocked */ }
  }

  // ---------- Sound effects (WebAudio) ----------
  const Sound = {
    ctx: null,
    unlock() {
      try {
        if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        if (this.ctx.state === 'suspended') this.ctx.resume();
        const b = this.ctx.createBuffer(1, 1, 22050);
        const s = this.ctx.createBufferSource(); s.buffer = b; s.connect(this.ctx.destination); s.start(0);
      } catch (e) { /* no audio */ }
    },
    tone(freq, start, dur, type, vol) {
      const c = this.ctx; if (!c) return;
      const o = c.createOscillator(), g = c.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      const t = c.currentTime + start;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.25, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.05);
    },
    right() { this.tone(660, 0, 0.18, 'triangle'); this.tone(990, 0.1, 0.3, 'triangle'); },
    wrong() { this.tone(220, 0, 0.25, 'sine', 0.18); },
    pop() { this.tone(520, 0, 0.12, 'triangle', 0.2); },
    fanfare() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, i * 0.13, 0.35, 'triangle', 0.22)); }
  };

  // ---------- Voice (English speech synthesis) ----------
  const Voice = {
    ok: 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window,
    voice: null,
    talking: 0,
    token: 0,
    init() {
      if (!this.ok) return;
      this.refresh();
      const again = () => this.refresh();
      if (speechSynthesis.addEventListener) speechSynthesis.addEventListener('voiceschanged', again);
      else speechSynthesis.onvoiceschanged = again;
    },
    list() { return this.ok ? speechSynthesis.getVoices() : []; },
    refresh() { if (this.ok) this.voice = L.pickVoice(this.list(), data.voiceURI); },
    unlock() {
      if (!this.ok) return;
      try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch (e) { /* ignore */ }
    },
    stop() {
      this.token++;
      if (this.ok) speechSynthesis.cancel();
      this.talking = 0; $('btn-say').classList.remove('talking');
    },
    // Speaks and resolves when done (with a timer in case iOS forgets to say it ended).
    say(text) {
      return new Promise((resolve) => {
        if (!this.ok || !text) { resolve(); return; }
        if (!this.voice) this.refresh();
        const my = ++this.token;
        const u = new SpeechSynthesisUtterance(text);
        if (this.voice) { u.voice = this.voice; u.lang = this.voice.lang; } else u.lang = 'en-US';
        u.rate = 0.82; u.pitch = 1.08;
        let done = false;
        const btn = $('btn-say');
        const finish = () => {
          if (done) return; done = true;
          this.talking = Math.max(0, this.talking - 1);
          if (!this.talking) btn.classList.remove('talking');
          resolve();
        };
        u.onstart = () => { this.talking++; btn.classList.add('talking'); };
        u.onend = u.onerror = finish;
        setTimeout(finish, 900 + text.length * 95);
        const go = () => { if (my === this.token) speechSynthesis.speak(u); else finish(); };
        if (speechSynthesis.speaking || speechSynthesis.pending) {
          speechSynthesis.cancel();
          setTimeout(go, 80); // Safari sometimes drops a speak() right after cancel()
        } else go();
      });
    }
  };

  // ---------- Microphone: say it, hear yourself ----------
  const Mic = {
    supported: !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder),
    denied: false,
    usable() { return this.supported && !this.denied && data.mic; },
    mime() {
      const types = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg'];
      for (const t of types) if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) return t;
      return '';
    },
    // Records for ms milliseconds. onLevel(0..1) is called with how loud it is.
    async record(ms, onLevel) {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      let raf = 0, src = null;
      try {
        if (Sound.ctx && onLevel) {
          src = Sound.ctx.createMediaStreamSource(stream);
          const an = Sound.ctx.createAnalyser(); an.fftSize = 512; src.connect(an);
          const buf = new Uint8Array(an.fftSize);
          const tick = () => {
            an.getByteTimeDomainData(buf);
            let m = 0; for (let i = 0; i < buf.length; i++) m = Math.max(m, Math.abs(buf[i] - 128));
            onLevel(Math.min(1, m / 60));
            raf = requestAnimationFrame(tick);
          };
          tick();
        }
      } catch (e) { /* meter is optional */ }
      const mime = this.mime();
      const rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      const chunks = [];
      rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
      const stopped = new Promise((r) => { rec.onstop = r; });
      rec.start();
      await wait(ms);
      if (rec.state !== 'inactive') rec.stop();
      await stopped;
      cancelAnimationFrame(raf);
      try { if (src) src.disconnect(); } catch (e) { /* ignore */ }
      stream.getTracks().forEach((t) => t.stop()); // stop right away so the speaker gets loud again on iPad
      return new Blob(chunks, { type: rec.mimeType || mime || 'audio/mp4' });
    },
    async play(blob) {
      try {
        const c = Sound.ctx;
        const buf = await c.decodeAudioData(await blob.arrayBuffer());
        const s = c.createBufferSource(), g = c.createGain();
        g.gain.value = 1.8; s.buffer = buf; s.connect(g); g.connect(c.destination);
        await new Promise((r) => { s.onended = r; s.start(0); setTimeout(r, buf.duration * 1000 + 300); });
      } catch (e) {
        const url = URL.createObjectURL(blob);
        const a = new Audio(url);
        await new Promise((r) => { a.onended = a.onerror = r; a.play().catch(r); setTimeout(r, 4000); });
        URL.revokeObjectURL(url);
      }
    }
  };

  // ---------- Pictures ----------
  const SHAPES = {
    ball: (c) => `<circle cx="50" cy="50" r="40" fill="${c}" stroke="#0002" stroke-width="3"/><path d="M12 42 Q50 62 88 42" fill="none" stroke="#fff" stroke-width="7" opacity=".85"/><circle cx="36" cy="30" r="8" fill="#fff" opacity=".45"/>`,
    balloon: (c) => `<ellipse cx="50" cy="40" rx="30" ry="36" fill="${c}" stroke="#0002" stroke-width="3"/><path d="M46 76 L54 76 L50 82 Z" fill="${c}"/><path d="M50 82 Q44 90 52 98" fill="none" stroke="#777" stroke-width="2.5"/><ellipse cx="40" cy="26" rx="7" ry="11" fill="#fff" opacity=".45"/>`,
    star: (c) => `<path d="M50 6 L62 37 L95 38 L69 58 L78 91 L50 72 L22 91 L31 58 L5 38 L38 37 Z" fill="${c}" stroke="#0002" stroke-width="3" stroke-linejoin="round"/>`,
    heart: (c) => `<path d="M50 88 C20 66 6 50 6 32 C6 18 17 8 30 8 C40 8 46 14 50 22 C54 14 60 8 70 8 C83 8 94 18 94 32 C94 50 80 66 50 88 Z" fill="${c}" stroke="#0002" stroke-width="3"/>`
  };
  function shapeSVG(shape, hex) {
    return `<svg viewBox="0 0 100 100" class="shape">${SHAPES[shape](hex)}</svg>`;
  }
  function blobSVG(hex) {
    return `<svg viewBox="0 0 100 100" class="shape"><path d="M50 8 C70 6 92 20 90 42 C96 60 84 86 60 90 C40 96 14 86 10 62 C4 42 16 18 32 12 C38 9 44 8 50 8 Z" fill="${hex}" stroke="#0003" stroke-width="3"/><ellipse cx="36" cy="32" rx="10" ry="7" fill="#fff" opacity=".35"/></svg>`;
  }
  function dotsHTML(n, inner) {
    let s = '';
    for (let i = 0; i < n; i++) s += inner ? `<span class="dot-e">${inner}</span>` : '<span class="dot"></span>';
    return `<span class="dots n${n}">${s}</span>`;
  }

  // Builds the picture for a word. opts: {size: 'xl'|'l'|'m'|'s', e: emoji for size rounds, still: no animation}
  function picFor(w, opts) {
    opts = opts || {};
    const p = el('span', 'pic k-' + w.k);
    switch (w.k) {
      case 'color': p.innerHTML = blobSVG(w.hex); break;
      case 'number': p.innerHTML = dotsHTML(w.n); break;
      case 'action': {
        p.classList.add('act', 'act-' + w.id);
        if (!opts.still) p.classList.add('moving');
        let extra = '';
        if (w.id === 'sleep') extra = '<span class="zz">💤</span>';
        if (w.id === 'eat') extra = '<span class="side">🥕</span>';
        if (w.id === 'swim') extra = '<span class="water">🌊</span>';
        if (w.id === 'fly') extra = '<span class="cloud">☁️</span>';
        p.innerHTML = `<span class="actor">${L.ACTOR}</span>${extra}`;
        break;
      }
      case 'place':
        p.classList.add('scene', 'place-' + w.id);
        p.innerHTML = `<span class="placer">${L.PLACER}</span><span class="box">📦</span>`;
        break;
      case 'size':
        p.innerHTML = `<span class="sz sz-${w.id}">${opts.e || '🐶'}</span>`;
        break;
      default:
        p.innerHTML = `<span class="emo">${w.e}</span>`;
    }
    return p;
  }
  function comboPic(item) {
    const p = el('span', 'pic combo');
    if (item.n && item.s) {
      p.innerHTML = dotsHTML(item.n, shapeSVG(item.s, L.BY_ID[item.c].hex));
    } else if (item.n) {
      p.innerHTML = dotsHTML(item.n, item.e);
    } else {
      p.innerHTML = shapeSVG(item.s, L.BY_ID[item.c].hex);
    }
    return p;
  }

  // ---------- Screens ----------
  let currentScreen = 'start';
  function show(name) {
    document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === 'screen-' + name));
    currentScreen = name;
    if (name !== 'end') document.querySelectorAll('#fx .confetti').forEach((c) => c.remove());
    maybeReloadForUpdate();
  }

  // ---------- Home ----------
  function goHome() {
    Voice.stop();
    ['little', 'big'].forEach((lv) => {
      const n = data.levels[lv].days;
      const box = $('dots-' + lv); box.innerHTML = '';
      // One sun per day played, up to 7 (then a sun with a number for grown-ups)
      for (let i = 0; i < Math.min(n, 7); i++) box.appendChild(el('span', 'sun', '☀️'));
    });
    const learned = L.WORDS.filter((w) => { const s = L.houseStatus(data, w.id); return s === 'learned' || s === 'star'; }).length;
    $('house-count').textContent = learned ? learned : '';
    show('home');
  }

  // ---------- Playing a session ----------
  let S = null; // the running session

  function startSession(level) {
    const today = L.dayNumber();
    const rounds = L.buildSession(data, level, today, Math.random, { mic: Mic.usable() });
    S = { level, today, rounds, i: 0, met: [], learnedNow: [], busy: false };
    const ls = data.levels[level];
    if (ls.lastDay !== today) { ls.days++; ls.lastDay = today; }
    save();
    show('play');
    runRound();
  }

  function drawProgress() {
    const pr = $('progress'); pr.innerHTML = '';
    S.rounds.forEach((r, i) => pr.appendChild(el('span', 'pdot' + (i < S.i ? ' done' : i === S.i ? ' now' : ''))));
  }

  function clearStage() {
    $('stage').innerHTML = ''; $('controls').innerHTML = '';
    $('stage').className = 'stage';
  }

  function runRound() {
    if (!S) return;
    if (S.i >= S.rounds.length) { endSession(); return; }
    const r = S.rounds[S.i];
    drawProgress();
    clearStage();
    S.busy = false;
    S.repeat = null;
    if (r.t === 'meet') roundMeet(r);
    else if (r.t === 'say') roundSay(r);
    else if (r.t === 'combo') roundCombo(r);
    else roundFind(r);
  }

  function nextRound() {
    if (!S) return;
    S.i++;
    runRound();
  }

  function nextButton(pulse) {
    const b = el('button', 'next-btn' + (pulse ? ' pulse' : ''), '➡️');
    b.setAttribute('aria-label', 'Next');
    b.addEventListener('click', () => { Sound.pop(); Voice.stop(); nextRound(); });
    return b;
  }

  // Meet a new word: big picture, the voice names it, tap to hear again, then (optional) say it.
  function roundMeet(r) {
    const w = L.BY_ID[r.w];
    const ls = data.levels[S.level];
    ls.words[w.id] = L.meet(ls.words[w.id], S.today);
    if (S.met.indexOf(w.id) < 0) S.met.push(w.id);
    save();

    const stage = $('stage');
    stage.classList.add('meet');
    const card = el('button', 'meet-card new-word');
    const sizeE = w.k === 'size' ? sizeEmoji() : null;
    if (w.k === 'size') {
      card.appendChild(picFor(L.BY_ID.big, { e: sizeE }));
      card.appendChild(picFor(L.BY_ID.small, { e: sizeE }));
      card.classList.add('pair', 'show-' + w.id);
    } else card.appendChild(picFor(w));
    card.appendChild(el('span', 'word-label', w.k === 'action' ? w.w + '!' : w.w));
    stage.appendChild(card);
    const line = L.meetLine(w);
    S.repeat = () => Voice.say(line);
    card.addEventListener('click', () => {
      card.classList.remove('boing'); void card.offsetWidth; card.classList.add('boing');
      Voice.say(w.k === 'thing' ? L.cap(w.w) + '!' : L.cap(w.w) + '!');
    });

    const controls = $('controls');
    Voice.say(line).then(() => {
      if (!S || S.rounds[S.i] !== r) return;
      const canSay = Mic.usable() && w.k !== 'place' && w.k !== 'size';
      if (canSay) {
        controls.appendChild(micButton(w, () => L.cap(w.w) + '!', 'Your turn! Say: ' + w.w + '!'));
        controls.appendChild(nextButton(false));
        Voice.say('Your turn! Say: ' + w.w + '!');
      } else {
        controls.appendChild(nextButton(true));
      }
    });
  }

  // The 🎤 button: record, play the child's voice back, then the model says it again.
  function micButton(w, modelLine, prompt) {
    const wrap = el('span', 'mic-wrap');
    const b = el('button', 'mic-btn pulse', '🎤');
    b.setAttribute('aria-label', 'Say it');
    const ring = el('span', 'mic-ring');
    wrap.appendChild(ring); wrap.appendChild(b);
    let busy = false;
    b.addEventListener('click', async () => {
      if (busy) return; busy = true;
      Voice.stop();
      b.classList.remove('pulse'); b.classList.add('rec');
      try {
        const blob = await Mic.record(2300, (v) => { ring.style.transform = 'scale(' + (1 + v * 0.6) + ')'; });
        ring.style.transform = '';
        b.classList.remove('rec'); b.classList.add('play'); b.textContent = '👂';
        if (blob.size > 0) await Mic.play(blob);
        await wait(250);
        await Voice.say(modelLine());
        b.classList.remove('play'); b.textContent = '🎤';
        burst(wrap, ['⭐', '✨']);
        Sound.right();
        const nx = $('controls').querySelector('.next-btn'); if (nx) nx.classList.add('pulse');
      } catch (e) {
        // No permission: stop offering the microphone this time.
        Mic.denied = true;
        b.classList.remove('rec', 'play'); wrap.classList.add('hidden');
        const nx = $('controls').querySelector('.next-btn'); if (nx) nx.classList.add('pulse');
      }
      busy = false;
    });
    if (prompt) wrap.title = prompt;
    return wrap;
  }

  function sizeEmoji() {
    const ls = data.levels[S ? S.level : 'little'];
    const known = L.WORDS.filter((x) => x.k === 'thing' && x.e && !x.plu && ls.words[x.id] && x.w[0] === x.w[0].toLowerCase());
    const list = known.length >= 2 ? known : [L.BY_ID.dog, L.BY_ID.cat, L.BY_ID.ball, L.BY_ID.apple];
    return L.pick(Math.random, list).e;
  }

  // Find the word among 2–4 pictures.
  function roundFind(r) {
    const w = L.BY_ID[r.w];
    const stage = $('stage');
    stage.classList.add('find', 'n' + r.opts.length);
    const ask = L.askLine(w);
    const sizeE = w.k === 'size' ? sizeEmoji() : null;
    let first = true;
    S.repeat = () => Voice.say(ask);
    r.opts.forEach((id) => {
      const ow = L.BY_ID[id];
      const card = el('button', 'opt-card');
      card.appendChild(picFor(ow, { e: sizeE }));
      card.addEventListener('click', () => {
        if (S.busy || card.classList.contains('off')) return;
        if (id === r.w) {
          S.busy = true;
          card.classList.add('yes');
          Sound.right(); burst(card, ['⭐', '✨', '🌟']);
          stage.querySelectorAll('.opt-card').forEach((c) => { if (c !== card) c.classList.add('fade'); });
          gradeFind(r, first);
          card.appendChild(el('span', 'word-label', w.k === 'action' ? w.ing : w.w));
          Voice.say(L.rightLine(w)).then(() => wait(350)).then(() => { if (S && S.rounds[S.i] === r) nextRound(); });
        } else {
          first = false;
          card.classList.add('no', 'off');
          Sound.wrong();
          setTimeout(() => card.classList.remove('no'), 500);
          Voice.say(L.wrongLine(ow, w));
        }
      });
      stage.appendChild(card);
    });
    Voice.say(ask);
  }

  function gradeFind(r, right) {
    const ls = data.levels[S.level];
    const before = ls.words[r.w];
    const wasLearned = before && before.box >= L.LEARNED_BOX;
    if (r.t === 'quick') {
      ls.words[r.w] = L.grade(before, right, S.today, 'quick');
      if (!right) {
        // Didn't know it: teach it now, then ask again a bit later.
        const at = S.i + 1;
        S.rounds.splice(at, 0, { t: 'meet', w: r.w });
        S.rounds.splice(Math.min(S.rounds.length, at + 3), 0, { t: 'find', w: r.w, opts: L.options(r.w, S.level, ls, Math.random) });
      }
    } else {
      ls.words[r.w] = L.grade(before, right, S.today, 'find');
    }
    if (!wasLearned && ls.words[r.w].box >= L.LEARNED_BOX && S.learnedNow.indexOf(r.w) < 0) S.learnedNow.push(r.w);
    save();
  }

  // Say it: picture, "What is this?", the child says it into the mic, hears themselves, then the answer.
  function roundSay(r) {
    const w = L.BY_ID[r.w];
    if (!Mic.usable()) { nextRound(); return; }
    const stage = $('stage');
    stage.classList.add('meet');
    const card = el('button', 'meet-card');
    card.appendChild(picFor(w));
    stage.appendChild(card);
    const q = L.sayLine(w);
    S.repeat = () => Voice.say(q);
    card.addEventListener('click', () => { Voice.say(L.answerLine(w)); card.appendChild(el('span', 'word-label', w.w)); });
    const controls = $('controls');
    controls.appendChild(micButton(w, () => L.answerLine(w)));
    controls.appendChild(nextButton(false));
    Voice.say(q);
  }

  // Phrases (big level): "Touch the blue balloon!"
  function roundCombo(r) {
    const stage = $('stage');
    stage.classList.add('find', 'n' + r.items.length);
    S.repeat = () => Voice.say(r.say);
    r.items.forEach((item) => {
      const card = el('button', 'opt-card');
      card.appendChild(comboPic(item));
      card.addEventListener('click', () => {
        if (S.busy || card.classList.contains('off')) return;
        if (item.ok) {
          S.busy = true;
          card.classList.add('yes'); Sound.right(); burst(card, ['⭐', '✨', '🌟']);
          stage.querySelectorAll('.opt-card').forEach((c) => { if (c !== card) c.classList.add('fade'); });
          const phrase = r.say.replace(/^(Touch|Show me) /, '').replace(/!$/, '');
          Voice.say(L.pick(Math.random, L.PRAISE) + ' ' + L.cap(phrase) + '!').then(() => wait(350)).then(() => { if (S && S.rounds[S.i] === r) nextRound(); });
        } else {
          card.classList.add('no', 'off'); Sound.wrong();
          setTimeout(() => card.classList.remove('no'), 500);
          Voice.say('Try again! ' + r.say);
        }
      });
      stage.appendChild(card);
    });
    Voice.say(r.say);
  }

  function endSession() {
    const s = S; S = null;
    const ls = data.levels[s.level];
    ls.sessions++;
    save();
    const box = $('end-words'); box.innerHTML = '';
    const ids = [];
    s.met.concat(s.learnedNow).forEach((id) => { if (ids.indexOf(id) < 0) ids.push(id); });
    ids.slice(0, 10).forEach((id, i) => {
      const w = L.BY_ID[id];
      const b = el('button', 'end-word');
      b.style.animationDelay = (i * 0.12) + 's';
      b.appendChild(picFor(w, { still: true, e: '🐶' }));
      b.appendChild(el('span', 'word-label', w.w));
      b.addEventListener('click', () => Voice.say(L.cap(w.k === 'action' ? w.w : (w.k === 'thing' ? w.w : w.w)) + '!'));
      box.appendChild(b);
    });
    show('end');
    Sound.fanfare();
    confetti();
    Voice.say(L.pick(Math.random, ['Great job!', 'Well done!', 'You are super!']) + ' See you tomorrow! Bye bye!');
  }

  // ---------- The house ----------
  let newInHouse = [];
  function goHouse() {
    Voice.stop();
    const rooms = $('house-rooms'); rooms.innerHTML = '';
    L.ROOMS.forEach((room) => {
      const pr = L.roomProgress(data, room.id);
      const tile = el('button', 'room-tile room-' + room.id);
      const head = el('span', 'room-head');
      head.appendChild(el('span', 'room-pic', room.pic));
      head.appendChild(el('span', 'room-count', pr.learned + '/' + pr.total));
      tile.appendChild(head);
      const items = el('span', 'room-items');
      pr.words.forEach((w) => {
        const st = L.houseStatus(data, w.id);
        if (st === 'new') return;
        const it = picFor(w, { still: true, e: '🐶' });
        it.classList.add('mini', 'st-' + st);
        items.appendChild(it);
      });
      tile.appendChild(items);
      tile.addEventListener('click', () => { Sound.pop(); goRoom(room.id); });
      rooms.appendChild(tile);
    });
    show('house');
    Voice.say('Our house!');
  }

  function goRoom(roomId) {
    const room = L.ROOMS.find((r) => r.id === roomId);
    $('room-title').innerHTML = '';
    $('room-title').appendChild(el('span', 'room-pic', room.pic));
    $('room-title').appendChild(el('span', 'room-name', room.name));
    const grid = $('room-grid'); grid.innerHTML = '';
    grid.className = 'room-grid room-' + roomId;
    const pr = L.roomProgress(data, roomId);
    pr.words.forEach((w) => {
      const st = L.houseStatus(data, w.id);
      const t = el('button', 'room-word st-' + st);
      if (st === 'new') {
        t.appendChild(el('span', 'pic locked', '❔'));
        t.addEventListener('click', () => { Sound.pop(); Voice.say('Not yet!'); });
      } else {
        t.appendChild(picFor(w, { still: true, e: '🐶' }));
        t.appendChild(el('span', 'word-label', w.k === 'thing' && w.the === w.w ? w.w : w.w));
        if (st === 'star') t.appendChild(el('span', 'badge', '⭐'));
        t.addEventListener('click', () => {
          t.classList.remove('boing'); void t.offsetWidth; t.classList.add('boing');
          const pic = t.querySelector('.act'); if (pic) { pic.classList.add('moving'); setTimeout(() => pic.classList.remove('moving'), 2400); }
          Voice.say(L.cap(w.w) + '!');
        });
      }
      grid.appendChild(t);
    });
    show('room');
    Voice.say('The ' + room.name + '!');
  }

  // ---------- Effects ----------
  function burst(target, emojis) {
    const r = target.getBoundingClientRect();
    const fx = $('fx');
    for (let i = 0; i < 10; i++) {
      const s = el('span', 'spark', L.pick(Math.random, emojis));
      s.style.left = (r.left + r.width / 2) + 'px';
      s.style.top = (r.top + r.height / 2) + 'px';
      const a = Math.random() * Math.PI * 2, d = 70 + Math.random() * 90;
      s.style.setProperty('--dx', Math.cos(a) * d + 'px');
      s.style.setProperty('--dy', Math.sin(a) * d + 'px');
      fx.appendChild(s);
      setTimeout(() => s.remove(), 900);
    }
  }
  function confetti() {
    const fx = $('fx');
    const colors = ['#ef3b36', '#2f7ff0', '#ffd21f', '#34b84a', '#ff8a1f', '#8e4fd8', '#ff7eb6'];
    for (let i = 0; i < 60; i++) {
      const c = el('span', 'confetti');
      c.style.left = Math.random() * 100 + 'vw';
      c.style.background = colors[i % colors.length];
      c.style.animationDelay = Math.random() * 0.8 + 's';
      c.style.animationDuration = 1.8 + Math.random() * 1.4 + 's';
      fx.appendChild(c);
      setTimeout(() => c.remove(), 4200);
    }
  }

  // ---------- Grown-up gate ----------
  let gate = null;
  function openGate() {
    gate = { q: L.adultQuestion(), typed: '' };
    $('gate-q').textContent = gate.q.a + ' × ' + gate.q.b + ' = ?';
    $('gate-display').textContent = '';
    show('gate');
  }
  function buildGatePad() {
    const pad = $('gate-pad');
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '✓'].forEach((k) => {
      const b = el('button', 'gate-key', k);
      b.addEventListener('click', () => gateKey(k));
      pad.appendChild(b);
    });
  }
  function gateKey(k) {
    if (!gate) return;
    const d = $('gate-display');
    d.classList.remove('bad');
    if (k === '⌫') gate.typed = gate.typed.slice(0, -1);
    else if (k === '✓') {
      if (parseInt(gate.typed, 10) === gate.q.answer) { gate = null; openParent(); return; }
      d.classList.add('bad');
      gate.q = L.adultQuestion(); gate.typed = '';
      $('gate-q').textContent = gate.q.a + ' × ' + gate.q.b + ' = ?';
    } else if (gate.typed.length < 3) gate.typed += k;
    d.textContent = gate.typed;
  }

  // ---------- Grown-ups screen ----------
  function openParent() {
    $('app-version').textContent = APP_VERSION;
    $('set-mic').checked = data.mic;
    $('set-mic').disabled = !Mic.supported;
    $('mic-missing').classList.toggle('hidden', Mic.supported);
    document.querySelectorAll('#set-len button').forEach((b) => b.classList.toggle('on', b.dataset.len === data.len));

    const sel = $('voice-select'); sel.innerHTML = '';
    const auto = el('option', null, 'Automatic (best English voice)'); auto.value = ''; sel.appendChild(auto);
    L.englishVoices(Voice.list()).forEach((v) => {
      const o = el('option', null, v.name + ' (' + v.lang + ')'); o.value = v.voiceURI; sel.appendChild(o);
    });
    sel.value = data.voiceURI || '';
    if (sel.value !== (data.voiceURI || '')) sel.value = '';

    renderParentStats();
    show('parent');
  }

  function renderParentStats() {
    const today = L.dayNumber();
    const stats = $('parent-stats'); stats.innerHTML = '';
    ['little', 'big'].forEach((lv) => {
      const ls = data.levels[lv];
      const pool = L.levelWords(lv);
      let learned = 0, learning = 0, due = 0;
      pool.forEach((w) => {
        const s = ls.words[w.id];
        if (!s) return;
        if (s.box >= L.LEARNED_BOX) learned++; else learning++;
        if (s.due <= today) due++;
      });
      const c = el('div', 'stat-card');
      c.innerHTML = `<div class="stat-title">${L.LEVELS[lv].pic} ${lv === 'little' ? 'Little' : 'Big'}</div>
        <div>Learned: <b>${learned}</b> / ${pool.length}</div>
        <div>Learning: <b>${learning}</b></div>
        <div>Due today: <b>${due}</b></div>
        <div>Days played: <b>${ls.days}</b> · Sessions: <b>${ls.sessions}</b></div>`;
      stats.appendChild(c);
    });

    const box = $('parent-words'); box.innerHTML = '';
    const icon = { new: '·', learning: '🌱', learned: '✅', star: '⭐' };
    L.ROOMS.forEach((room) => {
      const h = el('h3', null, room.pic + ' ' + room.name + ' · ' + room.he);
      box.appendChild(h);
      const t = el('div', 'word-table');
      L.WORDS.filter((w) => w.room === room.id).forEach((w) => {
        const row = el('div', 'word-row');
        const pic = el('span', 'wt-pic'); pic.appendChild(picFor(w, { still: true, e: '🐶' }));
        row.appendChild(pic);
        row.appendChild(el('span', 'wt-word', w.w + (w.lv === 2 ? ' 🦁' : '')));
        const he = el('span', 'wt-he', w.he); he.dir = 'rtl'; row.appendChild(he);
        const st = (lv) => w.lv > L.LEVELS[lv].maxLv ? '' : icon[L.status(data.levels[lv].words[w.id])];
        row.appendChild(el('span', 'wt-st', '🐣' + st('little')));
        row.appendChild(el('span', 'wt-st', '🦁' + st('big')));
        t.appendChild(row);
      });
      box.appendChild(t);
    });
    const legend = el('p', 'note', '🌱 learning · ✅ learned (shows in the house) · ⭐ known well · 🦁 = Big level only');
    box.appendChild(legend);
  }

  // ---------- Updates: reload only on the start/home screens ----------
  let pendingReload = false;
  function maybeReloadForUpdate() {
    if (pendingReload && (currentScreen === 'start' || currentScreen === 'home')) {
      pendingReload = false;
      location.reload();
    }
  }
  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    let hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController) { hadController = true; return; }
      pendingReload = true;
      maybeReloadForUpdate();
    });
    navigator.serviceWorker.register('sw.js').then((reg) => {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') reg.update().catch(() => {});
      });
    }).catch(() => {});
  }

  // ---------- Wire up ----------
  function init() {
    load();
    Voice.init();
    buildGatePad();

    $('btn-start').addEventListener('click', () => {
      Sound.unlock(); Voice.unlock(); Voice.refresh();
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
      goHome();
      Voice.say('Hello! Let\'s play!');
    });
    document.querySelectorAll('.level-card').forEach((b) => b.addEventListener('click', () => { Sound.pop(); startSession(b.dataset.level); }));
    $('btn-house').addEventListener('click', () => { Sound.pop(); goHouse(); });
    $('btn-parent').addEventListener('click', openGate);
    $('btn-stop').addEventListener('click', () => { Voice.stop(); S = null; goHome(); });
    $('btn-say').addEventListener('click', () => { if (S && S.repeat) S.repeat(); });
    $('btn-end-house').addEventListener('click', () => { Sound.pop(); goHouse(); });
    $('btn-end-again').addEventListener('click', () => { Sound.pop(); goHome(); });
    $('btn-house-back').addEventListener('click', () => { Sound.pop(); goHome(); });
    $('btn-room-back').addEventListener('click', () => { Sound.pop(); goHouse(); });
    $('btn-gate-cancel').addEventListener('click', () => { gate = null; goHome(); });
    $('btn-parent-close').addEventListener('click', () => goHome());

    $('set-mic').addEventListener('change', (e) => { data.mic = e.target.checked; Mic.denied = false; save(); });
    document.querySelectorAll('#set-len button').forEach((b) => b.addEventListener('click', () => {
      data.len = b.dataset.len; save();
      document.querySelectorAll('#set-len button').forEach((x) => x.classList.toggle('on', x === b));
    }));
    $('voice-select').addEventListener('change', (e) => { data.voiceURI = e.target.value; save(); Voice.refresh(); });
    $('btn-voice-test').addEventListener('click', () => { Sound.unlock(); Voice.refresh(); Voice.say('Hello! Where is the dog?'); });
    document.querySelectorAll('[data-reset]').forEach((b) => b.addEventListener('click', () => {
      const lv = b.dataset.reset;
      if (!confirm('Reset all progress for ' + (lv === 'little' ? 'Little' : 'Big') + '?')) return;
      data.levels[lv] = { words: {}, sessions: 0, lastDay: null, days: 0 };
      save(); renderParentStats();
    }));

    registerSW();
  }

  // Exposed for tests in the browser.
  window.FWE_APP = { get data() { return data; }, get session() { return S; }, version: APP_VERSION };

  init();
})();
