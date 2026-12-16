// Zero-dependency static server: `npm start` or `node scripts/serve.js [port]`
// (The site also runs by double-clicking index.html; a server is only needed
// for Lighthouse/performance testing.)
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const port = Number(process.argv[2]) || 5173;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json', '.geojson': 'application/geo+json', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.mp4': 'video/mp4', '.webm': 'video/webm' };
http.createServer((req, res) => {
  let url;
  try { url = decodeURIComponent(req.url.split('?')[0]); } catch { res.writeHead(400); return res.end(); }
  if (url.includes('\0')) { res.writeHead(400); return res.end(); }
  let file = path.join(root, url === '/' ? 'index.html' : url);
  if (!file.startsWith(root + path.sep)) { res.writeHead(403); return res.end(); }
  if (path.extname(file)==='.mp4') {
    fs.stat(file,(err,info)=>{
      if(err||!info.isFile()){res.writeHead(404);return res.end();}
      const size=info.size;
      const part=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
      const start=part?Number(part[1]):0, end=part&&part[2]?Math.min(size-1,Number(part[2])):size-1;
      if(start>end){res.writeHead(416,{'Content-Range':'bytes */'+size});return res.end();}
      const headers={'Content-Type':'video/mp4','Accept-Ranges':'bytes','Content-Length':end-start+1};
      if(part)headers['Content-Range']='bytes '+start+'-'+end+'/'+size;
      res.writeHead(part?206:200,headers);
      if(req.method==='HEAD')return res.end();
      const stream=fs.createReadStream(file,{start,end});
      res.on('close',()=>stream.destroy());
      stream.on('error',()=>res.destroy()).pipe(res);
    });
    return;
  }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
}).listen(port, '127.0.0.1', () => console.log(`YOU ARE CURSED → http://127.0.0.1:${port}`));
