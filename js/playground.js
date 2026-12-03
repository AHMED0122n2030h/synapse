/* SYNAPSE computational playground — one shared particle set, three behaviours.
   Switching modes morphs the same particles: network -> flow -> grid. */
(function () {
  'use strict';
  const SYN = window.SYN;
  const canvas = document.getElementById('pgCanvas');
  if (!canvas) return;
  const DEF = { density: 140, complexity: 120, intensity: 50, color: 60, geom: 'points', mode: 'network' };
  const P = Object.assign({}, DEF);
  let ps = [], W = 0, H = 0, homes = [];

  const $ = (id) => document.getElementById(id);
  function mkParticle() { return { x: Math.random() * W, y: Math.random() * H, vx: 0, vy: 0, a: Math.random() * 6.28 }; }
  function layoutHomes() {
    const n = ps.length, aspect = W / Math.max(1, H), cols = Math.max(2, Math.round(Math.sqrt(n * aspect))), rows = Math.ceil(n / cols);
    const mx = W * 0.08, my = H * 0.1, gw = (W - mx * 2) / Math.max(1, cols - 1), gh = (H * 0.78 - my) / Math.max(1, rows - 1);
    homes = ps.map((_, i) => ({ x: mx + (i % cols) * gw, y: my + Math.floor(i / cols) * gh, c: i % cols, r: Math.floor(i / cols) }));
    homes.cols = cols; homes.rows = rows;
  }
  function setCount() {
    const n = Math.round(P.density * SYN.quality);
    while (ps.length < n) ps.push(mkParticle());
    if (ps.length > n) ps.length = n;
    layoutHomes();
  }
  const col = (a) => 'rgba(200,255,0,' + (a * (0.25 + 0.75 * P.color / 100)).toFixed(3) + ')';
  const pap = (a) => 'rgba(243,242,237,' + a.toFixed(3) + ')';

  function network(ctx, dt, t, lp, sp) {
    const D = P.complexity, D2 = D * D;
    ctx.clearRect(0, 0, W, H);
    for (const p of ps) {
      p.a += (Math.random() - 0.5) * 0.3;
      p.vx += Math.cos(p.a) * 0.05 * sp; p.vy += Math.sin(p.a) * 0.05 * sp;
      if (lp.active) { const dx = lp.x - p.x, dy = lp.y - p.y, d = Math.hypot(dx, dy) || 1; if (d < 180) { p.vx += dx / d * 0.18; p.vy += dy / d * 0.18; } }
      p.vx *= 0.95; p.vy *= 0.95; p.x += p.vx * (0.6 + sp); p.y += p.vy * (0.6 + sp);
      if (p.x < 0) p.x = W; else if (p.x > W) p.x = 0; if (p.y < 0) p.y = H; else if (p.y > H) p.y = 0;
    }
    ctx.lineWidth = P.geom === 'lines' ? 1.6 : 1;
    for (let i = 0; i < ps.length; i++) {
      const a = ps[i]; let near = 0, n1 = null, n2 = null;
      for (let j = i + 1; j < ps.length; j++) {
        const b = ps[j], dx = a.x - b.x; if (dx > D || dx < -D) continue;
        const dy = a.y - b.y, d2 = dx * dx + dy * dy;
        if (d2 < D2) {
          const q = 1 - Math.sqrt(d2) / D;
          ctx.strokeStyle = q > 0.55 ? col(q) : pap(q * 0.3);
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          if (P.geom === 'poly' && near < 2) { if (!n1) n1 = b; else n2 = b; near++; }
        }
      }
      if (n1 && n2) { ctx.fillStyle = col(0.09); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(n1.x, n1.y); ctx.lineTo(n2.x, n2.y); ctx.closePath(); ctx.fill(); }
    }
    if (P.geom !== 'lines') { ctx.fillStyle = pap(0.85); for (const p of ps) ctx.fillRect(p.x - 1.2, p.y - 1.2, 2.4, 2.4); }
  }

  function flow(ctx, dt, t, lp, sp) {
    ctx.fillStyle = 'rgba(8,8,8,0.14)'; ctx.fillRect(0, 0, W, H);
    const sc = 0.0015 + (P.complexity / 260) * 0.0065;
    for (const p of ps) {
      const ang = SYN.noise(p.x * sc + t * 0.05, p.y * sc) * 6.5;
      p.vx += (Math.cos(ang) * 1.6 * (0.3 + sp) - p.vx) * 0.12; p.vy += (Math.sin(ang) * 1.6 * (0.3 + sp) - p.vy) * 0.12;
      if (lp.active) { const dx = p.x - lp.x, dy = p.y - lp.y, d = Math.hypot(dx, dy) || 1; if (d < 130) { p.vx += dx / d * 1.1; p.vy += dy / d * 1.1; } }
      const ox = p.x, oy = p.y; p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > W || p.y < 0 || p.y > H) { p.x = Math.random() * W; p.y = Math.random() * H; continue; }
      const sp2 = Math.hypot(p.vx, p.vy);
      if (P.geom === 'points') { ctx.fillStyle = sp2 > 1.7 ? col(0.9) : pap(0.55); ctx.fillRect(p.x, p.y, 1.8, 1.8); }
      else if (P.geom === 'lines') { ctx.strokeStyle = sp2 > 1.7 ? col(0.8) : pap(0.4); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(ox - p.vx * 4, oy - p.vy * 4); ctx.lineTo(p.x, p.y); ctx.stroke(); }
      else { const a = Math.atan2(p.vy, p.vx); ctx.fillStyle = sp2 > 1.7 ? col(0.7) : pap(0.4); ctx.beginPath(); ctx.moveTo(p.x + Math.cos(a) * 6, p.y + Math.sin(a) * 6); ctx.lineTo(p.x + Math.cos(a + 2.4) * 4, p.y + Math.sin(a + 2.4) * 4); ctx.lineTo(p.x + Math.cos(a - 2.4) * 4, p.y + Math.sin(a - 2.4) * 4); ctx.fill(); }
    }
  }

  function matrix(ctx, dt, t, lp, sp) {
    ctx.clearRect(0, 0, W, H);
    const freq = 0.02 + P.complexity / 260 * 0.09, amp = 6 + sp * 26;
    const z = [];
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i], h = homes[i];
      const wave = Math.sin(h.c * freq * 6 + t * (0.6 + sp * 2)) * Math.cos(h.r * freq * 6 - t * (0.5 + sp));
      let tx = h.x + wave * amp * 0.5, ty = h.y + wave * amp;
      if (lp.active) { const dx = tx - lp.x, dy = ty - lp.y, d = Math.hypot(dx, dy) || 1; if (d < 150) { const f = (1 - d / 150) * 38; tx += dx / d * f; ty += dy / d * f; } }
      p.x += (tx - p.x) * 0.12; p.y += (ty - p.y) * 0.12; z[i] = wave;
    }
    const cols = homes.cols;
    if (P.geom === 'poly') {
      for (let i = 0; i < ps.length; i++) {
        const h = homes[i]; if (h.c >= cols - 1) continue;
        const a = ps[i], b = ps[i + 1], c = ps[i + cols + 1], d = ps[i + cols]; if (!c || !d) continue;
        const v = (z[i] + 1) / 2; ctx.fillStyle = v > 0.7 ? col(0.55 * v) : pap(0.04 + v * 0.16);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath(); ctx.fill();
      }
    } else if (P.geom === 'lines') {
      ctx.lineWidth = 1;
      for (let i = 0; i < ps.length; i++) {
        const h = homes[i], a = ps[i], v = (z[i] + 1) / 2; ctx.strokeStyle = v > 0.65 ? col(0.85) : pap(0.2);
        ctx.beginPath();
        if (h.c < cols - 1 && ps[i + 1]) { ctx.moveTo(a.x, a.y); ctx.lineTo(ps[i + 1].x, ps[i + 1].y); }
        if (ps[i + cols]) { ctx.moveTo(a.x, a.y); ctx.lineTo(ps[i + cols].x, ps[i + cols].y); }
        ctx.stroke();
      }
    } else {
      for (let i = 0; i < ps.length; i++) { const v = (z[i] + 1) / 2, r = 1 + v * 3.2; ctx.fillStyle = v > 0.65 ? col(0.95) : pap(0.55); ctx.beginPath(); ctx.arc(ps[i].x, ps[i].y, r, 0, 6.283); ctx.fill(); }
    }
  }

  const scene = SYN.register({
    el: canvas,
    onResize(w, h) { W = w; H = h; if (!ps.length) setCount(); else layoutHomes(); ps.forEach((p) => { if (p.x > W) p.x = Math.random() * W; if (p.y > H) p.y = Math.random() * H; }); },
    render(ctx, w, h, dt, t) {
      const lp = SYN.localPointer(canvas), sp = P.intensity / 100;
      (P.mode === 'network' ? network : P.mode === 'flow' ? flow : matrix)(ctx, dt, t, lp, sp);
      // mode readout (data-driven label)
      ctx.font = '500 10px "IBM Plex Mono",monospace'; ctx.fillStyle = pap(0.5);
      ctx.fillText(P.mode.toUpperCase() + ' · N=' + ps.length + ' · ' + P.geom.toUpperCase(), 14, 22);
    }
  });
  scene.onShow = () => { scene._drawnReduced = false; };

  function setMode(m) {
    P.mode = m;
    document.querySelectorAll('.pg-mode').forEach((b) => { const on = b.dataset.mode === m; b.classList.toggle('is-active', on); b.setAttribute('aria-selected', on); });
    scene._ctx.clearRect(0, 0, W, H);
    SYN.renderAll();
  }
  function setGeom(g) {
    P.geom = g;
    document.querySelectorAll('[data-geom]').forEach((b) => b.classList.toggle('is-active', b.dataset.geom === g));
    SYN.renderAll();
  }
  const bind = (id, out, key, after) => {
    const el = $(id); el.addEventListener('input', () => { P[key] = +el.value; $(out).textContent = el.value; after && after(); SYN.renderAll(); });
  };
  bind('ctlDensity', 'outDensity', 'density', setCount);
  bind('ctlComplexity', 'outComplexity', 'complexity');
  bind('ctlIntensity', 'outIntensity', 'intensity');
  bind('ctlColor', 'outColor', 'color');
  document.querySelectorAll('.pg-mode').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
  document.querySelectorAll('[data-geom]').forEach((b) => b.addEventListener('click', () => setGeom(b.dataset.geom)));
  const tabs = [...document.querySelectorAll('.pg-mode')];
  tabs.forEach((b, i) => b.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length]; n.focus(); setMode(n.dataset.mode); }
  }));
  $('pgReset').addEventListener('click', () => {
    Object.assign(P, DEF);
    [['ctlDensity', 'outDensity', 'density'], ['ctlComplexity', 'outComplexity', 'complexity'], ['ctlIntensity', 'outIntensity', 'intensity'], ['ctlColor', 'outColor', 'color']]
      .forEach(([i, o, k]) => { $(i).value = DEF[k]; $(o).textContent = DEF[k]; });
    ps = []; setCount(); setGeom('points'); setMode('network');
  });
  SYN.pg = { P, setMode };
})();
