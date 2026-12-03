/* SYNAPSE process — one particle stream flows through four behaviours:
   INPUT (chaos) -> PROCESS (wiring) -> INTELLIGENCE (clusters) -> OUTPUT (ordered lattice). */
(function () {
  'use strict';
  const SYN = window.SYN, LIME = '200,255,0', PAPER = '243,242,237';
  const cv = document.getElementById('procCanvas'); if (!cv) return;
  const btns = [...document.querySelectorAll('[data-stage]')];
  const names = ['INPUT', 'PROCESS', 'INTELLIGENCE', 'OUTPUT'];
  let stage = 0, ps = [], hold = 0, W = 0, H = 0;

  function spawn(p, fresh) { p.x = fresh ? Math.random() * W : -5; p.y = Math.random() * H * 0.8 + H * 0.1; p.vy = 0; p.s = 0.6 + Math.random() * 0.8; p.l = (Math.random() * 6) | 0; p.c = (Math.random() * 3) | 0; }
  function build(w, h) { W = w; H = h; const n = Math.round(200 * SYN.quality); ps = []; for (let i = 0; i < n; i++) { const p = {}; spawn(p, true); ps.push(p); } }

  function setStage(i, manual) {
    stage = i; if (manual) hold = 10;
    btns.forEach((b, k) => { b.classList.toggle('is-active', k === i); b.setAttribute('aria-current', k === i ? 'step' : 'false'); });
    SYN.wake();
  }
  btns.forEach((b, i) => b.addEventListener('click', () => setStage(i, true)));

  let cycle = 0;
  SYN.register({ el: cv, onResize: build, render(ctx, w, h, dt, t) {
    if (w !== W) build(w, h);
    if (!SYN.reduced) { cycle += dt; if (hold > 0) hold -= dt; else if (cycle > 4) { cycle = 0; setStage((stage + 1) % 4, false); } }
    ctx.clearRect(0, 0, w, h);
    const zw = w / 4, lanes = 6, ch = [[0.5, 0.3], [0.5, 0.7], [0.5, 0.5]];
    // zones
    ctx.fillStyle = 'rgba(' + LIME + ',.05)'; ctx.fillRect(stage * zw, 0, zw, h);
    ctx.font = '500 10px "IBM Plex Mono",monospace';
    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = 'rgba(' + PAPER + ',.12)'; ctx.beginPath(); ctx.moveTo(i * zw, 0); ctx.lineTo(i * zw, h); ctx.stroke();
      ctx.fillStyle = i === stage ? 'rgb(' + LIME + ')' : 'rgba(' + PAPER + ',.4)'; ctx.fillText(zw < 130 ? '0' + (i + 1) : '0' + (i + 1) + ' ' + names[i], i * zw + 10, 18);
    }
    for (const p of ps) {
      const z = Math.min(3, Math.floor(p.x / zw)), boost = z === stage ? 0.5 : 1;
      p.x += p.s * 52 * dt * boost * (SYN.reduced ? 0 : 1);
      if (z === 0) { p.vy += (Math.random() - 0.5) * 0.7; }
      else if (z === 1) { const ty = H * (0.18 + (p.l / (lanes - 1)) * 0.66); p.vy += (ty - p.y) * 0.02; }
      else if (z === 2) { const c = ch[p.c], cx = 2 * zw + zw * c[0], cy = H * c[1] + Math.sin(t + p.c * 2) * 16; p.vy += (cy - p.y) * 0.025; p.x += (cx - p.x) * 0.004; }
      else { const ty = H * (0.2 + (p.l / (lanes - 1)) * 0.62); p.vy += (ty - p.y) * 0.06; }
      p.vy *= 0.9; p.y += p.vy;
      if (p.x > w + 4) spawn(p, false);
    }
    // wiring in zones 1-2
    ctx.lineWidth = 1;
    for (let i = 0; i < ps.length; i++) { const a = ps[i], za = Math.floor(a.x / zw); if (za !== 1 && za !== 2) continue;
      for (let j = i + 1; j < ps.length; j++) { const b = ps[j]; if (Math.floor(b.x / zw) !== za) continue; const dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy, lim = za === 2 ? 1500 : 1100;
        if (d2 < lim) { ctx.strokeStyle = 'rgba(' + (za === 2 ? LIME : PAPER) + ',' + ((1 - d2 / lim) * (za === 2 ? 0.55 : 0.3)).toFixed(3) + ')'; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); } } }
    for (const p of ps) {
      const z = Math.min(3, Math.floor(p.x / zw)), out = z === 3, on = z === stage;
      ctx.fillStyle = out || (z === 2 && p.c === 0) ? 'rgba(' + LIME + ',' + (on ? 1 : 0.7) + ')' : 'rgba(' + PAPER + ',' + (on ? 0.9 : 0.45) + ')';
      const s = out ? 3 : 2.2; ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
    }
    ctx.fillStyle = 'rgba(' + PAPER + ',.5)'; ctx.textAlign = 'right'; ctx.fillText('FLOW ' + (ps.length * 12) + ' EVT/S · STAGE ' + names[stage], w - 10, h - 10); ctx.textAlign = 'left';
  } });
  SYN.observeResize(cv); setStage(0, false);
})();
