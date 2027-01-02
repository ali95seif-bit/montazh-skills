{
const S = window.SITE, $ = id => document.getElementById(id), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const store = { get: k => { try { return localStorage.getItem(k) } catch { return null } }, set: (k, v) => { try { localStorage.setItem(k, v) } catch {} } };
let lang = store.get('ca-lang') || ((navigator.language || '').startsWith('ky') ? 'ky' : 'ru');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const t = (ru, ky) => lang === 'ky' ? ky : ru, L = o => esc(o[lang]), num = n => Math.round(n).toLocaleString('ru-RU');
const clients = S.clients.filter(c => c.active), sum = f => clients.reduce((a, c) => a + f(c), 0);
const ig = h => 'https://www.instagram.com/' + encodeURIComponent(h) + '/', wa = m => `https://wa.me/${S.phone}?text=${encodeURIComponent(m)}`;
const hello = () => t('Здравствуйте! Хочу обсудить продвижение своего бизнеса.', 'Саламатсызбы! Бизнесимди өнүктүрүүнү сүйлөшкүм келет.');
const wide = () => matchMedia('(min-width:981px)').matches;
let filter = 'all', open = null, svc = 1, who = clients[0]?.id;

function render() {
  document.documentElement.lang = lang;
  $$('[data-ky]').forEach(e => { e.dataset.ru ??= e.textContent; e.textContent = e.dataset[lang] });
  for (const l of ['ru', 'ky']) $('lang-' + l).setAttribute('aria-pressed', l === lang);
  const out = (q, h) => $$(q).forEach(a => { a.href = h; a.target = '_blank'; a.rel = 'noopener' });
  out('[data-wa]', wa(hello())); out('[data-ig]', ig(S.instagram));
  $$('[data-tel],[data-tel-btn]').forEach(a => a.href = 'tel:+' + S.phone); $$('[data-tel]').forEach(a => a.textContent = S.phoneText);

  $('cols').innerHTML = S.services.map((s, i) => `<article class="col" id="co${i}"><img src="${esc(s.photo)}" alt="" loading="lazy"${s.focus ? ` style="object-position:${esc(s.focus)}"` : ''}><button data-s="${i}" aria-controls="cb${i}"><span>${L(s.name)}</span></button><div class="cb" id="cb${i}"><h3>${L(s.name)}</h3><div><p>${L(s.full)}</p><p class="fit">${t('Кому подходит:', 'Кимге ылайыктуу:')} ${L(s.fit)[0].toLowerCase() + L(s.fit).slice(1)}</p></div><div><ul>${s.list[lang].map(x => `<li>${esc(x)}</li>`).join('')}</ul><a class="btn" target="_blank" rel="noopener" href="${wa(t('Здравствуйте! Интересует услуга: ', 'Саламатсызбы! Мени кызыктырган кызмат: ') + s.name[lang])}">${t('Заказать услугу', 'Кызматка заказ берүү')}</a></div></div></article>`).join('');
  pick();

  $('rings').innerHTML = clients.map(c => `<article class="ring"><div class="disc"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="49" vector-effect="non-scaling-stroke"/><circle cx="50" cy="50" r="49" pathLength="1"/></svg><img src="${esc(c.logo)}" alt="" loading="lazy"></div><h3>${esc(c.name)}</h3><p>${L(c.about)}</p><a class="btn ghost" href="${ig(c.instagram)}" target="_blank" rel="noopener">${t('Посмотреть аккаунт', 'Аккаунтту көрүү')}</a><small>@${esc(c.instagram)}</small></article>`).join('');

  chart(); projects();

  $('rev').hidden = !S.reviews.length; $('rev').innerHTML = S.reviews.map(card).join('');
  const cur = +(document.querySelector('[name=star]:checked')?.value || 0);
  $('stars').innerHTML = [1, 2, 3, 4, 5].map(n => `<input type="radio" name="star" id="star${n}" value="${n}"${n === cur ? ' checked' : ''}><label for="star${n}" aria-label="${n} / 5"></label>`).join('');
  const v = $('f-srv').value; $('f-srv').innerHTML = [t('Нужна консультация', 'Кеңеш керек'), ...S.services.map(s => s.name[lang])].map((n, i) => `<option value="${i}">${esc(n)}</option>`).join(''); $('f-srv').value = v || '0';
  $('fl').innerHTML = $('nav').innerHTML.replace(/ class="on"/g, '');
  form(); review(); if (open) detail(open); window.caMotion?.();
}

/* услуги */
function pick() { S.services.forEach((_, i) => { $('co' + i).classList.toggle('on', i === svc); $('co' + i).querySelector('button').setAttribute('aria-expanded', i === svc) }) }

/* график: было → стало */
function chart() {
  const top = Math.ceil(Math.max(...clients.map(c => c.after)) / 1e4) * 1e4, y = v => (100 - v / top * 100).toFixed(2);
  $('total').textContent = num(sum(c => c.after)); $('gain').textContent = '+' + num(sum(c => c.after - c.before));
  const F = []; if (S.startYear) F.push(t(`Работаем ${new Date().getFullYear() - S.startYear} лет`, `${new Date().getFullYear() - S.startYear} жылдан бери иштейбиз`)); if (S.projectsDone) F.push(t(`Реализовали ${num(S.projectsDone)} проектов`, `${num(S.projectsDone)} долбоор ишке ашырдык`));
  $('facts').hidden = !F.length; $('facts').innerHTML = F.map(x => `<span>${x}</span>`).join('');
  $('pickc').innerHTML = clients.map(c => `<button data-c="${esc(c.id)}">${esc(c.name)}</button>`).join('');
  $('chart').innerHTML = `<div class="plot" aria-hidden="true"><svg viewBox="0 0 100 100" preserveAspectRatio="none">${clients.map(c => `<g data-c="${esc(c.id)}"><line x1="0" x2="100" y1="${y(c.before)}" y2="${y(c.after)}"/><line class="hit" x1="0" x2="100" y1="${y(c.before)}" y2="${y(c.after)}"/></g>`).join('')}</svg>${clients.map(c => `<i class="pt" data-c="${esc(c.id)}" style="left:0;top:${y(c.before)}%"></i><i class="pt end" data-c="${esc(c.id)}" style="left:100%;top:${y(c.after)}%"></i><span class="lb a" data-c="${esc(c.id)}" style="top:${y(c.before)}%">${num(c.before)}</span><span class="lb b" data-c="${esc(c.id)}" style="top:${y(c.after)}%"><b>${num(c.after)}</b>${esc(c.name)}</span>`).join('')}</div>
  <div class="axis" aria-hidden="true"><span>${t('До нас', 'Бизге чейин')}</span><span>${t('Сейчас', 'Азыр')}</span></div><figcaption class="note" id="note" aria-live="polite"></figcaption>
  <table class="sr"><caption>${t('Подписчики в Instagram', 'Instagram жазылуучулары')}</caption><tr><th>${t('Клиент', 'Кардар')}</th><th>${t('До нас', 'Бизге чейин')}</th><th>${t('Сейчас', 'Азыр')}</th></tr>${clients.map(c => `<tr><td>${esc(c.name)}</td><td>${num(c.before)}</td><td>${num(c.after)}</td></tr>`).join('')}</table>`;
  focus(who);
}
function focus(id) {
  const c = clients.find(c => c.id === id); if (!c) return; who = id;
  $$('#chart [data-c]').forEach(e => e.classList.toggle('on', e.dataset.c === id)); $$('#pickc button').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === id));
  $('note').innerHTML = `<b>+${num(c.after - c.before)} ${t('подписчиков', 'жазылуучу')}</b>${esc(c.name)}. ${L(c.sales)}.`;
}

