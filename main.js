// Desktop omotac: otvara igru preko cijelog ekrana. F11 prebacuje cijeli ekran i prozor, Ctrl+R ponovo ucitava.
const { app, BrowserWindow, Menu } = require('electron');
const path = require('path');
function create() {
  const win = new BrowserWindow({ width: 1600, height: 900, minWidth: 1000, minHeight: 640, backgroundColor: '#0b1220', autoHideMenuBar: true, show: false, fullscreen: true, webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true } });
  Menu.setApplicationMenu(null);
  win.once('ready-to-show', () => { win.setFullScreen(true); win.show(); });
  win.on('leave-full-screen', () => win.maximize());
  win.loadFile(path.join(__dirname, 'app', 'index.html'));
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
    if (input.key === 'r' && input.control) { win.reload(); e.preventDefault(); }
    if (input.key === 'F12') win.webContents.toggleDevTools();
  });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
}
app.whenReady().then(create);
app.on('window-all-closed', () => app.quit());
