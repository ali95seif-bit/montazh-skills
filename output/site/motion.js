/* Движение: объектив на главной и несколько спокойных анимаций при прокрутке.
   Если 3D не поддерживается или включено «уменьшить движение», остаётся обычная страница с готовым снимком объектива. */
{
  const $ = q => document.querySelector(q), root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (window.gsap && window.ScrollTrigger && !calm) {
    gsap.registerPlugin(ScrollTrigger); ScrollTrigger.config({ ignoreMobileResize: true });
    root.classList.add('anim');
    const stage = $('.stage'), video = $('#reel'), scene = { p: 0 }; let L = null, seen = true;

    gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '#home', start: 'top top', end: 'bottom bottom', scrub: .7 } })
      .to(scene, { p: 1, duration: .86 }, 0)
      .fromTo('.hero', { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -60, duration: .13 }, .02)
      .fromTo('.veil', { opacity: 0 }, { opacity: 1, duration: .12 }, .76)
      .fromTo('.inside', { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: .12, ease: 'power2.out' }, .79)
      .to({}, { duration: .09 }, .91);

    const flat = () => { /* нет 3D: показываем видео обычным способом */ root.classList.add('flat'); gsap.fromTo(video, { opacity: 0 }, { opacity: 1, ease: 'none', scrollTrigger: { trigger: '#home', start: '25% top', end: '60% top', scrub: true } }) };
    const boot = async () => {
      try {
        await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'js/lens.js'; s.onload = ok; s.onerror = no; document.head.append(s) });
        await Promise.race([document.fonts.load('600 40px Geologica', 'CONTENT БИШКЕК'), new Promise(r => setTimeout(r, 1500))]);
        L = window.caLens($('#lens'), video, 'img/reel.jpg');
        const fit = () => L.size(stage.clientWidth, stage.clientHeight); fit(); new ResizeObserver(fit).observe(stage);
        $('#lens').addEventListener('webglcontextlost', () => { L = null; root.classList.remove('gl'); flat() });
        root.classList.add('gl');
        gsap.ticker.add(() => { if (L && seen && !document.hidden) { L.set(scene.p); L.frame() } });
        if (matchMedia('(hover:hover)').matches) addEventListener('pointermove', e => L?.mouse(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1), { passive: true });
      } catch { flat() }
    };
    if (document.readyState === 'complete') boot(); else addEventListener('load', boot);
    new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen) video.play().catch(() => {}); else video.pause() }).observe(stage);

    /* остальное пересоздаётся, когда меняются язык или фильтр */
    let ctx, h = 0, timer;
    window.caMotion = () => {
      ctx?.revert();
      ctx = gsap.context(() => {
        gsap.from('.disc circle:last-child', { strokeDashoffset: 1, duration: 1.6, ease: 'power3.inOut', stagger: .16, scrollTrigger: { trigger: '.rings', start: 'top 72%', once: true } });
        const c = gsap.timeline({ scrollTrigger: { trigger: '.plot', start: 'top 70%', once: true } });
        c.from('.plot svg', { clipPath: 'inset(-5% 100% -5% 0%)', duration: 1.7, ease: 'power3.inOut' }).from('.pt.end', { scale: 0, duration: .5, ease: 'back.out(2)', stagger: .07 }, '-=.35').from('.lb.b', { opacity: 0, x: -14, duration: .6, ease: 'power2.out', stagger: .07 }, '<');
        const li = gsap.utils.toArray('.steps li'), lit = k => li.forEach((e, i) => e.classList.toggle('lit', k >= i / 4 - .002));
        lit(0); ScrollTrigger.create({ trigger: '.steps', start: 'top 74%', end: innerWidth > 700 ? 'top 24%' : 'bottom 55%', onUpdate: s => { lit(s.progress); gsap.set('#mark', { x: s.progress * ($('.ruler').clientWidth - 3) }); $('.steps').style.setProperty('--my', s.progress * ($('.steps').clientHeight - 3) + 'px') } });
        gsap.utils.toArray('.im').forEach(m => gsap.fromTo(m.firstElementChild, { yPercent: -10.5 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: m, start: 'top bottom', end: 'bottom top', scrub: true } }));
        gsap.fromTo('.phone', { rotateY: -26, rotateX: 9 }, { rotateY: 10, rotateX: -3, ease: 'none', scrollTrigger: { trigger: '.tilt', start: 'top bottom', end: 'bottom top', scrub: .6 } });
        gsap.fromTo('.bglens', { rotate: -14 }, { rotate: 10, ease: 'none', scrollTrigger: { trigger: '#contacts', start: 'top bottom', end: 'bottom bottom', scrub: .6 } });
      });
      ScrollTrigger.refresh();
    };
    window.caMotion();
    new ResizeObserver(() => { const n = document.body.offsetHeight; if (n !== h) { h = n; clearTimeout(timer); timer = setTimeout(() => ScrollTrigger.refresh(), 200) } }).observe(document.body);
  } else document.querySelectorAll('.steps li').forEach(e => e.classList.add('lit'));
}