/* проекты */
function projects() {
  $$('#filter button').forEach(b => { b.classList.toggle('on', b.dataset.f === filter); b.setAttribute('aria-pressed', b.dataset.f === filter) });
  $('prj').innerHTML = clients.filter(c => filter === 'all' || c.type === filter).map(c => `<button data-p="${esc(c.id)}"${c.wide ? ' class="w"' : ''}><span class="im"><img src="${esc(c.photo || c.logo)}" alt="" loading="lazy"></span><span class="nm">${esc(c.name)}</span><span class="kd">${L(c.kind)}</span><span class="rs">${c.salesX ? `<b>×${c.salesX}</b>${t('рост продаж', 'сатуунун өсүшү')}` : `<b>+${num(c.after - c.before)}</b>${t('подписчиков', 'жазылуучу')}`}</span><span class="mo">${t('Подробнее о проекте', 'Долбоор жөнүндө кененирээк')}</span></button>`).join('');
}
function detail(id) {
  open = id; const c = clients.find(c => c.id === id); if (!c) return;
  $('dlg-b').innerHTML = `<div class="case"><img src="${esc(c.photo || c.logo)}" alt=""><div class="cs"><h2 id="dlg-h">${esc(c.name)}</h2><p>${L(c.kind)}</p><div class="nums"><div><span>${t('Было подписчиков', 'Болгон жазылуучу')}</span><b>${num(c.before)}</b></div><div><span>${t('Сейчас', 'Азыр')}</span><b>${num(c.after)}</b></div></div><h3>${t('Задача', 'Милдет')}</h3><p>${L(c.task)}</p><h3>${t('Что сделали', 'Эмне кылдык')}</h3><p>${L(c.about)}</p><h3>${t('Результат', 'Натыйжа')}</h3><p>${L(c.sales)}.</p><div class="btns"><a class="btn" target="_blank" rel="noopener" href="${wa(t('Здравствуйте! Хочу такой же результат, как у ', 'Саламатсызбы! Мага да ушундай натыйжа керек: ') + c.name)}">${t('Хочу такой результат', 'Мага да ушундай керек')}</a><a class="btn ghost" target="_blank" rel="noopener" href="${ig(c.instagram)}">@${esc(c.instagram)}</a></div></div></div>`;
  if (!$('dlg').open) { $('dlg').showModal(); $('dlg').scrollTop = 0; document.body.classList.add('lock') }
}

