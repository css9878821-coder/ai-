import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleAnalyze } from './api/analyze-room.mjs';
const root = path.dirname(fileURLToPath(import.meta.url));
const types = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json'};
const server = http.createServer(async (req,res) => {
  if (req.method === 'POST' && req.url === '/api/analyze-room') {
    let body=''; req.on('data', chunk => { body += chunk; if (body.length > 7_000_000) req.destroy(); });
    req.on('end', async () => { try { const result = await handleAnalyze(JSON.parse(body)); res.writeHead(result.status, {'Content-Type':'application/json; charset=utf-8'}); res.end(JSON.stringify(result.body)); } catch { res.writeHead(400, {'Content-Type':'application/json'}); res.end(JSON.stringify({error:'요청을 처리하지 못했습니다.'})); } }); return;
  }
  const pathname = req.url === '/' ? '/index.html' : decodeURIComponent(req.url.split('?')[0]);
  const target = path.resolve(root, '.' + pathname);
  if (!target.startsWith(root)) { res.writeHead(403); res.end('Forbidden'); return; }
  fs.readFile(target, (err,data) => { if(err){res.writeHead(404);res.end('Not found');return;} res.writeHead(200,{'Content-Type':types[path.extname(target)]||'application/octet-stream'});res.end(data); });
});
server.listen(process.env.PORT || 3000, () => console.log(`SensoryMap Home: http://localhost:${process.env.PORT || 3000}`));
