// Shared between the browser and mobile.cjs. No remote QR service or browser storage.
(function () {
'use strict';
const node = typeof module === 'object' && module.exports;
const qrCode = node ? require('./qrcode.js') : window.FourQR;
const ask = '请在我的电脑上用《人生四格》分享包里的 mobile.cjs 生成手机二维码。已有手机能访问的 HTTPS 网址时，运行 node mobile.cjs --url "网址"。没有网址时，请先确认我在可信的同一 Wi-Fi，再在解压目录运行 node mobile.cjs --lan。把生成的二维码图片和链接给我，临时预览期间保持进程运行。不用云端沙箱的内网地址，不要公开发布。请提醒我，普通 HTTP 预览可导入相册，打开相机要用手机信任的 HTTPS。';

function localHost(host) {
  return /^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.|169\.254\.|.+\.local$|\[(?:f[cd][0-9a-f]{2}|fe[89ab][0-9a-f]):)/i.test(host);
}
function address(value) {
  let u;
  try { u = new URL(value.trim()); }
  catch { throw new Error('请粘贴完整网址，开头是 https:// 或 http://。'); }
  if (!/^https?:$/.test(u.protocol) || !u.hostname) throw new Error('请使用手机浏览器能访问的网页地址。');
  if (u.username || u.password) throw new Error('请换成不含用户名和密码的网址。');
  const host = u.hostname.toLowerCase().replace(/\.$/, '');
  if (/^(?:127\.|0\.|(?:.*\.)?localhost$|localhost\.localdomain$|\[::1?\]$|\[::ffff:(?:7f..|0):)/.test(host)) {
    throw new Error('这个地址只指向当前设备。请换成电脑的局域网地址或已发布的网址。');
  }
  // Never encode the tab's query string, fragment, local filename, or any photo data.
  const stripped = Boolean(u.search || (u.hash && u.hash !== '#phone'));
  u.search = ''; u.hash = '';
  if (u.href.length > 900) throw new Error('网址太长了，请使用更短的网页入口。');
  return {href:u.href, lan:localHost(host), secure:u.protocol === 'https:', stripped};
}

// Both PNG renderers use the same whole-pixel dark squares and a five-module quiet zone.
function draw(href, fill) {
  if (typeof qrCode !== 'function') throw new Error('缺少 qrcode.js，请打开完整分享包。');
  const qr = qrCode(href);
  const n = qr.getModuleCount(), margin = 5;
  const unit = Math.max(5, Math.floor(840 / (n + 2 * margin)));
  const side = (n + 2 * margin) * unit;
  const square = fill(side);
  for (let y = 0; y < n; ++y) for (let x = 0; x < n; ++x) {
    if (qr.isDark(y, x)) square((x + margin) * unit, (y + margin) * unit, unit);
  }
}
function png(href) {
  const canvas = document.createElement('canvas');
  draw(href, side => {
    canvas.width = canvas.height = side;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'white'; ctx.fillRect(0, 0, side, side);
    ctx.fillStyle = 'black';
    return (x,y,size) => ctx.fillRect(x,y,size,size);
  });
  return canvas.toDataURL('image/png');
}
function appleTouch() {
  return /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1);
}
// Create the image first. A fresh button tap must open the system sheet synchronously.
// Sharing only the file keeps iOS's Save Image action available. Never infer where it went.
function shareButton(blob, name, report) {
  if (!navigator.share || !navigator.canShare ||
      !(appleTouch() || navigator.maxTouchPoints > 0 || /Android/.test(navigator.userAgent))) return null;
  let data;
  try {
    data = {files:[new File([blob],name,{type:blob.type})]};
    if (!navigator.canShare(data)) return null;
  } catch { return null; }
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'solid shareImage';
  b.textContent = appleTouch() ? '存到相册' : '分享图片';
  b.onclick = async () => {
    b.disabled = true;
    try { await navigator.share(data); }
    catch (e) {
      if (e.name !== 'AbortError') report('系统分享暂时不可用。请长按上面的图片，选择存储图像。');
    } finally { b.disabled = false; }
  };
  return b;
}
function mount(panel) {
  const get = name => panel.querySelector('.phone' + name);
  const result = get('Result'), setup = get('Setup'), edit = get('Edit');
  const input = panel.querySelector('#phoneInput'), url = get('Address');
  const prompt = get('Prompt'), notice = get('Notice');
  const code = get('Code'), save = get('Save'), copy = get('Copy');
  let chosen = false;
  function show(src, label, hint, href) {
    code.src = src; save.href = src;
    get('Lead').textContent = label;
    get('Hint').textContent = hint;
    url.value = href; url.hidden = copy.hidden = !href;
    setup.hidden = true; result.hidden = false;
    get('Actions').querySelector('.shareImage')?.remove();
    save.className = 'solid phoneSave';
    if (src.startsWith('data:image/png;base64,') && navigator.share) {
      const bytes = Uint8Array.from(atob(src.split(',')[1]), c => c.charCodeAt(0));
      const b = shareButton(new Blob([bytes],{type:'image/png'}),save.download,s => notice.textContent = s);
      if (b) { save.className = 'outline phoneSave'; get('Actions').append(b); }
    }
    edit.open = false;
    edit.querySelector('summary').textContent = '换个网址生成';
  }
  function generate(value) {
    const data = address(value);
    const label = data.lan ? '连上同一 Wi-Fi，用手机相机扫码' : '用手机相机扫码打开';
    const hint = [];
    if (data.lan) hint.push('预览时请保持电脑在线。');
    if (!data.secure) hint.push('这个 HTTP 地址适合从相册选照片。要开相机，请用手机信任的 HTTPS 网址。');
    else hint.push('在 Safari 或 Chrome 打开，点「打开相机」后允许使用镜头。');
    if (data.stripped) hint.push('已去掉网址参数和锚点，需要它们的链接可能打不开。');
    show(png(data.href), label, hint.join(''), data.href);
    chosen = true; input.value = '';
    notice.textContent = '';
  }
  function noSite() {
    setup.hidden = false;
    edit.querySelector('summary').textContent = '已有网址，粘贴生成二维码';
  }
  async function copyText(field, message) {
    try {
      await navigator.clipboard.writeText(field.value);
      notice.textContent = message;
    } catch {
      field.hidden = false; field.focus(); field.select();
      field.setSelectionRange(0, field.value.length);
      notice.textContent = '已选中文字，请长按复制或按系统复制快捷键。';
    }
  }
  url.onclick = () => url.select();
  copy.onclick = () => copyText(url,'网址已复制');
  prompt.value = ask;
  get('Ask').onclick = () => copyText(prompt,'说明已复制，和分享包一起发给豆包。');
  get('Make').onclick = () => {
    try { generate(input.value); save.focus({preventScroll:true}); }
    catch (e) { notice.textContent = e.message; input.focus(); }
  };
  input.onkeydown = e => {
    if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); get('Make').click(); }
  };
  if (location.protocol === 'file:') {
    // Optional local PNG next to the offline copy. No personal address in the code or zip.
    const local = new Image();
    local.onload = () => {
      if (!chosen && panel.isConnected) show(local.src,'连上同一 Wi-Fi，用手机相机扫码',
        '这是本机保存的二维码。请保持电脑和原来的预览服务在线，按原来的方式连接。','');
    };
    local.onerror = () => { if (!chosen) noSite(); };
    local.src = './人生四格_手机扫码.png';
  } else {
    try { generate(location.href); }
    catch (e) { noSite(); if (location.protocol === 'https:' || location.protocol === 'http:') notice.textContent = e.message; }
  }
}
if (node) module.exports = { address, draw };
else window.FourPhone = { mount, shareButton, appleTouch };
})();