/* заявка */
function form() {
  const g = i => $('f-' + i).value.trim(), sel = $('f-srv').selectedOptions[0]?.textContent || '';
  $('f-go').href = wa([t('Здравствуйте!', 'Саламатсызбы!'), g('name') && t('Меня зовут ', 'Менин атым ') + g('name') + '.', g('biz') && t('Мой бизнес: ', 'Менин бизнесим: ') + g('biz') + '.', sel + '.', g('msg')].filter(Boolean).join('\n'));
}
/* отзывы */
const card = r => `<article class="rv"><div class="st" role="img" aria-label="${r.stars} / 5">${[1, 2, 3, 4, 5].map(n => `<i${n <= r.stars ? ' class="f"' : ''}></i>`).join('')}</div><p class="tt">${esc(r.text)}</p><div class="who">${r.photo ? `<img src="${esc(r.photo)}" alt="">` : ''}<div><b>${esc(r.name)}</b><span>${esc(r.business)}</span></div></div></article>`;
function review() {
  const g = i => $('r-' + i).value.trim(), stars = +(document.querySelector('[name=star]:checked')?.value || 0);
  $('pv').innerHTML = card({ stars, name: g('name') || t('Ваше имя', 'Атыңыз'), business: g('biz') || t('Ваш бизнес', 'Бизнесиңиз'), text: g('text') || t('Здесь появится ваш текст.', 'Бул жерде сиздин текст чыгат.') });
  $('r-go').href = wa([t('Отзыв для сайта Content Academy', 'Content Academy сайты үчүн пикир'), '★'.repeat(stars) + '☆'.repeat(5 - stars) + ` (${stars}/5)`, g('name') + (g('biz') ? ', ' + g('biz') : ''), g('text')].join('\n'));
  return !stars ? t('Поставьте звёзды: от 1 до 5.', 'Жылдызча коюңуз: 1ден 5ке чейин.') : !g('name') ? t('Напишите ваше имя.', 'Атыңызды жазыңыз.') : !g('text') ? t('Напишите текст отзыва.', 'Пикириңизди жазыңыз.') : '';
}
const menu = o => { $('nav').classList.toggle('open', o); $('burger').setAttribute('aria-expanded', o); document.body.classList.toggle('lock', o) };

