/* SYNAPTIC MOTION ENGINE — core: shared loop, pointer, quality, canvas helpers.
   One requestAnimationFrame loop drives every canvas. A canvas only updates while
   it is on screen and the tab is visible, so idle sections cost no CPU. */
(function () {
  'use strict';
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const SYN = (window.SYN = window.SYN || {});

  SYN.reduced = mq.matches;
  mq.addEventListener && mq.addEventListener('change', (e) => {
    SYN.reduced = e.matches;
    document.documentElement.classList.toggle('rm', e.matches);
    SYN.renderAll && SYN.renderAll();
  });
  document.documentElement.classList.toggle('rm', SYN.reduced);

  // Device-aware quality: 1 = full, lower on small / weak devices.
  const cores = navigator.hardwareConcurrency || 4;
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  SYN.quality = small ? 0.55 : cores <= 4 ? 0.75 : 1;
  SYN.dpr = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2);

  // Shared pointer state (page coordinates + velocity-derived energy).
  SYN.pointer = { x: -9999, y: -9999, vx: 0, vy: 0, energy: 0, active: false };
  let lx = null, ly = null;
  window.addEventListener('pointermove', (e) => {
    const p = SYN.pointer;
    if (lx !== null) { p.vx = e.clientX - lx; p.vy = e.clientY - ly; }
    lx = e.clientX; ly = e.clientY;
    p.x = e.clientX; p.y = e.clientY; p.active = true;
    p.energy = Math.min(1, p.energy + Math.hypot(p.vx, p.vy) / 120);
    SYN.wake();
  }, { passive: true });
  window.addEventListener('pointerleave', () => { SYN.pointer.active = false; });

  SYN.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  SYN.lerp = (a, b, t) => a + (b - a) * t;
  SYN.rand = (a, b) => a + Math.random() * (b - a);

  // Cheap smooth value noise (2D) for flow fields and organic forms.
  const perm = new Uint8Array(512);
  for (let i = 0; i < 256; i++) perm[i] = i;
  for (let i = 255; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; const t = perm[i]; perm[i] = perm[j]; perm[j] = t; }
  for (let i = 0; i < 256; i++) perm[i + 256] = perm[i];
  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  const grad = (h, x, y) => { const a = (h & 7) * Math.PI / 4; return Math.cos(a) * x + Math.sin(a) * y; };
  SYN.noise = function (x, y) {
    const X = Math.floor(x) & 255, Y = Math.floor(y) & 255;
    x -= Math.floor(x); y -= Math.floor(y);
    const u = fade(x), v = fade(y);
    const a = perm[X] + Y, b = perm[X + 1] + Y;
    return SYN.lerp(
      SYN.lerp(grad(perm[a], x, y), grad(perm[b], x - 1, y), u),
      SYN.lerp(grad(perm[a + 1], x, y - 1), grad(perm[b + 1], x - 1, y - 1), u), v);
  };

  // Canvas sizing that respects CSS size and device pixel ratio.
  SYN.fit = function (canvas) {
    const r = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    const d = SYN.dpr;
    if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) {
      canvas.width = Math.round(w * d); canvas.height = Math.round(h * d);
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(d, 0, 0, d, 0, 0);
    return { ctx, w, h };
  };
  // Pointer position relative to a canvas, in CSS pixels.
  SYN.localPointer = function (canvas) {
    const r = canvas.getBoundingClientRect(), p = SYN.pointer;
    return { x: p.x - r.left, y: p.y - r.top, active: p.active && p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom };
  };

  // Scene registry + single loop.
  const scenes = new Set();
  let raf = 0, last = 0, tabVisible = !document.hidden;

  SYN.register = function (scene) {
    // scene: { el, render(ctx,w,h,dt,t), always?:bool, still?:fn }
    scene._visible = false; scene._t = 0;
    scene.resize = () => { const f = SYN.fit(scene.el); scene._w = f.w; scene._h = f.h; scene._ctx = f.ctx; scene.onResize && scene.onResize(f.w, f.h); };
    scene.resize();
    const io = new IntersectionObserver((en) => {
      scene._visible = en[0].isIntersecting;
      if (scene._visible) { scene.onShow && scene.onShow(); SYN.wake(); }
    }, { rootMargin: '80px' });
    io.observe(scene.el);
    scene._io = io;
    scenes.add(scene);
    return scene;
  };
  SYN.unregister = function (scene) { scene._io && scene._io.disconnect(); scenes.delete(scene); };

  const ro = new ResizeObserver(() => { scenes.forEach((s) => s.resize()); SYN.renderAll(); });
  SYN.observeResize = (el) => ro.observe(el);

  function frame(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    SYN.pointer.energy *= 0.94;
    SYN.pointer.vx *= 0.9; SYN.pointer.vy *= 0.9;
    let any = false;
    scenes.forEach((s) => {
      if (!s._visible && !s.always) return;
      if (SYN.reduced && !s._drawnReduced) { s._drawnReduced = true; s._t += 3; s.render(s._ctx, s._w, s._h, 0.016, s._t); return; }
      if (SYN.reduced) return;
      any = true;
      s._t += dt;
      s.render(s._ctx, s._w, s._h, dt, s._t);
    });
    if (any && tabVisible) raf = requestAnimationFrame(frame);
  }
  SYN.wake = function () { if (!raf && tabVisible) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  SYN.renderAll = function () {
    scenes.forEach((s) => { s._drawnReduced = false; });
    SYN.wake();
    if (SYN.reduced) { scenes.forEach((s) => { if (s._visible) { s._drawnReduced = true; s._t += 3; s.render(s._ctx, s._w, s._h, 0.016, s._t); } }); }
  };
  document.addEventListener('visibilitychange', () => {
    tabVisible = !document.hidden;
    if (tabVisible) SYN.wake(); else if (raf) { cancelAnimationFrame(raf); raf = 0; }
  });
})();
