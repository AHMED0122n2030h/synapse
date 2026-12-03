/* SYNAPSE live dashboard — custom canvas charts fed by a simulated local data stream. */
(function () {
  'use strict';
  const SYN = window.SYN;
  const $ = (id) => document.getElementById(id);
  const cAct = $('chartActivity'); if (!cAct) return;
  const INK = '#080808', GRAY = 'rgba(8,8,8,.18)', LIME = '#C8FF00', MONO = '500 10px "IBM Plex Mono",monospace';

  const RANGES = { '1H': { n: 60, label: ['-60m', '-30m', 'NOW'], every: 1100, vol: 9 }, '24H': { n: 48, label: ['-24h', '-12h', 'NOW'], every: 1600, vol: 14 }, '7D': { n: 42, label: ['-7d', '-3d', 'NOW'], every: 2200, vol: 18 } };
  const S = { range: '1H', series: [], disp: [], eff: 91, effD: 0, wf: 128, wfD: 0, wfMin: 0, bars: [], barsD: [], live: true, hover: -1 };
  const CATS = [['REPORTS', 412], ['SUMMARIES', 688], ['DRAFTS', 297], ['MODELS', 154]];
  const EVENTS = ['Workflow "Weekly Report" completed', 'Context map built from 214 documents', 'Anomaly flagged in Q3 revenue series', 'Draft generated: launch brief', 'Pipeline "Invoice Intake" started', '38 records normalised', 'Summary exported to workspace', 'Model run converged in 4.2s'];

  function seed() {
    const R = RANGES[S.range]; S.series = []; let v = 55 + Math.random() * 15;
    for (let i = 0; i < R.n; i++) { v = SYN.clamp(v + (Math.random() - 0.5) * R.vol * 1.6, 18, 96); S.series.push(v); }
    S.disp = S.series.slice();
  }
  S.bars = CATS.map((c) => c[1]); S.barsD = S.bars.slice(); S.effD = S.eff;
  seed();

  const tl = $('timeline');
  function addEvent() {
    const li = document.createElement('li'), d = new Date();
    const b = document.createElement('b'); b.textContent = d.toTimeString().slice(0, 8);
    const s = document.createElement('span'); s.textContent = EVENTS[(Math.random() * EVENTS.length) | 0];
    li.append(b, s); tl.prepend(li); while (tl.children.length > 6) tl.lastChild.remove();
  }
  for (let i = 0; i < 4; i++) addEvent();

  function tick() {
    const R = RANGES[S.range], last = S.series[S.series.length - 1];
    S.series.push(SYN.clamp(last + (Math.random() - 0.48) * R.vol * 1.6, 18, 96)); S.series.shift();
    S.eff = SYN.clamp(S.eff + (Math.random() - 0.5) * 1.6, 82, 99);
    const dwf = Math.random() < 0.55 ? 1 : Math.random() < 0.5 ? -1 : 0;
    S.wf = Math.max(90, S.wf + dwf); S.wfMin += dwf > 0 ? dwf : 0;
    const k = (Math.random() * S.bars.length) | 0; S.bars[k] += 1 + ((Math.random() * 4) | 0);
    $('wfDelta').textContent = '+' + S.wfMin + ' THIS SESSION';
    if (Math.random() < 0.45) addEvent();
  }
  let timer = 0;
  function startTimer() { clearInterval(timer); if (S.live && !SYN.reduced && vis) timer = setInterval(tick, RANGES[S.range].every); }
  let vis = false;

  const ease = (a, b, k) => a + (b - a) * k;
  const sceneA = SYN.register({ el: cAct, render(ctx, w, h) {
    ctx.clearRect(0, 0, w, h);
    const n = S.series.length, padL = 8, padB = 22, padT = 18, cw = w - padL * 2, ch = h - padB - padT, step = cw / n;
    for (let i = 0; i < n; i++) S.disp[i] = ease(S.disp[i] || 0, S.series[i], 0.2);
    const lp = SYN.localPointer(cAct); S.hover = lp.active ? SYN.clamp(Math.floor((lp.x - padL) / step), 0, n - 1) : -1;
    ctx.strokeStyle = GRAY; ctx.lineWidth = 1; ctx.beginPath();
    [0, 0.5, 1].forEach((f) => { const y = padT + ch * f; ctx.moveTo(padL, y); ctx.lineTo(w - padL, y); }); ctx.stroke();
    for (let i = 0; i < n; i++) {
      const v = S.disp[i], x = padL + i * step + step / 2, y = padT + ch * (1 - v / 100), hot = i === S.hover || i === n - 1;
      ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1, step * 0.42); ctx.globalAlpha = hot ? 1 : 0.28 + (v / 100) * 0.55;
      ctx.beginPath(); ctx.moveTo(x, padT + ch); ctx.lineTo(x, y); ctx.stroke();
      if (v > 82) { ctx.globalAlpha = 1; ctx.fillStyle = LIME; ctx.fillRect(x - step * 0.21, y - 4, Math.max(2, step * 0.42), 4); }
    }
    ctx.globalAlpha = 1; ctx.fillStyle = INK; ctx.font = MONO;
    const R = RANGES[S.range];
    ctx.fillText(R.label[0], padL, h - 6); ctx.textAlign = 'center'; ctx.fillText(R.label[1], w / 2, h - 6); ctx.textAlign = 'right'; ctx.fillText(R.label[2], w - padL, h - 6); ctx.textAlign = 'left';
    const idx = S.hover >= 0 ? S.hover : n - 1;
    ctx.fillText((S.hover >= 0 ? 'T' + (idx - n + 1) : 'LIVE') + ' · ' + Math.round(S.series[idx] * 12.4) + ' OPS/S', padL, 11);
  } });

  const cG = $('chartGauge'), cB = $('chartBars');
  SYN.register({ el: cG, render(ctx, w, h) {
    ctx.clearRect(0, 0, w, h); S.effD = ease(S.effD, S.eff, 0.08); $('effVal').textContent = S.effD.toFixed(1);
    const cx = w / 2, cy = h * 0.9, R = Math.min(w / 2 - 10, h * 0.85), N = 40;
    for (let i = 0; i < N; i++) {
      const a = Math.PI + (i / (N - 1)) * Math.PI, on = i / (N - 1) <= (S.effD - 70) / 30;
      ctx.strokeStyle = on ? INK : GRAY; ctx.lineWidth = on ? 3 : 2;
      const r1 = R * (on ? 0.72 : 0.78), r2 = R;
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); ctx.stroke();
    }
    ctx.fillStyle = INK; ctx.font = MONO; ctx.textAlign = 'left'; ctx.fillText('70', cx - R, cy + 12); ctx.textAlign = 'right'; ctx.fillText('100', cx + R, cy + 12); ctx.textAlign = 'left';
  } });
  SYN.register({ el: cB, render(ctx, w, h) {
    ctx.clearRect(0, 0, w, h); const max = Math.max(...S.bars) * 1.1, rowH = h / CATS.length;
    S.bars.forEach((v, i) => {
      S.barsD[i] = ease(S.barsD[i], v, 0.1);
      const y = i * rowH + 6, bw = (w - 8) * (S.barsD[i] / max);
      ctx.fillStyle = INK; ctx.fillRect(0, y + 14, bw, rowH - 26);
      ctx.fillStyle = LIME; ctx.fillRect(bw - 5, y + 14, 5, rowH - 26);
      ctx.fillStyle = INK; ctx.font = MONO; ctx.fillText(CATS[i][0], 0, y + 9); ctx.textAlign = 'right'; ctx.fillText(Math.round(S.barsD[i]), w, y + 9); ctx.textAlign = 'left';
    });
  } });

  // counters ease toward the live value
  const wfEl = $('wfVal');
  function wfLoop() { S.wfD = ease(S.wfD, S.wf, 0.1); wfEl.textContent = Math.round(S.wfD); if (vis && !SYN.reduced && Math.abs(S.wfD - S.wf) > 0.05 || (vis && S.live && !SYN.reduced)) requestAnimationFrame(wfLoop); }
  wfEl.textContent = S.wf; S.wfD = S.wf;
  const dashEl = document.getElementById('dashboard');
  new IntersectionObserver((e) => {
    const was = vis; vis = e[0].isIntersecting;
    if (vis && !was) { startTimer(); wfLoop(); }
    if (!vis) clearInterval(timer);
  }).observe(dashEl);

  document.querySelectorAll('[data-range]').forEach((b) => b.addEventListener('click', () => {
    S.range = b.dataset.range; document.querySelectorAll('[data-range]').forEach((x) => x.classList.toggle('is-active', x === b));
    seed(); startTimer(); SYN.renderAll();
  }));
  const tg = $('dashToggle');
  tg.addEventListener('click', () => {
    S.live = !S.live; tg.setAttribute('aria-pressed', S.live); tg.textContent = S.live ? 'Pause live feed' : 'Resume live feed';
    if (S.live) startTimer(); else clearInterval(timer);
  });
  SYN.dashboardTick = () => { tick(); SYN.renderAll(); };
})();
