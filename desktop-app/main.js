const { app, BrowserWindow, ipcMain, protocol, session, net, safeStorage, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const { buildApplyScript, encodePowerShell } = require('./update-helper');

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'beanti',
    privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true }
  }
]);

const DEFAULT_SERVER = 'https://dav.jianguoyun.com/dav/';
const ALLOWED_METHODS = new Set(['GET', 'PUT', 'MKCOL', 'PROPFIND']);
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

app.setPath('userData', process.env.BEANTI_USERDATA_DIR || path.join(app.getPath('appData'), 'BeantiTiku'));

let mainWindow = null;
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

function credentialsFile() {
  return path.join(app.getPath('userData'), 'sync-credentials.json');
}

function readCredentials() {
  try {
    return JSON.parse(fs.readFileSync(credentialsFile(), 'utf8'));
  } catch (e) {
    return { serverUrl: DEFAULT_SERVER, username: '', passwordCipher: '' };
  }
}

function writeCredentials(data) {
  const file = credentialsFile();
  const tmp = file + '.tmp';
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmp, file);
}

function decryptStoredPassword(creds) {
  if (!creds.passwordCipher) return '';
  if (!safeStorage.isEncryptionAvailable()) throw new Error('系统凭据加密不可用，请重新输入应用密码');
  return safeStorage.decryptString(Buffer.from(creds.passwordCipher, 'base64'));
}

function normalizeServer(raw) {
  const text = String(raw || DEFAULT_SERVER).trim().replace(/\/+$/, '') + '/';
  const u = new URL(text);
  if (u.protocol !== 'https:') throw new Error('WebDAV 地址必须使用 https://');
  return u.toString();
}

async function fetchLatestReleaseInfo() {
  const apiUrl = 'https://api.github.com/repos/Rewmington/EndTerm202612/releases/latest';
  try {
    const response = await net.fetch(apiUrl, {
      headers: {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'Beanti-Desktop-Updater'
      },
      signal: AbortSignal.timeout(15000)
    });
    if (response.status === 403 || response.status === 429) {
      return { ok: false, error: 'GitHub 接口访问过于频繁，请稍后再试，或直接打开发布页查看' };
    }
    if (!response.ok) {
      return { ok: false, error: '获取最新版本失败（HTTP ' + response.status + '），请稍后重试' };
    }
    const data = await response.json();
    if (!data || !data.tag_name) return { ok: false, error: '暂未找到正式发布的版本信息' };
    const assets = Array.isArray(data.assets) ? data.assets.map((a) => ({
      name: String(a.name || ''),
      size: Number(a.size || 0),
      url: String(a.browser_download_url || '')
    })).filter((a) => a.url) : [];
    return {
      ok: true,
      tagName: String(data.tag_name),
      htmlUrl: String(data.html_url || 'https://github.com/Rewmington/EndTerm202612/releases/latest'),
      publishedAt: String(data.published_at || ''),
      body: String(data.body || ''),
      assets
    };
  } catch (err) {
    const msg = err && err.name === 'TimeoutError'
      ? '检查更新超时，请检查网络连接后重试'
      : '网络请求失败：' + (err && err.message ? err.message : String(err));
    return { ok: false, error: msg };
  }
}

/* ---------- 应用内下载与自动更新 ---------- */
let activeUpdateDownload = null;
let readyUpdateFile = '';

function updateCacheDir() {
  const dir = path.join(app.getPath('userData'), 'updates');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function cleanStaleUpdateParts() {
  try {
    const dir = updateCacheDir();
    for (const name of fs.readdirSync(dir)) {
      if (name.endsWith('.part') || (name.startsWith('pending-update-') && name.endsWith('.exe'))) {
        try { fs.unlinkSync(path.join(dir, name)); } catch (e) { /* 正在使用则跳过 */ }
      }
    }
  } catch (e) { /* ignore */ }
}

function emitUpdateProgress(payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('update:download-progress', payload);
  }
}

