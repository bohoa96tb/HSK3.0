/**
 * Generate a `.webp` lesson illustration via Cloudflare Workers AI REST API
 * and normalize it to exact project dimensions using headless Edge canvas.
 *
 * Usage:
 *   node scripts/gen-image-cf.mjs \
 *     --prompt "..." \
 *     --out assets/hsk2-lesson-09/wb-q1-tallboy.webp \
 *     --width 880 --height 587 \
 *     [--model @cf/black-forest-labs/flux-1-schnell] \
 *     [--steps 6] [--quality 0.84]
 */
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

function loadEnvLocal() {
  const envPath = path.join(ROOT, '.env.local');
  if (!fs.existsSync(envPath)) return;
  for (const rawLine of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}

function parseArgs(argv) {
  const out = {
    model: '@cf/black-forest-labs/flux-1-schnell',
    width: 880,
    height: 587,
    quality: 0.84,
    steps: null,
    prompt: '',
    out: '',
  };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    const v = argv[i + 1];
    if (k === '--model' && v) { out.model = v; i++; }
    else if (k === '--prompt' && v) { out.prompt = v; i++; }
    else if (k === '--out' && v) { out.out = v; i++; }
    else if (k === '--width' && v) { out.width = Number(v); i++; }
    else if (k === '--height' && v) { out.height = Number(v); i++; }
    else if (k === '--steps' && v) { out.steps = Number(v); i++; }
    else if (k === '--quality' && v) { out.quality = Number(v); i++; }
  }
  return out;
}

function findBrowser() {
  const candidates = [
    process.env.HSK_BROWSER_PATH,
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('Could not find Edge or Chrome executable for WebP conversion.');
}

async function callCloudflareImage({ accountId, apiToken, model, prompt, width, height, steps }) {
  const url = `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${model}`;
  const isFlux2 = model.includes('flux-2');
  let res;
  if (isFlux2) {
    // flux-2-klein models on Workers AI accept multipart/form-data (prompt, width, height, steps)
    const form = new FormData();
    form.append('prompt', prompt);
    if (Number.isFinite(width) && width > 0) form.append('width', String(width));
    if (Number.isFinite(height) && height > 0) form.append('height', String(height));
    if (steps != null) form.append('steps', String(steps));
    res = await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiToken}` },
      body: form,
      signal: AbortSignal.timeout(60000),
    });
  } else {
    const body = { prompt };
    if (steps != null) body.steps = steps;
    res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(60000),
    });
  }

  const ctype = (res.headers.get('content-type') || '').toLowerCase();
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Cloudflare API ${res.status}: ${errText}`);
  }
  if (ctype.startsWith('image/')) {
    return { buf: Buffer.from(await res.arrayBuffer()), mime: ctype.split(';')[0] };
  }
  const json = await res.json();
  const b64 = json?.result?.image || json?.image;
  if (!b64 || typeof b64 !== 'string') {
    throw new Error(`Unexpected Cloudflare JSON payload: ${JSON.stringify(json).slice(0, 400)}`);
  }
  const cleanB64 = b64.replace(/^data:image\/[a-z0-9+.-]+;base64,/i, '');
  const buf = Buffer.from(cleanB64, 'base64');
  const mime = buf[0] === 0x89 ? 'image/png' : 'image/jpeg';
  return { buf, mime };
}

