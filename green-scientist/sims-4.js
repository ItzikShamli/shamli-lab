/* Green Scientist — simulations for class 7 (the hovercraft). */
(function () {
  'use strict';
  const GS = window.GS;
  const { h, celebrate } = GS;
  const { s, svgBox, text, loop, controls, btn, seg, message, arrow } = GS.simKit;

  // =====================================================================
  // 🛥️ Hovercraft: a lift fan makes an air cushion (almost no friction),
  // a thrust fan pushes air back, and the air pushes the hovercraft forward.
  // =====================================================================
  GS.sim('hovercraft', (box, g, done) => {
    const W = 600, H = 340, ground = 250;
    const SURF = {
      water: { t: '🌊 מים', sky: '#cfeaff', fill: '#3f8cff', deco: '〰️', drag: 2.2, name: 'מים' },
      sand: { t: '🏖️ חול', sky: '#fff1cc', fill: '#e8c27a', deco: '·', drag: 6, name: 'חול' },
      snow: { t: '❄️ שלג', sky: '#eef4fb', fill: '#ffffff', deco: '❄', drag: 3, name: 'שלג' },
      swamp: { t: '🌿 ביצה', sky: '#e3f1d8', fill: '#6f8f4e', deco: '🌾', drag: 7, name: 'ביצה' },
      road: { t: '🛣️ כביש', sky: '#e9eef3', fill: '#666c75', deco: '▬', drag: 5, name: 'כביש' }
    };
    let surf = 'water', lift = false, thrust = false, x = 0, v = 0, hover = 0, fanA = 0;
    let sawStuck = false, sawGlide = false, finished = false;
    const svg = svgBox(W, H);
    const sky = s('rect', { x: 0, y: 0, width: W, height: H, rx: 24, fill: SURF[surf].sky }, svg);
    const ground1 = s('rect', { x: 0, y: ground, width: W, height: H - ground, fill: SURF[surf].fill }, svg);
    const decoG = s('g', {}, svg);
    const deco = [];
    for (let i = 0; i < 9; i++) deco.push(text(decoG, i * 75, ground + 30 + (i % 2) * 22, '', { 'font-size': 20, opacity: 0.6 }));
    const flags = s('g', {}, svg);
    const flagEls = [];
    for (let i = 0; i < 4; i++) flagEls.push(text(flags, i * 160, ground - 70, '🚩', { 'font-size': 26 }));
    const cushion = s('g', {}, svg);
    const backAir = s('g', {}, svg);
    const craft = s('g', {}, svg);
    // hull, skirt, cabin, lift fan (top, middle), thrust fan (back, left), rudder
    const skirt = s('path', { d: '', fill: '#222', opacity: 0.85 }, craft);
    s('rect', { x: 230, y: -64, width: 170, height: 30, rx: 12, fill: '#ff5d3b' }, craft);
    s('rect', { x: 300, y: -96, width: 80, height: 34, rx: 10, fill: '#bfe3ff', stroke: '#ff5d3b', 'stroke-width': 4 }, craft);
    text(craft, 340, -80, '🧒', { 'font-size': 22 });
    s('rect', { x: 255, y: -76, width: 34, height: 12, rx: 4, fill: '#444' }, craft);
    const liftFan = s('line', { x1: 258, y1: -72, x2: 286, y2: -72, stroke: '#ddd', 'stroke-width': 3 }, craft);
    s('rect', { x: 196, y: -120, width: 14, height: 66, rx: 6, fill: '#444' }, craft);
    s('circle', { cx: 203, cy: -110, r: 30, fill: 'none', stroke: '#444', 'stroke-width': 6 }, craft);
    const blade = s('g', { transform: 'translate(203,-110)' }, craft);
    s('rect', { x: -4, y: -26, width: 8, height: 52, rx: 4, fill: '#888' }, blade);
    s('rect', { x: 180, y: -136, width: 10, height: 52, rx: 4, fill: '#2f66c0' }, craft);
    const pushArrows = s('g', { opacity: 0 }, svg);
    arrow(pushArrows, 150, 60, 70, 60, '#2f66c0', 6);
    text(pushArrows, 110, 40, 'האוויר נדחף אחורה', { 'font-size': 14, fill: '#2f66c0', 'font-weight': 700 });
    arrow(pushArrows, 440, 60, 530, 60, '#e24b4b', 6);
    text(pushArrows, 485, 40, 'הרחפת נדחפת קדימה', { 'font-size': 14, fill: '#b42323', 'font-weight': 700 });
    const speedTxt = text(svg, 520, 310, '', { 'font-size': 15, 'font-weight': 800, fill: '#23324a' });
    const puffs = [];
    const say = message(box);
    function setSurface(k) {
      surf = k;
      sky.setAttribute('fill', SURF[k].sky); ground1.setAttribute('fill', SURF[k].fill);
      deco.forEach((d) => { d.textContent = SURF[k].deco; d.setAttribute('fill', k === 'snow' ? '#9fc6e6' : '#fff'); });
      say('עכשיו על ' + SURF[k].name + '. ' + (lift ? 'כרית האוויר מרימה את הרחפת, אז גם כאן היא מחליקה בקלות!' : 'נסו לנסוע עם המפוח כבוי, ואחר כך עם המפוח דולק.'));
    }
    loop(box, (dt, t) => {
      hover += ((lift ? 1 : 0) - hover) * Math.min(1, dt * 3);
      fanA = (fanA + (thrust ? 900 : 0) * dt) % 360;
      blade.setAttribute('transform', 'translate(203,-110) rotate(' + fanA.toFixed(0) + ')');
      liftFan.setAttribute('x1', 272 - 14 * Math.cos(t * (lift ? 25 : 0))); liftFan.setAttribute('x2', 272 + 14 * Math.cos(t * (lift ? 25 : 0)));
      // friction: tiny on an air cushion, big when the hull touches the ground
      const friction = hover > 0.6 ? 0.25 : SURF[surf].drag;
      const force = thrust ? 120 : 0;
      v += (force - friction * v) * dt;
      if (!thrust && hover < 0.6 && v < 4) v = Math.max(0, v - 30 * dt);
      x += v * dt;
      const lifted = hover * 18;
      const y = ground - lifted;
      craft.setAttribute('transform', 'translate(0,' + (y - (hover < 0.6 && surf === 'water' ? -6 : 0)).toFixed(1) + ')');
      skirt.setAttribute('d', 'M222 -36 H408 Q414 ' + (-12 + lifted * 0.2) + ' 400 0 H230 Q216 ' + (-12 + lifted * 0.2) + ' 222 -36 Z');
      // scenery moves backwards as we move forward
      deco.forEach((d, i) => d.setAttribute('x', (((i * 75 - x) % 675) + 675) % 675 - 40));
      flagEls.forEach((f, i) => f.setAttribute('x', (((i * 160 - x * 1) % 640) + 640) % 640 - 20));
      // air under the cushion escaping at the sides
      cushion.innerHTML = '';
      if (hover > 0.2) for (let k = 0; k < 6; k++) {
        const u = ((t * 1.6 + k / 6) % 1);
        s('circle', { cx: 230 - u * 40, cy: ground - 4, r: 3 + u * 4, fill: '#ffffff', opacity: (1 - u) * 0.8 }, cushion);
        s('circle', { cx: 400 + u * 40, cy: ground - 4, r: 3 + u * 4, fill: '#ffffff', opacity: (1 - u) * 0.8 }, cushion);
      }
      // air pushed backwards by the thrust fan
      if (thrust && Math.random() < dt * 30) puffs.push({ x: 175, y: y - 110 + (Math.random() - 0.5) * 40, life: 1 });
      backAir.innerHTML = '';
      for (let i = puffs.length - 1; i >= 0; i--) {
        const p = puffs[i]; p.x -= 260 * dt; p.life -= dt * 1.3;
        if (p.life <= 0) { puffs.splice(i, 1); continue; }
        s('line', { x1: p.x, y1: p.y, x2: p.x + 18, y2: p.y, stroke: '#7fb3ff', 'stroke-width': 4, 'stroke-linecap': 'round', opacity: p.life }, backAir);
      }
      pushArrows.setAttribute('opacity', thrust ? 1 : 0);
      speedTxt.textContent = 'מהירות: ' + Math.round(v / 3) + ' 🏁';
      if (thrust && hover < 0.6 && v < 22 && t > 1 && !sawStuck && surf !== 'water') {
        sawStuck = true;
        say('המאוורר דוחף, אבל הרחפת {{כמעט לא זזה}}: הגחון נוגע ב' + SURF[surf].name + ' ו{{החיכוך}} עוצר אותה. הדליקו את מפוח ההרמה!', 'bad');
      }
      if (thrust && hover > 0.9 && v > 200 && !sawGlide) {
        sawGlide = true;
        say('🚀 עכשיו היא טסה! כרית האוויר {{מרימה}} את הרחפת, כמעט אין חיכוך, והאוויר שנדחף אחורה {{דוחף אותה קדימה}}. פעולה ותגובה!', 'good');
      }
      if (sawGlide && !finished) { finished = true; celebrate(); done(); GS.showAfter(); }
    });
    box.appendChild(svg);
    const c = controls();
    const lb = btn('🌀 מפוח הרמה: כבוי', () => {
      lift = !lift; lb.textContent = '🌀 מפוח הרמה: ' + (lift ? 'דולק' : 'כבוי'); lb.classList.toggle('primary', lift); lb.classList.toggle('ghost', !lift);
      say(lift ? 'המפוח מכניס אוויר {{בלחץ}} מתחת לגחון. נוצרת {{כרית אוויר}}, והרחפת {{מרחפת}} מעט מעל ה' + SURF[surf].name + '.' : 'המפוח כבוי: הרחפת יושבת על ה' + SURF[surf].name + '.');
    });
    const tb = btn('💨 מאוורר דחף: כבוי', () => {
      thrust = !thrust; tb.textContent = '💨 מאוורר דחף: ' + (thrust ? 'דולק' : 'כבוי'); tb.classList.toggle('primary', thrust); tb.classList.toggle('ghost', !thrust);
      if (!thrust && hover > 0.6 && v > 60) say('כיבינו את הדחף, אבל הרחפת {{ממשיכה להחליק}} עוד הרבה: על כרית אוויר כמעט אין חיכוך שיעצור אותה. לכן קשה לעצור רחפת!');
    });
    c.appendChild(lb); c.appendChild(tb);
    c.appendChild(seg(Object.keys(SURF).map((k) => ({ t: SURF[k].t, v: k })), 'water', setSurface));
    box.appendChild(c);
    setSurface('water');
    say('לרחפת יש שני מנועים: {{מפוח הרמה}} ו{{מאוורר דחף}}. נסו כל אחד לבד, ואז את שניהם יחד. ונסו משטחים שונים!');
  });

  // =====================================================================
  // 💿 The CD hovercraft from class: balloon air under the CD makes it glide
  // =====================================================================
  GS.sim('cdHover', (box, g, done) => {
    const W = 600, H = 300;
    const svg = svgBox(W, H);
    s('rect', { x: 0, y: 0, width: W, height: H, rx: 24, fill: '#c89a62' }, svg);
    for (let i = 0; i < 7; i++) s('line', { x1: 0, y1: 20 + i * 42, x2: W, y2: 20 + i * 42, stroke: '#b5874f', 'stroke-width': 2 }, svg);
    const marks = s('g', {}, svg);
    for (let i = 1; i < 6; i++) { s('line', { x1: 60 + i * 95, y1: 255, x2: 60 + i * 95, y2: 275, stroke: '#fff', 'stroke-width': 3 }, marks); text(marks, 60 + i * 95, 288, String(i * 20) + ' ס״מ', { 'font-size': 12, fill: '#fff', 'font-weight': 700 }); }
    const trail = s('line', { x1: 60, y1: 150, x2: 60, y2: 150, stroke: '#fff', 'stroke-width': 3, 'stroke-dasharray': '6 6', opacity: 0.7 }, svg);
    const ring = s('g', {}, svg);
    const cd = s('g', {}, svg);
    s('circle', { cx: 0, cy: 0, r: 48, fill: '#e6ebf2', stroke: '#b8c2cf', 'stroke-width': 3 }, cd);
    s('circle', { cx: 0, cy: 0, r: 40, fill: 'url(#cdShine)' }, cd);
    s('circle', { cx: 0, cy: 0, r: 10, fill: '#c89a62', stroke: '#b8c2cf', 'stroke-width': 2 }, cd);
    s('circle', { cx: 0, cy: 0, r: 13, fill: '#4cc96b' }, cd);
    const balloon = s('circle', { cx: 0, cy: 0, r: 0, fill: '#ff5d73', opacity: 0.9 }, cd);
    const defs = s('defs', {}, svg);
    const lg = s('linearGradient', { id: 'cdShine', x1: '0', y1: '0', x2: '1', y2: '1' }, defs);
    [['0%', '#ffd6f0'], ['33%', '#c8f0ff'], ['66%', '#fff3b0'], ['100%', '#d8ffd6']].forEach((st) => s('stop', { offset: st[0], 'stop-color': st[1] }, lg));
    let air = 0, open = false, x = 60, v = 0, startX = 60, moving = false, withAir = null, withoutAir = null;
    const say = message(box);
    function draw() { balloon.setAttribute('r', (air * 34).toFixed(1)); cd.setAttribute('transform', 'translate(' + x.toFixed(1) + ',150)'); trail.setAttribute('x2', x.toFixed(1)); }
    loop(box, (dt, t) => {
      const cushion = open && air > 0;
      if (cushion) air = Math.max(0, air - dt * 0.09);
      ring.innerHTML = '';
      if (cushion) for (let k = 0; k < 2; k++) { const u = (t * 1.4 + k / 2) % 1; s('circle', { cx: x, cy: 150, r: 50 + u * 22, fill: 'none', stroke: '#fff', 'stroke-width': 3, opacity: (1 - u) * 0.8 }, ring); }
      if (moving) {
        const friction = cushion ? 0.18 : 6;
        v -= v * friction * dt; if (!cushion) v -= 60 * dt;
        if (v <= 2) { v = 0; moving = false; report(cushion); }
        x += v * dt;
        if (x > 545) { x = 545; v = 0; moving = false; report(cushion); }
      }
      draw();
    });
    function report(cushion) {
      const dist = Math.round((x - startX) / 4.75);
      if (cushion) withAir = Math.max(withAir || 0, dist); else withoutAir = dist;
      say(cushion
        ? 'וואו! הדיסק החליק ' + dist + ' ס״מ על {{כרית אוויר}}. האוויר מהבלון יוצא מתחת לדיסק ומרים אותו מעט, כך שכמעט אין חיכוך.' + (withoutAir != null ? ' ובלי אוויר הוא החליק רק ' + withoutAir + ' ס״מ!' : ' נסו עכשיו בלי אוויר (סוגרים את הפקק) ומשווים.')
        : 'בלי כרית אוויר הדיסק {{משתפשף בשולחן}} ועוצר אחרי ' + dist + ' ס״מ בלבד. זה {{החיכוך}}.' + (withAir != null ? ' עם אוויר הוא הגיע ל-' + withAir + ' ס״מ!' : ''), cushion ? 'good' : '');
      if (withAir != null && withoutAir != null && withAir > withoutAir) { celebrate(); done(); GS.showAfter(); }
    }
    box.appendChild(svg);
    const c = controls();
    c.appendChild(btn('🎈 מנפחים בלון', () => { air = Math.min(1, air + 0.35); draw(); say('הבלון מתמלא באוויר. כשהפקק סגור, האוויר נשאר בבלון.'); }));
    const ob = btn('🔓 פותחים את הפקק', () => {
      open = !open; ob.textContent = open ? '🔒 סוגרים את הפקק' : '🔓 פותחים את הפקק';
      if (open && air > 0) say('האוויר יוצא מהבלון, דרך החור, {{אל מתחת לדיסק}}. הדיסק מרחף על שכבה דקה של אוויר! עכשיו נותנים דחיפה קטנה.');
      else if (open) say('הבלון ריק… קודם מנפחים!');
    });
    c.appendChild(ob);
    c.appendChild(btn('👉 דחיפה קטנה', () => { if (moving) return; if (x > 400) x = 60; startX = x; v = 260; moving = true; }, 'primary'));
    c.appendChild(btn('🔄 מתחילים מחדש', () => { x = 60; v = 0; moving = false; air = 0; open = false; ob.textContent = '🔓 פותחים את הפקק'; draw(); say('דיסק, פקק של בקבוק ספורט, ובלון. מנפחים, פותחים את הפקק ודוחפים.'); }));
    box.appendChild(c);
    draw();
    say('הרחפת שהכנו בחוג: דיסק, פקק של בקבוק ספורט ובלון. מנפחים, פותחים את הפקק ודוחפים. ואז משווים: איך זה בלי אוויר?');
  });

  // =====================================================================
  // Drawings
  // =====================================================================
  GS.art.hovercraft = () => '<svg viewBox="0 0 320 200" class="art-svg"><rect width="320" height="200" rx="20" fill="#cfeaff"/>' +
    '<rect y="150" width="320" height="50" fill="#3f8cff"/>' +
    '<g fill="#fff" opacity=".9"><circle cx="70" cy="146" r="6"/><circle cx="58" cy="148" r="4"/><circle cx="252" cy="146" r="6"/><circle cx="264" cy="148" r="4"/></g>' +
    '<path d="M78 112 H244 Q250 128 238 138 H86 Q72 128 78 112 Z" fill="#222"/>' +
    '<rect x="84" y="86" width="150" height="28" rx="10" fill="#ff5d3b"/><rect x="150" y="58" width="70" height="30" rx="9" fill="#bfe3ff" stroke="#ff5d3b" stroke-width="4"/>' +
    '<rect x="60" y="34" width="10" height="56" rx="4" fill="#444"/><circle cx="65" cy="44" r="24" fill="none" stroke="#444" stroke-width="5"/><rect x="62" y="22" width="6" height="44" rx="3" fill="#888"/>' +
    '<g stroke="#2f66c0" stroke-width="4"><line x1="36" y1="44" x2="8" y2="44"/></g><polygon points="4,44 16,37 16,51" fill="#2f66c0"/>' +
    '<g stroke="#e24b4b" stroke-width="4"><line x1="250" y1="70" x2="300" y2="70"/></g><polygon points="306,70 294,63 294,77" fill="#e24b4b"/>' +
    '<g stroke="#ffffff" stroke-width="3"><line x1="110" y1="140" x2="110" y2="148"/><line x1="160" y1="140" x2="160" y2="148"/><line x1="210" y1="140" x2="210" y2="148"/></g>' +
    '<text x="160" y="175" font-size="13" text-anchor="middle" fill="#fff" font-weight="700">כרית אוויר</text>' +
    '<text x="40" y="20" font-size="12" text-anchor="middle" fill="#2f66c0">דחף</text></svg>';

  GS.art.cd = () => '<svg viewBox="0 0 320 200" class="art-svg"><rect width="320" height="200" rx="20" fill="#f6efe3"/>' +
    '<rect y="150" width="320" height="50" fill="#c89a62"/>' +
    '<ellipse cx="160" cy="140" rx="90" ry="14" fill="#e6ebf2" stroke="#b8c2cf" stroke-width="3"/>' +
    '<rect x="148" y="112" width="24" height="24" rx="4" fill="#4cc96b"/><circle cx="160" cy="76" r="40" fill="#ff5d73"/>' +
    '<g fill="#fff" opacity=".9"><circle cx="62" cy="148" r="5"/><circle cx="258" cy="148" r="5"/><circle cx="50" cy="150" r="3"/><circle cx="270" cy="150" r="3"/></g>' +
    '<text x="250" y="80" font-size="13" text-anchor="middle">בלון</text><text x="215" y="125" font-size="13" text-anchor="middle">פקק</text>' +
    '<text x="70" y="125" font-size="13" text-anchor="middle">דיסק</text><text x="160" y="180" font-size="13" text-anchor="middle" fill="#fff" font-weight="700">אוויר יוצא מתחת לדיסק</text></svg>';
})();
