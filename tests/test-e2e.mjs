import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { startProxyServer } from '../scripts/gemini-ollama-proxy.mjs';

const ROOT = process.cwd();

const requiredFiles = [
  'index.html',
  'app.js',
  'stitch-kopiflow-ui.html',
  'google-15-tools-simulator.html',
  'assets/manifest.json',
  'docs/WIKI.md',
  'docs/WAITLIST_TRACKER.md',
  'firebase.json',
  'firestore.rules'
];

for (const rel of requiredFiles) {
  const full = path.join(ROOT, rel);
  assert.ok(fs.existsSync(full), `Missing required deliverable: ${rel}`);
}

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.pdf': 'application/pdf',
  '.mp3': 'audio/mpeg',
  '.jpeg': 'image/jpeg'
};

const staticServer = http.createServer((req, res) => {
  const cleanUrl = decodeURIComponent((req.url || '/').split('?')[0]);
  const relPath = cleanUrl === '/' ? 'index.html' : cleanUrl.replace(/^\/+/, '');
  const target = path.join(ROOT, relPath);
  if (!target.startsWith(ROOT) || !fs.existsSync(target) || fs.statSync(target).isDirectory()) {
    res.writeHead(404);
    res.end('Not Found');
    return;
  }
  const ext = path.extname(target);
  res.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'application/octet-stream' });
  fs.createReadStream(target).pipe(res);
});

await new Promise((resolve) => staticServer.listen(0, '127.0.0.1', resolve));
const staticPort = staticServer.address().port;

const proxyServer = startProxyServer(0);
await new Promise((resolve) => proxyServer.once('listening', resolve));
const proxyPort = proxyServer.address().port;

try {
  // 1. Verify Static UI & Assets
  for (const route of ['/index.html', '/app.js', '/assets/manifest.json', '/google-15-tools-simulator.html', '/stitch-kopiflow-ui.html']) {
    const res = await fetch(`http://127.0.0.1:${staticPort}${route}`);
    assert.equal(res.status, 200, `Expected 200 for ${route}`);
    const body = await res.text();
    assert.ok(body.length > 100, `Expected non-empty body for ${route}`);
  }

  const indexHtml = await (await fetch(`http://127.0.0.1:${staticPort}/index.html`)).text();
  assert.ok(indexHtml.includes('KopiFlow Smart Cafe'), 'index.html missing brand title');
  assert.ok(indexHtml.includes('media-slot'), 'index.html missing Flow Music slot');
  assert.ok(indexHtml.includes('order-history'), 'index.html missing order history panel');

  const manifest = await (await fetch(`http://127.0.0.1:${staticPort}/assets/manifest.json`)).json();
  const mp3Files = (manifest.mediaAssets || []).filter(f => f.endsWith('.mp3'));
  assert.ok(mp3Files.length >= 7, `Expected >= 7 Flow Music mp3 tracks in manifest, got ${mp3Files.length}`);
  const mp3Res = await fetch(`http://127.0.0.1:${staticPort}/${encodeURI(mp3Files[0])}`);
  assert.equal(mp3Res.status, 200, `Expected 200 when serving ${mp3Files[0]}`);

  // 2. Verify Proxy CORS Preflight + Health
  const optRes = await fetch(`http://127.0.0.1:${proxyPort}/v1beta/models/gemini-2.5-flash:generateContent`, { method: 'OPTIONS' });
  assert.equal(optRes.status, 204);
  assert.equal(optRes.headers.get('access-control-allow-origin'), '*');

  const healthRes = await fetch(`http://127.0.0.1:${proxyPort}/`);
  assert.equal(healthRes.status, 200);
  const health = await healthRes.json();
  assert.equal(health.status, 'ok');

  // 3. Verify Live Proxy -> Ollama End-to-End
  const aiRes = await fetch(`http://127.0.0.1:${proxyPort}/v1beta/models/gemini-2.5-flash:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: 'แนะนำกาแฟ 1 แก้วจาก Iced Americano หรือ Dirty Latte สั้นๆ 1 ประโยค' }] }]
    })
  });
  assert.equal(aiRes.status, 200);
  assert.equal(aiRes.headers.get('access-control-allow-origin'), '*');
  const aiJson = await aiRes.json();
  const replyText = aiJson?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  assert.ok(replyText.trim().length > 0, 'Expected non-empty AI Barista response from Ollama via Proxy');

  console.log(`PASS: E2E static UI + CORS + Live Proxy -> Ollama verified (${replyText.trim().slice(0, 80)}...)`);
} finally {
  staticServer.close();
  proxyServer.close();
}
