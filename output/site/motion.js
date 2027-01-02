/* Анимации при прокрутке (GSAP). Без этого файла или при «уменьшить движение» сайт работает так же, только без них. */
if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  const $ = q => document.querySelector(q), root = document.documentElement;
  const motion = '(prefers-reduced-motion: no-preference)';
  let on = false, pics = [];

  /* фото проектов чуть сдвигаются внутри рамки; вызывается и после фильтра */
  window.caMotion = () => {
    pics.forEach(t => { t.scrollTrigger?.kill(); t.kill() }); pics = [];
    if (on) pics = gsap.utils.toArray('.im').map(m => gsap.fromTo(m.firstElementChild, { yPercent: -12 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: m, start: 'top bottom', end: 'bottom top', scrub: true } }));
  };

  const mm = gsap.matchMedia();
  mm.add(motion + ' and (min-height: 520px)', () => {
    root.classList.add('anim'); on = true;

    /* главная: полный экран → вертикальный ролик 9:16 */
    const stage = $('.stage'), film = $('.film');
    const box = () => {
      const W = stage.clientWidth, H = stage.clientHeight, phone = W <= 600;
      const h = phone ? H * .6 : Math.min(H * .86, W * .5), w = h * 9 / 16, x = (W - w) / 2, y = phone ? 20 : (H - h) / 2;
      for (const [k, v] of Object.entries({ rx: x, ry: y, rw: w, rh: h })) stage.style.setProperty('--' + k, v + 'px');
      return `inset(${y}px ${x}px ${H - y - h}px ${x}px round 28px)`;
    };
    box();
    gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '#home', start: 'top 68px', end: 'bottom bottom', scrub: .4, invalidateOnRefresh: true } })
      .fromTo('.hero', { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -70, duration: .28 }, 0)
      .fromTo(film, { clipPath: 'inset(0px 0px 0px 0px round 0px)' }, { clipPath: box, duration: .62, ease: 'power2.inOut' }, .05)
      .to('.shade', { opacity: 0, duration: .4 }, .15)
      .fromTo('.rui', { opacity: 0 }, { opacity: 1, duration: .15 }, .58)
      .fromTo('.after p:first-child', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .16, ease: 'power2.out' }, .32)
      .fromTo('.after p:last-child', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .16, ease: 'power2.out' }, .5)
      .to({}, { duration: .18 });

    /* этапы вырастают лестницей */
    gsap.from('.steps li', { clipPath: innerWidth > 860 ? 'inset(100% 0% 0% 0%)' : 'inset(0% 100% 0% 0%)', duration: .8, ease: 'expo.out', stagger: .14, clearProps: 'clipPath', scrollTrigger: { trigger: '.steps', start: 'top 78%', once: true } });

    window.caMotion();

    /* высота страницы меняется (язык, услуги, фильтр) — пересчитать точки */
    let h = 0, timer; const ro = new ResizeObserver(() => { const n = document.body.offsetHeight; if (n !== h) { h = n; clearTimeout(timer); timer = setTimeout(() => ScrollTrigger.refresh(), 200) } });
    ro.observe(document.body);
    return () => { ro.disconnect(); clearTimeout(timer); on = false; window.caMotion(); root.classList.remove('anim'); };
  });

  /* вне экрана видео не крутится */
  const v = $('#home video');
  if (matchMedia(motion).matches) new IntersectionObserver(e => e[0].isIntersecting ? v.play().catch(() => {}) : v.pause()).observe($('.stage'));
}
