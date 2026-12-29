// Azuriranje sadrzaja igre bez novog .exe: pri pokretanju skine zadnji game-content.json s GitHub Releases
// u korisnicki profil i odatle ucita igru. Ako nema interneta ili nesto ne valja, ucita se verzija iz paketa.
const fs = require('fs'), path = require('path');
const REPO = 'ensarselimovic/Manager', SHELL = 2;
const readJson = p => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { return null; } };
// Upisuje sadrzaj u mapu live/ pored kopije three.js i fontova iz paketa. Vraca true ako je upisano.
function apply(content, bundleDir, liveDir) {
  if (!content || typeof content.build !== 'number' || !content.files || !content.files['index.html']) return false;
  if ((content.shell || 1) > SHELL) return false; // sadrzaj trazi noviji .exe
  const names = Object.keys(content.files); if (names.some(n => !/^[\w.-]+\.(js|html)$/.test(n) || typeof content.files[n] !== 'string')) return false;
  const tmp = liveDir + '.tmp'; fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true });
  fs.copyFileSync(path.join(bundleDir, 'three.min.js'), path.join(tmp, 'three.min.js')); fs.cpSync(path.join(bundleDir, 'fonts'), path.join(tmp, 'fonts'), { recursive: true });
  for (const n of names) fs.writeFileSync(path.join(tmp, n), content.files[n]);
  fs.writeFileSync(path.join(tmp, 'meta.json'), JSON.stringify({ build: content.build, ver: content.ver || '' }));
  fs.rmSync(liveDir, { recursive: true, force: true }); fs.renameSync(tmp, liveDir); return true;
}
// Bira mapu iz koje se igra ucitava: live/ ako je novija od paketa i cijela, inace paket.
function pick(bundleDir, liveDir) {
  const b = readJson(path.join(bundleDir, 'meta.json')) || { build: 0 }, l = readJson(path.join(liveDir, 'meta.json'));
  return l && l.build > b.build && fs.existsSync(path.join(liveDir, 'index.html')) && fs.existsSync(path.join(liveDir, 'three.min.js')) ? { dir: liveDir, build: l.build } : { dir: bundleDir, build: b.build };
}
// Provjeri zadnje izdanje i skine sadrzaj ako je noviji. fetchFn je net.fetch iz Electrona. Vraca broj novog builda ili 0.
async function check(fetchFn, bundleDir, liveDir, ms) {
  const cur = pick(bundleDir, liveDir).build, ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), ms || 6000);
  try {
    const r = await fetchFn(`https://api.github.com/repos/${REPO}/releases/latest`, { signal: ctl.signal, headers: { 'Accept': 'application/vnd.github+json', 'User-Agent': 'PremijerManagerBiH' } }); if (!r.ok) return 0;
    const rel = await r.json(), m = /^build-(\d+)$/.exec(rel.tag_name || ''), build = m ? +m[1] : 0; if (build <= cur) return 0;
    const as = (rel.assets || []).find(a => a.name === 'game-content.json'); if (!as || !/^https:\/\/github\.com\/ensarselimovic\/Manager\/releases\/download\//i.test(as.browser_download_url)) return 0;
    const r2 = await fetchFn(as.browser_download_url, { signal: ctl.signal, headers: { 'User-Agent': 'PremijerManagerBiH' } }); if (!r2.ok) return 0;
    const content = await r2.json(); if (content.build !== build) return 0;
    return apply(content, bundleDir, liveDir) ? build : 0;
  } catch (e) { return 0; } finally { clearTimeout(tm); }
}
module.exports = { apply, pick, check };
