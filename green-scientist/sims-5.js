/* Green Scientist — simulations for class 8 (lightning and thunder). */
(function () {
  'use strict';
  const GS = window.GS;
  const { h, celebrate } = GS;
  const { s, svgBox, text, loop, controls, btn, seg, message } = GS.simKit;

  // A rumble of thunder made with Web Audio (no sound files). Must start from a tap.
  let actx = null;
  function thunder(strength) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!actx) actx = new AC();
      if (actx.state === 'suspended') actx.resume();
      const dur = 2.6, n = Math.floor(actx.sampleRate * dur);
      const buf = actx.createBuffer(1, n, actx.sampleRate), d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < n; i++) { last = last * 0.97 + (Math.random() * 2 - 1) * 0.03; d[i] = last * 6; }
      const src = actx.createBufferSource(); src.buffer = buf;
      const lp = actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 180 + (strength || 1) * 120;
      const g = actx.createGain(), t = actx.currentTime;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.9 * (strength || 1), t + 0.08);
      g.gain.exponentialRampToValueAtTime(0.25 * (strength || 1), t + 0.7);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(lp); lp.connect(g); g.connect(actx.destination);
      src.start(t);
    } catch (e) { /* no sound is fine */ }
  }
  function unlockAudio() { thunder(0.001); }

  function boltPath(x1, y1, x2, y2) {
    const pts = [[x1, y1]], N = 9;
    for (let i = 1; i < N; i++) {
      const u = i / N;
      pts.push([x1 + (x2 - x1) * u + (Math.random() - 0.5) * 40, y1 + (y2 - y1) * u + (Math.random() - 0.5) * 10]);
    }
    pts.push([x2, y2]);
    return pts.map((p) => p[0].toFixed(0) + ',' + p[1].toFixed(0)).join(' ');
  }
  function cloud(parent, x, y, sc, fill) {
    const g = s('g', { transform: 'translate(' + x + ',' + y + ') scale(' + sc + ')' }, parent);
    [[0, 0, 40], [38, -12, 34], [70, 4, 30], [-36, 6, 30], [16, 14, 38]].forEach((c) => s('circle', { cx: c[0], cy: c[1], r: c[2], fill: fill || '#5d6676' }, g));
    return g;
  }

  // =====================================================================
  // ⏱️ Flash, then count to the thunder: every 3 seconds ≈ 1 kilometer
  // =====================================================================
  GS.sim('flashBang', (box, g, done) => {
    const W = 600, H = 320;
    const svg = svgBox(W, H);
    const sky = s('rect', { x: 0, y: 0, width: W, height: H, rx: 24, fill: '#2b3550' }, svg);
    s('rect', { x: 0, y: 270, width: W, height: 50, fill: '#3c5a3c' }, svg);
    text(svg, 70, 250, '🏠', { 'font-size': 46 });
    text(svg, 110, 255, '🧒', { 'font-size': 32 });
    const stormG = s('g', {}, svg);
    const bolt = s('polyline', { points: '', fill: 'none', stroke: '#fff7b0', 'stroke-width': 5, opacity: 0 }, svg);
    const counter = text(svg, 300, 40, '', { 'font-size': 26, 'font-weight': 800, fill: '#fff' });
    const boom = text(svg, 300, 140, '', { 'font-size': 52 });
    let state = 'idle', t0 = 0, secs = 0, right = 0, round = 0, prev = null;
    const answers = h('div', { class: 'sim-controls hidden' });
    const say = message(box);
    function stormX(s2) { return 140 + s2 * 45; }
    function startRound() {
      if (state !== 'idle' && state !== 'answered') return;
      unlockAudio();
      round++;
      do { secs = 2 + Math.floor(Math.random() * 8); } while (secs === prev);
      stormG.innerHTML = '';
      const x = stormX(secs);
      cloud(stormG, x, 70, 0.9 - secs * 0.04);
      state = 'flash'; t0 = performance.now();
      bolt.setAttribute('points', boltPath(x, 95, x + (Math.random() - 0.5) * 30, 270));
      bolt.setAttribute('opacity', 1); sky.setAttribute('fill', '#c9d6ff');
      setTimeout(() => { bolt.setAttribute('opacity', 0); sky.setAttribute('fill', '#2b3550'); }, 180);
      answers.classList.add('hidden'); boom.textContent = '';
      say('⚡ ראיתם ברק! עכשיו סופרים את השניות עד שנשמע הרעם…');
    }
    loop(box, () => {
      if (state === 'flash') {
        const e = (performance.now() - t0) / 1000;
        counter.textContent = '⏱️ ' + Math.min(secs, Math.floor(e)) + ' שניות';
        if (e >= secs) {
          state = 'boom'; boom.textContent = '💥🔊';
          thunder(Math.max(0.3, 1.2 - secs * 0.1));
          counter.textContent = '⏱️ ' + secs + ' שניות';
          setTimeout(() => { boom.textContent = ''; }, 1400);
          showAnswers();
        }
      }
    });
    function showAnswers() {
      const km = Math.round(secs / 3 * 10) / 10;
      const opts = GS.shuffle([km, Math.round((km + 1) * 10) / 10, secs].filter((v, i, a) => a.indexOf(v) === i)); // seconds as km is the common mistake
      answers.innerHTML = '';
      answers.appendChild(h('b', null, 'כמה רחוקה הסערה?'));
      opts.forEach((o) => answers.appendChild(btn('כ-' + o + ' ק״מ', () => {
        if (state !== 'boom') return;
        if (o === km) {
          state = 'answered'; right++;
          let msg = 'נכון! ' + secs + ' שניות ÷ 3 = בערך {{' + km + ' ק״מ}}. האור מגיע אלינו כמעט מיד, אבל הקול איטי יותר: הוא עובר קילומטר בערך ב-3 שניות.';
          if (prev != null) msg += secs < prev ? ' והפעם הספירה קצרה יותר: {{הסערה מתקרבת}}! 🏠' : ' והפעם הספירה ארוכה יותר: הסערה מתרחקת.';
          prev = secs;
          say(msg, 'good');
          answers.classList.add('hidden');
          if (right >= 3) { celebrate(); done(); GS.showAfter(); }
        } else say('לא בדיוק. מחלקים את מספר השניות ב-3. ספרנו ' + secs + ' שניות.', 'bad');
      }, 'ghost')));
      answers.classList.remove('hidden');
    }
    box.appendChild(svg);
    box.appendChild(answers);
    const c = controls();
    c.appendChild(btn('⚡ ברק!', startRound, 'primary big'));
    box.appendChild(c);
    say('לוחצים "ברק!", סופרים את השניות עד הרעם (יש קול 🔊), ומחשבים כמה רחוקה הסערה. נסו 3 פעמים!');
  });

  // =====================================================================
  // ☁️ A cloud fills with static charge; the lightning finds the tallest thing below
  // =====================================================================
  GS.sim('strike', (box, g, done) => {
    const W = 600, H = 400, ground = 350;
    const svg = svgBox(W, H);
    const sky = s('rect', { x: 0, y: 0, width: W, height: H, rx: 24, fill: '#3a4560' }, svg);
    s('rect', { x: 0, y: ground, width: W, height: H - ground, fill: '#4f7a45' }, svg);
    const OBJ = [
      { id: 'bush', x: 80, h: 30, e: '🌳', size: 34, name: 'שיח' },
      { id: 'house', x: 210, h: 70, e: '🏠', size: 70, name: 'בית' },
      { id: 'tree', x: 350, h: 130, e: '🌲', size: 120, name: 'עץ גבוה' },
      { id: 'pole', x: 500, h: 175, e: '', size: 0, name: 'עמוד חשמל' }
    ];
    OBJ.forEach((o) => { if (o.e) text(svg, o.x, ground - o.size * 0.42, o.e, { 'font-size': o.size }); });
    s('rect', { x: 496, y: ground - 175, width: 8, height: 175, fill: '#6b5a4a' }, svg);
    s('rect', { x: 470, y: ground - 165, width: 60, height: 6, fill: '#6b5a4a' }, svg);
    const rod = s('g', { opacity: 0 }, svg);
    s('line', { x1: 228, y1: ground - 70, x2: 228, y2: ground - 210, stroke: '#c0c7d0', 'stroke-width': 4 }, rod);
    s('line', { x1: 228, y1: ground - 70, x2: 245, y2: ground, stroke: '#c0c7d0', 'stroke-width': 3, 'stroke-dasharray': '5 4' }, rod);
    let rodOn = false;
    const cl = s('g', {}, svg);
    cloud(cl, 0, 0, 1, '#5d6676');
    const charges = s('g', {}, cl);
    const meterBg = s('rect', { x: 20, y: 20, width: 140, height: 16, rx: 8, fill: '#ffffff33' }, svg);
    const meter = s('rect', { x: 20, y: 20, width: 0, height: 16, rx: 8, fill: '#ffd34d' }, svg);
    text(svg, 90, 50, 'מטען בענן', { 'font-size': 13, fill: '#fff', 'font-weight': 700 });
    const bolt = s('polyline', { points: '', fill: 'none', stroke: '#fff7b0', 'stroke-width': 6, opacity: 0 }, svg);
    let cx = 300, target = 300, charge = 0, rubbing = false, hits = new Set();
    const say = message(box);
    function drawCharges() {
      charges.innerHTML = '';
      const n = Math.round(charge * 12);
      for (let i = 0; i < n; i++) text(charges, -40 + (i % 6) * 22, 30 + Math.floor(i / 6) * 14, '−', { 'font-size': 18, 'font-weight': 900, fill: '#ffd34d' });
    }
    function strike() {
      // the tallest thing near the spot under the cloud
      const near = OBJ.filter((o) => Math.abs(o.x - cx) < 170).map((o) => ({ o, top: o.id === 'house' && rodOn ? 210 : o.h }))
        .sort((a, b) => (b.top - a.top) || (Math.abs(a.o.x - cx) - Math.abs(b.o.x - cx)));
      const hit = near[0];
      const tx = hit ? (hit.o.id === 'house' && rodOn ? 228 : hit.o.x) : cx;
      const ty = hit ? ground - hit.top : ground;
      bolt.setAttribute('points', boltPath(cx + 15, 60, tx, ty));
      bolt.setAttribute('opacity', 1); sky.setAttribute('fill', '#cfd8ff');
      setTimeout(() => { bolt.setAttribute('opacity', 0); sky.setAttribute('fill', '#3a4560'); }, 220);
      setTimeout(() => thunder(1), 350);
      charge = 0; drawCharges();
      const key = hit ? (hit.o.id === 'house' && rodOn ? 'rod' : hit.o.id) : 'ground';
      hits.add(key);
      const msgs = {
        rod: 'הברק פגע ב{{כליא הברק}} שעל הגג, והמוט הוביל את החשמל בבטחה לאדמה. הבית מוגן! 🏠✅',
        house: 'הברק פגע ב{{בית}}, כי הוא הדבר הגבוה ביותר כאן. נסו להוסיף לו כליא ברק!',
        tree: 'הברק בחר ב{{עץ הגבוה}}, הדבר הגבוה ביותר מתחת לענן. לכן {{לא עומדים מתחת לעץ}} בסופת ברקים!',
        pole: 'הברק פגע ב{{עמוד החשמל}}, הכי גבוה בסביבה.',
        bush: 'הברק פגע בשיח. אין כאן משהו גבוה יותר.',
        ground: 'אין כאן שום דבר גבוה, אז הברק פגע ישר באדמה.'
      };
      say('⚡ ' + msgs[key], key === 'rod' ? 'good' : '');
      if (hits.size >= 3 && hits.has('rod') && !strike.done) { strike.done = true; celebrate(); done(); GS.showAfter(); }
    }
    loop(box, (dt, t) => {
      cx += (target - cx) * Math.min(1, dt * 3);
      cl.setAttribute('transform', 'translate(' + (cx - 20).toFixed(1) + ',40)');
      if (rubbing) {
        charge = Math.min(1, charge + dt * 0.45); drawCharges();
        if (charge >= 1) { rubbing = false; rb.textContent = '🌬️ שפשוף בענן'; strike(); }
      }
      meter.setAttribute('width', (charge * 140).toFixed(1));
      meterBg.setAttribute('opacity', 1);
      if (rubbing) cl.setAttribute('transform', 'translate(' + (cx - 20 + Math.sin(t * 40) * 2).toFixed(1) + ',40)');
    });
    box.appendChild(svg);
    const c = controls();
    c.appendChild(btn('⬅️ הענן', () => { target = Math.max(80, target - 110); }));
    c.appendChild(btn('הענן ➡️', () => { target = Math.min(520, target + 110); }));
    const rb = btn('🌬️ שפשוף בענן', () => {
      unlockAudio();
      rubbing = !rubbing; rb.textContent = rubbing ? '⏳ מתמלא…' : '🌬️ שפשוף בענן';
      if (rubbing) say('חלקיקי המים, הקרח והאבק בענן {{משתפשפים}} זה בזה, ונוצר {{חשמל סטטי}}. הענן מתמלא במטען…');
    }, 'primary');
    c.appendChild(rb);
    c.appendChild(seg([{ t: '🏠 בלי כליא ברק', v: false }, { t: '🏠⚡ עם כליא ברק', v: true }], false, (v) => { rodOn = v; rod.setAttribute('opacity', v ? 1 : 0); }));
    box.appendChild(c);
    say('מזיזים את הענן, "משפשפים" אותו עד שהוא מלא במטען, ורואים לאן הברק הולך. נסו מעל דברים שונים, וגם עם כליא ברק על הבית!');
  });

  // =====================================================================
  // 🔮 Plasma ball: little lightnings from the middle to the glass. Touch it, and they come to you.
  // =====================================================================
  GS.sim('plasma', (box, g, done) => {
    const SIZE = 600, C = 300, R = 250;
    const canvas = h('canvas', { width: SIZE, height: SIZE, class: 'kaleido' });
    const ctx = canvas.getContext('2d');
    const arcs = [];
    for (let i = 0; i < 9; i++) arcs.push({ a: Math.random() * 6.28, v: (Math.random() - 0.5) * 0.8 });
    let touch = null, touchedOnce = false;
    const say = message(box);
    function arcTo(x2, y2, width, color) {
      ctx.beginPath(); ctx.moveTo(C, C);
      const N = 14;
      for (let i = 1; i <= N; i++) {
        const u = i / N, jit = (1 - Math.abs(u - 0.5) * 1.6) * 14;
        ctx.lineTo(C + (x2 - C) * u + (Math.random() - 0.5) * jit, C + (y2 - C) * u + (Math.random() - 0.5) * jit);
      }
      ctx.strokeStyle = color; ctx.lineWidth = width; ctx.shadowColor = '#d18bff'; ctx.shadowBlur = 16; ctx.stroke(); ctx.shadowBlur = 0;
    }
    loop(box, (dt) => {
      ctx.clearRect(0, 0, SIZE, SIZE);
      ctx.fillStyle = '#0b0820'; ctx.beginPath(); ctx.arc(C, C, R + 14, 0, 6.28); ctx.fill();
      const grd = ctx.createRadialGradient(C, C, 20, C, C, R);
      grd.addColorStop(0, 'rgba(120,60,200,.35)'); grd.addColorStop(1, 'rgba(40,20,90,.15)');
      ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(C, C, R, 0, 6.28); ctx.fill();
      arcs.forEach((a, i) => {
        a.a += a.v * dt + (Math.random() - 0.5) * 0.05;
        if (touch && i < 6) arcTo(touch[0] + (Math.random() - 0.5) * 6, touch[1] + (Math.random() - 0.5) * 6, 3, '#ffd6ff');
        else arcTo(C + Math.cos(a.a) * R, C + Math.sin(a.a) * R, 2, '#e3b8ff');
      });
      ctx.fillStyle = '#c9a6ff'; ctx.beginPath(); ctx.arc(C, C, 34, 0, 6.28); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(C, C, 16, 0, 6.28); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(C, C, R, 0, 6.28); ctx.stroke();
      if (touch) { ctx.font = '60px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('👆', touch[0] + 10, touch[1] + 30); }
    });
    function pos(e) {
      const r = canvas.getBoundingClientRect();
      const x = (e.clientX - r.left) * SIZE / r.width - C, y = (e.clientY - r.top) * SIZE / r.height - C;
      const d = Math.hypot(x, y) || 1;
      return [C + x / d * R, C + y / d * R];
    }
    canvas.addEventListener('pointerdown', (e) => {
      touch = pos(e); e.preventDefault();
      say('כשנוגעים בזכוכית, הברקים הקטנים {{"מעדיפים" ללכת אליכם}}! הגוף שלנו יכול לקבל את המטען החשמלי, ולכן הוא דרך נוחה יותר בשבילם. ✋⚡', 'good');
      if (!touchedOnce) { touchedOnce = true; celebrate(); done(); GS.showAfter(); }
    });
    canvas.addEventListener('pointermove', (e) => { if (touch) touch = pos(e); });
    const up = () => { touch = null; };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointerleave', up); canvas.addEventListener('pointercancel', up);
    box.appendChild(canvas);
    box.appendChild(h('p', { class: 'hint' }, 'גוררים את האצבע על הזכוכית, והברקים הולכים אחריה.'));
    say('זה {{כדור פלזמה}}: במרכז יש חשמל חזק, והוא נשלח החוצה כמו {{ברקים קטנים}} אל הזכוכית. נגעו בזכוכית!');
  });

  // =====================================================================
  // 🌀 The tangled-pipes game from class: send light (lightning) and sound (thunder) down a pipe
  // to find which two ends belong to the same pipe.
  // =====================================================================
  GS.sim('pipes', (box, g, done) => {
    const W = 600, H = 380;
    const LEVELS = [3, 4, 5];
    const COLORS = ['#ff5d73', '#4a8df0', '#4cc96b', '#ffcb2e', '#b06bff'];
    let lv = 0, n = 3, map = [], found = [], pick = null, busy = false;
    const svg = svgBox(W, H);
    const say = message(box);
    const levelLabel = h('div', { class: 'hint' });
    let paths = [];
    function yAt(i) { return 50 + i * ((H - 100) / (n - 1)); }
    function build() {
      n = LEVELS[lv];
      map = GS.shuffle([...Array(n).keys()]);
      while (n > 1 && map.some((v, i) => v === i) && Math.random() < 0.8) map = GS.shuffle([...Array(n).keys()]);
      found = []; pick = null;
      draw();
      levelLabel.textContent = 'שלב ' + (lv + 1) + ' מתוך ' + LEVELS.length + ' · ' + n + ' צינורות';
    }
    function draw() {
      svg.innerHTML = '';
      s('rect', { x: 0, y: 0, width: W, height: H, rx: 24, fill: '#eef3f8' }, svg);
      paths = [];
      for (let i = 0; i < n; i++) {
        const j = map[i];
        const y1 = yAt(i), y2 = yAt(j);
        const k1 = 160 + ((i * 53) % 90), k2 = 440 - ((j * 61) % 90);
        const d = 'M530 ' + y1 + ' C ' + (600 - k1) + ' ' + (y1 + (i % 2 ? 120 : -120)) + ', ' + (600 - k2) + ' ' + (y2 + (j % 2 ? -120 : 120)) + ', 70 ' + y2;
        const done1 = found.includes(i);
        const p = s('path', { d, fill: 'none', stroke: done1 ? COLORS[i] : '#9aa6b2', 'stroke-width': 14, 'stroke-linecap': 'round', opacity: done1 ? 1 : 0.85 }, svg);
        s('path', { d, fill: 'none', stroke: '#ffffff', 'stroke-width': 4, opacity: 0.35 }, svg);
        paths.push(p);
      }
      for (let i = 0; i < n; i++) {
        const L = s('g', { class: 'tap' }, svg);
        s('circle', { cx: 550, cy: yAt(i), r: 26, fill: found.includes(i) ? COLORS[i] : pick === i ? '#23324a' : '#fff', stroke: '#23324a', 'stroke-width': 3 }, L);
        text(L, 550, yAt(i), String.fromCharCode(1488 + i), { 'font-size': 22, 'font-weight': 800, fill: found.includes(i) || pick === i ? '#fff' : '#23324a' });
        L.addEventListener('click', () => { if (busy || found.includes(i)) return; pick = i; draw(); say('בחרתם את קצה ' + String.fromCharCode(1488 + i) + '. לאיזה קצה בצד השני הוא מגיע? לחצו עליו!'); });
        const Rg = s('g', { class: 'tap' }, svg);
        const owner = map.indexOf(i);
        s('circle', { cx: 50, cy: yAt(i), r: 26, fill: found.includes(owner) ? COLORS[owner] : '#fff', stroke: '#23324a', 'stroke-width': 3 }, Rg);
        text(Rg, 50, yAt(i), String(i + 1), { 'font-size': 22, 'font-weight': 800, fill: found.includes(owner) ? '#fff' : '#23324a' });
        Rg.addEventListener('click', () => guess(i));
      }
    }
    function guess(j) {
      if (busy) return;
      if (pick == null) { say('קודם בוחרים קצה בצד ימין (א, ב, ג…).'); return; }
      busy = true;
      const i = pick, p = paths[i], L = p.getTotalLength();
      const light = text(svg, 0, 0, '💡', { 'font-size': 26 });
      const t0 = performance.now();
      say('שולחים {{אור}} 💡 (כמו ברק) ו{{קול}} 🔊 (כמו רעם) לתוך צינור ' + String.fromCharCode(1488 + i) + '… איפה הם יצאו?');
      loop(box, () => {
        const u = Math.min(1, (performance.now() - t0) / 1400);
        const pt = p.getPointAtLength(u * L);
        light.setAttribute('x', pt.x); light.setAttribute('y', pt.y);
        if (u >= 1) {
          light.remove(); busy = false;
          if (map[i] === j) {
            found.push(i); pick = null; draw();
            say('נכון! האור והקול יצאו בקצה ' + (j + 1) + '. 🎉', 'good');
            if (found.length === n) {
              celebrate();
              if (lv < LEVELS.length - 1) { say('כל הצינורות נמצאו! עוברים לשלב הבא עם יותר צינורות…', 'good'); setTimeout(() => { lv++; build(); }, 1600); }
              else { say('אלופים! 🏆 בעזרת {{הראייה}} (האור, כמו ברק) ו{{השמיעה}} (הקול, כמו רעם) פתרתם את כל התסבוכת.', 'good'); done(); GS.showAfter(); }
            }
          } else {
            say('האור יצא דווקא בקצה ' + (map[i] + 1) + ', לא ב-' + (j + 1) + '. עכשיו אתם יודעים! לחצו שוב על ' + String.fromCharCode(1488 + i) + ' ועל ' + (map[i] + 1) + '.', 'bad');
            pick = null; draw();
          }
          return false;
        }
      });
    }
    box.appendChild(svg);
    box.appendChild(levelLabel);
    build();
    say('תסבוכת צינורות, כמו במשחק בחוג! בוחרים קצה מימין, מנחשים לאן הוא מגיע בצד השני, ושולחים בו אור וקול כדי לבדוק.');
  });

  // =====================================================================
  // Drawings
  // =====================================================================
  GS.art.lightning = () => '<svg viewBox="0 0 320 200" class="art-svg"><rect width="320" height="200" rx="20" fill="#2b3550"/>' +
    '<g fill="#5d6676"><circle cx="120" cy="45" r="30"/><circle cx="155" cy="35" r="28"/><circle cx="190" cy="48" r="26"/><circle cx="95" cy="55" r="22"/><circle cx="150" cy="60" r="30"/></g>' +
    '<g fill="#ffd34d" font-size="16" font-weight="900" text-anchor="middle"><text x="110" y="80">−</text><text x="135" y="84">−</text><text x="160" y="84">−</text><text x="185" y="80">−</text></g>' +
    '<rect y="170" width="320" height="30" fill="#4f7a45"/><text x="230" y="168" font-size="56" text-anchor="middle">🌲</text>' +
    '<polyline points="160,88 150,110 172,118 158,140 190,128 222,120" fill="none" stroke="#fff7b0" stroke-width="5"/>' +
    '<g fill="#ffd34d" font-size="14" font-weight="900" text-anchor="middle"><text x="230" y="196">+</text><text x="270" y="196">+</text><text x="190" y="196">+</text></g></svg>';

  GS.art.flashBangArt = () => '<svg viewBox="0 0 320 200" class="art-svg"><rect width="320" height="200" rx="20" fill="#2b3550"/>' +
    '<text x="50" y="70" font-size="40" text-anchor="middle">⚡</text><text x="270" y="110" font-size="40" text-anchor="middle">🧒</text>' +
    '<line x1="80" y1="60" x2="240" y2="80" stroke="#fff7b0" stroke-width="4"/><text x="160" y="52" font-size="13" fill="#fff7b0" text-anchor="middle">אור: כמעט מיד</text>' +
    '<g fill="none" stroke="#9fc6e6" stroke-width="3"><path d="M80 130 q 10 -12 0 -24"/><path d="M110 134 q 14 -16 0 -32"/><path d="M140 138 q 18 -20 0 -40"/></g>' +
    '<text x="160" y="170" font-size="13" fill="#9fc6e6" text-anchor="middle">קול: קילומטר בכל 3 שניות 🐢</text></svg>';
})();
