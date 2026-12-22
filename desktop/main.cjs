// Obal pro Windows (Electron): okno přes celou obrazovku, hra se čte z přibalené složky přes vlastní protokol app://.
// Přepínače: --okno spustí hru v okně, --smoke je samočinná zkouška pro CI (postaví bitvu, změří snímky, uloží obrázek).
const { app, BrowserWindow, ipcMain, protocol, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { Readable } = require('node:stream');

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

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.mp3': 'audio/mpeg',
};

/** Podá soubor hry i po částech (hudba se přetáčí na místo, kde minule skončila); mimo složku hry nepustí. */
async function serve(request) {
  const name = decodeURIComponent(new URL(request.url).pathname).replace(/^\/+/, '') || 'index.html';
  const file = path.join(ROOT, name);
  if (!file.startsWith(ROOT + path.sep)) return new Response('', { status: 403 });
  const info = await fs.promises.stat(file).catch(() => null);
  if (!info || !info.isFile()) return new Response('', { status: 404 });
  const part = /^bytes=(\d+)-(\d*)$/.exec(request.headers.get('range') || '');
  const from = part ? Math.min(+part[1], info.size - 1) : 0;
  const to = part && part[2] ? Math.min(+part[2], info.size - 1) : info.size - 1;
  const headers = {
    'content-type': MIME[path.extname(file)] || 'application/octet-stream',
    'content-length': String(to - from + 1),
    'accept-ranges': 'bytes',
  };
  if (part) headers['content-range'] = `bytes ${from}-${to}/${info.size}`;
  return new Response(Readable.toWeb(fs.createReadStream(file, { start: from, end: to })), {
    status: part ? 206 : 200,
    headers,
  });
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
    await new Promise((r) => setTimeout(r, 3000)); // úvodní obrazovka se ještě rozplývá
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

// Druhé spuštění jen vytáhne okno, které už běží.
let win = null;
if (!SMOKE && !app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', () => {
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.focus();
});

app.whenReady().then(() => {
  protocol.handle('app', serve);
  win = new BrowserWindow({
    width: 1280,
    height: 720,
    show: false,
    backgroundColor: '#07080c',
    fullscreen: !OKNO,
    title: 'Světlolom',
    icon: path.join(__dirname, 'ikona.png'),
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
  // odkazy z obrazovky O hře patří do prohlížeče, ne do okna hry
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (event) => event.preventDefault());
  ipcMain.on('konec', () => app.quit());
  win.loadURL('app://hra/index.html');
  if (SMOKE) win.webContents.once('did-finish-load', () => smoke(win));
});
app.on('window-all-closed', () => app.quit());
