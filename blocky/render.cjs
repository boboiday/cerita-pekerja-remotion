// node render.cjs [out.mp4] [w] [h] [fps] [still-seconds...]
// Env: START_FRAME, END_FRAME (exclusive) for matrix partial renders.
const http = require('http'), fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const puppeteer = require('puppeteer-core');
const ROOT = __dirname, [, , OUT = 'out/preview.mp4', w = '540', h = '960', fps = '24', ...stills] = process.argv;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const CHROME = process.env.CHROME || ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(f => fs.existsSync(f));
(async () => {
  if (!CHROME) { console.error('no chrome found'); process.exit(1); }
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
  const port = srv.address().port;
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: [
    '--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-sandbox'] });
  const page = await browser.newPage();
  page.on('requestfailed', r => console.log('FAIL', r.url()));
  page.on('response', r => { if (r.status() >= 400) console.log('HTTP', r.status(), r.url()); });
  page.on('pageerror', e => console.log('PAGE ERROR', e.message));
  page.on('console', m => console.log('console:', m.text()));
  await page.goto(`http://127.0.0.1:${port}/index.html?w=${w}&h=${h}&ep=${process.env.EP||52}`);
  await page.waitForFunction('window.ready', { timeout: 180000 });
  fs.mkdirSync(path.join(ROOT, path.dirname(OUT)), { recursive: true });
  if (stills.length === 1 && stills[0] === 'auto') {
    stills.splice(0, 1, ...(await page.evaluate(() => window.STILL_TIMES)).map(String));
    console.log('auto stills', stills.join(' '));
  }
  if (stills.length) {
    for (const s of stills) { const t0 = Date.now();
      const d = await page.evaluate(t => window.frame(t), +s);
      fs.writeFileSync(path.join(ROOT, path.dirname(OUT), `still-${s}.jpg`), Buffer.from(d.split(',')[1], 'base64'));
      console.log(`still ${s} in ${((Date.now() - t0) / 1000).toFixed(1)}s`); }
  } else {
    const dur = await page.evaluate(() => window.DUR), n = Math.round(dur * +fps);
    const start = +(process.env.START_FRAME || 0), end = Math.min(n, +(process.env.END_FRAME || n));
    const t0 = Date.now();
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', fps, '-i', '-',
      '-c:v', 'libx264', '-crf', '19', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', path.join(ROOT, OUT)]);
    const done = new Promise(r => ff.on('close', r));
    for (let f = start; f < end; f++) {
      const d = await page.evaluate(t => window.frame(t), f / +fps);
      if (!ff.stdin.write(Buffer.from(d.split(',')[1], 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
      if (f % 48 === 0) console.log(`${f}/${end} elapsed ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
    ff.stdin.end(); const code = await done;
    console.log(`${end - start} frames (${start}-${end}) in ${((Date.now() - t0) / 1000).toFixed(0)}s -> ${OUT} ffmpeg=${code}`);
    if (code !== 0) process.exit(1);
  }
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
