/* SYNAPSE capabilities — four intelligence modes, four unrelated generative behaviours.
   Each card eases an "act" value from idle (0) to engaged (1) on hover, focus or tap. */
(function () {
  'use strict';
  const SYN = window.SYN, LIME = '200,255,0', PAPER = '243,242,237';
  const cards = document.querySelectorAll('.cap-card'); if (!cards.length) return;

  function engage(card, st) {
    const on = () => { st.target = 1; SYN.wake(); }, off = () => { st.target = 0; };
    card.addEventListener('pointerenter', on); card.addEventListener('pointerleave', off);
    card.addEventListener('focus', on); card.addEventListener('blur', off);
    card.addEventListener('click', () => { st.target = st.target ? 0 : 1; SYN.wake(); });
    card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); st.target = st.target ? 0 : 1; SYN.wake(); } });
  }

  const modes = {
    // UNDERSTAND: loose particles self-organise into labelled clusters
    understand(st) {
      let ps = [], cs = [];
      return (ctx, w, h, dt, t) => {
        if (!ps.length) { for (let i = 0; i < 70; i++) ps.push({ x: Math.random() * w, y: Math.random() * h, vx: 0, vy: 0, c: i % 4 }); }
        cs = [[0.25, 0.3], [0.72, 0.28], [0.3, 0.68], [0.75, 0.66]].map((p, i) => ({ x: w * p[0] + Math.sin(t * 0.5 + i) * 10, y: h * p[1] * 0.9 + Math.cos(t * 0.4 + i) * 8 }));
        ctx.clearRect(0, 0, w, h);
        const a = st.act;
        for (const p of ps) {
          const c = cs[p.c];
          p.vx += (c.x - p.x) * 0.004 * a + (Math.random() - 0.5) * (0.25 - a * 0.15);
          p.vy += (c.y - p.y) * 0.004 * a + (Math.random() - 0.5) * (0.25 - a * 0.15);
          p.vx *= 0.93; p.vy *= 0.93; p.x += p.vx; p.y += p.vy;
          if (p.x < 0 || p.x > w) p.vx *= -1; if (p.y < 0 || p.y > h) p.vy *= -1;
        }
        ctx.lineWidth = 1;
        for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
          const p = ps[i], q = ps[j], d = Math.hypot(p.x - q.x, p.y - q.y), same = p.c === q.c;
          if (d < 52 + a * 20 && (same || a < 0.3)) { ctx.strokeStyle = 'rgba(' + (same && a > 0.3 ? LIME : PAPER) + ',' + ((1 - d / 70) * (0.15 + a * 0.5)).toFixed(3) + ')'; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); }
        }
        for (const p of ps) { ctx.fillStyle = a > 0.4 && p.c === 0 ? 'rgb(' + LIME + ')' : 'rgba(' + PAPER + ',.75)'; ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3); }
        ctx.font = '500 9px "IBM Plex Mono",monospace'; ctx.fillStyle = 'rgba(' + LIME + ',' + a.toFixed(2) + ')';
        ['A', 'B', 'C', 'D'].forEach((l, i) => ctx.fillText('CLUSTER ' + l, cs[i].x - 26, cs[i].y - 34));
      };
    },
    // GENERATE: nested polygons crystallise out of noise; sides increase as order rises
    generate(st) {
      return (ctx, w, h, dt, t) => {
        ctx.clearRect(0, 0, w, h);
        const a = st.act, cx = w / 2, cy = h * 0.42, R = Math.min(w, h) * 0.38, sides = 3 + Math.round(a * 5);
        for (let k = 0; k < 14; k++) {
          const r = R * (0.18 + k * 0.062), rot = t * (0.1 + k * 0.012) * (k % 2 ? 1 : -1) * (0.4 + a);
          ctx.beginPath();
          for (let i = 0; i <= sides; i++) {
            const ang = rot + (i / sides) * 6.2832, n = SYN.noise(Math.cos(ang) * 1.3 + k * 0.7, Math.sin(ang) * 1.3 + t * 0.35) * (1 - a * 0.85);
            const rr = r * (1 + n * 0.6); const x = cx + Math.cos(ang) * rr, y = cy + Math.sin(ang) * rr; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
          }
          ctx.strokeStyle = k % 5 === 0 ? 'rgba(' + LIME + ',' + (0.5 + a * 0.4) + ')' : 'rgba(' + PAPER + ',' + (0.12 + k * 0.012) + ')';
          ctx.lineWidth = 1; ctx.stroke();
          if (k === 13 && a > 0.2) { ctx.fillStyle = 'rgba(' + LIME + ',' + (a * 0.06) + ')'; ctx.fill(); }
        }
        ctx.font = '500 9px "IBM Plex Mono",monospace'; ctx.fillStyle = 'rgba(' + PAPER + ',.5)'; ctx.fillText('N-GON ' + sides + ' · ENTROPY ' + (1 - a).toFixed(2), 14, 22);
      };
    },
    // ANALYZE: a grid of data cells; a scanner sweeps and reveals a hidden ring pattern
    analyze(st) {
      let scan = 0;
      return (ctx, w, h, dt, t) => {
        ctx.clearRect(0, 0, w, h);
        const cols = Math.max(8, Math.floor(w / 26)), rows = 9, cw = w / cols, ch = (h * 0.78) / rows, a = st.act;
        scan = (scan + dt * (0.18 + a * 0.5)) % 1;
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          const nx = c / cols, ny = r / rows, d = Math.hypot(nx - 0.5, (ny - 0.5) * 1.1);
          const hidden = Math.abs(d - 0.28) < 0.07;            // the pattern under the data
          const lit = Math.abs(nx - scan) < 0.12 ? 1 - Math.abs(nx - scan) / 0.12 : 0;
          const noise = 0.5 + 0.5 * SYN.noise(c * 0.7 + t * 0.4, r * 0.7);
          const rev = hidden ? Math.min(1, a * 1.2) * (0.35 + lit) : 0;
          const x = c * cw + 4, y = r * ch + 24, s = Math.min(cw, ch) - 6;
          if (rev > 0.15) ctx.fillStyle = 'rgba(' + LIME + ',' + Math.min(1, 0.3 + rev * 0.7) + ')';
          else ctx.fillStyle = 'rgba(' + PAPER + ',' + (0.07 + noise * 0.14 + lit * 0.35).toFixed(3) + ')';
          const sz = s * (0.45 + noise * 0.5 + lit * 0.2); ctx.fillRect(x + (s - sz) / 2, y + (s - sz) / 2, sz, sz);
        }
        ctx.fillStyle = 'rgba(' + LIME + ',.7)'; ctx.fillRect(scan * w, 14, 1, h * 0.8);
        ctx.font = '500 9px "IBM Plex Mono",monospace'; ctx.fillStyle = 'rgba(' + PAPER + ',.5)'; ctx.fillText('SCAN ' + Math.round(scan * 100) + '% · PATTERN ' + (a > 0.4 ? 'FOUND' : 'HIDDEN'), 14, 14);
      };
    },
    // AUTOMATE: nodes fire in sequence along a workflow path
    automate(st) {
      let pos = 0;
      return (ctx, w, h, dt) => {
        ctx.clearRect(0, 0, w, h);
        const N = 7, a = st.act, pts = [];
        for (let i = 0; i < N; i++) pts.push({ x: w * (0.1 + i * (0.8 / (N - 1))), y: h * (0.3 + (i % 2 ? 0.2 : 0) + (i === 3 ? 0.12 : 0)) });
        pos = (pos + dt * (0.5 + a * 1.8)) % (N + 1.5);
        ctx.lineWidth = 1.5;
        for (let i = 0; i < N - 1; i++) {
          const done = pos > i + 1; ctx.strokeStyle = done ? 'rgba(' + LIME + ',.8)' : 'rgba(' + PAPER + ',.2)';
          ctx.beginPath(); ctx.moveTo(pts[i].x, pts[i].y); ctx.lineTo(pts[i + 1].x, pts[i + 1].y); ctx.stroke();
          if (pos > i && pos < i + 1) { const f = pos - i; ctx.fillStyle = 'rgb(' + LIME + ')'; ctx.beginPath(); ctx.arc(pts[i].x + (pts[i + 1].x - pts[i].x) * f, pts[i].y + (pts[i + 1].y - pts[i].y) * f, 4, 0, 6.283); ctx.fill(); }
        }
        pts.forEach((p, i) => {
          const done = pos > i, cur = pos > i - 0.3 && pos < i + 0.7;
          ctx.fillStyle = done ? 'rgb(' + LIME + ')' : '#080808'; ctx.strokeStyle = done ? 'rgb(' + LIME + ')' : 'rgba(' + PAPER + ',.5)';
          ctx.beginPath(); ctx.rect(p.x - 9, p.y - 9, 18, 18); ctx.fill(); ctx.stroke();
          if (cur) { ctx.strokeStyle = 'rgba(' + LIME + ',.5)'; ctx.strokeRect(p.x - 14, p.y - 14, 28, 28); }
          ctx.fillStyle = done ? '#080808' : 'rgba(' + PAPER + ',.6)'; ctx.font = '500 9px "IBM Plex Mono",monospace'; ctx.fillText(String(i + 1), p.x - 3, p.y + 3);
        });
        ctx.fillStyle = 'rgba(' + PAPER + ',.5)'; ctx.fillText('RUN ' + Math.min(N, Math.floor(pos)) + '/' + N + ' · ' + (a > 0.4 ? 'ACCELERATED' : 'NOMINAL'), 14, 22);
      };
    }
  };

  cards.forEach((card) => {
    const st = { act: 0.12, target: 0 }, draw = modes[card.dataset.cap](st), cv = card.querySelector('canvas');
    SYN.register({ el: cv, render(ctx, w, h, dt, t) { st.act += ((st.target || 0.12) - st.act) * Math.min(1, dt * 4); draw(ctx, w, h, dt, t); } });
    SYN.observeResize(cv); engage(card, st);
  });
})();
