// Проверка сайта: node check.js <папка сайта> <куда класть скриншоты>
// 4 размера экрана параллельно × 2 языка: ошибки, пустые файлы, горизонтальная прокрутка, забытые {{метки}}.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(process.argv[2] || '.'), out = path.resolve(process.argv[3] || 'shots');
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp4': 'video/mp4', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end() } r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r) });
srv.listen(0, '127.0.0.1', async () => {
  fs.mkdirSync(out, { recursive: true }); const url = `http://127.0.0.1:${srv.address().port}/`, bad = [];
  const P = process.env.HTTPS_PROXY, b = await chromium.launch(P ? { proxy: { server: P, bypass: '127.0.0.1' } } : {});
  await Promise.all([['phone', 390, 844], ['small', 340, 700], ['tablet', 720, 900], ['desktop', 1366, 800]].map(async ([n, width, height]) => {
    const p = await (await b.newContext({ viewport: { width, height }, ignoreHTTPSErrors: true })).newPage();
    p.on('pageerror', e => bad.push(`${n}: ошибка ${e.message}`));
    p.on('response', r => r.status() >= 400 && r.url().startsWith(url) && bad.push(`${n}: нет файла ${r.url()}`));
    await p.goto(url);
    for (const l of ['ru', 'ky']) {
      if (await p.locator('#lang-' + l).count()) await p.click('#lang-' + l); else if (l === 'ky') break;
      await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await p.waitForTimeout(700);
      await p.screenshot({ path: `${out}/${n}-${l}-top.png` });
      const H = await p.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < H; y += height * .6) { await p.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), y); await p.waitForTimeout(100) }
      await p.waitForTimeout(900); await p.screenshot({ path: `${out}/${n}-${l}.png`, fullPage: true });
      const r = await p.evaluate(() => [document.documentElement.scrollWidth - innerWidth, (document.body.innerText.match(/\{\{.*?\}\}/g) || []).join(' ')]);
      if (r[0] > 0) bad.push(`${n}/${l}: страница шире экрана на ${r[0]}px`); if (r[1]) bad.push(`${n}/${l}: не заполнено ${r[1]}`);
    }
  }));
  await b.close(); srv.close(); console.log([...new Set(bad)].join('\n') || 'Всё чисто'); process.exitCode = bad.length ? 1 : 0;
});
