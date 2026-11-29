(() => {
  const root = document.documentElement;
  const FIGMA = root.classList.contains('figma');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = t => t * t * (3 - 2 * t);
  const seg = (p, a, b) => smooth(clamp((p - a) / (b - a)));

  /* theme */
  $('#themeBtn').addEventListener('click', () => {
    const t = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', t);
    try { localStorage.setItem('mixx-theme', t); } catch (e) {}
  });

  /* nav */
  const nav = $('#nav');
  const onScroll = () => nav.classList.toggle('is-solid', window.scrollY > 24);
  onScroll(); addEventListener('scroll', onScroll, { passive: true });
  const drop = $('.nav__drop');
  drop.querySelector('button').addEventListener('click', e => {
    const open = drop.classList.toggle('is-open');
    e.currentTarget.setAttribute('aria-expanded', open);
  });
  document.addEventListener('click', e => { if (!drop.contains(e.target)) drop.classList.remove('is-open'); });
  const menuBtn = $('#menuBtn');
  const setMenu = open => {
    document.body.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', open);
    $('#sheet').setAttribute('aria-hidden', !open);
  };
  menuBtn.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
  $$('#sheet a').forEach(a => a.addEventListener('click', () => setMenu(false)));

  /* news slider */
  const news = $('#news');
  const slides = $$('.news__slide', news);
  const bars = $$('.news__bars button', news);
  const DUR = 7000;
  let idx = 0, timer = null, left = DUR, started = 0;
  news.style.setProperty('--dur', DUR / 1000 + 's');
  const go = i => {
    idx = (i + slides.length) % slides.length;
    slides.forEach((s, k) => s.classList.toggle('is-on', k === idx));
    bars.forEach((b, k) => {
      b.classList.remove('is-on');
      b.classList.toggle('is-done', k < idx);
      b.setAttribute('aria-selected', k === idx);
    });
    void bars[idx].offsetWidth;
    bars[idx].classList.add('is-on');
    $('#newsIdx').textContent = String(idx + 1).padStart(2, '0');
    schedule(DUR);
  };
  const schedule = ms => {
    clearTimeout(timer); left = ms; started = Date.now();
    if (!FIGMA && !news.classList.contains('is-paused')) timer = setTimeout(() => go(idx + 1), ms);
  };
  bars.forEach((b, k) => b.addEventListener('click', () => go(k)));
  $('#newsPrev').addEventListener('click', () => go(idx - 1));
  $('#newsNext').addEventListener('click', () => go(idx + 1));
  news.addEventListener('mouseenter', () => { news.classList.add('is-paused'); clearTimeout(timer); left -= Date.now() - started; });
  news.addEventListener('mouseleave', () => { news.classList.remove('is-paused'); schedule(Math.max(400, left)); });
  let sx = null;
  news.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
  news.addEventListener('touchend', e => {
    if (sx == null) return; const dx = e.changedTouches[0].clientX - sx;
    if (Math.abs(dx) > 40) go(idx + (dx < 0 ? 1 : -1)); sx = null;
  });
  go(0);

  /* allocation grid (Mixx'd Intelligence) */
  const g = $('#allocGrid');
  const COLS = 14, ROWS = 6, S = 34, GAP = 6, X0 = (560 - (COLS * S + (COLS - 1) * GAP)) / 2, Y0 = 12;
  const cells = [];
  const ns = 'http://www.w3.org/2000/svg';
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const el = document.createElementNS(ns, 'rect');
    el.setAttribute('x', X0 + c * (S + GAP)); el.setAttribute('y', Y0 + r * (S + GAP));
    el.setAttribute('width', S); el.setAttribute('height', S); el.setAttribute('rx', 5);
    g.appendChild(el); cells.push(el);
  }
  const kinds = ['c', 'm', 'n'];
  const allocate = () => {
    cells.forEach(el => el.setAttribute('class', ''));
    // three contiguous workloads that move around the fabric
    kinds.forEach((k, n) => {
      const w = 2 + Math.floor(Math.random() * 4), h = 1 + Math.floor(Math.random() * 3);
      const c0 = Math.floor(Math.random() * (COLS - w)), r0 = Math.floor(Math.random() * (ROWS - h));
      for (let r = r0; r < r0 + h; r++) for (let c = c0; c < c0 + w; c++) {
        const el = cells[r * COLS + c]; if (!el.getAttribute('class')) el.setAttribute('class', k);
      }
    });
  };
  if (FIGMA) {
    [[0, 1, 4, 2, 'c'], [6, 0, 3, 3, 'm'], [10, 3, 4, 2, 'n'], [2, 4, 3, 1, 'm']].forEach(([c0, r0, w, h, k]) => {
      for (let r = r0; r < r0 + h; r++) for (let c = c0; c < c0 + w; c++) cells[r * COLS + c].setAttribute('class', k);
    });
  } else { allocate(); setInterval(allocate, 2200); }

  /* exploded package */
  const stage = $('#stage');
  const layers = $$('.layer', stage);
  const sys = $('#sys');
  const steps = $$('.step');
  const pkg = $('#pkg');
  const names = ['The Engine', 'The Package', 'The System'];
  let curStep = -1;
  const setStep = s => {
    if (s === curStep) return; curStep = s;
    steps.forEach((el, k) => el.classList.toggle('is-on', k === s));
    $('#hudName').textContent = names[s];
    $('#hudIdx').textContent = '0' + (s + 1) + ' / 03';
  };
  const renderStory = p => {
    // e: 0 compressed -> 1 fully exploded
    const e = 0.18 + 0.4 * seg(p, 0.04, 0.26) + 0.42 * seg(p, 0.36, 0.6);
    const out = seg(p, 0.7, 0.9);
    layers.forEach(l => {
      const off = parseFloat(l.dataset.off);
      l.style.transform = `translate3d(0,${(1 - e) * off * 0.82}%,0)`;
    });
    stage.classList.toggle('show-engine', p > 0.12 && p < 0.36);
    stage.classList.toggle('show-all', p >= 0.5 && p < 0.72);
    pkg.style.opacity = 1 - out;
    pkg.style.transform = `translate(-50%,-50%) scale(${1 - out * 0.12})`;
    sys.style.opacity = out;
    sys.style.transform = `scale(${1.08 - out * 0.08})`;
    setStep(p < 0.33 ? 0 : p < 0.68 ? 1 : 2);
    const ranges = [[0, 0.33], [0.33, 0.68], [0.68, 1]];
    steps.forEach((el, k) => el.style.setProperty('--p', clamp((p - ranges[k][0]) / (ranges[k][1] - ranges[k][0]))));
  };

  if (FIGMA) {
    renderStory(0.6);
    stage.classList.add('show-all');
    steps.forEach(el => el.style.setProperty('--p', 1));
    $$('.count').forEach(c => (c.textContent = c.dataset.to));
    return;
  }

  /* motion libs */
  const hasGsap = window.gsap && window.ScrollTrigger;
  let lenis = null;
  if (window.Lenis && !reduce) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    if (hasGsap) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
    } else { const raf = t => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf); }
    $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
      const t = $(a.getAttribute('href')); if (!t) return; e.preventDefault(); lenis.scrollTo(t, { offset: 0 });
    }));
  }

  if (!hasGsap) {
    const story = $('#story');
    const upd = () => { const r = story.getBoundingClientRect(); renderStory(clamp(-r.top / (r.height - innerHeight))); };
    addEventListener('scroll', upd, { passive: true }); upd();
    return;
  }
  gsap.registerPlugin(ScrollTrigger);

  ScrollTrigger.create({ trigger: '#story', start: 'top top', end: 'bottom bottom', onUpdate: s => renderStory(s.progress) });
  renderStory(0);

  // hero entrance
  gsap.from('.hero__title', { y: 28, opacity: 0, duration: 1.2, ease: 'expo.out', delay: .15 });
  gsap.from('.news', { y: 28, opacity: 0, duration: 1.2, ease: 'expo.out', delay: .35 });
  gsap.fromTo('.hero__img', { scale: 1.08 }, { scale: 1, duration: 2.4, ease: 'expo.out' });
  gsap.to('.hero__media', { yPercent: 12, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

  // stats
  $$('.stat').forEach((st, i) => {
    const c = $('.count', st); const to = +c.dataset.to; const o = { v: 0 };
    gsap.from($('.stat__bar i', st), { scaleX: 0, duration: 1.4, ease: 'expo.out', delay: i * .12, scrollTrigger: { trigger: '.perf__grid', start: 'top 80%' } });
    gsap.to(o, { v: to, duration: 1.6, ease: 'expo.out', delay: i * .12, scrollTrigger: { trigger: '.perf__grid', start: 'top 80%' },
      onUpdate: () => { c.textContent = Math.max(o.v < to ? Math.floor(o.v) : to, 0); } });
    c.textContent = '0';
  });

  // reveals
  $$('.perf__lead, .sol__head > *, .card, .foot__top > *').forEach(el => {
    gsap.from(el, { y: 32, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%' } });
  });

  // future curve draw
  const line = $('#curveLine'); const len = line.getTotalLength();
  gsap.fromTo(line, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 2, ease: 'power3.inOut', scrollTrigger: { trigger: '.card--future', start: 'top 75%' } });
  gsap.from('.curve__fill', { opacity: 0, duration: 1.4, delay: .8, scrollTrigger: { trigger: '.card--future', start: 'top 75%' } });

  // x-ray: settle + scan sweep
  gsap.fromTo('.xray__frame img', { scale: 1.12 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.xray', start: 'top bottom', end: 'center center', scrub: true } });
  gsap.fromTo('.xray__scan', { xPercent: -110 }, { xPercent: 470, ease: 'none', scrollTrigger: { trigger: '.xray', start: 'top 85%', end: 'bottom 30%', scrub: true } });
})();
