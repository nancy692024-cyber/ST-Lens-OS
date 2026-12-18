/* Lens OS Module: 04 克克卡库 (v4.1.6) 深度联动（酒馆互通直推 / 备份导出包解析 / WebDAV KakuSync 云拉取） */
import {
  getHostWindow,
  getSTContext,
  escHtml,
  notify,
  copyText,
} from './shared.js';
import { analyzeDroppedFiles, executeImportItem } from './smart-importer.js';

const WEBDAV_STORE_KEY = 'lens_os_kaku_webdav_v1';

function dataUrlToBlob(dataUrl) {
  const parts = String(dataUrl).split(',');
  const mime = (parts[0].match(/:(.*?);/) || [])[1] || 'image/png';
  const bin = atob(parts[1] || '');
  const u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return new Blob([u8], { type: mime });
}

export function initKakuSync() {
  const P = getHostWindow();

  function loadWebdav() {
    try {
      const raw = P.localStorage.getItem(WEBDAV_STORE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return { url: 'https://dav.jianguoyun.com/dav/', user: '', pass: '' };
  }

  function saveWebdav(cfg) {
    try { P.localStorage.setItem(WEBDAV_STORE_KEY, JSON.stringify(cfg)); } catch (_) {}
  }

  let wdCfg = loadWebdav();
  let parsedCards = [];
  let cloudCards = [];
  let cloudStatus = '';

  function getExistingCharNames() {
    const ctx = getSTContext();
    const set = new Set();
    if (ctx && Array.isArray(ctx.characters)) {
      for (const c of ctx.characters) {
        if (c && c.name) set.add(c.name.trim().toLowerCase());
      }
    }
    return set;
  }

  async function parseKakuFiles(fileList) {
    const existing = getExistingCharNames();
    const out = [];

    for (const f of Array.from(fileList || [])) {
      if (/\.json$/i.test(f.name)) {
        try {
          const text = await f.text();
          const obj = JSON.parse(text);
          if (Array.isArray(obj.cards)) {
            for (const c of obj.cards) {
              if (!c || c._delAt) continue;
              const ft = String(c.fileType || '').toUpperCase();
              let rawObj = null;
              if (typeof c.rawData === 'string' && c.rawData.trim().startsWith('{')) {
                try { rawObj = JSON.parse(c.rawData); } catch (_) {}
              } else if (c.rawData && typeof c.rawData === 'object') {
                rawObj = c.rawData;
              }
              const name = c.name || rawObj?.data?.name || rawObj?.name || '未命名角色';
              const creator = c.creator || rawObj?.data?.creator || '克克卡库';
              const tags = Array.isArray(c.tags) ? c.tags : (Array.isArray(rawObj?.data?.tags) ? rawObj.data.tags : []);
              const exists = existing.has(String(name).trim().toLowerCase());

              let fileObj = null;
              if (typeof c.origFile === 'string' && c.origFile.startsWith('data:image/')) {
                fileObj = new File([dataUrlToBlob(c.origFile)], `${name}.png`, { type: 'image/png' });
              } else if (rawObj) {
                const payload = rawObj.spec ? rawObj : {
                  spec: 'chara_card_v2',
                  spec_version: '2.0',
                  data: Object.assign({
                    name, creator, tags,
                    description: c.description || '',
                    first_mes: c.first_mes || c.firstMes || '',
                    creator_notes: c.note || c.notes || '',
                  }, rawObj),
                };
                fileObj = new File([JSON.stringify(payload, null, 2)], `${name}.json`, { type: 'application/json' });
              }
              if (fileObj) {
                out.push({
                  id: `kaku_${c.id || Math.random().toString(36).slice(2, 7)}`,
                  name, creator, tags,
                  fileType: ft || (fileObj.name.endsWith('.png') ? 'PNG' : 'JSON'),
                  existsInST: exists,
                  selected: !exists,
                  status: 'ready',
                  file: fileObj,
                });
              }
            }
            continue;
          }
        } catch (_) {}
      }
      const analyzed = await analyzeDroppedFiles([f]);
      for (const a of analyzed) {
        if (a.kind !== 'character') continue;
        const exists = existing.has(String(a.title).trim().toLowerCase());
        out.push({
          id: a.id,
          name: a.title,
          creator: (a.data?.data?.creator || a.data?.creator || '克克卡库'),
          tags: Array.isArray(a.data?.data?.tags) ? a.data.data.tags : [],
          fileType: a.filename.endsWith('.png') ? 'PNG' : 'JSON',
          existsInST: exists,
          selected: !exists,
          status: 'ready',
          file: a.file,
        });
      }
    }
    return out;
  }

  async function syncSelectedToST(list) {
    const targets = list.filter((x) => x.selected && x.status !== 'done');
    if (!targets.length) { notify('请至少勾选一张未同步的角色卡', 'warning'); return; }
    let ok = 0;
    for (const item of targets) {
      try {
        await executeImportItem({
          kind: 'character',
          file: item.file,
          filename: item.file.name,
          title: item.name,
        }, { applyNow: false });
        item.status = 'done';
        item.existsInST = true;
        ok++;
      } catch (err) {
        item.status = 'error';
        item.errMsg = err && err.message ? err.message : String(err);
      }
    }
    notify(`成功从克克卡库同步 ${ok} / ${targets.length} 张角色卡到首页角色库`, ok ? 'success' : 'error');
  }

  async function pullWebdavIndex() {
    if (!wdCfg.url || !wdCfg.url.trim()) { notify('请先填写 WebDAV 地址', 'warning'); return; }
    const base = wdCfg.url.trim().replace(/\/+$/, '') + '/KakuSync/';
    const authHeader = wdCfg.user ? ('Basic ' + btoa(unescape(encodeURIComponent(`${wdCfg.user}:${wdCfg.pass || ''}`)))) : '';
    const hdrs = authHeader ? { Authorization: authHeader } : {};
    cloudStatus = '正在连接 WebDAV 读取 KakuSync/Index.json …';
    try {
      const resp = await P.fetch(base + 'Index.json', { method: 'GET', headers: hdrs });
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      const idx = await resp.json();
      const fm = idx.fileMap || {};
      const existing = getExistingCharNames();
      cloudCards = Object.entries(fm)
        .filter(([, fi]) => fi && !fi.deleted && /\.(png|json)$/i.test(fi.file || ''))
        .map(([id, fi]) => {
          const name = fi.name || fi.file;
          const exists = existing.has(String(name).trim().toLowerCase());
          return {
            id,
            name,
            file: fi.file,
            url: base + encodeURIComponent(fi.file),
            existsInST: exists,
            selected: !exists,
            status: 'ready',
          };
        });
      cloudStatus = `已读取云端索引：共 ${cloudCards.length} 张可同步角色卡（未同步 ${cloudCards.filter(x => !x.existsInST).length} 张）`;
      notify(cloudStatus, 'success');
    } catch (err) {
      cloudStatus = `直连失败（${err && err.message ? err.message : String(err)}）。提示：多数网盘 WebDAV 禁止浏览器跨域直连，推荐优先使用「通道 1：链接互通直推」或「通道 2：卡库导出包直导」。`;
      notify('WebDAV 连接受限，请查看下方说明', 'warning');
    }
  }

  async function pullSelectedCloudCards() {
    const targets = cloudCards.filter((x) => x.selected && x.status !== 'done');
    if (!targets.length) { notify('请先勾选要拉取的云端角色卡', 'warning'); return; }
    const authHeader = wdCfg.user ? ('Basic ' + btoa(unescape(encodeURIComponent(`${wdCfg.user}:${wdCfg.pass || ''}`)))) : '';
    const hdrs = authHeader ? { Authorization: authHeader } : {};
    let ok = 0;
    for (const item of targets) {
      try {
        const resp = await P.fetch(item.url, { method: 'GET', headers: hdrs });
        if (!resp.ok) throw new Error('HTTP ' + resp.status);
        const blob = await resp.blob();
        const fileObj = new File([blob], item.file, { type: item.file.endsWith('.png') ? 'image/png' : 'application/json' });
        await executeImportItem({ kind: 'character', file: fileObj, filename: item.file, title: item.name }, { applyNow: false });
        item.status = 'done';
        item.existsInST = true;
        ok++;
      } catch (err) {
        item.status = 'error';
      }
    }
    notify(`已从 WebDAV 拉取同步 ${ok} / ${targets.length} 张角色卡`, ok ? 'success' : 'error');
  }

  const ctx = getSTContext();
  let lastCharCount = (ctx && Array.isArray(ctx.characters)) ? ctx.characters.length : 0;
  if (ctx && ctx.eventSource && ctx.eventTypes && ctx.eventTypes.CHARACTER_PAGE_LOADED) {
    ctx.eventSource.on(ctx.eventTypes.CHARACTER_PAGE_LOADED, () => {
      const nowCount = Array.isArray(ctx.characters) ? ctx.characters.length : 0;
      if (nowCount > lastCharCount) {
        notify(`检测到新角色卡入库（+${nowCount - lastCharCount}），首页角色卡已自动刷新`, 'success', '克克卡库联动');
      }
      lastCharCount = nowCount;
      if (P.__lensHomeHubV2 && P.__lensHomeHubV2.refresh) P.__lensHomeHubV2.refresh();
    });
  }

  function renderPanel(container, state = {}) {
    let channel = state.backupFile ? 'file' : 'link';

    if (state.backupFile) {
      parseKakuFiles([state.backupFile]).then((res) => {
        parsedCards = res;
        paint();
      });
    }

    const paint = () => {
      const currentOrigin = P.location.origin || 'http://127.0.0.1:8000';
      let contentHtml = '';

      if (channel === 'link') {
        contentHtml = `
          <div class="ws-card">
            <div style="font-size:14px;font-weight:700;color:#fff;margin-bottom:4px;">🔗 通道 1：克克卡库「酒馆互通中心」实时直推（最推荐）</div>
            <div style="font-size:12px;color:var(--lens-muted);line-height:1.6;">
              <b>克克卡库 v4.1.6</b> 已原生内置「酒馆互通中心」，只需 3 步就能把卡库里的角色卡一键推到透镜首页：
            </div>
            <div class="ws-step-list">
              <div class="ws-step"><span>1</span><div>复制下方本机酒馆地址：</div></div>
            </div>
            <div class="ws-row-gap" style="margin:8px 0;">
              <input class="ws-inp" type="text" readonly value="${escHtml(currentOrigin)}" id="kk-origin-inp">
              <button type="button" class="ws-btn primary" id="kk-copy-url" style="flex-shrink:0;">复制地址</button>
            </div>
            <div class="ws-step-list">
              <div class="ws-step"><span>2</span><div>打开手机上的 <b>克克卡库 App</b> → 进入「酒馆互通中心 → 01 链接互通」→ 粘贴地址并点「测试连接」。</div></div>
              <div class="ws-step"><span>3</span><div>在克克卡库点「推送到酒馆 (Push to Tavern)」，勾选想要的角色卡一键推送；回到酒馆后透镜首页会自动刷新显示！</div></div>
            </div>
            <div class="ws-row-gap" style="margin-top:10px;">
              <button type="button" class="ws-btn" id="kk-refresh-st" style="flex:1;">🔄 立刻刷新酒馆角色列表</button>
            </div>
          </div>
          <div class="ws-tip">
            💡 如果您和酒馆在同一台安卓手机（Termux / 本地服务），地址通常就是 <code>http://127.0.0.1:8000</code>；如果是电脑跑酒馆、手机用卡库，请把 127.0.0.1 换成电脑的局域网 IP（如 <code>http://192.168.1.x:8000</code>）。
          </div>
        `;
      } else if (channel === 'file') {
        const selectedCnt = parsedCards.filter((x) => x.selected && x.status !== 'done').length;
        contentHtml = `
          <div class="ws-dropzone" id="kk-drop">
            <div style="font-size:24px;margin-bottom:5px;">📦</div>
            <div style="font-size:13.5px;font-weight:600;color:#fff;">选择克克卡库导出的文件或完整备份</div>
            <div style="font-size:11.5px;color:var(--lens-muted);margin-top:4px;">
              支持克克卡库「导出完整备份 (.json)」、「导出原始文件 (.png/.json/.zip)」与「仅导出未推送」
            </div>
            <input type="file" id="kk-file" multiple accept=".json,.png,.zip" style="display:none;">
          </div>
          ${parsedCards.length ? `
            <div class="ws-sec-head">
              <span>已解析 ${parsedCards.length} 张角色卡（已选 ${selectedCnt}）</span>
              <div style="display:flex;gap:6px;">
                <button type="button" class="ws-mini-pill" id="kk-sel-new">仅选未入库</button>
                <button type="button" class="ws-mini-pill" id="kk-sel-all">全选</button>
              </div>
            </div>
            <button type="button" class="ws-btn primary" id="kk-sync-btn">↑ 同步选中的 ${selectedCnt} 张角色卡到首页</button>
            <div class="ws-card-list">
              ${parsedCards.map((c) => `
                <div class="ws-list-row">
                  <div class="ws-row-main">
                    <div class="ws-row-title">${escHtml(c.name)} <span class="ws-sub">@${escHtml(c.creator)}</span></div>
                    <div class="ws-row-desc">${c.status === 'done' ? '✓ 已同步到酒馆' : (c.existsInST ? '酒馆中已有同名角色' : '未入库 · 可直接同步')} · ${escHtml(c.fileType)}</div>
                  </div>
                  <button type="button" class="ws-switch ${c.selected ? 'on' : ''}" data-kk-tog="${c.id}"></button>
                </div>
              `).join('')}
            </div>
          ` : ''}
        `;
      } else {
        const selCloud = cloudCards.filter((x) => x.selected && x.status !== 'done').length;
        contentHtml = `
          <div class="ws-card">
            <div style="font-size:13.5px;font-weight:600;color:#fff;margin-bottom:8px;">☁️ 通道 3：WebDAV 云同步（直连 KakuSync/Index.json）</div>
            <div class="ws-stack" style="gap:8px;">
              <input class="ws-inp" id="kk-wd-url" type="text" placeholder="WebDAV 地址（如 https://dav.jianguoyun.com/dav/）" value="${escHtml(wdCfg.url)}">
              <input class="ws-inp" id="kk-wd-user" type="text" placeholder="WebDAV 账号 / 邮箱" value="${escHtml(wdCfg.user)}">
              <input class="ws-inp" id="kk-wd-pass" type="password" placeholder="应用专用密码" value="${escHtml(wdCfg.pass)}">
              <div class="ws-row-gap">
                <button type="button" class="ws-btn" id="kk-wd-save" style="flex:1;">保存配置</button>
                <button type="button" class="ws-btn primary" id="kk-wd-pull" style="flex:1;">扫描云端卡库</button>
              </div>
            </div>
            ${cloudStatus ? `<div style="margin-top:8px;font-size:11.5px;color:var(--lens-muted);line-height:1.5;">${escHtml(cloudStatus)}</div>` : ''}
          </div>
          ${cloudCards.length ? `
            <button type="button" class="ws-btn primary" id="kk-wd-exec">↓ 拉取选中的 ${selCloud} 张云端角色卡</button>
            <div class="ws-card-list">
              ${cloudCards.map((c) => `
                <div class="ws-list-row">
                  <div class="ws-row-main">
                    <div class="ws-row-title">${escHtml(c.name)}</div>
                    <div class="ws-row-desc">${c.status === 'done' ? '✓ 已拉取入库' : (c.existsInST ? '酒馆已存在' : '云端新卡')} · ${escHtml(c.file)}</div>
                  </div>
                  <button type="button" class="ws-switch ${c.selected ? 'on' : ''}" data-wd-tog="${c.id}"></button>
                </div>
              `).join('')}
            </div>
          ` : ''}
        `;
      }

      container.innerHTML = `
        <div class="ws-seg-3">
          <button type="button" class="ws-seg-btn ${channel === 'link' ? 'active' : ''}" data-ch="link">链接互通</button>
          <button type="button" class="ws-seg-btn ${channel === 'file' ? 'active' : ''}" data-ch="file">备份包直导</button>
          <button type="button" class="ws-seg-btn ${channel === 'webdav' ? 'active' : ''}" data-ch="webdav">WebDAV 云</button>
        </div>
        ${contentHtml}
      `;

      container.querySelectorAll('[data-ch]').forEach((b) => b.addEventListener('click', () => { channel = b.getAttribute('data-ch'); paint(); }));
      const cpBtn = container.querySelector('#kk-copy-url');
      if (cpBtn) cpBtn.addEventListener('click', () => copyText(P.location.origin || 'http://127.0.0.1:8000', '已复制酒馆服务地址'));
      const refBtn = container.querySelector('#kk-refresh-st');
      if (refBtn) {
        refBtn.addEventListener('click', async () => {
          const c = getSTContext();
          if (c && typeof c.getCharacters === 'function') await c.getCharacters();
          if (P.__lensHomeHubV2 && P.__lensHomeHubV2.refresh) P.__lensHomeHubV2.refresh();
          notify('已刷新酒馆角色列表与首页角色卡', 'success');
        });
      }

      const drop = container.querySelector('#kk-drop');
      const finp = container.querySelector('#kk-file');
      if (drop && finp) {
        drop.addEventListener('click', () => finp.click());
        finp.addEventListener('change', async () => {
          if (!finp.files || !finp.files.length) return;
          notify('正在解析克克卡库文件…', 'info');
          parsedCards = await parseKakuFiles(finp.files);
          notify(`已解析出 ${parsedCards.length} 张角色卡`, parsedCards.length ? 'success' : 'warning');
          paint();
        });
      }
      const sNew = container.querySelector('#kk-sel-new');
      if (sNew) sNew.addEventListener('click', () => { parsedCards.forEach((c) => { c.selected = !c.existsInST; }); paint(); });
      const sAll = container.querySelector('#kk-sel-all');
      if (sAll) sAll.addEventListener('click', () => { parsedCards.forEach((c) => { c.selected = true; }); paint(); });
      const syncBtn = container.querySelector('#kk-sync-btn');
      if (syncBtn) syncBtn.addEventListener('click', async () => { await syncSelectedToST(parsedCards); paint(); });
      container.querySelectorAll('[data-kk-tog]').forEach((b) => {
        b.addEventListener('click', () => {
          const it = parsedCards.find((x) => x.id === b.getAttribute('data-kk-tog'));
          if (it) { it.selected = !it.selected; paint(); }
        });
      });

      const wdSave = container.querySelector('#kk-wd-save');
      if (wdSave) {
        wdSave.addEventListener('click', () => {
          wdCfg = {
            url: container.querySelector('#kk-wd-url').value.trim(),
            user: container.querySelector('#kk-wd-user').value.trim(),
            pass: container.querySelector('#kk-wd-pass').value,
          };
          saveWebdav(wdCfg);
          notify('WebDAV 参数已保存在本地', 'success');
        });
      }
      const wdPull = container.querySelector('#kk-wd-pull');
      if (wdPull) {
        wdPull.addEventListener('click', async () => {
          wdCfg = {
            url: container.querySelector('#kk-wd-url').value.trim(),
            user: container.querySelector('#kk-wd-user').value.trim(),
            pass: container.querySelector('#kk-wd-pass').value,
          };
          saveWebdav(wdCfg);
          await pullWebdavIndex();
          paint();
        });
      }
      const wdExec = container.querySelector('#kk-wd-exec');
      if (wdExec) wdExec.addEventListener('click', async () => { await pullSelectedCloudCards(); paint(); });
      container.querySelectorAll('[data-wd-tog]').forEach((b) => {
        b.addEventListener('click', () => {
          const it = cloudCards.find((x) => x.id === b.getAttribute('data-wd-tog'));
          if (it) { it.selected = !it.selected; paint(); }
        });
      });
    };
    paint();
  }

  return { renderPanel, parseKakuFiles };
}
