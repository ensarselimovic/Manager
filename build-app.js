// Slaze mapu app/ iz game/: lokalni three.js i fontovi, bez interneta. Radi na Windowsu, Linuxu i macOS-u.
const fs = require('fs'), path = require('path');
const out = path.join(__dirname, 'app'), src = path.join(__dirname, 'game'), nm = path.join(__dirname, 'node_modules');
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
for (const f of fs.readdirSync(src)) if (f !== 'index.html') fs.copyFileSync(path.join(src, f), path.join(out, f));
fs.copyFileSync(path.join(nm, 'three', 'build', 'three.min.js'), path.join(out, 'three.min.js'));
const fonts = { 'barlow': [400, 500, 600], 'barlow-condensed': [500, 600, 700] }, links = [];
for (const [fam, ws] of Object.entries(fonts)) {
  const dst = path.join(out, 'fonts', fam, 'files'); fs.mkdirSync(dst, { recursive: true });
  for (const w of ws) {
    fs.copyFileSync(path.join(nm, '@fontsource', fam, w + '.css'), path.join(out, 'fonts', fam, w + '.css')); links.push(`<link rel="stylesheet" href="fonts/${fam}/${w}.css">`);
    for (const sub of ['latin', 'latin-ext']) for (const ext of ['woff2', 'woff']) { const f = `${fam}-${sub}-${w}-normal.${ext}`, p = path.join(nm, '@fontsource', fam, 'files', f); if (fs.existsSync(p)) fs.copyFileSync(p, path.join(dst, f)); }
  }
}
let html = fs.readFileSync(path.join(src, 'index.html'), 'utf8');
html = html.replace(/<link rel="preconnect"[^>]*>\r?\n/g, '').replace(/<link href="https:\/\/fonts\.googleapis\.com[^>]*>/, links.join('\n')).replace('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', 'three.min.js');
if (/googleapis|cdnjs/.test(html)) throw new Error('index.html jos uvijek trazi internet');
const ver = require('./package.json').version + (process.env.BUILD_NO ? '.' + process.env.BUILD_NO : '');
html = html.replace(/\(verzija [^)]*\)/, '(verzija ' + ver + ')');
fs.writeFileSync(path.join(out, 'index.html'), html);
console.log('app/ spreman, verzija ' + ver);
