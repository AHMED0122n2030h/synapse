/* SYNAPSE kinetic typography engine — character objects, variable weight, spacing,
   pointer deformation, split/recombine reveals, and the finale wordmark morph. */
(function () {
  'use strict';
  const SYN = window.SYN, T = (SYN.Type = {});

  // Split an element's text into .char spans (keeps <br> and other elements).
  T.split = function (el) {
    if (el._chars) return el._chars;
    const chars = [];
    const walk = (node) => {
      Array.from(node.childNodes).forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          Array.from(n.textContent).forEach((ch) => {
            if (/\s/.test(ch) && ch !== '\u00a0') { frag.appendChild(document.createTextNode(' ')); return; }
            const s = document.createElement('span');
            s.className = 'char'; s.textContent = ch; s.setAttribute('aria-hidden', 'true');
            frag.appendChild(s); chars.push(s);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    };
    if (!el.getAttribute('aria-label') && !el.closest('[aria-label]')) el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    walk(el);
    el._chars = chars;
    return chars;
  };

  // Section titles: characters arrive scattered and recombine into place.
  T.initReveals = function () {
    const els = document.querySelectorAll('[data-split]');
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        const chars = e.target._chars;
        if (SYN.reduced) { chars.forEach((c) => (c.style.opacity = 1)); return; }
        chars.forEach((c, i) => {
          const dx = (Math.random() - 0.5) * 90, dy = (Math.random() - 0.3) * 120, r = (Math.random() - 0.5) * 50;
          c.animate([
            { opacity: 0, transform: 'translate(' + dx + 'px,' + dy + 'px) rotate(' + r + 'deg) scale(1.6)', fontVariationSettings: '"wght" 300' },
            { opacity: 1, transform: 'none', fontVariationSettings: '"wght" 500' }
          ], { duration: 900, delay: i * 22, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
        });
      });
    }, { threshold: 0.35 });
    els.forEach((el) => { T.split(el); io.observe(el); });
  };

  // Hero: per-character weight, spacing, drift and skew driven by pointer + time.
  T.initHero = function () {
    const title = document.getElementById('heroTitle'), hero = document.getElementById('top');
    if (!title) return;
    const chars = T.split(title);
    const st = chars.map(() => ({ x: 0, y: 0, w: 500, s: 0, k: 0 }));
    if (!SYN.reduced) chars.forEach((c, i) => c.animate([
      { opacity: 0, transform: 'translateY(70%) rotate(8deg)', fontVariationSettings: '"wght" 300' },
      { opacity: 1, transform: 'none', fontVariationSettings: '"wght" 500' }
    ], { duration: 1100, delay: 250 + i * 45, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }));
    let visible = true, raf = 0, t0 = performance.now();
    function tick(now) {
      raf = 0;
      const t = (now - t0) / 1000, p = SYN.pointer;
      const rects = chars.map((c) => c.getBoundingClientRect());
      for (let i = 0; i < chars.length; i++) {
        const r = rects[i], cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        const dx = cx - p.x, dy = cy - p.y, d = Math.hypot(dx, dy);
        const near = p.active ? Math.max(0, 1 - d / 260) : 0;
        const wave = 0.5 + 0.5 * Math.sin(t * 1.1 + i * 0.55);
        const s = st[i];
        const tw = 420 + wave * 110 + near * 170;
        const tx = d > 1 ? (dx / d) * near * 18 : 0, ty = d > 1 ? (dy / d) * near * 14 : 0;
        const ts = near * 0.045 * 100; // letter-spacing in em*100 -> below
        const tk = SYN.clamp(p.vx, -30, 30) * near * 0.6;
        s.w += (tw - s.w) * 0.12; s.x += (tx - s.x) * 0.14; s.y += (ty - s.y) * 0.14; s.s += (ts - s.s) * 0.12; s.k += (tk - s.k) * 0.15;
        const c = chars[i];
        c.style.fontVariationSettings = '"wght" ' + s.w.toFixed(0);
        c.style.transform = 'translate(' + s.x.toFixed(1) + 'px,' + s.y.toFixed(1) + 'px) skewX(' + s.k.toFixed(1) + 'deg)';
        c.style.letterSpacing = (s.s / 100).toFixed(3) + 'em';
      }
      if (visible && !SYN.reduced && !document.hidden) raf = requestAnimationFrame(tick);
    }
    const kick = () => { if (!raf && !SYN.reduced) raf = requestAnimationFrame(tick); };
    new IntersectionObserver((e) => { visible = e[0].isIntersecting; if (visible) kick(); }).observe(hero);
    document.addEventListener('visibilitychange', kick);
    window.addEventListener('pointermove', kick, { passive: true });
    kick();
    if (SYN.reduced) tick(performance.now());
  };

  // Nav links: characters scramble then resolve on hover/focus.
  T.initScramble = function () {
    const glyphs = '01<>/\\_+=#';
    document.querySelectorAll('[data-kinetic]').forEach((el) => {
      const orig = el.textContent; let timer = 0;
      const run = () => {
        if (SYN.reduced) return;
        clearInterval(timer); let f = 0;
        timer = setInterval(() => {
          f++;
          el.textContent = Array.from(orig).map((ch, i) => (i < f / 2 ? ch : glyphs[(Math.random() * glyphs.length) | 0])).join('');
          if (f >= orig.length * 2) { clearInterval(timer); el.textContent = orig; }
        }, 28);
      };
      el.addEventListener('mouseenter', run); el.addEventListener('focus', run);
    });
  };

  // Finale: headline letters travel and recombine into the SYNAPSE wordmark, driven by scroll.
  T.initFinale = function () {
    const sec = document.getElementById('finale'), word = document.getElementById('finaleWord');
    if (!sec || !word) return;
    const src = [].concat(...[...sec.querySelectorAll('[data-finale]')].map((l) => T.split(l)));
    const tgt = T.split(word);
    word.removeAttribute('aria-hidden');
    let plan = [];
    function measure() {
      src.forEach((c) => { c.style.transform = 'none'; });
      const used = new Set();
      plan = tgt.map((tc) => {
        const k = src.findIndex((s, i) => !used.has(i) && s.textContent === tc.textContent);
        if (k < 0) return { tc, s: null };
        used.add(k);
        const a = src[k].getBoundingClientRect(), b = tc.getBoundingClientRect();
        const fa = parseFloat(getComputedStyle(src[k]).fontSize), fb = parseFloat(getComputedStyle(tc).fontSize);
        return { tc, s: src[k], dx: b.left - a.left, dy: b.top - a.top, sc: fb / fa, rot: (Math.random() - 0.5) * 40, ix: k };
      });
      const usedEls = new Set(plan.filter((p) => p.s).map((p) => p.s));
      src.forEach((c) => { c._free = !usedEls.has(c); c._dr = (Math.random() - 0.5) * 60; c._dy = (Math.random() - 0.5) * 80; });
      update();
    }
    const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
    function update() {
      const vh = window.innerHeight, top = sec.getBoundingClientRect().top;
      const p = SYN.clamp((vh * 0.8 - top) / (vh * 0.65), 0, 1);
      plan.forEach((o, i) => {
        if (!o.s) { o.tc.style.opacity = SYN.clamp((p - 0.6) / 0.3, 0, 1); return; }
        const e = ease(SYN.clamp(p * 1.25 - i * 0.03, 0, 1));
        o.s.style.transform = 'translate(' + (o.dx * e).toFixed(1) + 'px,' + (o.dy * e).toFixed(1) + 'px) scale(' + (1 + (o.sc - 1) * e).toFixed(3) + ') rotate(' + (o.rot * Math.sin(e * 3.14)).toFixed(1) + 'deg)';
        o.s.style.transformOrigin = '0 0';
        o.s.style.color = e > 0.55 ? 'var(--lime)' : '';
        o.s.style.fontWeight = e > 0.55 ? 700 : '';
      });
      src.forEach((c) => {
        if (!c._free) return;
        const e = ease(SYN.clamp(p * 1.4, 0, 1));
        c.style.opacity = (1 - e).toFixed(2);
        c.style.transform = 'translate(0,' + (c._dy * e).toFixed(1) + 'px) rotate(' + (c._dr * e).toFixed(1) + 'deg)';
      });
      sec.classList.toggle('is-morphed', p > 0.98);
    }
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', measure);
    document.fonts && document.fonts.ready.then(measure);
    measure();
  };
})();