async function downloadUpdateAsset(info) {
  if (activeUpdateDownload) return { ok: false, error: '已有更新包正在下载，请稍候' };
  const url = String((info && info.url) || '');
  const expectedSize = Number((info && info.size) || 0);
  if (!/^https:\/\/github\.com\/Rewmington\/EndTerm202612\/releases\/download\//i.test(url)) {
    return { ok: false, error: '下载地址不在允许的发布页范围内' };
  }

  const task = (async () => {
    const dir = updateCacheDir();
    const partPath = path.join(dir, 'pending-update.exe.part');
    const finalPath = path.join(dir, 'pending-update-' + Date.now() + '.exe');
    let fd = null;
    try {
      const response = await net.fetch(url, {
        headers: { 'User-Agent': 'Beanti-Desktop-Updater' },
        redirect: 'follow'
      });
      if (!response.ok || !response.body) {
        return { ok: false, error: '下载更新包失败（HTTP ' + response.status + '）' };
      }
      const contentLength = Number(response.headers.get('content-length') || 0);
      const total = contentLength || expectedSize || 0;
      fd = fs.openSync(partPath, 'w');
      const reader = response.body.getReader();
      let received = 0;
      let lastEmit = 0;
      emitUpdateProgress({ percent: 0, received: 0, total });
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value || !value.byteLength) continue;
        fs.writeSync(fd, Buffer.from(value));
        received += value.byteLength;
        const now = Date.now();
        if (now - lastEmit >= 200) {
          lastEmit = now;
          const percent = total > 0 ? Math.min(99, Math.round((received / total) * 100)) : 0;
          emitUpdateProgress({ percent, received, total });
        }
      }
      fs.closeSync(fd);
      fd = null;
      if (total > 0 && received !== total) {
        throw new Error('下载不完整（已下载 ' + Math.round(received / 1048576) + ' MB / 共 ' + Math.round(total / 1048576) + ' MB）');
      }
      fs.renameSync(partPath, finalPath);
      // 只保留最新下好的安装包，清掉历史缓存
      try {
        for (const name of fs.readdirSync(dir)) {
          const full = path.join(dir, name);
          if (full !== finalPath && name.startsWith('pending-update-') && name.endsWith('.exe')) {
            fs.unlinkSync(full);
          }
        }
      } catch (e) { /* ignore */ }
      readyUpdateFile = finalPath;
      emitUpdateProgress({ percent: 100, received, total: total || received });
      return { ok: true, path: finalPath, size: received };
    } catch (err) {
      try { if (fd !== null) fs.closeSync(fd); } catch (e) { /* ignore */ }
      try { if (fs.existsSync(partPath)) fs.unlinkSync(partPath); } catch (e) { /* ignore */ }
      return { ok: false, error: '下载更新包失败：' + (err && err.message ? err.message : String(err)) };
    }
  })();
  activeUpdateDownload = task;
  try { return await task; } finally { activeUpdateDownload = null; }
}

function applyDownloadedUpdate() {
  if (!readyUpdateFile || !fs.existsSync(readyUpdateFile)) {
    return { ok: false, error: '更新包尚未下载完成，请先点击应用内下载' };
  }
  const isPortable = !!process.env.PORTABLE_EXECUTABLE_FILE;
  const script = buildApplyScript({
    mode: isPortable ? 'portable' : 'nsis',
    parentPid: process.pid,
    sourcePath: readyUpdateFile,
    targetExe: isPortable ? process.env.PORTABLE_EXECUTABLE_FILE : process.execPath
  });
  const psExe = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  try {
    const child = spawn(psExe, [
      '-NoProfile', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden',
      '-EncodedCommand', encodePowerShell(script)
    ], { detached: true, stdio: 'ignore' });
    child.on('error', () => {});
    child.unref();
    setTimeout(() => { app.quit(); }, 250);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: '启动安装器失败：' + (err && err.message ? err.message : String(err)) };
  }
}

