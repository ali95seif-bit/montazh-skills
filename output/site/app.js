{
const S = window.SITE, $ = id => document.getElementById(id), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const store = { get: k => { try { return localStorage.getItem(k) } catch { return null } }, set: (k, v) => { try { localStorage.setItem(k, v) } catch {} } };
let lang = store.get('ca-lang') || ((navigator.language || '').startsWith('ky') ? 'ky' : 'ru');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const t = (ru, ky) => lang === 'ky' ? ky : ru, L = o => esc(o[lang]), num = n => Math.round(n).toLocaleString('ru-RU');
const clients = S.clients.filter(c => c.active), sum = f => clients.reduce((a, c) => a + f(c), 0);
const gain = sum(c => c.after - c.before), ig = h => 'https://www.instagram.com/' + encodeURIComponent(h) + '/';
const wa = m => `https://wa.me/${S.phone}?text=${encodeURIComponent(m)}`;
const hello = () => t('Здравствуйте! Хочу обсудить продвижение своего бизнеса.', 'Саламатсызбы! Бизнесимди өнүктүрүүнү сүйлөшкүм келет.');
let filter = 'all', open = null, svc = 0, pos = 1;

function render() {
  document.documentElement.lang = lang;
  $$('[data-ky]').forEach(e => { e.dataset.ru ??= e.textContent; e.textContent = e.dataset[lang] });
  for (const l of ['ru', 'ky']) $('lang-' + l).setAttribute('aria-pressed', l === lang);
  $$('[data-wa]').forEach(a => { a.href = wa(hello()); a.target = '_blank'; a.rel = 'noopener' });
  $$('[data-ig]').forEach(a => { a.href = ig(S.instagram); a.target = '_blank'; a.rel = 'noopener' });
  $$('[data-tel],[data-tel-btn]').forEach(a => a.href = 'tel:+' + S.phone);
  $$('[data-tel]').forEach(a => a.textContent = S.phoneText);
  services();

  $('gal').innerHTML = clients.map(c => `<article style="background:${esc(c.color)}"><img src="${esc(c.logo)}" alt="" loading="lazy"><div><h3>${esc(c.name)}</h3><p>${L(c.about)}</p></div><a href="${ig(c.instagram)}" target="_blank" rel="noopener"><span>${t('Посмотреть аккаунт', 'Аккаунтту көрүү')}</span>@${esc(c.instagram)}</a></article>`).join('');

  $('tracks').innerHTML = [...clients].sort((a, b) => b.after - a.after).map(c => `<div class="track" data-b="${c.before}" data-a="${c.after}"><span class="nm">${esc(c.name)}</span><div class="clip"><i class="was" style="background-image:url(${encodeURI(c.photo || c.logo)})"></i><i class="now" style="background-image:url(${encodeURI(c.photo || c.logo)})"></i></div><b></b></div>`).join('');
  const F = [];
  if (S.startYear) F.push(t(`Работаем ${new Date().getFullYear() - S.startYear} лет`, `${new Date().getFullYear() - S.startYear} жылдан бери иштейбиз`));
  if (S.projectsDone) F.push(t(`Реализовали ${num(S.projectsDone)} проектов`, `${num(S.projectsDone)} долбоор ишке ашырдык`));
  $('facts').hidden = !F.length; $('facts').innerHTML = F.map(x => `<span>${x}</span>`).join('');
  seek(pos);

  projects();

  $('rev').hidden = !S.reviews.length;
  $('rev').innerHTML = S.reviews.map(card).join('');
  const cur = +(document.querySelector('[name=star]:checked')?.value || 0);
  $('stars').innerHTML = [1, 2, 3, 4, 5].map(n => `<input type="radio" name="star" id="star${n}" value="${n}"${n === cur ? ' checked' : ''}><label for="star${n}" aria-label="${n} / 5">★</label>`).join('');

  const v = $('f-srv').value; $('f-srv').innerHTML = [t('Нужна консультация', 'Кеңеш керек'), ...S.services.map(s => s.name[lang])].map((n, i) => `<option value="${i}">${esc(n)}</option>`).join(''); $('f-srv').value = v || '0';
  $('fl').innerHTML = $('nav').innerHTML.replace(/ class="on"/g, '');
  form(); review(); arrows();
  if (open) detail(open);
}
function projects() {
  $$('#filter button').forEach(b => { b.classList.toggle('on', b.dataset.f === filter); b.setAttribute('aria-pressed', b.dataset.f === filter) });
  $('prj').innerHTML = clients.filter(c => filter === 'all' || c.type === filter).map(c => `<button data-p="${esc(c.id)}"><span class="im"><img src="${esc(c.photo || c.logo)}" alt="" loading="lazy"></span><span class="nm">${esc(c.name)}</span><span>${L(c.kind)}</span><b>${c.salesX ? `<i>×${c.salesX}</i>${t('рост продаж', 'сатуунун өсүшү')}` : `<i>+${num(c.after - c.before)}</i>${t('подписчиков', 'жазылуучу')}`}</b></button>`).join('');
  window.caMotion?.();
}
function services() {
  $('sl').innerHTML = S.services.map((s, i) => `<button data-s="${i}" id="sb${i}" aria-controls="sp${i}">${L(s.name)}<i class="pm"></i></button><div class="sp" id="sp${i}" role="region" aria-labelledby="sb${i}"><div><img src="${esc(s.photo)}" alt="" loading="lazy"><p class="big">${L(s.short)}</p><p>${L(s.full)}</p><p class="fit"><b>${t('Кому подходит:', 'Кимге ылайыктуу:')}</b> ${L(s.fit)}</p><ul>${s.list[lang].map(x => `<li>${esc(x)}</li>`).join('')}</ul><a class="btn" target="_blank" rel="noopener" href="${wa(t('Здравствуйте! Интересует услуга: ', 'Саламатсызбы! Мени кызыктырган кызмат: ') + s.name[lang])}">${t('Заказать услугу', 'Кызматка заказ берүү')}</a></div></div>`).join('');
  if (!$('pics').children.length) $('pics').innerHTML = S.services.map(s => `<img src="${esc(s.photo)}" alt="" loading="lazy">`).join('');
  pick();
}
function pick() {
  S.services.forEach((_, i) => { $('sb' + i).setAttribute('aria-expanded', i === svc); $('sp' + i).classList.toggle('on', i === svc) });
  if (svc < 0) return; const now = $('pics').querySelector('.on'), next = $('pics').children[svc];
  if (now !== next) { $$('#pics img').forEach(m => m.classList.toggle('was', m === now)); now?.classList.remove('on'); next.classList.add('on') }
}
/* дорожка роста: k = 0 «до нас», k = 1 «сейчас» */
function seek(k) {
  pos = k; const top = Math.max(...clients.map(c => c.after)); let all = 0;
  $$('.track').forEach(r => { const b = +r.dataset.b, a = +r.dataset.a, n = b + (a - b) * k; all += n;
    r.querySelector('.was').style.width = b / top * 100 + '%'; r.querySelector('.now').style.width = (n - b) / top * 100 + '%'; r.lastElementChild.textContent = num(n) });
  $('total').textContent = num(all); $('scrub').value = k * 1000; $('scrub').style.setProperty('--k', k * 100 + '%');
}
let raf = 0;
const stop = () => { cancelAnimationFrame(raf); raf = 0; $('play').classList.remove('on') };
function play() {
  if (raf) return stop();
  const from = pos >= 1 ? 0 : pos, s = performance.now(), T = 3200 * (1 - from); $('play').classList.add('on');
  const run = now => { const q = Math.min(1, (now - s) / T); seek(from + (1 - from) * q); if (q < 1) raf = requestAnimationFrame(run); else stop() };
  raf = requestAnimationFrame(run);
}
function detail(id) {
  open = id; const c = clients.find(c => c.id === id); if (!c) return;
  const h = `<img class="d-pic" src="${esc(c.photo || c.logo)}" alt=""><div class="d-b"><h2 id="dlg-h">${esc(c.name)}</h2><p>${L(c.kind)}</p><p class="d-n">${num(c.before)} → ${num(c.after)} <span>${t('подписчиков', 'жазылуучу')}${c.before ? `, +${Math.round((c.after / c.before - 1) * 100)}%` : ''}</span></p><h3>${t('Задача', 'Милдет')}</h3><p>${L(c.task)}</p><h3>${t('Что сделали', 'Эмне кылдык')}</h3><p>${L(c.about)}</p><h3>${t('Результат', 'Натыйжа')}</h3><p>${L(c.sales)}.</p><div class="btns"><a class="btn" target="_blank" rel="noopener" href="${wa(t('Здравствуйте! Хочу такой же результат, как у ', 'Саламатсызбы! Мага да ушундай натыйжа керек: ') + c.name)}">${t('Хочу такой результат', 'Мага да ушундай керек')}</a><button class="btn ghost" data-close>${t('Назад', 'Артка')}</button></div></div>`;
  $('dlg-b').innerHTML = h; if (!$('dlg').open) { $('dlg').showModal(); $('dlg').scrollTop = 0; document.body.classList.add('lock') }
}
function form() {
  const g = i => $('f-' + i).value.trim(), sel = $('f-srv').selectedOptions[0]?.textContent || '';
  const m = [t('Здравствуйте!', 'Саламатсызбы!'), g('name') && t('Меня зовут ', 'Менин атым ') + g('name') + '.', g('biz') && t('Мой бизнес: ', 'Менин бизнесим: ') + g('biz') + '.', sel + '.', g('msg')].filter(Boolean).join('\n');
  $('f-go').href = wa(m);
}
/* отзывы */
const card = r => `<article class="rv-c"><div class="st" aria-label="${r.stars} / 5">${'★'.repeat(r.stars)}<i>${'★'.repeat(5 - r.stars)}</i></div><p class="tt">${esc(r.text)}</p><div class="who">${r.photo ? `<img src="${esc(r.photo)}" alt="">` : `<span class="av">${esc((r.name || '?').trim()[0])}</span>`}<div><b>${esc(r.name)}</b><span>${esc(r.business)}</span></div></div></article>`;
function review() {
  const g = i => $('r-' + i).value.trim(), stars = +(document.querySelector('[name=star]:checked')?.value || 0);
  $('pv').innerHTML = card({ stars, name: g('name') || t('Ваше имя', 'Атыңыз'), business: g('biz') || t('Ваш бизнес', 'Бизнесиңиз'), text: g('text') || t('Здесь появится ваш текст.', 'Бул жерде сиздин текст чыгат.') });
  $('r-go').href = wa([t('Отзыв для сайта Content Academy', 'Content Academy сайты үчүн пикир'), '★'.repeat(stars) + '☆'.repeat(5 - stars) + ` (${stars}/5)`, g('name') + (g('biz') ? ', ' + g('biz') : ''), g('text')].join('\n'));
  return !stars ? t('Поставьте звёзды: от 1 до 5.', 'Жылдызча коюңуз: 1ден 5ке чейин.') : !g('name') ? t('Напишите ваше имя.', 'Атыңызды жазыңыз.') : !g('text') ? t('Напишите текст отзыва.', 'Пикириңизди жазыңыз.') : '';
}
const arrows = () => $('arrows').hidden = $('gal').scrollWidth <= $('gal').clientWidth + 4;
const menu = o => { $('nav').classList.toggle('open', o); $('burger').setAttribute('aria-expanded', o); document.body.classList.toggle('lock', o) };

/* события */
document.addEventListener('click', e => {
  const q = s => e.target.closest(s); let b;
  if (b = q('[data-s]')) { const n = +b.dataset.s, wide = matchMedia('(min-width:861px)').matches; svc = n === svc && !wide ? -1 : n; pick(); if (!wide && svc >= 0) setTimeout(() => { const y = b.getBoundingClientRect().top; if (y < 68 || y > innerHeight * .5) b.scrollIntoView({ block: 'start' }) }, 460) }
  else if (b = q('button[data-p]')) detail(b.dataset.p);
  else if (q('[data-close]') || e.target === $('dlg')) $('dlg').close();
  else if (b = q('[data-f]')) { filter = b.dataset.f; projects() }
  else if (q('#nav a')) menu(false);
});
$('dlg').addEventListener('close', () => { open = null; document.body.classList.remove('lock') });
$('dlg-x').onclick = () => $('dlg').close();
$('burger').onclick = () => menu(!$('nav').classList.contains('open'));
for (const l of ['ru', 'ky']) $('lang-' + l).onclick = () => { lang = l; store.set('ca-lang', l); render() };
const step = d => $('gal').scrollBy({ left: d * ($('gal').firstElementChild.offsetWidth), behavior: 'smooth' });
$('prev').onclick = () => step(-1); $('next').onclick = () => step(1);
$('gal').onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); step(d) } };
$('play').onclick = play; $('scrub').oninput = e => { stop(); seek(e.target.value / 1000) };
addEventListener('keydown', e => e.key === 'Escape' && $('nav').classList.contains('open') && menu(false));
addEventListener('resize', () => { arrows(); if (innerWidth > 1180 && $('nav').classList.contains('open')) menu(false) });
$('form').onsubmit = e => { e.preventDefault(); $('f-go').click() };

