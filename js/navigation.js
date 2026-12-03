/* SYNAPSE navigation — eased scroll transitions, active section tracking, mobile menu. */
(function () {
  'use strict';
  const SYN = window.SYN;
  const header = document.getElementById('siteHeader');
  const toggle = document.getElementById('menuToggle');
  const menu = document.getElementById('mobileMenu');

  // scroll progress hairline + wipe used on navigation
  const bar = document.createElement('div');
  bar.style.cssText = 'position:fixed;left:0;top:0;height:2px;width:100%;background:#C8FF00;transform-origin:0 0;transform:scaleX(0);z-index:120;pointer-events:none';
  document.body.appendChild(bar);
  function onScroll() {
    header.classList.toggle('is-scrolled', window.scrollY > 24);
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? window.scrollY / max : 0) + ')';
  }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  let scrolling = 0;
  function goTo(id, push) {
    const el = document.getElementById(id); if (!el) return;
    const y = id === 'top' ? 0 : el.getBoundingClientRect().top + window.scrollY - 40;
    const done = () => { if (push) history.pushState(null, '', '#' + id); el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); };
    cancelAnimationFrame(scrolling);
    if (SYN.reduced) { window.scrollTo(0, y); done(); return; }
    const y0 = window.scrollY, dist = y - y0, dur = SYN.clamp(Math.abs(dist) * 0.45, 500, 1300), t0 = performance.now();
    (function step(now) {
      const k = Math.min(1, (now - t0) / dur);
      window.scrollTo(0, y0 + dist * ease(k));
      if (k < 1) scrolling = requestAnimationFrame(step); else done();
    })(t0);
  }
  window.addEventListener('wheel', () => cancelAnimationFrame(scrolling), { passive: true });
  window.addEventListener('touchstart', () => cancelAnimationFrame(scrolling), { passive: true });

  document.querySelectorAll('a[data-nav]').forEach((a) => a.addEventListener('click', (e) => {
    const id = (a.getAttribute('href') || '').slice(1); if (!id) return;
    e.preventDefault(); closeMenu(); goTo(id, true);
    if (a.id === 'enterCta' || a.classList.contains('nav-cta')) { const inp = document.getElementById('promptInput'); setTimeout(() => inp && inp.focus({ preventScroll: true }), SYN.reduced ? 0 : 1100); }
  }));
  window.addEventListener('popstate', () => goTo((location.hash || '#top').slice(1), false));

  // active link tracking
  const links = [...document.querySelectorAll('.main-nav a[data-nav]:not(.nav-cta)')];
  const map = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
  const secs = ['platform', 'capabilities', 'playground', 'research', 'dashboard', 'usecases', 'pricing'].map((id) => document.getElementById(id)).filter(Boolean);
  const alias = { playground: 'capabilities', dashboard: 'research', usecases: 'pricing' };
  const io = new IntersectionObserver((en) => {
    en.forEach((e) => {
      if (!e.isIntersecting) return;
      const key = alias[e.target.id] || e.target.id, a = map.get(key);
      links.forEach((l) => { l.classList.toggle('is-active', l === a); if (l === a) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current'); });
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  secs.forEach((s) => io.observe(s));
  new IntersectionObserver((en) => { if (en[0].isIntersecting) links.forEach((l) => l.classList.remove('is-active')); }, { rootMargin: '-45% 0px -50% 0px' }).observe(document.getElementById('top'));

  // mobile menu
  function openMenu() { menu.hidden = false; toggle.setAttribute('aria-expanded', 'true'); toggle.setAttribute('aria-label', 'Close menu'); document.body.style.overflow = 'hidden'; menu.querySelector('a').focus(); }
  function closeMenu() { if (menu.hidden) return; menu.hidden = true; toggle.setAttribute('aria-expanded', 'false'); toggle.setAttribute('aria-label', 'Open menu'); document.body.style.overflow = ''; }
  toggle.addEventListener('click', () => (menu.hidden ? openMenu() : closeMenu()));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { closeMenu(); toggle.focus(); } });
  window.addEventListener('resize', () => { if (window.innerWidth > 820) closeMenu(); });
})();
