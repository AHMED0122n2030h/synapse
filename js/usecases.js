/* SYNAPSE use cases — four custom computational compositions (no stock imagery). */
(function () {
  'use strict';
  const SYN = window.SYN, LIME = '200,255,0', PAPER = '243,242,237';
  const cards = document.querySelectorAll('.uc-card'); if (!cards.length) return;
  const mono = '500 9px "IBM Plex Mono",monospace';

  const draws = {
    // Business Intelligence: bars + trend line, with an anomaly ringed in lime
    bi(st) {
      return (ctx, w, h, dt, t) => {
        ctx.clearRect(0, 0, w, h); const n = 14, bw = w / n, base = h * 0.58, a = st.act;
        let prev = null;
        for (let i = 0; i < n; i++) {
          const v = 0.25 + 0.5 * (0.5 + 0.5 * Math.sin(i * 0.7 + t * 0.6)) + i * 0.018 + (i === 9 ? 0.35 * (0.4 + a) : 0), bh = v * h * 0.34;
          ctx.fillStyle = i === 9 ? 'rgb(' + LIME + ')' : 'rgba(' + PAPER + ',' + (0.12 + v * 0.2) + ')'; ctx.fillRect(i * bw + 4, base - bh, bw - 8, bh);
          const y = base - bh - 10, x = i * bw + bw / 2;
          if (prev) { ctx.strokeStyle = 'rgba(' + PAPER + ',.5)'; ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(x, y); ctx.stroke(); }
          prev = { x, y };
          if (i === 9) { ctx.strokeStyle = 'rgba(' + LIME + ',' + (0.4 + 0.4 * Math.sin(t * 4)) + ')'; ctx.beginPath(); ctx.arc(x, y, 12 + a * 8, 0, 6.283); ctx.stroke(); ctx.fillStyle = 'rgb(' + LIME + ')'; ctx.font = mono; ctx.fillText('ANOMALY +' + Math.round(34 + a * 20) + '%', Math.max(8, x - 50), y - 22); }
        }
      };
    },
    // Creative Production: circles that become polygons and rotate
    creative(st) {
      return (ctx, w, h, dt, t) => {
        ctx.clearRect(0, 0, w, h); const a = st.act, cols = 3, rows = 2;
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          const cx = (c + 0.5) * (w / cols), cy = h * 0.08 + (r + 0.5) * (h * 0.5 / rows), R = Math.min(w / cols, h * 0.5 / rows) * 0.38;
          const sides = 3 + (0.5 + 0.5 * Math.sin(t * (0.5 + a) + c + r * 2)) * 21, k = Math.round(sides);
          ctx.beginPath();
          for (let i = 0; i <= k; i++) { const ang = (i / k) * 6.2832 + t * 0.3 * (r ? -1 : 1); const x = cx + Math.cos(ang) * R, y = cy + Math.sin(ang) * R; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
          if ((c + r) % 2 === 0) { ctx.fillStyle = 'rgba(' + LIME + ',' + (0.35 + a * 0.4) + ')'; ctx.fill(); }
          ctx.strokeStyle = 'rgba(' + PAPER + ',.6)'; ctx.stroke();
          ctx.fillStyle = 'rgba(' + PAPER + ',.5)'; ctx.font = mono; ctx.fillText(String(k), cx - 4, cy + R + 14);
        }
      };
    },
    // Research & Analysis: many source documents converge into one finding
    research(st) {
      let docs = [];
      return (ctx, w, h, dt, t) => {
        if (!docs.length) for (let i = 0; i < 46; i++) docs.push({ x: Math.random() * w, y: Math.random() * h * 0.7, p: Math.random() * 6 });
        ctx.clearRect(0, 0, w, h); const a = st.act, fx = w / 2, fy = h * 0.34;
        for (const d of docs) {
          const k = a * 0.5, x = d.x + (fx - d.x) * k + Math.sin(t + d.p) * 3, y = d.y + (fy - d.y) * k + Math.cos(t * 0.8 + d.p) * 3;
          ctx.strokeStyle = 'rgba(' + PAPER + ',' + (0.06 + a * 0.14) + ')'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(fx, fy); ctx.stroke();
          ctx.fillStyle = 'rgba(' + PAPER + ',.6)'; ctx.fillRect(x - 3, y - 4, 6, 8);
        }
        ctx.fillStyle = 'rgb(' + LIME + ')'; ctx.beginPath(); ctx.arc(fx, fy, 8 + a * 6, 0, 6.283); ctx.fill();
        ctx.font = mono; ctx.fillText(docs.length * 24 + ' DOCS → 1 FINDING', fx - 56, fy + 28);
      };
    },
    // Workflow Automation: items ride a conveyor; a gate lets valid (lime) ones through
    automation(st) {
      let items = [], tt = 0;
      return (ctx, w, h, dt) => {
        ctx.clearRect(0, 0, w, h); const a = st.act, lanes = 3; tt += dt;
        if (tt > 0.5 - a * 0.3) { tt = 0; items.push({ x: -10, l: (Math.random() * lanes) | 0, ok: Math.random() > 0.35 }); }
        const gate = w * 0.55;
        for (let l = 0; l < lanes; l++) { const y = h * 0.14 + l * h * 0.18; ctx.strokeStyle = 'rgba(' + PAPER + ',.15)'; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
        ctx.strokeStyle = 'rgba(' + LIME + ',.8)'; ctx.beginPath(); ctx.moveTo(gate, h * 0.06); ctx.lineTo(gate, h * 0.62); ctx.stroke();
        for (let i = items.length - 1; i >= 0; i--) {
          const it = items[i]; it.x += dt * (50 + a * 110); const y = h * 0.14 + it.l * h * 0.18 + (!it.ok && it.x > gate ? (it.x - gate) * 0.5 : 0);
          if (it.x > w + 10 || y > h * 0.75) { items.splice(i, 1); continue; }
          ctx.fillStyle = it.ok || it.x < gate ? 'rgb(' + LIME + ')' : 'rgba(' + PAPER + ',.35)'; ctx.fillRect(it.x - 5, y - 5, 10, 10);
        }
        ctx.fillStyle = 'rgba(' + PAPER + ',.5)'; ctx.font = mono; ctx.fillText('VALIDATE', gate - 24, h * 0.04);
      };
    }
  };

  cards.forEach((card) => {
    const st = { act: 0.1, target: 0 }, draw = draws[card.dataset.uc](st), cv = card.querySelector('canvas');
    const on = () => { st.target = 1; SYN.wake(); }, off = () => { st.target = 0; };
    card.addEventListener('pointerenter', on); card.addEventListener('pointerleave', off); card.addEventListener('focus', on); card.addEventListener('blur', off);
    card.addEventListener('click', () => { st.target = st.target ? 0 : 1; SYN.wake(); });
    card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); st.target = st.target ? 0 : 1; SYN.wake(); } });
    SYN.register({ el: cv, render(ctx, w, h, dt, t) { st.act += ((st.target || 0.1) - st.act) * Math.min(1, dt * 4); draw(ctx, w, h, dt, t); } });
    SYN.observeResize(cv);
  });
})();