/* черновик заявки не теряется при перезагрузке */
const F = ['name', 'biz', 'srv', 'msg'];
const saveDraft = () => { form(); try { sessionStorage.setItem('ca-form', JSON.stringify(F.map(i => $('f-' + i).value))) } catch {} };
$('form').addEventListener('input', saveDraft);

$('rform').addEventListener('input', () => { review(); $('r-err').textContent = ''; try { sessionStorage.setItem('ca-rev', JSON.stringify([document.querySelector('[name=star]:checked')?.value || 0, ...['name', 'biz', 'text'].map(i => $('r-' + i).value)])) } catch {} });
$('r-go').onclick = e => { const m = review(); $('r-err').textContent = m; if (m) e.preventDefault() };
$('rform').onsubmit = e => { e.preventDefault(); $('r-go').click() };

/* активный пункт меню и кнопка «наверх» */
const spy = () => { let id = 'home'; $$('main>section').forEach(s => { if (s.getBoundingClientRect().top < innerHeight * .4) id = s.id }); if (innerHeight + scrollY > document.documentElement.scrollHeight - 8) id = 'contacts'; $$('#nav a').forEach(a => a.classList.toggle('on', a.hash === '#' + id)); $('up').classList.toggle('show', $('services').getBoundingClientRect().top < 80) };
addEventListener('scroll', spy, { passive: true });

render(); spy();
try { JSON.parse(sessionStorage.getItem('ca-form') || '[]').forEach((v, i) => $('f-' + F[i]).value = v); form() } catch {}

try { const r = JSON.parse(sessionStorage.getItem('ca-rev') || 'null'); if (r) { if (r[0] > 0) $('star' + r[0]).checked = true; ['name', 'biz', 'text'].forEach((i, n) => $('r-' + i).value = r[n + 1]); review() } } catch {}

/* дорожка проигрывается один раз, когда до неё долистали */
if (matchMedia('(prefers-reduced-motion: reduce)').matches) document.querySelector('#home video').pause();
else new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { o.disconnect(); seek(0); play() } }, { threshold: .55 }).observe($('tl'));
}
