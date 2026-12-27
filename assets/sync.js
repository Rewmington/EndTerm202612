/* ============================================================
   背题助手 · 坚果云 WebDAV 同步（电脑 / 安卓 / 网页共用合并逻辑）
   说明：普通浏览器直连坚果云会受 CORS 限制；客户端内走原生网络桥。
   ============================================================ */
(function () {
  'use strict';

  const NS = 'beanti.v1.';
  const SYNC_META_KEY = NS + 'syncMeta';
  const SETTINGS_KEY = NS + 'syncSettings';
  const DEVICE_KEY = NS + 'syncDeviceId';
  const SESSION_CREDS_KEY = 'beanti.sync.sessionCreds';
  const DEFAULT_SERVER = 'https://dav.jianguoyun.com/dav/';
  const DEFAULT_FOLDER = 'beanti-sync';
  const REMOTE_FILENAME = 'beanti-sync-v1.json';
  const SET_FIELDS = ['wrong', 'mastered'];
  const MAP_FIELDS = ['notes', 'answerOverrides', 'attempts', 'courseDone'];
  const ALL_FIELDS = SET_FIELDS.concat(MAP_FIELDS);

  function loadLS(key, fallback) {
    try {
      const raw = localStorage.getItem(NS + key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (e) { return fallback; }
  }
  function saveLS(key, value) {
    try { localStorage.setItem(NS + key, JSON.stringify(value)); } catch (e) { /* ignore */ }
  }
  function clone(v) {
    return v === undefined ? undefined : JSON.parse(JSON.stringify(v));
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  /* ---------- 本地修改追踪（含删除墓碑） ---------- */
  let meta = loadLS('syncMeta', null) || { v: 1, fields: {} };
  if (!meta.fields) meta.fields = {};
  ALL_FIELDS.forEach((f) => { if (!meta.fields[f] || typeof meta.fields[f] !== 'object') meta.fields[f] = {}; });

  const prev = {};
  function currentStored(key) {
    return loadLS(key, SET_FIELDS.indexOf(key) >= 0 ? [] : {});
  }
  ALL_FIELDS.forEach((f) => { prev[f] = clone(currentStored(f)); });

  function entryOf(value, ts) { return { v: clone(value), ts: ts || Date.now() }; }

  function fillMissingMeta() {
    ALL_FIELDS.forEach((field) => {
      const val = currentStored(field);
      if (SET_FIELDS.indexOf(field) >= 0) {
        (Array.isArray(val) ? val : []).forEach((id) => {
          if (!meta.fields[field][id]) meta.fields[field][id] = entryOf(true, 1);
        });
      } else {
        Object.keys(val || {}).forEach((id) => {
          if (!meta.fields[field][id]) meta.fields[field][id] = entryOf(val[id], 1);
        });
      }
    });
  }
  fillMissingMeta();
  saveLS('syncMeta', meta);

  function track(key, value) {
    if (ALL_FIELDS.indexOf(key) < 0 || !meta.fields[key]) return;
    const now = Date.now();
    const field = meta.fields[key];
    const before = prev[key];
    if (SET_FIELDS.indexOf(key) >= 0) {
      const oldSet = new Set(Array.isArray(before) ? before : []);
      const newArr = Array.isArray(value) ? value : [];
      const newSet = new Set(newArr);
      oldSet.forEach((id) => { if (!newSet.has(id)) field[id] = entryOf(false, now); });
      newSet.forEach((id) => {
        if (!oldSet.has(id) || !field[id]) field[id] = entryOf(true, now);
      });
    } else {
      const oldObj = before && typeof before === 'object' ? before : {};
      const newObj = value && typeof value === 'object' ? value : {};
      new Set(Object.keys(oldObj).concat(Object.keys(newObj))).forEach((id) => {
        const oldHas = Object.prototype.hasOwnProperty.call(oldObj, id);
        const newHas = Object.prototype.hasOwnProperty.call(newObj, id);
        if (oldHas !== newHas || JSON.stringify(oldObj[id]) !== JSON.stringify(newObj[id]) || !field[id]) {
          field[id] = entryOf(newHas ? newObj[id] : null, now);
        }
      });
    }
    prev[key] = clone(value);
    saveLS('syncMeta', meta);
  }

  function refreshTracker() {
    meta = loadLS('syncMeta', meta);
    ALL_FIELDS.forEach((f) => {
      if (!meta.fields[f]) meta.fields[f] = {};
      prev[f] = clone(currentStored(f));
    });
    fillMissingMeta();
    saveLS('syncMeta', meta);
  }

  window.BeantiSyncMeta = { track, refresh: refreshTracker };

  /* ---------- 纯合并算法（可独立测试） ---------- */
  function betterEntry(a, b) {
    if (!b) return a;
    if (!a) return b;
    const ta = Number(a.ts) || 0, tb = Number(b.ts) || 0;
    if (ta !== tb) return ta > tb ? a : b;
    // 相同时间戳时用内容字典序决胜，保证双向合并结果一致（可交换）
    return JSON.stringify(a) >= JSON.stringify(b) ? a : b;
  }

  function mergeFields(localFields, remoteFields) {
    const out = {};
    ALL_FIELDS.forEach((f) => {
      out[f] = {};
      const l = localFields && localFields[f] || {};
      const r = remoteFields && remoteFields[f] || {};
      new Set(Object.keys(l).concat(Object.keys(r))).forEach((id) => {
        const winner = betterEntry(l[id], r[id]);
        if (winner) out[f][id] = clone(winner);
      });
    });
    return out;
  }

  function fieldsToLocalValues(fields) {
    const out = { wrong: [], mastered: [], notes: {}, answerOverrides: {}, attempts: {} };
    SET_FIELDS.forEach((f) => {
      Object.keys(fields[f] || {}).forEach((id) => { if (fields[f][id] && fields[f][id].v === true) out[f].push(id); });
      out[f].sort();
    });
    MAP_FIELDS.forEach((f) => {
      Object.keys(fields[f] || {}).forEach((id) => {
        const entry = fields[f][id];
        if (entry && entry.v !== null && entry.v !== undefined) out[f][id] = clone(entry.v);
      });
    });
    return out;
  }

  function applyFieldsLocally(fields) {
    const values = fieldsToLocalValues(fields);
    ALL_FIELDS.forEach((f) => saveLS(f, values[f]));
    meta.fields = clone(fields);
    saveLS('syncMeta', meta);
    refreshTracker();
    if (window.BeantiSyncRuntime && typeof window.BeantiSyncRuntime.reloadFromStorage === 'function') {
      window.BeantiSyncRuntime.reloadFromStorage();
    }
    return values;
  }

  /* ---------- 原生 / 浏览器 WebDAV 传输 ---------- */
  const androidCallbacks = new Map();
  let androidSeq = 0;
  window.__beantiWebDavCallback = function (id, status, etag, body) {
    const item = androidCallbacks.get(id);
    if (!item) return;
    androidCallbacks.delete(id);
    clearTimeout(item.timer);
    item.resolve({ status: Number(status) || 0, etag: etag || '', body: body || '' });
  };

  function sessionCreds() {
    try { return JSON.parse(sessionStorage.getItem(SESSION_CREDS_KEY) || 'null'); }
    catch (e) { return null; }
  }

  function getTransport() {
    if (window.desktopSync) {
      return {
        kind: 'desktop',
        label: '电脑客户端原生直连',
        async saveCredentials(cfg) { return window.desktopSync.saveCredentials(cfg); },
        async getCredentialMeta() { return window.desktopSync.getCredentialMeta(); },
        async clearCredentials() { return window.desktopSync.clearCredentials(); },
        async request(req) { return window.desktopSync.request(req); }
      };
    }
    if (window.AndroidApp && typeof window.AndroidApp.webdavRequest === 'function') {
      return {
        kind: 'android',
        label: '安卓客户端原生直连',
        async saveCredentials(cfg) {
          return JSON.parse(window.AndroidApp.syncSaveCredentials(cfg.serverUrl, cfg.username, cfg.password || ''));
        },
        async getCredentialMeta() {
          try { return JSON.parse(window.AndroidApp.syncGetCredentialMeta() || '{}'); }
          catch (e) { return {}; }
        },
        async clearCredentials() { window.AndroidApp.syncClearCredentials(); },
        async request(req) {
          return new Promise((resolve, reject) => {
            const id = 'dav' + (++androidSeq) + '_' + Date.now();
            const timer = setTimeout(() => {
              androidCallbacks.delete(id);
              reject(new Error('坚果云连接超时，请检查网络后重试'));
            }, 35000);
            androidCallbacks.set(id, {
              timer,
              reject,
              resolve: (res) => {
                if (res.status === -1) reject(new Error(res.body || '网络请求失败'));
                else resolve(res);
              }
            });
            try {
              window.AndroidApp.webdavRequest(id, req.method, req.url, req.body || '', req.etag || '');
            } catch (e) {
              clearTimeout(timer);
              androidCallbacks.delete(id);
              reject(e);
            }
          });
        }
      };
    }
    return {
      kind: 'browser',
      label: '浏览器直连（可能受跨域限制）',
      async saveCredentials(cfg) {
        if (!cfg.password) {
          const old = sessionCreds();
          if (old && old.username === cfg.username && old.serverUrl === cfg.serverUrl) return { ok: true };
          return { ok: false, message: '网页版会话密码不长期保存，请输入应用密码（仅保存在当前标签页内存/会话中）' };
        }
        sessionStorage.setItem(SESSION_CREDS_KEY, JSON.stringify({
          serverUrl: cfg.serverUrl, username: cfg.username, password: cfg.password
        }));
        return { ok: true };
      },
      async getCredentialMeta() {
        const c = sessionCreds();
        return { serverUrl: c ? c.serverUrl : '', username: c ? c.username : '', hasPassword: !!c };
      },
      async clearCredentials() { sessionStorage.removeItem(SESSION_CREDS_KEY); },
      async request(req) {
        const c = sessionCreds();
        if (!c) return { status: 401, body: '', etag: '' };
        const headers = { Authorization: 'Basic ' + btoa(unescape(encodeURIComponent(c.username + ':' + c.password))) };
        if (req.method === 'PROPFIND') {
          headers.Depth = '0';
          headers['Content-Type'] = 'application/xml; charset=utf-8';
        } else if (req.method === 'PUT') {
          headers['Content-Type'] = 'application/json; charset=utf-8';
          if (req.etag) headers['If-Match'] = req.etag;
          else headers['If-None-Match'] = '*';
        }
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 25000);
        try {
          const res = await fetch(req.url, { method: req.method, headers, body: req.body || undefined, signal: ctrl.signal });
          return {
            status: res.status,
            etag: res.headers.get('ETag') || '',
            body: await res.text()
          };
        } finally { clearTimeout(timer); }
      }
    };
  }

  /* ---------- 同步引擎 ---------- */
  function settings() {
    const saved = loadLS('syncSettings', {});
    return Object.assign({ serverUrl: DEFAULT_SERVER, folder: DEFAULT_FOLDER, autoSync: true }, saved || {});
  }

  function deviceId() {
    try {
      let id = localStorage.getItem(DEVICE_KEY);
      if (!id) {
        id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'dev-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
        localStorage.setItem(DEVICE_KEY, id);
      }
      return id;
    } catch (e) { return 'device'; }
  }

  function validateServer(raw) {
    const text = String(raw || DEFAULT_SERVER).trim();
    let u;
    try { u = new URL(text); } catch (e) { throw new Error('WebDAV 地址格式不正确'); }
    if (u.protocol !== 'https:') throw new Error('为保护账号密码安全，WebDAV 地址必须使用 https://');
    return text.replace(/\/+$/, '') + '/';
  }

  function remotePaths(cfg) {
    const server = validateServer(cfg.serverUrl);
    const folder = String(cfg.folder || DEFAULT_FOLDER).trim();
    if (!/^[A-Za-z0-9_\-\u4e00-\u9fa5]{1,64}$/.test(folder)) {
      throw new Error('同步文件夹名仅支持中英文、数字、短横线和下划线');
    }
    const folderUrl = server + encodeURIComponent(folder) + '/';
    return { server, folderUrl, fileUrl: folderUrl + REMOTE_FILENAME };
  }

  function makePayload(fields) {
    return {
      app: 'beanti', kind: 'beanti-sync', version: 1,
      deviceId: deviceId(), updatedAt: new Date().toISOString(), fields
    };
  }

  function parseRemote(raw) {
    if (!raw || !raw.trim()) return null;
    let data;
    try { data = JSON.parse(raw); } catch (e) { throw new Error('云端同步文件不是有效的 JSON，已停止以避免覆盖'); }
    if (!data || data.kind !== 'beanti-sync' || data.version !== 1 || !data.fields) {
      throw new Error('云端文件不是背题助手同步文件，已停止以避免误覆盖');
    }
    return data;
  }

  function explainHttp(status, prefix) {
    if (status === 401) return '账号或应用密码错误（坚果云需使用第三方应用密码，不是登录密码）';
    if (status === 403) return '坚果云拒绝访问：请检查第三方应用密码权限或文件夹权限';
    if (status === 412 || status === 409) return '同步文件刚被另一台设备更新，正在重试';
    if (status >= 500) return '坚果云服务器暂时繁忙（HTTP ' + status + '），请稍后重试';
    return (prefix || '同步失败') + '（HTTP ' + status + '）';
  }

  let inFlight = null;
  let lastStatusText = '尚未同步';
  let syncing = false;

  function setSyncingUI(on, text) {
    syncing = on;
    updateStatusUI(text || lastStatusText);
    document.querySelectorAll('[data-sync-busy]').forEach((b) => { b.disabled = on; });
  }

  function updateStatusUI(text) {
    if (text) lastStatusText = text;
    document.querySelectorAll('.sync-status-text').forEach((el) => { el.textContent = lastStatusText; });
    const badge = document.querySelector('.sync-nav-badge');
    if (badge) badge.textContent = syncing ? '…' : '';
    const dot = document.querySelector('.sync-nav-dot');
    if (dot) dot.classList.toggle('busy', syncing);
  }

  function toast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove('show'), 3200);
  }

  function localPayloadNow() {
    ALL_FIELDS.forEach((f) => track(f, currentStored(f)));
    return makePayload(meta.fields);
  }

  async function runSync(manual) {
    if (inFlight) return inFlight;
    if (!manual && document.activeElement && /input|textarea/i.test(document.activeElement.tagName)) return null;
    inFlight = (async () => {
      const cfg = settings();
      const paths = remotePaths(cfg);
      const transport = getTransport();
      setSyncingUI(true, '正在连接坚果云…');
      try {
        // 创建远端目录（已存在时坚果云返回 405，属于正常情况）。
        const mk = await transport.request({ method: 'MKCOL', url: paths.folderUrl, body: '' });
        if ([200, 201, 204, 405].indexOf(mk.status) < 0) {
          throw new Error(explainHttp(mk.status, '创建同步文件夹失败'));
        }

        for (let attempt = 0; attempt < 3; attempt++) {
          setSyncingUI(true, attempt === 0 ? '正在下载云端记录并合并…' : '另一台设备刚有更新，正在重新合并…');
          const get = await transport.request({ method: 'GET', url: paths.fileUrl, body: '' });
          let remote = null;
          if (get.status === 200) remote = parseRemote(get.body);
          else if (get.status !== 404) throw new Error(explainHttp(get.status, '读取云端同步文件失败'));

          const local = localPayloadNow();
          const mergedFields = mergeFields(local.fields, remote ? remote.fields : {});
          const uploadBody = JSON.stringify(makePayload(mergedFields), null, 2);
          const put = await transport.request({ method: 'PUT', url: paths.fileUrl, body: uploadBody, etag: get.etag || '' });
          if (put.status === 412 || put.status === 409) continue;
          if ([200, 201, 204].indexOf(put.status) < 0) throw new Error(explainHttp(put.status, '写入云端同步文件失败'));

          applyFieldsLocally(mergedFields);
          const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
          const msg = '上次同步 ' + time + '（已合并）';
          saveLS('syncLastSuccess', { at: Date.now(), text: msg });
          updateStatusUI(msg);
          if (manual) toast('坚果云同步完成，学习记录已合并');
          return { ok: true, attempts: attempt + 1 };
        }
        throw new Error('多台设备连续同时更新，本次同步未写入；请稍后点一次「立即同步」');
      } finally {
        setSyncingUI(false);
      }
    })().catch((err) => {
      const rawMsg = err && err.message ? err.message : String(err);
      const msg = /Failed to fetch|TypeError|NetworkError/i.test(rawMsg)
        ? '无法直连坚果云：请检查网络；如果是在网页版，浏览器跨域限制请改用电脑/安卓 App 同步'
        : rawMsg;
      updateStatusUI('同步失败：' + msg);
      if (manual) toast(msg);
      throw new Error(msg);
    }).finally(() => { inFlight = null; });

    return inFlight;
  }

  async function testConnection() {
    const cfg = settings();
    const paths = remotePaths(cfg);
    const transport = getTransport();
    setSyncingUI(true, '正在测试坚果云连接…');
    try {
      const res = await transport.request({
        method: 'PROPFIND', url: paths.server,
        body: '<?xml version="1.0" encoding="UTF-8"?><d:propfind xmlns:d="DAV:"><d:prop><d:displayname/></d:prop></d:propfind>'
      });
      if (res.status === 200 || res.status === 207) {
        updateStatusUI('连接成功，可以开始同步');
        toast('坚果云连接成功');
        return true;
      }
      throw new Error(explainHttp(res.status, '连接测试失败'));
    } catch (err) {
      const msg = err && err.message ? err.message : String(err);
      updateStatusUI('连接失败：' + msg);
      throw err;
    } finally { setSyncingUI(false); }
  }

  /* ---------- 设置弹窗与入口 ---------- */
  async function persistForm(showErrors) {
    const serverEl = document.getElementById('syncServer');
    const folderEl = document.getElementById('syncFolder');
    const userEl = document.getElementById('syncUser');
    const passEl = document.getElementById('syncPass');
    const autoEl = document.getElementById('syncAuto');
    if (!serverEl || !passEl) return null;
    try {
      const old = settings();
      const serverUrl = validateServer(serverEl.value);
      const folder = folderEl.value.trim() || DEFAULT_FOLDER;
      const username = userEl.value.trim();
      if (!username) throw new Error('请填写坚果云账号（注册邮箱）');
      const cfg = { serverUrl, folder, username, autoSync: autoEl.checked };
      remotePaths(cfg); // 提前校验文件夹名
      saveLS('syncSettings', { serverUrl, folder, username, autoSync: autoEl.checked });
      const transport = getTransport();
      const saved = await transport.saveCredentials({ serverUrl, username, password: passEl.value });
      if (saved && saved.ok === false) throw new Error(saved.message || '密码未保存');
      passEl.value = '';
      passEl.placeholder = '密码已加密保存在本客户端';
      return { ok: true, cfg, old };
    } catch (err) {
      if (showErrors !== false) {
        updateStatusUI(err.message || String(err));
        toast(err.message || String(err));
      }
      return null;
    }
  }

  async function fillCredentialMeta() {
    const transport = getTransport();
    const metaInfo = await transport.getCredentialMeta();
    const cfg = settings();
    const serverEl = document.getElementById('syncServer');
    const folderEl = document.getElementById('syncFolder');
    const userEl = document.getElementById('syncUser');
    const passEl = document.getElementById('syncPass');
    if (!serverEl) return;
    if (metaInfo.serverUrl) serverEl.value = metaInfo.serverUrl;
    if (metaInfo.username) userEl.value = metaInfo.username;
    folderEl.value = cfg.folder || DEFAULT_FOLDER;
    if (metaInfo.hasPassword) passEl.placeholder = '应用密码已保存在本机，留空则不修改';
    const label = document.getElementById('syncTransportLabel');
    if (label) label.textContent = transport.label;
  }

  function openSyncModal() {
    const root = document.getElementById('modalRoot');
    const cfg = settings();
    root.innerHTML = `<div class="modal-backdrop" data-act="close-modal"></div>
      <div class="modal sync-modal">
        <div class="modal-head"><div class="modal-title">坚果云 WebDAV 多设备同步</div><button class="close-btn" data-act="close-modal" aria-label="关闭">×</button></div>
        <div class="modal-body sync-body">
          <div class="sync-intro">电脑客户端、安卓 App 可直连坚果云双向合并；密码只存在本机，不会写进云端同步文件。</div>
          <div class="sync-grid">
            <label class="sync-label full">WebDAV 地址
              <input class="sync-input" id="syncServer" value="${esc(cfg.serverUrl || DEFAULT_SERVER)}" autocomplete="off" spellcheck="false">
            </label>
            <label class="sync-label">同步文件夹
              <input class="sync-input" id="syncFolder" value="${esc(cfg.folder || DEFAULT_FOLDER)}" autocomplete="off">
            </label>
            <label class="sync-label">坚果云账号（邮箱）
              <input class="sync-input" id="syncUser" placeholder="you@example.com" autocomplete="username">
            </label>
            <label class="sync-label full">第三方应用密码
              <input class="sync-input" id="syncPass" type="password" placeholder="输入坚果云生成的第三方应用密码" autocomplete="new-password">
            </label>
          </div>
          <label class="sync-check"><input type="checkbox" id="syncAuto" ${cfg.autoSync !== false ? 'checked' : ''}> 自动同步（客户端启动后、联网恢复及每 5 分钟尝试一次）</label>
          <div class="sync-status-box">
            <span class="sync-status-text">${esc(lastStatusText)}</span>
            <small>传输方式：<span id="syncTransportLabel">检测中…</span></small>
          </div>
          <details class="sync-help">
            <summary>应用密码在哪里获取？</summary>
            <p>登录坚果云网页版 → <b>账户信息</b> → <b>安全选项</b> → <b>第三方应用密码</b> → 添加应用密码。这里填的是刚生成的应用密码，<b>不是坚果云登录密码</b>。</p>
            <p>坚果云里会出现 <code>beanti-sync/beanti-sync-v1.json</code> 文件，请勿手工删除或改名。</p>
            <p class="sync-cors-tip">提示：GitHub Pages 等普通网页受坚果云 CORS 限制，浏览器直连可能报跨域错误；请优先在电脑客户端和安卓 App 内同步，网页版可继续用 JSON 导入导出迁移。</p>
          </details>
        </div>
        <div class="modal-foot sync-foot">
          <button type="button" class="btn" data-sync-act="clear" title="只清除本机保存的坚果云密码，不影响学习记录">清除凭据</button>
          <span class="sync-foot-spacer"></span>
          <button type="button" class="btn" data-sync-act="test" data-sync-busy="1">测试连接</button>
          <button type="button" class="btn" data-sync-act="save" data-sync-busy="1">仅保存</button>
          <button type="button" class="btn btn-primary" data-sync-act="sync" data-sync-busy="1">保存并立即同步</button>
        </div>
      </div>`;
    root.classList.add('show');
    root.setAttribute('aria-hidden', 'false');
    fillCredentialMeta();
  }

  function closeSidebarDrawer() {
    document.getElementById('sidebar')?.classList.remove('open');
    document.getElementById('overlay')?.classList.remove('show');
  }

  function injectStyles() {
    const style = document.createElement('style');
    style.id = 'beantiSyncStyles';
    style.textContent = `
      .sync-nav-item .sync-nav-dot { width: 7px; height: 7px; border-radius: 50%; background: #0f9d76; flex: 0 0 7px; }
      .sync-nav-item .sync-nav-dot.busy { background: #d97706; }
      .sync-modal { max-width: 640px; }
      .sync-body { color: var(--text); }
      .sync-intro { margin-bottom: 14px; padding: 10px 12px; border-radius: 10px; background: var(--primary-soft); color: var(--text-2); line-height: 1.6; font-size: calc(12.5px * var(--fs)); }
      .sync-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 11px 12px; }
      .sync-label { display: flex; flex-direction: column; gap: 6px; font-size: calc(12.5px * var(--fs)); color: var(--text-2); font-weight: 600; }
      .sync-label.full { grid-column: 1 / -1; }
      .sync-input { width: 100%; border: 1px solid var(--border-strong); background: var(--surface); color: var(--text); border-radius: 10px; padding: 9px 11px; font-size: calc(13px * var(--fs)); font-weight: 400; outline: none; }
      .sync-input:focus { border-color: var(--primary); box-shadow: 0 0 0 3px var(--primary-soft); }
      .sync-check { display: flex; align-items: center; gap: 8px; margin-top: 12px; font-size: calc(12.5px * var(--fs)); color: var(--text-2); cursor: pointer; }
      .sync-status-box { margin-top: 12px; padding: 10px 12px; border-radius: 10px; background: var(--surface-2); display: flex; flex-direction: column; gap: 4px; font-size: calc(12.5px * var(--fs)); }
      .sync-status-box small { color: var(--muted); font-size: calc(11.5px * var(--fs)); }
      .sync-help { margin-top: 12px; font-size: calc(12px * var(--fs)); color: var(--text-2); }
      .sync-help summary { cursor: pointer; color: var(--primary-ink); font-weight: 600; }
      .sync-help p { margin: 8px 0 0; line-height: 1.65; }
      .sync-help code { background: var(--surface-2); padding: 1px 5px; border-radius: 5px; }
      .sync-cors-tip { color: var(--muted); }
      .sync-foot { flex-wrap: wrap; align-items: center; }
      .sync-foot-spacer { flex: 1; }
      @media (max-width: 560px) {
        .sync-grid { grid-template-columns: 1fr; }
        .sync-label.full { grid-column: auto; }
        .sync-foot .btn { flex: 1 1 calc(50% - 8px); justify-content: center; }
        .sync-foot-spacer { display: none; }
      }`;
    document.head.appendChild(style);
  }

  function bindUI() {
    injectStyles();
    const sidebar = document.getElementById('sidebar');
    function addNavItem() {
      const nativeApp = !!(window.desktopSync || (window.AndroidApp && typeof window.AndroidApp.webdavRequest === 'function'));
      if (!nativeApp || !sidebar || sidebar.querySelector('.sync-nav-item')) return;
      const group = sidebar.querySelector('.nav-group');
      if (!group) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'nav-item sync-nav-item';
      btn.title = '坚果云 WebDAV 多设备同步';
      btn.innerHTML = `<span class="ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M7 18a4 4 0 0 1-.5-7.97A5.5 5.5 0 0 1 17 8.5 4.5 4.5 0 0 1 18 17.5"/><path d="M12 12v8m0-8-3 3m3-3 3 3"/></svg></span><span class="txt">多设备同步</span><span class="sync-nav-dot"></span><span class="nav-count sync-nav-badge"></span>`;
      group.appendChild(btn);
      updateStatusUI();
    }
    addNavItem();
    new MutationObserver(addNavItem).observe(sidebar, { childList: true, subtree: true });

    document.addEventListener('click', (e) => {
      if (e.target.closest('.sync-nav-item')) {
        e.preventDefault();
        closeSidebarDrawer();
        openSyncModal();
        return;
      }
      const actionBtn = e.target.closest('[data-sync-act]');
      if (!actionBtn) return;
      const act = actionBtn.dataset.syncAct;
      if (act === 'save') {
        persistForm(true).then((res) => { if (res) { updateStatusUI('设置已保存'); toast('同步设置已保存'); } });
      } else if (act === 'test') {
        persistForm(true).then((res) => { if (res) testConnection().catch((err) => toast(err.message)); });
      } else if (act === 'sync') {
        persistForm(true).then((res) => { if (res) runSync(true).catch(() => {}); });
      } else if (act === 'clear') {
        if (actionBtn.dataset.confirm !== '1') {
          actionBtn.dataset.confirm = '1';
          actionBtn.textContent = '再点一次确认清除';
          setTimeout(() => {
            if (document.body.contains(actionBtn)) { actionBtn.dataset.confirm = ''; actionBtn.textContent = '清除凭据'; }
          }, 3000);
          return;
        }
        actionBtn.dataset.confirm = '';
        actionBtn.textContent = '清除凭据';
        getTransport().clearCredentials().then(() => {
          sessionStorage.removeItem(SESSION_CREDS_KEY);
          const passEl = document.getElementById('syncPass');
          if (passEl) { passEl.value = ''; passEl.placeholder = '已清除本机密码，请重新输入'; }
          updateStatusUI('本机坚果云密码已清除（学习记录保留）');
          toast('已清除本机保存的坚果云凭据');
        });
      }
    });

    const last = loadLS('syncLastSuccess', null);
    if (last && last.text) updateStatusUI(last.text);

    const tryAutoSync = () => {
      if (syncing || !settings().autoSync || document.visibilityState === 'hidden') return;
      getTransport().getCredentialMeta().then((m) => {
        if (m && m.hasPassword) runSync(false).catch(() => {});
      }).catch(() => {});
    };
    setTimeout(tryAutoSync, 10000);
    setInterval(tryAutoSync, 5 * 60 * 1000);
    window.addEventListener('online', () => setTimeout(tryAutoSync, 1500));
  }

  // 暴露给自动化测试与调试（不包含明文密码）。
  window.BeantiSync = {
    mergeFields, fieldsToLocalValues, parseRemote, makePayload, runSync, testConnection, openSyncModal
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindUI, { once: true });
  else setTimeout(bindUI, 0);
})();