/* события */
document.addEventListener('click', e => {
  const q = s => e.target.closest(s); let b;
  if (b = q('[data-s]')) { const n = +b.dataset.s; svc = n === svc && !wide() ? -1 : n; pick(); if (!wide() && svc >= 0) { const y = b.getBoundingClientRect().top; if (y < 68 || y > innerHeight * .45) b.scrollIntoView({ block: 'start' }) } }
  else if (b = q('#pickc button,#chart [data-c]')) focus(b.dataset.c);
  else if (b = q('button[data-p]')) detail(b.dataset.p);
  else if (b = q('[data-f]')) { filter = b.dataset.f; projects(); window.caMotion?.() }
  else if (q('#nav a')) menu(false);
});
$('chart').addEventListener('pointerover', e => { const b = e.pointerType === 'mouse' && e.target.closest('[data-c]'); if (b) focus(b.dataset.c) });
$('dlg').addEventListener('close', () => { open = null; document.body.classList.remove('lock') });
$('dlg-x').onclick = () => $('dlg').close();
$('burger').onclick = () => menu(!$('nav').classList.contains('open'));
for (const l of ['ru', 'ky']) $('lang-' + l).onclick = () => { lang = l; store.set('ca-lang', l); render() };
addEventListener('keydown', e => e.key === 'Escape' && $('nav').classList.contains('open') && menu(false));
addEventListener('resize', () => innerWidth > 1180 && $('nav').classList.contains('open') && menu(false));
$('form').onsubmit = e => { e.preventDefault(); $('f-go').click() };

/* черновики не теряются при перезагрузке */
const F = ['name', 'biz', 'srv', 'msg'], ses = (k, v) => { try { return v === undefined ? JSON.parse(sessionStorage.getItem(k) || 'null') : sessionStorage.setItem(k, JSON.stringify(v)) } catch { return null } };
$('form').addEventListener('input', () => { form(); ses('ca-form', F.map(i => $('f-' + i).value)) });
$('rform').addEventListener('input', () => { review(); $('r-err').textContent = ''; ses('ca-rev', [document.querySelector('[name=star]:checked')?.value || 0, ...['name', 'biz', 'text'].map(i => $('r-' + i).value)]) });
$('r-go').onclick = e => { const m = review(); $('r-err').textContent = m; if (m) e.preventDefault() };
$('rform').onsubmit = e => { e.preventDefault(); $('r-go').click() };

/* шапка, активный пункт, «наверх» */
let last = 0;
const spy = () => {
  let id = 'home'; $$('main>section').forEach(s => { if (s.getBoundingClientRect().top < innerHeight * .4) id = s.id }); if (innerHeight + scrollY > document.documentElement.scrollHeight - 8) id = 'contacts';
  $$('#nav a').forEach(a => a.classList.toggle('on', a.hash === '#' + id));
  const past = $('services').getBoundingClientRect().top < 80;  $('top').classList.toggle('solid', past);
  if (Math.abs(scrollY - last) > 6) { $('top').classList.toggle('away', scrollY > last && past); last = scrollY } $('up').classList.toggle('show', past && !$('top').classList.contains('away'));
};
addEventListener('scroll', spy, { passive: true });

render(); spy();
(ses('ca-form') || []).forEach((v, i) => $('f-' + F[i]).value = v); form();
{ const r = ses('ca-rev'); if (r) { if (r[0] > 0) $('star' + r[0]).checked = true; ['name', 'biz', 'text'].forEach((i, n) => $('r-' + i).value = r[n + 1]); review() } }
}
