/* SYNAPSE neural field — clustered node graph that reacts to pointer + system activity. */
(function () {
  'use strict';
  const SYN = window.SYN;
  const LIME = '200,255,0', PAPER = '243,242,237';

  SYN.NeuralField = function (canvas, opts) {
    opts = Object.assign({ density: 7000, max: 320, bias: 0.5, clusters: 5, link: 110, onStats: null, pointerGlobal: true }, opts || {});
    const F = { activity: 0, target: 0, nodes: [], clusters: [], signals: [], opts };
    let W = 0, H = 0, cellSize = 110, grid = new Map();

    function build(w, h) {
      W = w; H = h;
      const n = Math.round(Math.min(opts.max, (w * h) / opts.density) * SYN.quality);
      F.nodes = [];
      F.clusters = [];
      const k = opts.clusters;
      for (let i = 0; i < k; i++) {
        F.clusters.push({ ox: W * (opts.bias + (Math.random() - 0.5) * (1 - opts.bias) * 1.1), oy: H * (0.2 + 0.6 * Math.random()), ph: Math.random() * 10, x: 0, y: 0 });
      }
      for (let i = 0; i < n; i++) {
        const c = i % k;
        const R = Math.min(W, H) * (0.1 + Math.random() * 0.2), a0 = Math.random() * 6.283;
        F.nodes.push({ x: Math.random() * W, y: Math.random() * H, vx: 0, vy: 0, c, r: 0.8 + Math.random() * 1.6, p: Math.random() * 6.28, R, a0, sp: (0.05 + Math.random() * 0.12) * (Math.random() < 0.5 ? -1 : 1), sq: 0.55 + Math.random() * 0.45 });
      }
      opts.onStats && opts.onStats({ nodes: n });
    }

    const scene = SYN.register({
      el: canvas, always: false,
      onResize: build,
      render(ctx, w, h, dt, t) {
        if (w !== W || h !== H) build(w, h);
        F.activity += (F.target - F.activity) * Math.min(1, dt * 2.5);
        const act = F.activity, pe = SYN.pointer.energy;
        const lp = opts.pointerGlobal ? SYN.localPointer(canvas) : { active: false };
        const linkD = opts.link * (1 + act * 0.55 + pe * 0.35) * (w < 600 ? 0.8 : 1);
        cellSize = linkD;
        // moving cluster centers
        for (const c of F.clusters) {
          const s = 0.15 + act * 0.5;
          c.x = c.ox + Math.sin(t * s + c.ph) * w * 0.07;
          c.y = c.oy + Math.cos(t * s * 0.8 + c.ph * 1.3) * h * 0.08;
        }
        ctx.clearRect(0, 0, w, h);
        grid.clear();
        const nodes = F.nodes;
        for (let i = 0; i < nodes.length; i++) {
          const n = nodes[i], c = F.clusters[n.c];
          const pull = (0.00035 + act * 0.0008) * (SYN.reduced ? 0 : 1);
          // each node orbits its cluster centre at its own radius, so clusters stay open clouds and never collapse
          const ang = n.a0 + t * n.sp * (1 + act), rr = n.R * (1 + 0.25 * Math.sin(t * 0.5 + n.p));
          const tx = c.x + Math.cos(ang) * rr, ty = c.y + Math.sin(ang) * rr * n.sq;
          n.vx += (tx - n.x) * (0.012 + act * 0.01) * (SYN.reduced ? 1 : 1) + Math.cos(t * 0.6 + n.p) * 0.01;
          n.vy += (ty - n.y) * (0.012 + act * 0.01) + Math.sin(t * 0.7 + n.p) * 0.01;
          if (lp.active) {
            const dx = n.x - lp.x, dy = n.y - lp.y, d2 = dx * dx + dy * dy;
            if (d2 < 22000 && d2 > 1) {
              const d = Math.sqrt(d2), f = (1 - d / 148) * 0.9;
              n.vx += (dx / d) * f; n.vy += (dy / d) * f;
            }
          }
          n.vx *= 0.82; n.vy *= 0.82;
          n.x += n.vx * (1 + act); n.y += n.vy * (1 + act);
          if (n.x < -10) n.x = w + 10; else if (n.x > w + 10) n.x = -10;
          if (n.y < -10) n.y = h + 10; else if (n.y > h + 10) n.y = -10;
          const key = ((n.x / cellSize) | 0) + ',' + ((n.y / cellSize) | 0);
          let b = grid.get(key); if (!b) grid.set(key, (b = [])); b.push(i);
        }
        // links, batched in 3 alpha buckets
        const buckets = [[], [], []], ld2 = linkD * linkD;
        for (let i = 0; i < nodes.length; i++) {
          const a = nodes[i], cx = (a.x / cellSize) | 0, cy = (a.y / cellSize) | 0;
          for (let gx = cx - 1; gx <= cx + 1; gx++) for (let gy = cy - 1; gy <= cy + 1; gy++) {
            const b = grid.get(gx + ',' + gy); if (!b) continue;
            for (let k = 0; k < b.length; k++) {
              const j = b[k]; if (j <= i) continue;
              const m = nodes[j], dx = a.x - m.x, dy = a.y - m.y, d2 = dx * dx + dy * dy;
              if (d2 < ld2) {
                const q = 1 - Math.sqrt(d2) / linkD;
                const bi = q > 0.66 ? 2 : q > 0.33 ? 1 : 0;
                buckets[bi].push(a.x, a.y, m.x, m.y, i, j);
              }
            }
          }
        }
        const alphas = [0.08, 0.17, 0.32];
        ctx.lineWidth = 1;
        for (let bi = 0; bi < 3; bi++) {
          const arr = buckets[bi]; if (!arr.length) continue;
          ctx.strokeStyle = 'rgba(' + (bi === 2 ? LIME : PAPER) + ',' + (alphas[bi] + act * 0.12 + pe * 0.1) + ')';
          ctx.beginPath();
          for (let k = 0; k < arr.length; k += 6) { ctx.moveTo(arr[k], arr[k + 1]); ctx.lineTo(arr[k + 2], arr[k + 3]); }
          ctx.stroke();
        }
        // signals travel along strong links; spawn rate follows activity
        const spawn = (0.02 + act * 0.5 + pe * 0.2) * (SYN.reduced ? 0 : 1);
        if (buckets[2].length && Math.random() < spawn && F.signals.length < 60) {
          const arr = buckets[2], k = ((Math.random() * (arr.length / 6)) | 0) * 6;
          F.signals.push({ a: arr[k + 4], b: arr[k + 5], t: 0 });
        }
        ctx.fillStyle = 'rgb(' + LIME + ')';
        for (let s = F.signals.length - 1; s >= 0; s--) {
          const sg = F.signals[s]; sg.t += dt * (1.2 + act * 1.5);
          const a = nodes[sg.a], b = nodes[sg.b];
          if (sg.t >= 1 || !a || !b) { F.signals.splice(s, 1); continue; }
          ctx.beginPath(); ctx.arc(a.x + (b.x - a.x) * sg.t, a.y + (b.y - a.y) * sg.t, 2 + act * 1.5, 0, 6.283); ctx.fill();
        }
        // nodes
        for (let i = 0; i < nodes.length; i++) {
          const n = nodes[i], tw = 0.5 + 0.5 * Math.sin(t * 2 + n.p);
          const hot = n.c === 0 || (lp.active && Math.abs(n.x - lp.x) < 90 && Math.abs(n.y - lp.y) < 90);
          ctx.fillStyle = hot ? 'rgba(' + LIME + ',' + (0.55 + 0.4 * tw) + ')' : 'rgba(' + PAPER + ',' + (0.3 + 0.35 * tw) + ')';
          ctx.fillRect(n.x - n.r / 2, n.y - n.r / 2, n.r * (1 + act * 0.4), n.r * (1 + act * 0.4));
        }
        if (opts.onStats && ((t * 4) | 0) !== F._st) {
          F._st = (t * 4) | 0;
          const e = Math.max(act, pe);
          opts.onStats({ nodes: nodes.length, state: e > 0.55 ? 'EXCITED' : e > 0.12 ? 'ACTIVE' : 'CALM' });
        }
      }
    });
    F.scene = scene;
    F.setActivity = (v) => { F.target = SYN.clamp(v, 0, 1); SYN.wake(); };
    F.pulse = (v) => { F.activity = Math.max(F.activity, v || 0.8); SYN.wake(); };
    F.rebuild = () => build(scene._w, scene._h);
    return F;
  };
})();
