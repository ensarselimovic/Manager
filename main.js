// Desktop omotac: otvara igru preko cijelog ekrana. F11 prebacuje cijeli ekran i prozor, Ctrl+R ponovo ucitava.
// Pri pokretanju provjeri ima li noviji sadrzaj igre na GitHubu (updater.js), pa ucita najnoviji koji ima.
const { app, BrowserWindow, Menu, net } = require('electron');
const path = require('path');
const updater = require('./updater');
app.commandLine.appendSwitch('force_high_performance_gpu'); // na laptopima s dvije graficke koristi jacu
async function create() {
  const win = new BrowserWindow({ width: 1600, height: 900, minWidth: 1000, minHeight: 640, backgroundColor: '#07101d', autoHideMenuBar: true, show: false, fullscreen: true, webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true } });
  Menu.setApplicationMenu(null);
  win.once('ready-to-show', () => { win.setFullScreen(true); win.show(); });
  win.on('leave-full-screen', () => win.maximize());
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
    if (input.key === 'r' && input.control) { win.reload(); e.preventDefault(); }
    if (input.key === 'F12') win.webContents.toggleDevTools();
  });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', e => e.preventDefault());
  const bundle = path.join(__dirname, 'app'), live = path.join(app.getPath('userData'), 'live');
  if (!process.argv.includes('--no-update')) await updater.check((u, o) => net.fetch(u, o), bundle, live, 6000);
  const fs = require('fs'), url = require('url'), pack = path.join(app.getPath('userData'), 'slike', 'premijer-manager-slike-s-wikipedije.json'), q = {};
  try { const st2 = fs.statSync(pack); q.pack = url.pathToFileURL(pack).href; q.ps = String(Math.round(st2.mtimeMs)); } catch (e) { } // paket slika koji je preuzela skripta: igra ga uveze jednom
  win.loadFile(path.join(updater.pick(bundle, live).dir, 'index.html'), { query: q });
  // skripta Azuriraj.bat pored igre se osvjezava iz paketa, da precica uvijek pokrece zadnju verziju skripte
  setTimeout(() => { try { const dir = path.dirname(process.execPath), dst = path.join(dir, 'Azuriraj.bat'), src = path.join(__dirname, 'Azuriraj.bat'); if (!fs.existsSync(path.join(dir, 'verzija.txt')) || !fs.existsSync(src)) return; const nw = fs.readFileSync(src); if (!fs.existsSync(dst) || !fs.readFileSync(dst).equals(nw)) fs.writeFileSync(dst, nw); } catch (e) { } }, 8000);
}
const st = process.argv.find(a => a.startsWith('--self-test='));
if (st) app.whenReady().then(async () => { // koristi se samo u automatskom buildu
  const fs = require('fs'), os = require('os'), out = st.slice(12); let res;
  try { res = updater.selfTest(path.join(__dirname, 'app'), fs.mkdtempSync(path.join(os.tmpdir(), 'pmst-')));
    if (res === 'OK') { const win = new BrowserWindow({ show: false }); await win.loadFile(path.join(__dirname, 'app', 'index.html')); res = (await win.webContents.executeJavaScript('!!(window.G && window.APP && window.THREE && window.BUILD)')) ? 'OK' : 'igra se nije ucitala'; }
  } catch (e) { res = 'greska: ' + e.message; }
  fs.writeFileSync(out, res); app.exit(res === 'OK' ? 0 : 1);
}); else app.whenReady().then(create);
app.on('window-all-closed', () => app.quit());
