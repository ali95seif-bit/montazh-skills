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
let filter = 'all', shown = false, open = null;

/* появление блоков при прокрутке */
const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target) } }), { rootMargin: '0px 0px -6% 0px' });
const reveal = () => $$('.head,.srv>*,.cl,.ab>*,.rvw>*,.con>*').forEach((el, i) => { if (!el.dataset.rv) { el.dataset.rv = 1; if (!shown) { el.classList.add('rv'); el.style.transitionDelay = ([...el.parentNode.children].indexOf(el) % 3) * 70 + 'ms'; seen.observe(el) } } });
// после появления убираем служебный класс, чтобы работал эффект наведения
document.addEventListener('transitionend', e => { if (e.target.classList.contains('in') && e.propertyName === 'transform') { e.target.classList.remove('rv', 'in'); e.target.style.transitionDelay = '' } });

function render() {
  document.documentElement.lang = lang;
  $$('[data-ky]').forEach(e => { e.dataset.ru ??= e.textContent; e.textContent = e.dataset[lang] });
  for (const l of ['ru', 'ky']) $('lang-' + l).setAttribute('aria-pressed', l === lang);
  $$('[data-wa]').forEach(a => { a.href = wa(hello()); a.target = '_blank'; a.rel = 'noopener' });
  $$('[data-ig]').forEach(a => { a.href = ig(S.instagram); a.target = '_blank'; a.rel = 'noopener' });
  $$('[data-tel],[data-tel-btn]').forEach(a => a.href = 'tel:+' + S.phone);
  $$('[data-tel]').forEach(a => a.textContent = S.phoneText);
  $('heroGain').textContent = '+' + num(gain);
  const zero = clients.filter(c => !c.before).sort((x, y) => y.after - x.after)[0];
  $('chipX').textContent = '×' + Math.max(0, ...clients.map(c => c.salesX || 0));
  $('chipZ').textContent = zero ? '0 → ' + num(zero.after) : '+' + num(gain);
  $('caps').innerHTML = S.services.map((s, i) => `<button data-s="${i}">${L(s.name)}</button>`).join('');

  $('srv').innerHTML = S.services.map((s, i) => `<button data-s="${i}"><span class="pic"><img src="${esc(s.photo)}" alt="" loading="lazy"></span><span class="tx"><span class="nm">${L(s.name)}</span><span class="ds">${L(s.short)}</span><span class="go">${t('Подробнее', 'Толугураак')} →</span></span></button>`).join('')
    + `<div class="ask"><div><h3>${t('Не знаете, с чего начать?', 'Эмнеден баштоону билбейсизби?')}</h3><p>${t('Расскажите о бизнесе, и мы подскажем, что нужно именно вам.', 'Бизнесиңиз тууралуу айтып бериңиз, сизге эмне керегин сунуштайбыз.')}</p></div><a class="btn" href="${wa(hello())}" target="_blank" rel="noopener">${t('Спросить совета', 'Кеңеш суроо')}</a></div>`;

  $('gal').innerHTML = clients.map(c => `<article class="cl"><div class="top" style="background:${esc(c.color)}"><img src="${esc(c.logo)}" alt="${t('Логотип', 'Логотип')} ${esc(c.name)}"></div><div class="tx"><h3>${esc(c.name)}</h3><span>${L(c.kind)}</span><span class="at">@${esc(c.instagram)}</span><p>${L(c.about)}</p><a class="btn" href="${ig(c.instagram)}" target="_blank" rel="noopener">${t('Посмотреть аккаунт', 'Аккаунтту көрүү')}</a></div></article>`).join('');

  const maxX = Math.max(0, ...clients.map(c => c.salesX || 0)), N = [];
  if (S.startYear) N.push([new Date().getFullYear() - S.startYear, '', t('лет работаем с бизнесом', 'жыл бизнес менен иштейбиз')]);
  if (S.projectsDone) N.push([S.projectsDone, '', t('реализованных проектов', 'ишке ашкан долбоор')]);
  N.push([clients.length, '', t('бизнеса ведём сейчас', 'бизнести азыр жүргүзөбүз')], [sum(c => c.after), '', t('человек подписаны на аккаунты клиентов', 'адам кардарлардын аккаунттарына жазылган')]);
  if (maxX) N.push([maxX, '×', t('лучший рост продаж', 'эң жогорку сатуу өсүшү')]);
  $('nums').innerHTML = N.map(([n, p, x]) => `<div><b data-n="${n}" data-p="${p}">${p}${num(n)}</b><span>${x}</span></div>`).join('');

  const top = Math.max(...clients.map(c => c.after));
  $('bars').innerHTML = [...clients].sort((a, b) => b.after - a.after).map(c => `<div class="bar"><span class="nm">${esc(c.name)}</span><div class="tr"><i class="a" style="width:${c.before / top * 98}%"></i><i class="b" style="width:${(c.after - c.before) / top * 98}%"></i></div><span class="v">${num(c.before)} → <b>${num(c.after)}</b></span></div>`).join('');

  projects();

  $('rev').hidden = !S.reviews.length;
  $('rev').innerHTML = S.reviews.map(card).join('');
  const cur = +(document.querySelector('[name=star]:checked')?.value || 0);
  $('stars').innerHTML = [1, 2, 3, 4, 5].map(n => `<input type="radio" name="star" id="star${n}" value="${n}"${n === cur ? ' checked' : ''}><label for="star${n}" aria-label="${n} / 5">★</label>`).join('');

  const v = $('f-srv').value; $('f-srv').innerHTML = [t('Нужна консультация', 'Кеңеш керек'), ...S.services.map(s => s.name[lang])].map((n, i) => `<option value="${i}">${esc(n)}</option>`).join(''); $('f-srv').value = v || '0';
  $('fl').innerHTML = $('nav').innerHTML.replace(/ class="on"/g, '');
  form(); review(); reveal(); shown = true; arrows();
  if (open) detail(...open);
}
function projects() {
  $$('#filter button').forEach(b => { b.classList.toggle('on', b.dataset.f === filter); b.setAttribute('aria-pressed', b.dataset.f === filter) });
  $('prj').innerHTML = clients.filter(c => filter === 'all' || c.type === filter).map(c => `<button data-p="${esc(c.id)}" style="--c:${esc(c.color)}"><img src="${esc(c.photo || c.logo)}" alt="" loading="lazy"><span class="tx"><span><span class="nm">${esc(c.name)}</span><span>${L(c.kind)}</span></span><span class="rs">${L(c.sales)}</span></span></button>`).join('');
}
function detail(kind, id) {
  open = [kind, id]; let h;
  if (kind === 's') { const s = S.services[id];
    h = `<img class="d-pic" src="${esc(s.photo)}" alt=""><div class="d-b"><h2 id="dlg-h">${L(s.name)}</h2><p>${L(s.full)}</p><h3>${t('Что входит', 'Эмнелер кирет')}</h3><ul>${s.list[lang].map(x => `<li>${esc(x)}</li>`).join('')}</ul><h3>${t('Кому подходит', 'Кимге ылайыктуу')}</h3><p>${L(s.fit)}</p><div class="btns"><a class="btn" target="_blank" rel="noopener" href="${wa(t('Здравствуйте! Интересует услуга: ', 'Саламатсызбы! Мени кызыктырган кызмат: ') + s.name[lang])}">${t('Заказать услугу', 'Кызматка заказ берүү')}</a><button class="btn ghost" data-close>${t('Назад', 'Артка')}</button></div></div>`;
  } else { const c = clients.find(c => c.id === id); if (!c) return;
    h = `<img class="d-pic" src="${esc(c.photo || c.logo)}" alt=""><div class="d-b"><h2 id="dlg-h">${esc(c.name)}</h2><p>${L(c.kind)}</p><div class="d-n"><div><b>${num(c.before)} → ${num(c.after)}</b>${t('подписчиков', 'жазылуучу')}</div>${c.before ? `<div><b>+${Math.round((c.after / c.before - 1) * 100)}%</b>${t('рост аудитории', 'аудиториянын өсүшү')}</div>` : ''}</div><h3>${t('Задача', 'Милдет')}</h3><p>${L(c.task)}</p><h3>${t('Что сделали', 'Эмне кылдык')}</h3><p>${L(c.about)}</p><h3>${t('Результат', 'Натыйжа')}</h3><p>${L(c.sales)}.</p><div class="btns"><a class="btn" target="_blank" rel="noopener" href="${wa(t('Здравствуйте! Хочу такой же результат, как у ', 'Саламатсызбы! Мага да ушундай натыйжа керек: ') + c.name)}">${t('Хочу такой результат', 'Мага да ушундай керек')}</a><button class="btn ghost" data-close>${t('Назад', 'Артка')}</button></div></div>`;
  }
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
const tab = id => $$('[role=tab]').forEach(b => { const on = b.id === id; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; $(b.getAttribute('aria-controls')).hidden = !on });

/* события */
document.addEventListener('click', e => {
  const q = s => e.target.closest(s); let b;
  if (b = q('[data-s]')) detail('s', +b.dataset.s);
  else if (b = q('button[data-p]')) detail('p', b.dataset.p);
  else if (q('[data-close]') || e.target === $('dlg')) $('dlg').close();
  else if (b = q('[data-f]')) { filter = b.dataset.f; projects() }
  else if (b = q('[role=tab]')) tab(b.id);
  else if (q('#nav a')) menu(false);
});
$('dlg').addEventListener('close', () => { open = null; document.body.classList.remove('lock') });
$('dlg-x').onclick = () => $('dlg').close();
$('burger').onclick = () => menu(!$('nav').classList.contains('open'));
for (const l of ['ru', 'ky']) $('lang-' + l).onclick = () => { lang = l; store.set('ca-lang', l); render() };
const step = d => $('gal').scrollBy({ left: d * ($('gal').firstElementChild.offsetWidth + 18), behavior: 'smooth' });
$('prev').onclick = () => step(-1); $('next').onclick = () => step(1);
$('gal').onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); step(d) } };
document.querySelector('[role=tablist]').onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { const T = $$('[role=tab]'), n = T[(T.indexOf(document.activeElement) + d + T.length) % T.length]; tab(n.id); n.focus() } };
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
const spy = () => { let id = 'home'; $$('main>section').forEach(s => { if (s.getBoundingClientRect().top < innerHeight * .4) id = s.id }); if (innerHeight + scrollY > document.documentElement.scrollHeight - 8) id = 'contacts'; $$('#nav a').forEach(a => a.classList.toggle('on', a.hash === '#' + id)); $('up').classList.toggle('show', scrollY > innerHeight * .8) };
addEventListener('scroll', spy, { passive: true });

