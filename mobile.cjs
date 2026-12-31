#!/usr/bin/env node
// 人生四格 · Node.js 18+ · no npm install. Running --url only writes a PNG.
// --lan is explicitly opt-in and serves only the booth files on a selected private IPv4.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const http = require('node:http');
const {randomBytes} = require('node:crypto');
const {deflateSync} = require('node:zlib');
const {address, draw} = require('./docs/phone.js');

const usage = [
  '有手机能访问的网址  node mobile.cjs --url "https://你的网址/拍摄页/"',
  '只在可信 Wi-Fi 预览  node mobile.cjs --lan [电脑的局域网 IPv4 地址]',
  '在自己的电脑上运行，预览结束按 Ctrl+C。HTTP 预览可导入相册，调用镜头请使用手机信任的 HTTPS。'
].join('\n');

// A grayscale PNG keeps the code readable in chat, on paper and on high-density screens.
function int32(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n >>> 0);
  return b;
}
function chunk(type, bytes) {
  const body = Buffer.concat([Buffer.from(type), bytes]);
  let crc = 0xffffffff;
  for (const n of body) {
    crc ^= n;
    for (let i = 0; i < 8; ++i) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return Buffer.concat([int32(bytes.length),body,int32(~crc)]);
}
function png(href) {
  let side, pixels;
  draw(href, n => {
    side = n;
    pixels = Buffer.alloc(n * (n + 1), 255);
    for (let row = 0; row < n; ++row) pixels[row * (n + 1)] = 0;
    return (x,y,width) => {
      for (let row = y; row < y + width; ++row) {
        const offset = row * (n + 1) + 1 + x;
        pixels.fill(0, offset, offset + width);
      }
    };
  });
  const header = Buffer.concat([int32(side), int32(side), Buffer.from([8,0,0,0,0])]);
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),
    chunk('IDAT',deflateSync(pixels)),chunk('IEND',Buffer.alloc(0))]);
}
function output(raw, temporary = false) {
  const link = address(raw);
  const data = png(link.href);
  const dir = temporary ? fs.mkdtempSync(path.join(os.tmpdir(),'four-photo-')) : process.cwd();
  let name = path.join(dir,'人生四格_手机扫码.png');
  if (fs.existsSync(name)) name = path.join(dir,'人生四格_手机扫码_'+Date.now()+'.png');
  fs.writeFileSync(name, data, {flag:'wx',mode:0o600});
  console.log('二维码图片  '+name+'\n手机网址    '+link.href);
  if (link.stripped) console.log('已去除参数和锚点。若网址依赖这些内容，请改用无需参数的入口。');
  if (link.lan) console.log('手机和电脑请连接同一可信 Wi-Fi。');
  if (!link.secure) console.log('HTTP 可导入相册。想开相机，请换用手机信任的 HTTPS 站点。');
}
function localAddress(preferred) {
  const all = [];
  for (const [name,entries] of Object.entries(os.networkInterfaces())) {
    for (const item of entries || []) {
      if (item.internal || !/^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/.test(item.address)) continue;
      all.push({name,ip:item.address});
    }
  }
  if (preferred && all.some(x => x.ip === preferred)) return preferred;
  const physical = all.filter(x => !/^(?:br-|docker|veth|vmnet|vbox|zt|tun|utun|tap|tailscale|wg|virbr|vEthernet)/i.test(x.name));
  if (!preferred && physical.length === 1) return physical[0].ip;
  if (!all.length) throw new Error('没有找到局域网地址，请在连着家庭 Wi-Fi 的电脑上运行。');
  throw new Error('请选与手机同网的地址，运行 node mobile.cjs --lan 地址\n'+all.map(x=>x.name+'  '+x.ip).join('\n'));
}
function preview(preferred) {
  const ip = localAddress(preferred);
  const root = fs.realpathSync(path.join(__dirname,"docs"));
  // Explicit allowlist. Never publish the working directory, notes, QR image or helper script.
  function read(name) {
    const file = path.join(root,name);
    if (fs.realpathSync(file) !== file || !fs.statSync(file).isFile()) throw new Error('请使用完整解压的分享包。');
    return fs.readFileSync(file);
  }
  const index = read('index.html');
  const page = index.toString('utf8');
  const files = new Map([['index.html',index]]);
  const names = ['booth.css','studios.css','rooms.css','curtains.js','earphones.js','wearables.js','lettering.css','booth.js','phone.js','qrcode.js','film.js','cards.js'];
  if (page.includes('src="本地素材.js"')) {
    names.push('本地素材.js','模型桥.js','本地组件/portrait.js','本地组件/pinch.js');
  } else {
    names.push('vision.js','assets/vision/portrait.js','assets/vision/pinch.js');
    for (const m of page.matchAll(/src="(assets\/[a-z0-9_-]+\.webp)"/g)) names.push(m[1]);
  }
  for (const name of names) files.set(name,read(name));
  const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8',
    '.css':'text/css; charset=utf-8','.webp':'image/webp'};
  const prefix = '/'+randomBytes(16).toString('hex')+'/';
  let host;
  const server = http.createServer((req,res) => {
    res.setHeader('Cache-Control','private, no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('X-Frame-Options','DENY');
    const missing = () => {res.writeHead(404);res.end();};
    if (!['GET','HEAD'].includes(req.method) || req.headers.host !== host || !req.url.startsWith(prefix)) return missing();
    let key;
    try { key = decodeURIComponent(req.url.slice(prefix.length).split('?')[0]) || 'index.html'; }
    catch { return missing(); }
    if (!files.has(key)) return missing();
    const bytes = files.get(key);
    res.setHeader('Content-Type',types[path.extname(key)]);
    res.setHeader('Content-Length',bytes.length);
    res.end(req.method === 'HEAD' ? undefined : bytes);
  });
  server.on('error', fail);
  server.listen(0,ip,() => {
    host = ip+':'+server.address().port;
    const url = 'http://'+host+prefix;
    try {
      output(url,true);
      console.log('电脑看码    '+url+'#phone\n这是临时预览。请勿公开分享，结束按 Ctrl+C，停止后二维码失效。');
    } catch (err) { server.close(); fail(err); }
  });
}
function fail(err) { console.error(err.message); process.exitCode = 1; }
try {
  const [mode,arg,...rest] = process.argv.slice(2);
  if (!rest.length && mode === '--url' && arg) output(arg);
  else if (!rest.length && mode === '--lan') preview(arg);
  else { console.log(usage); if (mode && mode !== '--help') process.exitCode = 1; }
} catch (err) { fail(err); }
