// Obal pro Windows (Electron): okno přes celou obrazovku, hra se čte z přibalené složky přes vlastní protokol app://.
// Přepínače: --okno spustí hru v okně, --smoke je samočinná zkouška pro CI (postaví bitvu, změří snímky, uloží obrázek).
const { app, BrowserWindow, ipcMain, net, protocol } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const SMOKE = process.argv.includes('--smoke');
const OKNO = SMOKE || process.argv.includes('--okno');
const ROOT = app.isPackaged ? path.join(process.resourcesPath, 'hra') : path.join(__dirname, '..', 'dist');

protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } },
]);
app.commandLine.appendSwitch('ignore-gpu-blocklist'); // starší karty Intel jsou na černé listině, hra na nich ale běží
app.commandLine.appendSwitch('force_high_performance_gpu');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
if (SMOKE) {
  app.commandLine.appendSwitch('use-angle', 'swiftshader');
  app.commandLine.appendSwitch('enable-unsafe-swiftshader');
}

/** Podá soubor hry; mimo její složku nepustí. */
function serve(request) {
  const name = decodeURIComponent(new URL(request.url).pathname).replace(/^\/+/, '') || 'index.html';
  const file = path.join(ROOT, name);
  if (!file.startsWith(ROOT + path.sep)) return new Response('', { status: 403 });
  return net.fetch(pathToFileURL(file).toString());
}

async function smoke(win) {
  const out = process.env.SMOKE_OUT || path.join(app.getPath('temp'), 'svetlolom-smoke');
  fs.mkdirSync(out, { recursive: true });
  const report = { version: app.getVersion(), platform: process.platform, ok: false };
  try {
    const run = (code) => win.webContents.executeJavaScript(code, true);
    await run(
      'new Promise((ok, ko) => { const t = Date.now(), i = setInterval(() => { if (window.READY) { clearInterval(i); ok(1); } else if (Date.now() - t > 170000) { clearInterval(i); ko(new Error("hra nenaběhla")); } }, 200); })'
    );
    report.menu = true;
    fs.writeFileSync(path.join(out, 'nabidka.png'), (await win.webContents.capturePage()).toPNG());
    report.battle = await run('window.__svetlolom.selftest()');
    fs.writeFileSync(path.join(out, 'bitva.png'), (await win.webContents.capturePage()).toPNG());
    report.ok = true;
  } catch (e) {
    report.error = String(e && e.message);
  }
  fs.writeFileSync(path.join(out, 'smoke.json'), JSON.stringify(report, null, 1));
  app.exit(report.ok ? 0 : 1);
}

app.whenReady().then(() => {
  protocol.handle('app', serve);
  const win = new BrowserWindow({
    width: 1280,
    height: 720,
    show: false,
    backgroundColor: '#07080c',
    fullscreen: !OKNO,
    title: 'Světlolom',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      sandbox: true,
      backgroundThrottling: false,
    },
  });
  win.removeMenu();
  win.once('ready-to-show', () => win.show());
  win.webContents.on('before-input-event', (event, key) => {
    if (key.type === 'keyDown' && key.key === 'F11') {
      win.setFullScreen(!win.isFullScreen());
      event.preventDefault();
    }
  });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  ipcMain.on('konec', () => app.quit());
  win.loadURL('app://hra/index.html');
  if (SMOKE) win.webContents.once('did-finish-load', () => smoke(win));
});
app.on('window-all-closed', () => app.quit());