render(); tab('t-res'); spy();
try { JSON.parse(sessionStorage.getItem('ca-form') || '[]').forEach((v, i) => $('f-' + F[i]).value = v); form() } catch {}

try { const r = JSON.parse(sessionStorage.getItem('ca-rev') || 'null'); if (r) { if (r[0] > 0) $('star' + r[0]).checked = true; ['name', 'biz', 'text'].forEach((i, n) => $('r-' + i).value = r[n + 1]); review() } } catch {}

/* счётчики и наклон телефона */
if (matchMedia('(prefers-reduced-motion: reduce)').matches) document.querySelector('.bgv').pause();
else {
  const count = new IntersectionObserver((es, o) => { if (!es[0].isIntersecting) return; o.disconnect(); const s = performance.now();
    const run = now => { const k = Math.min(1, (now - s) / 1400), q = 1 - (1 - k) ** 3; $$('#nums b').forEach(b => b.textContent = b.dataset.p + num(b.dataset.n * q)); if (k < 1) requestAnimationFrame(run) }; requestAnimationFrame(run) }, { threshold: .3 });
  count.observe($('nums'));
  const grow = new IntersectionObserver((es, o) => { if (!es[0].isIntersecting) return; o.disconnect(); const I = $$('#bars i'), w = I.map(i => i.style.width); I.forEach(i => { i.style.transition = 'none'; i.style.width = 0 }); $('bars').offsetWidth; I.forEach((i, n) => { i.style.transition = ''; i.style.width = w[n] }) }, { threshold: .2 });
  grow.observe($('bars'));
  if (matchMedia('(hover:hover)').matches) $('home').onpointermove = e => { $('stage').style.setProperty('--x', e.clientX / innerWidth - .5); $('stage').style.setProperty('--y', e.clientY / innerHeight - .5) };
}
}
