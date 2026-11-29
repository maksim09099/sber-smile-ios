/* Локальный сервер для демо: раздаёт dist/ и обслуживает POST /api/uli тем же кодом, что и Vercel.
 * Запуск: npm run dev  (с ключом: ANTHROPIC_API_KEY=... npm run dev, иначе Ули ответит шаблонами) */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const handler = require('../api/uli.js');

const root = path.join(__dirname, '..', 'dist');
const port = Number(process.env.PORT) || 8000;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.woff': 'font/woff', '.wasm': 'application/wasm', '.wav': 'audio/wav', '.json': 'application/json', '.task': 'application/octet-stream' };

function vercelResponse(res) {
  res.status = code => { res.statusCode = code; return res; };
  res.json = data => { res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(data)); return res; };
  return res;
}

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/api/uli') return handler(req, vercelResponse(res));
  const file = path.normalize(path.join(root, decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname)));
  if (!file.startsWith(root)) { res.statusCode = 403; return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.statusCode = 404; return res.end('Not found'); }
    res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
    res.end(data);
  });
}).listen(port, () => console.log(`Smile Pay: http://localhost:${port}  (ИИ: ${process.env.ANTHROPIC_API_KEY ? 'Claude API' : 'шаблоны, ключ не задан'})`));
