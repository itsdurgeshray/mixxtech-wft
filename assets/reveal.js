// Cinematic section load-ups (GSAP ScrollTrigger). Static/figma and reduced-motion skip.
(() => {
  const root = document.documentElement;
  if (root.classList.contains('figma') || matchMedia('(prefers-reduced-motion: reduce)').matches || !window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  const E = 'expo.out';

  // performance lead: blur-to-focus
  gsap.from('.perf__lead', { filter: 'blur(14px)', letterSpacing: '0.02em', duration: 1.6, ease: E, scrollTrigger: { trigger: '.perf', start: 'top 78%' } });

  // instrument cells: curtain wipe upward, staggered
  gsap.fromTo('.cell', { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'power4.out', stagger: .14, scrollTrigger: { trigger: '.inst', start: 'top 82%' } });
  gsap.fromTo('.cta-strip', { clipPath: 'inset(0% 50% 0% 50% round 16px)' }, { clipPath: 'inset(0% 0% 0% 0% round 16px)', duration: 1.3, ease: E, scrollTrigger: { trigger: '.cta-strip', start: 'top 92%' } });

  // solutions stage: opens like an aperture as it arrives
  gsap.fromTo('.sol__pin', { clipPath: 'inset(8% 6% 0% 6% round 32px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none', scrollTrigger: { trigger: '#solutions', start: 'top bottom', end: 'top top', scrub: true } });

  // bento cards: rise from a mask, inner visual settles from zoom
  document.querySelectorAll('.card').forEach((c, i) => {
    const st = { trigger: c, start: 'top 88%' };
    gsap.fromTo(c, { clipPath: 'inset(12% 0% 0% 0% round 24px)' }, { clipPath: 'inset(0% 0% 0% 0% round 24px)', duration: 1.5, ease: E, delay: (i % 2) * .12, scrollTrigger: st });
    const v = c.querySelector('.card__photo, .card__viz');
    if (v) gsap.from(v, { scale: 1.12, filter: 'blur(10px)', duration: 1.8, ease: E, delay: (i % 2) * .12, scrollTrigger: st });
    const t = c.querySelector('.card__txt');
    if (t) gsap.from(t.children, { y: 24, opacity: 0, duration: 1.1, ease: E, stagger: .08, delay: .25 + (i % 2) * .12, scrollTrigger: st });
  });

  // transparent tray: widescreen letterbox opening + hotspot cascade handled in v2
  gsap.fromTo('.xr__stage', { clipPath: 'inset(22% 18% 22% 18% round 28px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none', scrollTrigger: { trigger: '.xr', start: 'top 85%', end: 'top 15%', scrub: true } });
  gsap.from('.xr__cta > *', { y: 30, opacity: 0, filter: 'blur(8px)', duration: 1.2, ease: E, stagger: .1, scrollTrigger: { trigger: '.xr__cta', start: 'top 92%' } });

  // footer CTA panel: scale-in with a soft depth blur, columns cascade
  gsap.from('.fcta', { scale: .94, filter: 'blur(10px)', opacity: 0, duration: 1.4, ease: E, scrollTrigger: { trigger: '.fcta', start: 'top 88%' } });
  gsap.from('.foot__grid > *', { y: 30, opacity: 0, duration: 1.1, ease: E, stagger: .08, scrollTrigger: { trigger: '.foot__grid', start: 'top 92%' } });
  gsap.from('.sig', { yPercent: 18, opacity: 0, duration: 1.8, ease: E, scrollTrigger: { trigger: '.sig', start: 'top 95%' } });
})();
