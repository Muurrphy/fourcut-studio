// Build a first paint that needs only the HTML response. Keep the original
// WebPs untouched for editing / printing. Run with Node 22+ and sharp installed.
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const root = path.resolve(__dirname, '..');
const site = path.join(root, 'docs');
const read = file => fs.readFileSync(path.join(site,file),'utf8');
const first = new Set(['hongdae','yeonnam','nightglass','velvet']);
const opening = new Set([...first,'rosefront','hairfront','headsetfront','millennium','academy','backstage','implant']);
const poses = new Set(['group','pets','solo','pair','duo']);
const fmt = bytes => Math.round(bytes / 1024) + ' KiB';

async function build() {
  let html = fs.readFileSync(path.join(root,'src/index.html'),'utf8');
  const art = /<img src="(assets\/[a-z0-9_-]+\.webp)" id="([\w-]+)" alt="">/g;
  const preview = new Map(),tail=[];
  let size = 0;
  for (const [,url,id] of html.matchAll(art)) {
    const input = sharp(path.join(site,url));
    const {width,height} = await input.metadata();
    const portrait = first.has(id);
    const edge = portrait ? 680 : poses.has(id) ? 460 : opening.has(id) ? 315 : 242;
    const data = await input.resize({width:edge,height:edge,fit:'inside',withoutEnlargement:true})
      .webp({quality:portrait?74:60,alphaQuality:68,effort:4}).toBuffer();
    size += data.length;
    const uri='data:image/webp;base64,'+data.toString('base64');
    const tag='<img id="'+id+'" alt="" data-src="'+url+'" data-w="'+width+'" data-h="'+height+'"';
    // The HTML parser boots the controls after the four room previews.
    // All secondary previews stream behind that script in the same response.
    preview.set(id,tag+(opening.has(id)?' src="'+uri+'"':'')+'>');
    if(!opening.has(id))tail.push('<script>document.getElementById("'+id+'").src="'+uri+'"</script>');
  }
  html = html.replace(art,(_,url,id)=>preview.get(id))
    .replace(/<link rel="stylesheet" href="([\w.-]+\.css)">/g,
      (_,name)=>'<style>\n'+read(name)+'\n</style>')
    .replace(/<script src="([\w.-]+\.js)"><\/script>/g,
      (_,name)=>'<script>\n'+read(name).replace(/<\/script/gi,'<\\/script')+'\n</script>');
  console.log('UI and four rooms:',fmt(Buffer.byteLength(html)));
  html=html.replace('</body>',()=>tail.join('\n')+'\n</body>');
  fs.writeFileSync(path.join(site,'index.html'),html);
  console.log('Published shell:',fmt(Buffer.byteLength(html)), 'with',preview.size,'inline previews:',fmt(size));
}
build().catch(error => { console.error(error); process.exitCode = 1; });
