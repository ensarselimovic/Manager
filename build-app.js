// Slaze mapu app/ iz game/: lokalni three.js i fontovi, bez interneta. Radi na Windowsu, Linuxu i macOS-u.
const fs = require('fs'), path = require('path');
const out = path.join(__dirname, 'app'), src = path.join(__dirname, 'game'), nm = path.join(__dirname, 'node_modules');
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
for (const f of fs.readdirSync(src)) if (f !== 'index.html' && fs.statSync(path.join(src, f)).isFile()) fs.copyFileSync(path.join(src, f), path.join(out, f));
fs.copyFileSync(path.join(nm, 'three', 'build', 'three.min.js'), path.join(out, 'three.min.js'));
fs.copyFileSync(path.join(nm, 'three', 'examples', 'js', 'loaders', 'GLTFLoader.js'), path.join(out, 'GLTFLoader.js'));
fs.copyFileSync(path.join(nm, 'three', 'examples', 'js', 'utils', 'SkeletonUtils.js'), path.join(out, 'SkeletonUtils.js'));
for (const d of fs.readdirSync(src)) if (fs.statSync(path.join(src, d)).isDirectory()) fs.cpSync(path.join(src, d), path.join(out, d), { recursive: true }); // modeli i teksture
const fonts = { 'barlow': [400, 500, 600], 'barlow-condensed': [500, 600, 700] }, links = [];
for (const [fam, ws] of Object.entries(fonts)) {
  const dst = path.join(out, 'fonts', fam, 'files'); fs.mkdirSync(dst, { recursive: true });
  for (const w of ws) {
    fs.copyFileSync(path.join(nm, '@fontsource', fam, w + '.css'), path.join(out, 'fonts', fam, w + '.css')); links.push(`<link rel="stylesheet" href="fonts/${fam}/${w}.css">`);
    for (const sub of ['latin', 'latin-ext']) for (const ext of ['woff2', 'woff']) { const f = `${fam}-${sub}-${w}-normal.${ext}`, p = path.join(nm, '@fontsource', fam, 'files', f); if (fs.existsSync(p)) fs.copyFileSync(p, path.join(dst, f)); }
  }
}
let html = fs.readFileSync(path.join(src, 'index.html'), 'utf8');
html = html.replace(/<link rel="preconnect"[^>]*>\r?\n/g, '').replace(/<link href="https:\/\/fonts\.googleapis\.com[^>]*>/, links.join('\n')).replace('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', 'three.min.js').replace('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js', 'GLTFLoader.js').replace('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/utils/SkeletonUtils.js', 'SkeletonUtils.js');
if (/googleapis|cdnjs|jsdelivr/.test(html)) throw new Error('index.html jos uvijek trazi internet');
const ver = require('./package.json').version + (process.env.BUILD_NO ? '.' + process.env.BUILD_NO : '');
html = html.replace(/\(verzija [^)]*\)/, '(verzija ' + ver + ')');
html = html.replace('<div id="intro"', '<script>window.BUILD=' + JSON.stringify(ver) + '</script>\n<div id="intro"');
if (!html.includes('window.BUILD=')) throw new Error('nije upisana verzija');
fs.writeFileSync(path.join(out, 'index.html'), html);
const build = +(process.env.BUILD_NO || 0);
fs.writeFileSync(path.join(out, 'meta.json'), JSON.stringify({ build, ver }));
// sadrzaj igre kao jedna datoteka: aplikacija je sama skine pri pokretanju, bez novog .exe
const files = {}; for (const f of fs.readdirSync(out)) if (/\.(js|html)$/.test(f) && f !== 'three.min.js') files[f] = fs.readFileSync(path.join(out, f), 'utf8');
fs.writeFileSync(path.join(__dirname, 'game-content.json'), JSON.stringify({ build, ver, shell: 2, files }));
console.log('app/ spreman, verzija ' + ver);
