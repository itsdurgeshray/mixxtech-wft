(() => {
  'use strict';
  const root = document.documentElement;
  const FIGMA = root.classList.contains('figma');
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const css = n => getComputedStyle(root).getPropertyValue(n).trim();
  const lerp = (a, b, t) => a + (b - a) * t;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- nav: compact on scroll down, fiber progress ---------- */
  const nav = $('#nav'), prog = $('#navProg');
  let lastY = scrollY, ticking = false;
  const onScroll = () => {
    const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
    prog.style.setProperty('--p', (max > 0 ? y / max : 0).toFixed(4));
    if (!nav.classList.contains('is-open')) {
      if (y > innerHeight * 0.7 && y > lastY + 4) nav.classList.add('is-compact');
      else if (y < lastY - 4 || y < innerHeight * 0.7) nav.classList.remove('is-compact');
    }
    lastY = y; ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* ---------- mega menu live previews ---------- */
  const prevBox = $('#megaPrev');
  if (prevBox) {
    const imgs = $$('img', prevBox);
    const show = k => imgs.forEach(i => i.classList.toggle('is-on', i.dataset.k === k));
    $$('[data-pane="product"] [data-prev]').forEach(a => a.addEventListener('mouseenter', () => show(a.dataset.prev)));
    $('[data-pane="product"]').addEventListener('mouseleave', () => show('hero'));
    // theme-aware hero preview
    const heroPrev = imgs.find(i => i.dataset.k === 'hero');
    const syncHero = () => { heroPrev.src = root.dataset.theme === 'dark' ? 'assets/img2/hero-dark.jpg' : 'assets/img2/hero-light.jpg'; };
    syncHero(); document.addEventListener('themechange', syncHero);
  }

  /* ---------- magnetic buttons ---------- */
  if (fine && !FIGMA) {
    $$('.btn, .fcta__port, .theme-btn').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        const dx = (e.clientX - r.left - r.width / 2) / (r.width / 2), dy = (e.clientY - r.top - r.height / 2) / (r.height / 2);
        b.style.transform = `translate(${(dx * 5).toFixed(2)}px,${(dy * 4).toFixed(2)}px)`;
      });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });
  }

  /* ---------- solutions callouts never leave the viewport ---------- */
  const cos = $$('.co--l, .co--r');
  const fitCallouts = () => {
    const W = innerWidth, pad = 16;
    cos.forEach(co => {
      if (+co.style.opacity === 0) return;
      const r = co.getBoundingClientRect(); if (!r.width) return;
      const isL = co.classList.contains('co--l'), flipped = co.classList.contains('flip');
      const extendsLeft = isL !== flipped;
      const anchor = extendsLeft ? r.right : r.left;
      let wantLeft = isL;
      if (isL && anchor - r.width < pad) wantLeft = false;
      if (!isL && anchor + r.width > W - pad) wantLeft = true;
      co.classList.toggle('flip', wantLeft !== isL);
    });
  };
  addEventListener('scroll', () => requestAnimationFrame(fitCallouts), { passive: true });
  addEventListener('resize', () => { cos.forEach(c => c.classList.remove('flip')); fitCallouts(); });

  /* ---------- footer fiber lanes into the port ---------- */
  const fc = $('#footLanes'), panel = $('.fcta'), port = $('.fcta__port');
  if (fc) {
    const ctx = fc.getContext('2d');
    let w = 0, h = 0, lanes = [], on = false, last = 0, col = '';
    const size = () => {
      const r = fc.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
      w = r.width; h = r.height; fc.width = w * d; fc.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0);
      col = css('--line-2');
      const N = 26;
      lanes = Array.from({ length: N }, (_, i) => ({ y0: lerp(-10, h + 10, i / (N - 1)), pulses: [{ t: Math.random(), v: .12 + Math.random() * .16, red: Math.random() < .4 }] }));
    };
    const target = () => {
      if (port && getComputedStyle(port).display !== 'none') {
        const pr = port.getBoundingClientRect(), cr = fc.getBoundingClientRect();
        return [pr.left - cr.left + pr.width / 2, pr.top - cr.top + pr.height / 2];
      }
      return [w + 40, h * .8];
    };
    const pt = (ln, t, T) => {
      const x0 = w * .2, y0 = ln.y0, [x3, y3] = T, x1 = w * .55, y1 = y0, x2 = w * .75, y2 = lerp(y0, y3, .9), u = 1 - t;
      return [u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3];
    };
    const draw = now => {
      if (!on) return;
      const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
      const T = target();
      ctx.clearRect(0, 0, w, h);
      ctx.lineWidth = 1; ctx.strokeStyle = col;
      lanes.forEach(ln => { ctx.beginPath(); for (let s = 0; s <= 36; s++) { const [x, y] = pt(ln, s / 36, T); s ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); });
      lanes.forEach(ln => ln.pulses.forEach(p => {
        p.t += p.v * dt; if (p.t > 1.1) { p.t = -.1; p.red = Math.random() < .4; }
        const a = Math.max(0, p.t - .12), b = Math.min(1, p.t); if (b <= a) return;
        const [x1, y1] = pt(ln, a, T), [x2, y2] = pt(ln, b, T);
        const g = ctx.createLinearGradient(x1, y1, x2, y2), c = p.red ? '223,17,25' : '18,130,233';
        g.addColorStop(0, `rgba(${c},0)`); g.addColorStop(1, `rgba(${c},.95)`);
        ctx.strokeStyle = g; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
        ctx.beginPath(); for (let s = 0; s <= 8; s++) { const [x, y] = pt(ln, lerp(a, b, s / 8), T); s ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
        ctx.lineWidth = 1; ctx.strokeStyle = col;
      }));
      requestAnimationFrame(draw);
    };
    size();
    addEventListener('resize', size);
    document.addEventListener('themechange', () => { col = css('--line-2'); });
    if (FIGMA) { on = true; draw(performance.now()); on = false; }
    else new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && !on) { on = true; last = performance.now(); requestAnimationFrame(draw); } else if (!e.isIntersecting) on = false; })).observe(fc);
  }

  /* ---------- signature mark spotlight ---------- */
  const sig = $('#sig');
  if (sig) {
    let hover = false, t = 0, sx = 30, sy = 50, tx = 30, ty = 50, run = false;
    sig.addEventListener('pointermove', e => {
      const r = sig.getBoundingClientRect(); hover = true;
      tx = (e.clientX - r.left) / r.width * 100; ty = (e.clientY - r.top) / r.height * 100;
    });
    sig.addEventListener('pointerleave', () => { hover = false; });
    const tick = () => {
      if (!run) return;
      if (!hover) { t += .006; tx = 50 + Math.sin(t) * 38; ty = 50 + Math.cos(t * 1.7) * 18; }
      sx += (tx - sx) * .08; sy += (ty - sy) * .08;
      sig.style.setProperty('--sx', sx.toFixed(2) + '%'); sig.style.setProperty('--sy', sy.toFixed(2) + '%');
      requestAnimationFrame(tick);
    };
    if (FIGMA) { sig.style.setProperty('--sx', '50%'); }
    else new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && !run) { run = true; requestAnimationFrame(tick); } else if (!e.isIntersecting) run = false; })).observe(sig);
  }
  /* ---------- mobile sticky CTA ---------- */
  const mcta = document.getElementById('mcta');
  if (mcta) {
    const heroEl = document.querySelector('.hero'), fcta = document.querySelector('.fcta');
    let footVisible = false;
    new IntersectionObserver(es => es.forEach(e => { footVisible = e.isIntersecting; upd(); }), { threshold: .05 }).observe(fcta);
    const upd = () => {
      const on = scrollY > heroEl.offsetHeight * .7 && !footVisible;
      mcta.classList.toggle('is-on', on); mcta.setAttribute('aria-hidden', !on);
    };
    addEventListener('scroll', upd, { passive: true }); upd();
  }
})();
