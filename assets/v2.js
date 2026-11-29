(() => {
  'use strict';
  const root = document.documentElement;
  const FIGMA = root.classList.contains('figma');
  const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2); // cubic in-out
  const out = t => 1 - Math.pow(1 - t, 3);
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const css = n => getComputedStyle(root).getPropertyValue(n).trim();

  /* ---------------- theme button ---------------- */
  const themeBtn = $('#themeBtn');
  const setThemeLabel = () => themeBtn.setAttribute('aria-label', root.dataset.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
  setThemeLabel();
  themeBtn.addEventListener('click', () => {
    const t = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.classList.add('theme-anim');
    root.dataset.theme = t;
    try { localStorage.setItem('mixx-theme', t); } catch (e) {}
    setThemeLabel();
    document.dispatchEvent(new CustomEvent('themechange'));
  });

  /* ---------------- nav ---------------- */
  const nav = $('#nav');
  const onScroll = () => nav.classList.toggle('is-solid', scrollY > 30);
  onScroll(); addEventListener('scroll', onScroll, { passive: true });

  const links = $('.nav__links');
  const pill = $('.nav__hover');
  const movePill = el => {
    if (!el) { pill.style.opacity = 0; return; }
    pill.style.opacity = 1;
    pill.style.width = el.offsetWidth + 'px';
    pill.style.transform = `translateX(${el.offsetLeft}px)`;
  };
  const mega = $('#mega');
  const panes = $$('.mega__pane', mega);
  const triggers = $$('[data-mega]', nav);
  let openName = null, closeT = null;
  const order = ['product', 'company'];
  const openMega = name => {
    clearTimeout(closeT);
    const prev = openName;
    openName = name;
    nav.classList.add('is-open');
    mega.setAttribute('aria-hidden', 'false');
    panes.forEach(p => {
      const on = p.dataset.pane === name;
      p.classList.toggle('is-on', on);
      if (!on && prev) p.classList.toggle('is-left', order.indexOf(p.dataset.pane) < order.indexOf(name));
      if (on) p.classList.remove('is-left');
    });
    const pane = panes.find(p => p.dataset.pane === name);
    mega.style.height = pane.offsetHeight + 'px';
    triggers.forEach(t => t.setAttribute('aria-expanded', t.dataset.mega === name));
    movePill(triggers.find(t => t.dataset.mega === name));
  };
  const closeMega = () => {
    openName = null;
    nav.classList.remove('is-open');
    mega.style.height = '0px';
    mega.setAttribute('aria-hidden', 'true');
    triggers.forEach(t => t.setAttribute('aria-expanded', 'false'));
    movePill(null);
  };
  const fine = matchMedia('(hover: hover)').matches;
  triggers.forEach(t => {
    if (fine) t.addEventListener('mouseenter', () => openMega(t.dataset.mega));
    t.addEventListener('click', () => (openName === t.dataset.mega ? closeMega() : openMega(t.dataset.mega)));
  });
  $$('.nav__item:not([data-mega])', nav).forEach(a => a.addEventListener('mouseenter', () => { if (openName) closeMega(); movePill(a); }));
  links.addEventListener('mouseleave', () => { if (!openName) movePill(null); });
  if (fine) {
    nav.addEventListener('mouseleave', () => { closeT = setTimeout(closeMega, 140); });
    nav.addEventListener('mouseenter', () => clearTimeout(closeT));
  }
  $('#scrim').addEventListener('click', closeMega);
  addEventListener('keydown', e => { if (e.key === 'Escape') { closeMega(); setSheet(false); } });

  /* mobile sheet */
  const burger = $('#burger');
  const setSheet = open => {
    document.body.classList.toggle('sheet-open', open);
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    $('#sheet').setAttribute('aria-hidden', !open);
    if (lenis) open ? lenis.stop() : lenis.start();
  };
  burger.addEventListener('click', () => setSheet(!document.body.classList.contains('sheet-open')));
  $$('#sheet a').forEach(a => a.addEventListener('click', () => setSheet(false)));

  /* ---------------- smooth scroll ---------------- */
  const hasGsap = !!(window.gsap && window.ScrollTrigger);
  let lenis = null;
  if (!FIGMA && !REDUCE && window.Lenis) {
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true, wheelMultiplier: 0.9 });
    if (hasGsap) {
      gsap.registerPlugin(ScrollTrigger);
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  } else if (hasGsap) gsap.registerPlugin(ScrollTrigger);
  const scrollToY = y => (lenis ? lenis.scrollTo(y, { duration: 1.6 }) : scrollTo({ top: y, behavior: 'smooth' }));

  $$('a[href="#top"]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); scrollToY(0); }));

  /* ---------------- hero ---------------- */
  const hero = $('.hero');
  hero.addEventListener('pointermove', e => {
    const r = hero.getBoundingClientRect();
    hero.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(2) + '%');
    hero.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(2) + '%');
  });

  /* ---------------- news bar ---------------- */
  const news = $('#news');
  const slides = $$('.nb', news);
  const segsB = $$('.segs button', news);
  const DUR = 7000;
  let ni = 0, nt = null, left = DUR, started = 0;
  news.style.setProperty('--dur', DUR / 1000 + 's');
  const showNews = i => {
    const prev = ni;
    ni = (i + slides.length) % slides.length;
    slides.forEach((s, k) => {
      s.classList.toggle('is-out', k === prev && k !== ni);
      s.classList.toggle('is-on', k === ni);
      s.setAttribute('aria-hidden', k !== ni);
      s.tabIndex = k === ni ? 0 : -1;
    });
    segsB.forEach((b, k) => { b.classList.remove('is-on'); b.classList.toggle('is-done', k < ni); b.setAttribute('aria-selected', k === ni); });
    void segsB[ni].offsetWidth;
    segsB[ni].classList.add('is-on');
    $('#newsIdx').textContent = String(ni + 1).padStart(2, '0');
    schedule(DUR);
  };
  const schedule = ms => {
    clearTimeout(nt); left = ms; started = Date.now();
    if (!FIGMA && !news.classList.contains('is-paused')) nt = setTimeout(() => showNews(ni + 1), ms);
  };
  segsB.forEach((b, k) => b.addEventListener('click', () => showNews(k)));
  $('#newsPrev').addEventListener('click', () => showNews(ni - 1));
  $('#newsNext').addEventListener('click', () => showNews(ni + 1));
  news.addEventListener('mouseenter', () => { news.classList.add('is-paused'); clearTimeout(nt); left -= Date.now() - started; });
  news.addEventListener('mouseleave', () => { news.classList.remove('is-paused'); schedule(Math.max(500, left)); });
  let sx = null;
  news.addEventListener('touchstart', e => (sx = e.touches[0].clientX), { passive: true });
  news.addEventListener('touchend', e => { if (sx == null) return; const d = e.changedTouches[0].clientX - sx; if (Math.abs(d) > 40) showNews(ni + (d < 0 ? 1 : -1)); sx = null; });
  showNews(0);

  /* ---------------- performance: rings ---------------- */
  const rings = $$('.rings .ring');
  const ringOne = $('.ring__one'), ringHalo = $('.ring__halo');
  const ringFrom = rings.map(g => g.dataset.from.split(',').map(Number));
  const renderRings = t => {
    const e = ease(clamp(t));
    rings.forEach((g, k) => {
      const [dx, dy] = ringFrom[k];
      g.setAttribute('transform', `translate(${dx * (1 - e)} ${dy * (1 - e)})`);
      g.querySelector('text').style.opacity = 1 - seg(e, .55, .9);
      g.querySelector('circle').style.opacity = 1 - seg(e, .75, 1) * .65;
    });
    ringOne.style.opacity = seg(e, .78, 1);
    ringHalo.style.opacity = seg(e, .8, 1);
  };
  renderRings(0);

  /* ---------------- performance: gauge ---------------- */
  const gT = $('#gTicks');
  const NS = 'http://www.w3.org/2000/svg';
  for (let v = 0; v <= 10; v += .5) {
    const x = 20 + v * 32, major = v % 1 === 0;
    const l = document.createElementNS(NS, 'line');
    l.setAttribute('x1', x); l.setAttribute('x2', x); l.setAttribute('y1', major ? 142 : 142); l.setAttribute('y2', major ? 154 : 148);
    gT.appendChild(l);
    if (v % 2 === 0) {
      const t = document.createElementNS(NS, 'text');
      t.setAttribute('x', x); t.setAttribute('y', 172); t.setAttribute('text-anchor', 'middle'); t.textContent = v;
      gT.appendChild(t);
    }
  }
  const gFill = $('#gFill'), gMark = $('#gMark');
  const renderGauge = t => {
    // overshoot then settle under 3
    const e = clamp(t);
    const v = e < .7 ? lerp(0, 4.1, out(e / .7)) : lerp(4.1, 2.9, out((e - .7) / .3));
    gFill.setAttribute('width', Math.max(0, v * 32));
    gMark.setAttribute('transform', `translate(${20 + v * 32} 0)`);
  };
  renderGauge(0);

  /* ---------------- performance: lanes ---------------- */
  const cv = $('#lanes');
  const ctx = cv.getContext('2d');
  let lanes = [], lw = 0, lh = 0, lanesOn = false, laneCol = '';
  const N = 22;
  const sizeLanes = () => {
    const r = cv.getBoundingClientRect(); const d = Math.min(devicePixelRatio || 1, 2);
    lw = r.width; lh = r.height; cv.width = lw * d; cv.height = lh * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    laneCol = css('--line-3');
    lanes = Array.from({ length: N }, (_, i) => {
      const y0 = lerp(14, lh - 14, i / (N - 1));
      return { y0, pulses: Array.from({ length: 2 }, () => ({ t: Math.random(), v: .18 + Math.random() * .22, red: Math.random() < .38 })) };
    });
  };
  const lanePt = (ln, t) => {
    // cubic from (0,y0) to (lw-18, lh/2) converging
    const x0 = 0, y0 = ln.y0, x3 = lw - 18, y3 = lh / 2, x1 = lw * .45, y1 = y0, x2 = lw * .7, y2 = lerp(y0, y3, .85);
    const u = 1 - t;
    return [u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3];
  };
  let lastT = 0;
  const drawLanes = now => {
    if (!lanesOn) return;
    const dt = Math.min(.05, (now - lastT) / 1000 || 0); lastT = now;
    ctx.clearRect(0, 0, lw, lh);
    ctx.lineWidth = 1; ctx.strokeStyle = laneCol;
    lanes.forEach(ln => {
      ctx.beginPath();
      for (let s = 0; s <= 40; s++) { const [x, y] = lanePt(ln, s / 40); s ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke();
    });
    lanes.forEach(ln => ln.pulses.forEach(p => {
      p.t += p.v * dt * (FIGMA ? 0 : 1);
      if (p.t > 1.12) { p.t = -.12; p.red = Math.random() < .38; p.v = .18 + Math.random() * .22; }
      const a = clamp(p.t - .1), b = clamp(p.t);
      if (b <= a) return;
      const [x1, y1] = lanePt(ln, a), [x2, y2] = lanePt(ln, b);
      const g = ctx.createLinearGradient(x1, y1, x2, y2);
      const c = p.red ? '223,17,25' : '18,130,233';
      g.addColorStop(0, `rgba(${c},0)`); g.addColorStop(1, `rgba(${c},1)`);
      ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.beginPath();
      for (let s = 0; s <= 8; s++) { const [x, y] = lanePt(ln, lerp(a, b, s / 8)); s ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke();
    }));
    // convergence node
    const [nx, ny] = [lw - 18, lh / 2];
    ctx.fillStyle = css('--ink'); ctx.beginPath(); ctx.arc(nx, ny, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = laneCol; ctx.beginPath(); ctx.arc(nx, ny, 9, 0, Math.PI * 2); ctx.stroke();
    requestAnimationFrame(drawLanes);
  };
  sizeLanes();
  const startLanes = () => { if (!lanesOn) { lanesOn = true; lastT = performance.now(); requestAnimationFrame(drawLanes); } };
  if (FIGMA) { lanesOn = true; lastT = performance.now(); drawLanes(lastT); lanesOn = false; }
  new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) startLanes(); else lanesOn = false; })).observe(cv);
  addEventListener('resize', sizeLanes);
  document.addEventListener('themechange', () => { laneCol = css('--line-3'); });

  /* ---------------- isometric resource fabric ---------------- */
  const iso = $('#iso');
  const G = 8, TW = 50, TH = 25, CX = 320, Y0 = 70, LIFT = 18;
  const tiles = [];
  const shadowLayer = document.createElementNS(NS, 'g');
  iso.appendChild(shadowLayer);
  for (let s = 0; s <= 2 * (G - 1); s++) for (let i = 0; i < G; i++) {
    const j = s - i; if (j < 0 || j >= G) continue;
    const g = document.createElementNS(NS, 'g');
    const L = document.createElementNS(NS, 'polygon'); L.setAttribute('class', 't-l');
    const R = document.createElementNS(NS, 'polygon'); R.setAttribute('class', 't-r');
    const T = document.createElementNS(NS, 'polygon'); T.setAttribute('class', 't-top');
    g.append(L, R, T); iso.appendChild(g);
    tiles.push({ i, j, g, L, R, T, x: CX + (i - j) * TW / 2, y: Y0 + (i + j) * TH / 2, lift: 0, to: 0, k: '' });
  }
  const P = pts => pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
  const drawTile = t => {
    const g = 1.5, w = TW / 2 - g, h = TH / 2 - g * .5, x = t.x, y = t.y - t.lift, b = t.y + 2.5;
    t.T.setAttribute('points', P([[x, y - h], [x + w, y], [x, y + h], [x - w, y]]));
    t.L.setAttribute('points', P([[x - w, y], [x, y + h], [x, b + h], [x - w, b]]));
    t.R.setAttribute('points', P([[x, y + h], [x + w, y], [x + w, b], [x, b + h]]));
  };
  tiles.forEach(drawTile);
  const scenes = [
    [['c', 0, 0, 3, 2], ['m', 4, 1, 3, 3], ['n', 1, 5, 2, 2]],
    [['c', 2, 2, 4, 2], ['m', 0, 5, 3, 2], ['n', 6, 0, 2, 3]],
    [['c', 5, 4, 3, 3], ['m', 1, 0, 2, 4], ['n', 4, 0, 2, 2]],
    [['c', 0, 3, 2, 4], ['m', 3, 3, 3, 2], ['n', 5, 6, 3, 2]]
  ];
  let sc = 0;
  const allocate = n => {
    const map = {};
    scenes[n].forEach(([k, i0, j0, wi, wj]) => { for (let i = i0; i < Math.min(G, i0 + wi); i++) for (let j = j0; j < Math.min(G, j0 + wj); j++) map[i + ',' + j] = k; });
    tiles.forEach(t => {
      const k = map[t.i + ',' + t.j] || '';
      t.k = k; t.g.setAttribute('class', k);
      t.to = k ? LIFT : 0;
      t.delay = (t.i + t.j) * 28;
    });
    isoStart = performance.now();
  };
  let isoOn = false, isoStart = 0;
  const isoLoop = now => {
    if (!isoOn) return;
    tiles.forEach(t => {
      if (now - isoStart < t.delay) return;
      const d = t.to - t.lift;
      if (Math.abs(d) > .05) { t.lift += d * .14; drawTile(t); }
    });
    requestAnimationFrame(isoLoop);
  };
  let isoTimer = null;
  if (FIGMA) { allocate(0); tiles.forEach(t => { t.lift = t.to; drawTile(t); }); }
  else {
    new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting && !isoOn) {
        isoOn = true; allocate(sc); requestAnimationFrame(isoLoop);
        isoTimer = setInterval(() => { sc = (sc + 1) % scenes.length; allocate(sc); }, 2600);
      } else if (!e.isIntersecting && isoOn) { isoOn = false; clearInterval(isoTimer); }
    }), { threshold: .2 }).observe(iso);
  }

  /* ---------------- future curve ---------------- */
  const fGrid = $('#fGrid');
  for (let x = 24; x <= 616; x += 74) { const l = document.createElementNS(NS, 'line'); l.setAttribute('x1', x); l.setAttribute('x2', x); l.setAttribute('y1', 22); l.setAttribute('y2', 262); l.setAttribute('class', 'dash'); fGrid.appendChild(l); }
  for (let y = 22; y <= 262; y += 60) { const l = document.createElementNS(NS, 'line'); l.setAttribute('x1', 24); l.setAttribute('x2', 616); l.setAttribute('y1', y); l.setAttribute('y2', y); if (y !== 262) l.setAttribute('class', 'dash'); fGrid.appendChild(l); }
  const fLine = $('.f__line'), fClip = $('#fClipR'), fHead = $('#fHead');
  const fLen = fLine.getTotalLength();
  const fPts = Array.from({ length: 160 }, (_, k) => fLine.getPointAtLength(fLen * k / 159));
  const renderFuture = t => {
    const x = lerp(24, 616, clamp(t));
    fClip.setAttribute('width', x + 6);
    let pt = fPts[0]; for (const p of fPts) { if (p.x <= x) pt = p; else break; }
    fHead.setAttribute('transform', `translate(${pt.x} ${pt.y})`);
  };

  /* ---------------- solutions: camera pull-back ---------------- */
  const track = $('#solTrack');
  const pin = $('.sol__pin');
  const film = $('#film');
  const shots = $$('.shot', film);
  const chaps = $$('.chap');
  const navBtns = $$('.chapnav button');
  const solHead = $('.sol__head');
  // anchors measured on the shared 16:9 frame (normalised 0..1)
  const ENG0 = [.50, .48], ENG1 = [.38, .54], S1 = .29 / .135;
  const PKG1 = [.585, .47], PKG2 = [.55, .45], S2 = .34 / .19;
  let fw = 0, fh = 0;
  const sizeFilm = () => {
    const W = pin.clientWidth, H = pin.clientHeight;
    if (W / H >= 1) { fw = Math.max(W, H * 16 / 9) * 0.8; fh = fw * 9 / 16; }
    else { fw = W * (W < 600 ? 2.05 : 1.32); fh = fw * 9 / 16; }
    fw = Math.round(fw / 2) * 2; fh = Math.round(fh / 2) * 2;
    film.style.setProperty('--fw', fw + 'px');
    film.style.setProperty('--fh', fh + 'px');
    const wide = W / H >= 1;
    film.style.left = wide ? `calc(50% + ${Math.round(Math.min(W * .1, 170))}px)` : '50%';
    film.style.top = wide ? '54%' : '47%';
  };
  sizeFilm(); addEventListener('resize', () => { sizeFilm(); renderStory(lastP); });
  const place = (el, P, k, p) => {
    // maps normalised point p to screen point P with scale k (transform-origin 0 0)
    const tx = (P[0] - k * p[0]) * fw, ty = (P[1] - k * p[1]) * fh;
    el.style.transform = `translate3d(${tx.toFixed(2)}px,${ty.toFixed(2)}px,0) scale(${k.toFixed(5)})`;
  };
  const setCos = (shot, t) => {
    $$('.co', shot).forEach(co => {
      const d = +co.dataset.d * .18;
      const k = out(clamp((t - d) / .6));
      co.style.setProperty('--k', k.toFixed(3));
      co.style.opacity = clamp(t * 3 - d * 3).toFixed(3);
    });
  };
  let chapOn = -1;
  const setChap = i => {
    if (i === chapOn) return;
    chaps.forEach((c, k) => { c.classList.toggle('is-on', k === i); c.classList.toggle('is-prev', k < i); });
    navBtns.forEach((b, k) => b.classList.toggle('is-on', k === i));
    chapOn = i;
  };
  let lastP = 0;
  const renderStory = p => {
    lastP = p;
    const [s0, s1, s2] = shots;
    // intro: slight dolly-in of the first shot
    const intro = out(seg(p, 0, .08));
    // transition 0 -> 1
    const t1 = ease(seg(p, .28, .44));
    // transition 1 -> 2
    const t2 = ease(seg(p, .62, .78));
    // hold drift
    const drift0 = seg(p, .08, .28) * .03, drift1 = seg(p, .44, .62) * .03, drift2 = seg(p, .78, 1) * .04;

    if (t1 < 1) {
      const z = Math.pow(S1, 1 - t1);
      const Pp = [lerp(ENG0[0], ENG1[0], t1), lerp(ENG0[1], ENG1[1], t1)];
      const k0 = (z / S1) * (1.1 - .1 * intro + drift0);
      place(s0, Pp, k0, ENG0);
      place(s1, Pp, z, ENG1);
      s0.style.opacity = (1 - seg(t1, .35, .85)) * lerp(.15, 1, intro);
      s1.style.opacity = seg(t1, .1, .55);
      s0.style.filter = `blur(${(Math.sin(Math.PI * t1) * 1.2 / k0).toFixed(2)}px) brightness(${lerp(.5, 1, intro).toFixed(3)})`;
      s1.style.filter = `blur(${(Math.sin(Math.PI * t1) * 1.2 / z).toFixed(2)}px)`;
      s2.style.opacity = 0;
    } else {
      s0.style.opacity = 0;
      const z = Math.pow(S2, 1 - t2);
      const Pp = [lerp(PKG1[0], PKG2[0], t2), lerp(PKG1[1], PKG2[1], t2)];
      place(s1, Pp, (z / S2) * (1 + drift1 * (1 - t2)), PKG1);
      place(s2, Pp, z * (1 + drift2), PKG2);
      s1.style.opacity = 1 - seg(t2, .35, .85);
      s2.style.opacity = seg(t2, .1, .55);
      s1.style.filter = `blur(${(Math.sin(Math.PI * t2) * 1.2 * S2 / z).toFixed(2)}px)`;
      s2.style.filter = `blur(${(Math.sin(Math.PI * t2) * 1.2 / z).toFixed(2)}px)`;
    }
    // callouts: in during hold, out before transition
    setCos(s0, seg(p, .07, .2) - seg(p, .25, .3));
    setCos(s1, seg(p, .45, .56) - seg(p, .6, .64));
    setCos(s2, seg(p, .8, .92));
    setChap(p < .36 ? 0 : p < .7 ? 1 : 2);
    solHead.classList.toggle('is-docked', p > .05);
    const ranges = [[0, .36], [.36, .7], [.7, 1]];
    navBtns.forEach((b, k) => b.style.setProperty('--p', clamp((p - ranges[k][0]) / (ranges[k][1] - ranges[k][0])).toFixed(3)));
  };
  const gotoP = [.16, .53, .9];
  const goto = i => {
    const top = track.getBoundingClientRect().top + scrollY;
    scrollToY(top + gotoP[i] * (track.offsetHeight - innerHeight));
  };
  $$('[data-goto]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); closeMega(); goto(+a.dataset.goto); }));

  /* ---------------- static (figma) mode ---------------- */
  if (FIGMA || !hasGsap) {
    renderRings(1); renderGauge(1); renderFuture(1);
    $$('.cnt').forEach(c => (c.textContent = c.dataset.to));
    if (FIGMA) { renderStory(.18); place(shots[0], ENG0, 1, ENG0); $$('.hs').forEach(h => (h.style.opacity = 1)); return; }
    const upd = () => { const r = track.getBoundingClientRect(); renderStory(clamp(-r.top / (r.height - innerHeight))); };
    addEventListener('scroll', upd, { passive: true }); upd();
    $$('.hs').forEach(h => (h.style.opacity = 1));
    return;
  }

  /* ---------------- GSAP choreography ---------------- */
  ScrollTrigger.create({ trigger: track, start: 'top top', end: 'bottom bottom', onUpdate: s => renderStory(s.progress) });
  renderStory(0);

  // hero entrance
  gsap.set('.hero__title .ln>span', { yPercent: 110 });
  const intro = gsap.timeline({ defaults: { ease: 'expo.out' } });
  intro.fromTo('.hero__zoom', { scale: 1.12 }, { scale: 1, duration: 2.6, ease: 'power3.out' }, 0)
    .to('.hero__title .ln>span', { yPercent: 0, duration: 1.3, stagger: .1 }, .25)
    .from('.hero__cta > *', { y: 18, opacity: 0, duration: 1, stagger: .08 }, .6)
    .from('.newsbar__in', { y: 30, opacity: 0, duration: 1.2 }, .75)
    .from('.nav__bar', { y: -16, opacity: 0, duration: 1 }, .2);
  gsap.to('.hero__media', { yPercent: 14, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero__body', { yPercent: -30, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: '20% top', end: '80% top', scrub: true } });

  // performance lead + cells
  gsap.from('.perf__lead', { y: 40, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.perf', start: 'top 78%' } });
  gsap.from('.cell', { y: 40, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: .1, scrollTrigger: { trigger: '.inst', start: 'top 82%' } });
  const rs = { t: 0 };
  gsap.to(rs, { t: 1, ease: 'none', scrollTrigger: { trigger: '#cellPlatform', start: 'top 85%', end: 'center 45%', scrub: .6 }, onUpdate: () => renderRings(rs.t) });
  const gs = { t: 0 };
  gsap.to(gs, { t: 1, duration: 2.2, ease: 'none', scrollTrigger: { trigger: '#cellPj', start: 'top 70%' }, onUpdate: () => renderGauge(gs.t) });
  $$('.cnt').forEach(c => {
    const to = +c.dataset.to, o = { v: 0 }; c.textContent = '0';
    gsap.to(o, { v: to, duration: 1.8, ease: 'expo.out', scrollTrigger: { trigger: '.inst', start: 'top 72%' }, onUpdate: () => (c.textContent = Math.round(o.v)) });
  });

  // solutions header reveal
  gsap.from('.sol__head', { y: 30, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: track, start: 'top 60%' } });

  // bento
  gsap.from('.card', { y: 60, opacity: 0, duration: 1.3, ease: 'expo.out', stagger: .08, scrollTrigger: { trigger: '.bento', start: 'top 80%' } });
  const fs = { t: 0 };
  renderFuture(0);
  gsap.to(fs, { t: 1, duration: 2.4, ease: 'power2.inOut', scrollTrigger: { trigger: '.card--future', start: 'top 70%' }, onUpdate: () => renderFuture(fs.t) });

  // x-ray
  gsap.fromTo('.xr__img', { scale: 1.14, yPercent: 4 }, { scale: 1, yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.xr', start: 'top bottom', end: 'center center', scrub: true } });
  gsap.fromTo('.xr__img', { opacity: .25 }, { opacity: 1, ease: 'none', scrollTrigger: { trigger: '.xr', start: 'top 90%', end: 'top 30%', scrub: true } });
  gsap.to('.hs', { opacity: 1, duration: .8, stagger: .18, ease: 'power2.out', scrollTrigger: { trigger: '.xr', start: 'top 35%' } });

  // footer
  gsap.from('.foot__cta > *', { y: 40, opacity: 0, duration: 1.2, ease: 'expo.out', stagger: .08, scrollTrigger: { trigger: '.foot', start: 'top 80%' } });

  addEventListener('load', () => ScrollTrigger.refresh());
})();