function registerIpc() {
  ipcMain.handle('app:getInfo', () => ({
    version: app.getVersion(),
    isPackaged: app.isPackaged,
    isPortable: !!process.env.PORTABLE_EXECUTABLE_FILE
  }));

  ipcMain.handle('update:checkLatest', () => fetchLatestReleaseInfo());
  ipcMain.handle('update:download', (_event, info) => downloadUpdateAsset(info));
  ipcMain.handle('update:apply', () => applyDownloadedUpdate());

  ipcMain.handle('app:openExternal', async (_event, rawUrl) => {
    const url = String(rawUrl || '');
    if (!/^https:\/\//i.test(url)) throw new Error('仅允许打开 https 链接');
    await shell.openExternal(url);
    return { ok: true };
  });

  ipcMain.handle('sync:getCredentialMeta', () => {
    const creds = readCredentials();
    let hasPassword = false;
    try { hasPassword = decryptStoredPassword(creds).length > 0; } catch (e) { hasPassword = false; }
    return { serverUrl: creds.serverUrl || DEFAULT_SERVER, username: creds.username || '', hasPassword };
  });

  ipcMain.handle('sync:saveCredentials', (_event, input) => {
    const cfg = input || {};
    const serverUrl = normalizeServer(cfg.serverUrl);
    const username = String(cfg.username || '').trim();
    const password = String(cfg.password || '');
    if (!username) throw new Error('请填写坚果云账号（邮箱）');
    if (!safeStorage.isEncryptionAvailable()) throw new Error('Windows 凭据加密不可用，无法安全保存密码');

    const old = readCredentials();
    let cipher = '';
    if (password) {
      cipher = safeStorage.encryptString(password).toString('base64');
    } else if (old.passwordCipher && old.username === username && old.serverUrl === serverUrl) {
      cipher = old.passwordCipher;
    } else {
      throw new Error('首次设置或更换账号/地址时，请输入坚果云应用密码');
    }

    writeCredentials({ serverUrl, username, passwordCipher: cipher });
    return { ok: true };
  });

  ipcMain.handle('sync:clearCredentials', () => {
    try { fs.unlinkSync(credentialsFile()); } catch (e) { /* not found */ }
    return { ok: true };
  });

  ipcMain.handle('sync:request', async (_event, input) => {
    const req = input || {};
    const method = String(req.method || '').toUpperCase();
    if (!ALLOWED_METHODS.has(method)) throw new Error('不支持的 WebDAV 请求方法');

    const creds = readCredentials();
    const serverUrl = normalizeServer(creds.serverUrl);
    const target = new URL(String(req.url || ''));
    const base = new URL(serverUrl);
    if (target.protocol !== 'https:' || target.origin !== base.origin || !target.href.startsWith(serverUrl)) {
      throw new Error('WebDAV 请求地址不在已配置的坚果云路径内');
    }

    const password = decryptStoredPassword(creds);
    if (!creds.username || !password) throw new Error('请先保存坚果云账号和应用密码');

    const headers = {
      Authorization: 'Basic ' + Buffer.from(creds.username + ':' + password, 'utf8').toString('base64')
    };
    let body;
    if (method === 'PROPFIND') {
      headers.Depth = '0';
      headers['Content-Type'] = 'application/xml; charset=utf-8';
      body = req.body || undefined;
    } else if (method === 'PUT') {
      headers['Content-Type'] = 'application/json; charset=utf-8';
      if (req.etag) headers['If-Match'] = String(req.etag);
      else headers['If-None-Match'] = '*';
      body = String(req.body || '');
    }

    try {
      const response = await net.fetch(target.href, {
        method,
        headers,
        body,
        redirect: 'manual',
        signal: AbortSignal.timeout(30000)
      });
      return {
        status: response.status,
        etag: response.headers.get('etag') || '',
        body: await response.text()
      };
    } catch (err) {
      throw new Error('坚果云网络请求失败：' + (err && err.message ? err.message : String(err)));
    }
  });
}

function registerProtocol() {
  const handler = async (request) => {
    const url = new URL(request.url);
    if (url.host !== 'app') return new Response('Forbidden', { status: 403 });
    let rel = decodeURIComponent(url.pathname || '/').replace(/^\/+/, '');
    if (!rel) rel = 'index.html';
    const baseDir = path.join(__dirname, 'dist-web');
    const file = path.resolve(baseDir, rel);
    if (!file.startsWith(baseDir + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      return new Response('Not found', { status: 404 });
    }
    const mime = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
    return new Response(new Uint8Array(fs.readFileSync(file)), { headers: { 'Content-Type': mime, 'Cache-Control': 'no-cache' } });
  };
  protocol.handle('beanti', handler);
  session.fromPartition('persist:beanti').protocol.handle('beanti', handler);
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 760,
    minHeight: 560,
    title: '背题助手 · 期末题库',
    backgroundColor: '#f6f7fb',
    autoHideMenuBar: true,
    icon: path.join(__dirname, 'build', 'icon.ico'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      partition: 'persist:beanti',
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false
    }
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) shell.openExternal(url);
    return { action: 'deny' };
  });
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('beanti://app/')) event.preventDefault();
  });
  mainWindow.on('closed', () => { mainWindow = null; });
  mainWindow.loadURL('beanti://app/index.html');
}

app.whenReady().then(() => {
  app.setAppUserModelId('com.beanti.tiku');
  cleanStaleUpdateParts();
  registerProtocol();
  registerIpc();
  createWindow();
  app.on('activate', () => { if (!mainWindow) createWindow(); });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
