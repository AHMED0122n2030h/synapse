/* SYNAPSE — boot: hero field, pricing, typography, finale. */
(function () {
  'use strict';
  const SYN = window.SYN;
  const $ = (id) => document.getElementById(id);

  // Hero intelligence field
  const mobile = window.innerWidth < 700;
  SYN.heroField = SYN.NeuralField($('heroField'), {
    density: mobile ? 3600 : 6200, max: 340, bias: mobile ? 0.55 : 0.68, clusters: 6, link: mobile ? 95 : 120,
    onStats(s) { if (s.nodes != null) $('nodeCount').textContent = s.nodes; if (s.state) $('fieldState').textContent = s.state; }
  });
  SYN.observeResize($('heroField'));
  SYN.observeResize($('chatField')); SYN.observeResize($('pgCanvas')); SYN.observeResize($('procCanvas'));
  ['chartActivity', 'chartGauge', 'chartBars'].forEach((id) => SYN.observeResize($(id)));

  // Pricing: monthly / yearly with value swap
  const bm = $('billMonthly'), by = $('billYearly');
  function setBilling(yearly) {
    bm.classList.toggle('is-active', !yearly); by.classList.toggle('is-active', yearly);
    bm.setAttribute('aria-pressed', !yearly); by.setAttribute('aria-pressed', yearly);
    document.querySelectorAll('.price-val').forEach((el) => {
      const v = el.dataset[yearly ? 'yearly' : 'monthly'];
      if (SYN.reduced) { el.textContent = v; return; }
      el.classList.add('is-switching');
      setTimeout(() => { el.textContent = v; el.classList.remove('is-switching'); }, 160);
    });
    document.querySelectorAll('.per').forEach((el) => { el.textContent = '/mo'; });
    const note = document.querySelector('.price-note');
    note.textContent = yearly ? 'BILLED YEARLY · TWO MONTHS FREE · DEMONSTRATION PRICING, NO REAL BILLING EXISTS.' : 'DEMONSTRATION PRICING — NO REAL BILLING EXISTS.';
  }
  bm.addEventListener('click', () => setBilling(false));
  by.addEventListener('click', () => setBilling(true));

  $('year').textContent = new Date().getFullYear();

  const T = SYN.Type;
  [T.initHero, T.initReveals, T.initScramble, T.initFinale].forEach((fn) => { try { fn(); } catch (e) { console.error(e); } });
})();