function convertToWebp({ imgBuf, mime, outPath, width, height, quality }) {
  const browser = findBrowser();
  return new Promise((resolve, reject) => {
    let settled = false;
    let child = null;
    const done = (err) => {
      if (settled) return;
      settled = true;
      try { child?.kill(); } catch {}
      try { server.closeAllConnections?.(); server.close(); } catch {}
      if (err) reject(err); else resolve();
    };

    const html = `<!doctype html><html><body><script>
(async () => {
  try {
    const img = new Image();
    img.src = '/src-img';
    await new Promise((res, rej) => { img.onload = res; img.onerror = rej; });
    const c = document.createElement('canvas');
    c.width = ${width};
    c.height = ${height};
    const ctx = c.getContext('2d');
    const ir = img.width / img.height;
    const cr = ${width} / ${height};
    let sx = 0, sy = 0, sw = img.width, sh = img.height;
    if (ir > cr) { sw = img.height * cr; sx = (img.width - sw) / 2; }
    else { sh = img.width / cr; sy = (img.height - sh) / 2; }
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, ${width}, ${height});
    const dataUrl = c.toDataURL('image/webp', ${quality});
    const res = await fetch('/save', { method: 'POST', body: dataUrl });
    if (!res.ok) throw new Error('Save failed: ' + res.status);
  } catch (e) {
    await fetch('/fail', { method: 'POST', body: String(e) });
  }
})();
</script></body></html>`;

    const server = http.createServer((req, res) => {
      if (req.url === '/') {
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
        res.end(html);
        return;
      }
      if (req.url === '/src-img') {
        res.writeHead(200, { 'content-type': mime });
        res.end(imgBuf);
        return;
      }
      if (req.url === '/save' && req.method === 'POST') {
        const chunks = [];
        req.on('data', (d) => chunks.push(d));
        req.on('end', () => {
          const b64 = Buffer.concat(chunks).toString('utf8').replace(/^data:image\/webp;base64,/, '');
          const webpBuf = Buffer.from(b64, 'base64');
          if (webpBuf.slice(0, 4).toString('ascii') !== 'RIFF' || webpBuf.slice(8, 12).toString('ascii') !== 'WEBP') {
            res.writeHead(500).end('Invalid WebP');
            done(new Error('Canvas output was not a valid WebP buffer.'));
            return;
          }
          fs.mkdirSync(path.dirname(outPath), { recursive: true });
          fs.writeFileSync(outPath, webpBuf);
          res.writeHead(200).end('ok');
          done();
        });
        return;
      }
      if (req.url === '/fail' && req.method === 'POST') {
        const chunks = [];
        req.on('data', (d) => chunks.push(d));
        req.on('end', () => {
          res.writeHead(200).end('ok');
          done(new Error('Browser canvas conversion failed: ' + Buffer.concat(chunks).toString('utf8')));
        });
        return;
      }
      res.writeHead(404).end();
    });

    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      child = spawn(browser, ['--headless', '--disable-gpu', `http://127.0.0.1:${port}/`], { stdio: 'ignore' });
      const timer = setTimeout(() => {
        try { child?.kill(); } catch {}
        done(new Error('Timed out waiting for headless browser WebP conversion.'));
      }, 30000);
      server.on('close', () => clearTimeout(timer));
    });
  });
}

async function main() {
  loadEnvLocal();
  const args = parseArgs(process.argv.slice(2));
  if (!args.prompt || !args.out) {
    console.error('Usage: node scripts/gen-image-cf.mjs --prompt "..." --out <path.webp> [--width 880] [--height 587] [--model @cf/black-forest-labs/flux-1-schnell]');
    process.exit(1);
  }
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const apiToken = process.env.CLOUDFLARE_API_TOKEN;
  if (!accountId || !apiToken) {
    console.error('Missing CLOUDFLARE_ACCOUNT_ID or CLOUDFLARE_API_TOKEN (set in .env.local or environment).');
    process.exit(1);
  }
  const outPath = path.isAbsolute(args.out) ? args.out : path.join(ROOT, args.out);
  const { buf, mime } = await callCloudflareImage({
    accountId,
    apiToken,
    model: args.model,
    prompt: args.prompt,
    width: args.width,
    height: args.height,
    steps: args.steps,
  });
  await convertToWebp({
    imgBuf: buf,
    mime,
    outPath,
    width: args.width,
    height: args.height,
    quality: args.quality,
  });
  const stat = fs.statSync(outPath);
  console.log(`Generated ${path.relative(ROOT, outPath)} (${args.width}x${args.height}, ${stat.size} bytes, model=${args.model})`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
