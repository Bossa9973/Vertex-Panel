import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const PROJ = 'D:\\Downloads\\Vertex-Panel\\coanimator-project';
const OUT = 'D:\\Downloads\\Vertex-Panel\\transcript\\final_frames\\stage_qc';
const USER_DATA = 'D:\\.cache\\video-editor\\chrome_qc_profile';
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(USER_DATA, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.mp4': 'video/mp4',
  '.mp3': 'audio/mpeg',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.css': 'text/css',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
};

// Range-capable static server for coanimator-project
const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
  const full = path.join(PROJ, rel);
  if (!full.startsWith(PROJ) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
    res.writeHead(404); res.end('Not found'); return;
  }
  const stat = fs.statSync(full);
  const ext = path.extname(full).toLowerCase();
  const ct = MIME[ext] || 'application/octet-stream';
  const range = req.headers.range;
  if (range) {
    const m = range.match(/bytes=(\d+)-(\d*)/);
    const start = m ? parseInt(m[1], 10) : 0;
    const end = m && m[2] ? parseInt(m[2], 10) : stat.size - 1;
    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${stat.size}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': end - start + 1,
      'Content-Type': ct,
    });
    fs.createReadStream(full, { start, end }).pipe(res);
  } else {
    res.writeHead(200, { 'Content-Length': stat.size, 'Accept-Ranges': 'bytes', 'Content-Type': ct });
    fs.createReadStream(full).pipe(res);
  }
});

await new Promise(r => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const debugPort = 19222 + Math.floor(Math.random() * 500);

const chrome = spawn(CHROME, [
  '--headless=new',
  `--remote-debugging-port=${debugPort}`,
  `--user-data-dir=${USER_DATA}`,
  '--window-size=1920,1080',
  '--autoplay-policy=no-user-gesture-required',
  '--disable-gpu-sandbox',
  `http://127.0.0.1:${port}/index.html?kcembed=1`,
], { stdio: 'ignore' });

async function getWsUrl() {
  for (let i = 0; i < 40; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${debugPort}/json`);
      const list = await r.json();
      const page = list.find(x => x.type === 'page' && x.webSocketDebuggerUrl);
      if (page) return page.webSocketDebuggerUrl;
    } catch (_) {}
    await new Promise(r => setTimeout(r, 200));
  }
  throw new Error('Chrome CDP did not start');
}

const wsUrl = await getWsUrl();
const ws = new WebSocket(wsUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

let nextId = 1;
const pending = new Map();
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { res, rej } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) rej(new Error(msg.error.message));
    else res(msg.result);
  }
};
const cdp = (method, params = {}) => new Promise((res, rej) => {
  const id = nextId++;
  pending.set(id, { res, rej });
  ws.send(JSON.stringify({ id, method, params }));
});

await cdp('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
// Wait for __kcControl + video metadata
for (let i = 0; i < 40; i++) {
  const r = await cdp('Runtime.evaluate', {
    expression: 'Boolean(window.__kcControl && document.getElementById("srcVideo").readyState >= 1)',
    returnByValue: true,
  });
  if (r.result?.value) break;
  await new Promise(r => setTimeout(r, 200));
}

const SHOTS = [
  ['v6_01_intro_bg', 9.8],
  ['v6_02_dp_login', 138.0],
  ['v6_03_cf_protected_cut', 287.05],
  ['v6_04_cf_to_tunnel', 294.5],
  ['v6_05_ip_zoom_4366', 452.7],
  ['v6_06_ip_zoom_4373', 453.4],
  ['v6_07_ptero_form', 510.0],
  ['v6_08_ptero_live', 529.5],
  ['v6_09_outro_bg', 574.0],
];

for (const [name, t] of SHOTS) {
  await cdp('Runtime.evaluate', {
    expression: `window.__kcControl.renderFrame(${t})`,
    awaitPromise: true,
  });
  await new Promise(r => setTimeout(r, 150));
  const { data } = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 88 });
  const outPath = path.join(OUT, `${name}.jpg`);
  fs.writeFileSync(outPath, Buffer.from(data, 'base64'));
  console.log(`Captured ${name}.jpg at t=${t}s`);
}

ws.close();
chrome.kill();
server.close();
