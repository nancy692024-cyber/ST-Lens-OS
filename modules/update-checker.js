/* Lens OS Module: 07 版本更新检测、首页推送横幅与一键更新中心 */
import {
  getHostWindow,
  getRequestHeaders,
  escHtml,
  notify,
} from './shared.js';

export const CURRENT_VERSION = '2.5.2';
export const OFFICIAL_REPO_OWNER = 'nancy692024-cyber';
export const OFFICIAL_REPO_NAME = 'ST-Lens-OS';
export const OFFICIAL_REPO_URL = 'https://github.com/nancy692024-cyber/ST-Lens-OS';

const STORAGE_KEY = 'lens_os_update_prefs_v2';
const CHECK_COOLDOWN_MS = 6 * 60 * 60 * 1000; // 6 小时自动检测冷却

export const CHANGELOG = [
  {
    version: '2.5.2',
    date: '2026-12-18',
    title: '修复首页排序按钮闪退 · 自绘暗幕排序菜单 · 消除后台无效重绘',
    items: [
      '将首页角色卡「最新添加」排序下拉框从原生 select 重构为自绘暗幕毛玻璃菜单，彻底解决手机端点击闪一下就消失的问题。',
      '优化首页 MutationObserver 与更新横幅缓存机制：展开布局/排序面板或输入搜索时不再被后台定时检测打断重绘。',
      '收窄首页左右留白边距，去除 #chat 与欢迎面板双重叠加内边距，卡片画面更舒展贴边。',
    ],
  },
  {
    version: '2.5.1',
    date: '2026-12-18',
    title: '真正一键更新 · 扩展抽屉界面重绘 · 固定官方仓库',
    items: [
      '固定官方更新源为 ST-Lens-OS，移除面向开发者的仓库配置表单，更新界面更清爽。',
      '升级「⚡ 一键更新」：自动识别插件实际安装目录与作用域，直接调用酒馆更新接口原地完成拉取，绝不跳转扩展页，完成后支持一键刷新生效。',
      '首页更新横幅新增直接「一键更新」快捷按钮，点一下即可直接升级。',
      '彻底重构扩展设置抽屉中的 Lens OS 快捷面板，修复窄屏按钮竖排挤压变形问题，改为精致 2 列暗幕网格卡片。',
    ],
  },
  {
    version: '2.5.0',
    date: '2026-12-18',
    title: '紧凑双菜单 · 内置某猫/喵-v10 预设 · 教程全面重写与报错/Termux 指南',
    items: [
      '左下角 ≡ 对话选项与 🪄 扩展魔棒弹出菜单全面紧凑化，单屏容纳更多常用项。',
      '内置「某猫预设（原味直导版）」与「喵-v10（自改进阶版）」两套可选预设，支持一键自选安装并应用。',
      '全面重写「01 · 新手 & 平台迁移指南」：补充 $指令/元指令用法、API 接入、三层结构写卡/搬卡教程、世界书蓝绿灯详解、人设面具与完整对应名词表。',
      '新增「🩺 报错后台」专页：涵盖 9 大高频报错速查，以及手机端 Termux 后台日志查看、重启与防杀后台实操教程。',
    ],
  },
  {
    version: '2.4.1',
    date: '2026-12-18',
    title: '纯净首页 · 角色卡自由行列布局 · 迁移对照 · 更新推送',
    items: [
      '首页彻底隐藏底部输入框与欢迎助手提示文字/附挂插件栏，主界面干干净净。',
      '首页「角色卡」页新增「⊞ 布局」面板：支持自定义每行列数（自动 / 1~5 列）、每页行数分页（不限 / 2~8 行）、卡片比例、间距以及 @作者 / 简介精简开关。',
      '修复「✦ 透镜工坊」全部功能标号，统一按 01 ~ 07 严格顺序排列。',
      '新增「07 · 版本更新与推送中心」，自动检测新版本并在首页展示更新提醒。',
    ],
  },
  {
    version: '2.3.0',
    date: '2026-12-18',
    title: 'Lens OS 完整扩展插件整合版',
    items: [
      '整合沉浸暗幕主题、原版 ☰ 中控台、楼层折叠胶囊、首页角色卡中心。',
      '内置提示词来源透视、AI 原始回复与原生思维链、便捷智能导入、克克卡库联动、插件美化与 AI 文档。',
    ],
  },
];

function parseVersion(v) {
  return String(v || '0.0.0')
    .replace(/^v/i, '')
    .split('.')
    .map((n) => parseInt(n, 10) || 0);
}

function compareSemver(a, b) {
  const pa = parseVersion(a);
  const pb = parseVersion(b);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const da = pa[i] || 0;
    const db = pb[i] || 0;
    if (da > db) return 1;
    if (da < db) return -1;
  }
  return 0;
}

function detectInstalledFolderName() {
  try {
    const pathname = decodeURIComponent(new URL(import.meta.url).pathname || '');
    const m = pathname.match(/\/extensions\/(?:third-party\/)?([^/]+)\/modules\//i);
    if (m && m[1]) return m[1];
  } catch (_) {}
  return OFFICIAL_REPO_NAME;
}

export function initUpdateChecker() {
  const P = getHostWindow();
  const D = P.document;

  const DEFAULT_PREFS = {
    autoCheck: true,
    showHomeBanner: true,
    dismissedVersion: '',
    lastSeenVersion: '',
    lastCheckedAt: 0,
    latestVersion: '',
    latestSummary: '',
    latestUrl: OFFICIAL_REPO_URL,
  };

  function loadPrefs() {
    try {
      const raw = P.localStorage.getItem(STORAGE_KEY);
      return raw ? Object.assign({}, DEFAULT_PREFS, JSON.parse(raw)) : Object.assign({}, DEFAULT_PREFS);
    } catch (_) {
      return Object.assign({}, DEFAULT_PREFS);
    }
  }

  let prefs = loadPrefs();
  let checking = false;
  let updating = false;
  let updateReadyReload = false;
  let updateNotice = '';
  let lastError = '';
  let justUpgraded = false;
  const listeners = new Set();

  function savePrefs() {
    try { P.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs)); } catch (_) {}
  }

  function emitChange() {
    listeners.forEach((fn) => { try { fn(getState()); } catch (_) {} });
    syncHomeBanner();
  }

  if (prefs.lastSeenVersion && compareSemver(CURRENT_VERSION, prefs.lastSeenVersion) > 0) {
    justUpgraded = true;
  }
  if (!prefs.lastSeenVersion) {
    prefs.lastSeenVersion = CURRENT_VERSION;
    savePrefs();
  }

  function hasNewVersion() {
    return Boolean(prefs.latestVersion && compareSemver(prefs.latestVersion, CURRENT_VERSION) > 0);
  }

  function shouldShowBadge() {
    return hasNewVersion() && !updateReadyReload && prefs.dismissedVersion !== prefs.latestVersion;
  }

  function getState() {
    return {
      currentVersion: CURRENT_VERSION,
      latestVersion: prefs.latestVersion,
      latestSummary: prefs.latestSummary,
      latestUrl: prefs.latestUrl || OFFICIAL_REPO_URL,
      repoUrl: OFFICIAL_REPO_URL,
      autoCheck: prefs.autoCheck,
      showHomeBanner: prefs.showHomeBanner,
      lastCheckedAt: prefs.lastCheckedAt,
      hasUpdate: hasNewVersion(),
      showBadge: shouldShowBadge(),
      justUpgraded,
      checking,
      updating,
      updateReadyReload,
      updateNotice,
      lastError,
    };
  }

  async function checkForUpdates(manual = false) {
    if (checking) return getState();
    checking = true;
    lastError = '';
    emitChange();

    let foundManifest = null;
    let usedBranch = 'main';

    try {
      for (const branch of ['main', 'master']) {
        const rawUrl = `https://raw.githubusercontent.com/${OFFICIAL_REPO_OWNER}/${OFFICIAL_REPO_NAME}/${branch}/manifest.json?t=${Date.now()}`;
        const resp = await P.fetch(rawUrl, { cache: 'no-store' });
        if (resp.ok) {
          foundManifest = await resp.json();
          usedBranch = branch;
          break;
        }
      }

      if (!foundManifest) {
        const apiResp = await P.fetch(`https://api.github.com/repos/${OFFICIAL_REPO_OWNER}/${OFFICIAL_REPO_NAME}/releases/latest`);
        if (apiResp.ok) {
          const rel = await apiResp.json();
          foundManifest = {
            version: String(rel.tag_name || '').replace(/^v/i, ''),
            releaseNotes: rel.body || rel.name || '',
            htmlUrl: rel.html_url || OFFICIAL_REPO_URL,
          };
        }
      }

      if (!foundManifest || !foundManifest.version) {
        throw new Error('暂时无法连上 GitHub 读取最新版本信息，请检查网络或代理后重试');
      }

      prefs.latestVersion = String(foundManifest.version).trim();
      prefs.latestSummary = foundManifest.releaseNotes || `远端 ${usedBranch} 分支已发布 v${prefs.latestVersion}`;
      prefs.latestUrl = foundManifest.htmlUrl || OFFICIAL_REPO_URL;
      prefs.lastCheckedAt = Date.now();
      savePrefs();

      if (hasNewVersion()) {
        if (manual || prefs.dismissedVersion !== prefs.latestVersion) {
          notify(`发现透镜新版本 v${prefs.latestVersion}，可直接在首页横幅或工坊 07 一键更新`, 'success', '透镜更新');
        }
      } else if (manual) {
        notify(`当前已是最新版本 v${CURRENT_VERSION}`, 'info', '透镜更新');
      }
    } catch (err) {
      lastError = err && err.message ? err.message : String(err);
      if (manual) notify('检查更新失败：' + lastError, 'error', '透镜更新');
    } finally {
      checking = false;
      emitChange();
    }

    return getState();
  }

  async function resolveExtensionTargets() {
    const detectedFolder = detectInstalledFolderName();
    let discoveredName = '';
    let discoveredGlobal = null;

    try {
      const resp = await P.fetch('/api/extensions/discover', {
        method: 'GET',
        headers: getRequestHeaders(),
      });
      if (resp.ok) {
        const list = await resp.json();
        if (Array.isArray(list)) {
          const found = list.find((ext) => {
            if (!ext) return false;
            const n = String(ext.name || '');
            const bare = n.replace(/^third-party\//i, '');
            const disp = String(ext.display_name || '');
            return bare.toLowerCase() === detectedFolder.toLowerCase()
              || bare.toLowerCase() === OFFICIAL_REPO_NAME.toLowerCase()
              || /Lens OS/i.test(disp);
          });
          if (found) {
            discoveredName = String(found.name || '');
            discoveredGlobal = found.type === 'global';
          }
        }
      }
    } catch (_) {}

    const bareNames = [];
    const pushUnique = (arr, v) => { if (v && !arr.includes(v)) arr.push(v); };
    if (discoveredName) pushUnique(bareNames, discoveredName.replace(/^third-party\//i, ''));
    pushUnique(bareNames, detectedFolder);
    pushUnique(bareNames, OFFICIAL_REPO_NAME);
    pushUnique(bareNames, 'lens-os');

    const globalOrder = discoveredGlobal === true ? [true, false] : [false, true];
    const candidates = [];
    const seen = new Set();

    const addCand = (extensionName, global) => {
      const k = `${extensionName}::${global ? '1' : '0'}`;
      if (!seen.has(k)) {
        seen.add(k);
        candidates.push({ extensionName, global });
      }
    };

    for (const g of globalOrder) {
      for (const bare of bareNames) {
        addCand(bare, g);
        addCand(`third-party/${bare}`, g);
      }
    }
    return candidates;
  }

  async function triggerOneClickUpdate() {
    if (updating) return { ok: false, busy: true };
    updating = true;
    lastError = '';
    updateNotice = '';
    emitChange();

    const headers = getRequestHeaders();
    const candidates = await resolveExtensionTargets();
    let lastHttpDetail = '';

    try {
      for (const payload of candidates) {
        try {
          const resp = await P.fetch('/api/extensions/update', {
            method: 'POST',
            headers,
            body: JSON.stringify(payload),
          });
          if (resp.ok) {
            const data = await resp.json().catch(() => ({}));
            const shortHash = data && data.shortCommitHash ? ` (${data.shortCommitHash})` : '';
            if (data && data.isUpToDate) {
              updateReadyReload = true;
              updateNotice = `本地插件已是最新代码${shortHash}，如刚更新过点下方按钮刷新即可生效。`;
              notify('本地插件已是最新版本' + shortHash, 'info', '透镜更新');
            } else {
              updateReadyReload = true;
              updateNotice = `新版本已拉取完成${shortHash}！点击下方「立即刷新页面」即可启用最新版。`;
              notify('更新拉取成功' + shortHash + '！点击刷新即可生效', 'success', '透镜更新');
            }
            updating = false;
            emitChange();
            return { ok: true, data };
          }
          const txt = await resp.text().catch(() => '');
          if (txt && !lastHttpDetail) lastHttpDetail = `HTTP ${resp.status}: ${txt.slice(0, 120)}`;
        } catch (netErr) {
          lastHttpDetail = netErr && netErr.message ? netErr.message : String(netErr);
        }
      }

      lastError = '未能直接拉取更新：如果本插件是手动解压安装（非通过 GitHub 链接安装）会缺少 Git 记录，或当前网络无法直连 GitHub。' + (lastHttpDetail ? `（${lastHttpDetail}）` : '');
      notify('一键更新未成功，请查看状态说明', 'warning', '透镜更新');
      return { ok: false, error: lastError };
    } finally {
      updating = false;
      emitChange();
    }
  }

  function reloadNow() {
    try { P.location.reload(); } catch (_) { window.location.reload(); }
  }

  function dismissCurrentBanner() {
    if (hasNewVersion()) prefs.dismissedVersion = prefs.latestVersion;
    if (justUpgraded) {
      justUpgraded = false;
      prefs.lastSeenVersion = CURRENT_VERSION;
    }
    savePrefs();
    emitChange();
  }

  function syncHomeBanner() {
    const wp = D.querySelector('#chat > .welcomePanel');
    const wsBtn = D.querySelector('#lens-open-ws-btn');
    if (wsBtn) wsBtn.classList.toggle('has-update', shouldShowBadge());
    if (!wp) return;

    const head = wp.querySelector('#lens-home-head');
    if (!head) return;

    let banner = wp.querySelector('#lens-update-banner');
    const showNew = prefs.showHomeBanner && (shouldShowBadge() || updateReadyReload);
    const showUpgraded = prefs.showHomeBanner && justUpgraded && !showNew;

    if (!showNew && !showUpgraded) {
      if (banner) banner.hidden = true;
      return;
    }

    const bannerSig = `${showNew ? 'N' : 'U'}|${updateReadyReload ? 'R' : '0'}|${updating ? 'B' : '0'}|${prefs.latestVersion}|${CURRENT_VERSION}`;
    if (!banner) {
      banner = D.createElement('div');
      banner.id = 'lens-update-banner';
      head.insertAdjacentElement('afterend', banner);
    }
    if (!banner.hidden && banner.dataset.lensSig === bannerSig) return;
    banner.dataset.lensSig = bannerSig;
    banner.hidden = false;

    const actionHtml = updateReadyReload
      ? '<button type="button" class="lens-upd-act" id="lens-upd-reload">🔄 立即刷新</button>'
      : (showNew
        ? `<button type="button" class="lens-upd-act" id="lens-upd-direct" ${updating ? 'disabled' : ''}>${updating ? '更新中…' : '⚡ 一键更新'}</button>`
        : '');

    banner.innerHTML = `
      <div class="lens-upd-main" id="lens-upd-open">
        ${updateReadyReload
          ? `✅ <b>Lens OS</b> 新版本已拉取完毕，刷新页面即可生效`
          : (showNew
            ? `✨ 发现透镜新版本 <b>v${escHtml(prefs.latestVersion)}</b>（当前 v${CURRENT_VERSION}）`
            : `🎉 已升级至 <b>Lens OS v${CURRENT_VERSION}</b> · 点此查看更新内容 ›`)}
      </div>
      ${actionHtml}
      <button type="button" class="lens-upd-close" id="lens-upd-dismiss" title="不再提示" aria-label="关闭">×</button>
    `;

    banner.querySelector('#lens-upd-open').addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (justUpgraded) {
        justUpgraded = false;
        prefs.lastSeenVersion = CURRENT_VERSION;
        savePrefs();
        syncHomeBanner();
      }
      if (P.__lensOS && P.__lensOS.openWorkshop) P.__lensOS.openWorkshop('updates');
    });

    const directBtn = banner.querySelector('#lens-upd-direct');
    if (directBtn) {
      directBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        triggerOneClickUpdate();
      });
    }
    const reloadBtn = banner.querySelector('#lens-upd-reload');
    if (reloadBtn) {
      reloadBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        reloadNow();
      });
    }
    banner.querySelector('#lens-upd-dismiss').addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (updateReadyReload) updateReadyReload = false;
      dismissCurrentBanner();
    });
  }

  function renderPanel(container) {
    const paint = () => {
      const st = getState();
      const timeText = st.lastCheckedAt ? new Date(st.lastCheckedAt).toLocaleString() : '尚未检查';
      container.innerHTML = `
        <div class="ws-card">
          <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;">
            <div style="min-width:0;">
              <div style="font-size:15px;font-weight:700;color:#fff;">Lens OS v${escHtml(st.currentVersion)}</div>
              <div class="ws-sub" style="margin-top:3px;">上次检查：${escHtml(timeText)}</div>
              <a href="${escHtml(OFFICIAL_REPO_URL)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;margin-top:4px;font-size:11.5px;color:var(--lens-accent-hi);text-decoration:none;">
                GitHub · ${escHtml(OFFICIAL_REPO_OWNER)}/${escHtml(OFFICIAL_REPO_NAME)} ↗
              </a>
            </div>
            <span class="ws-badge" style="flex-shrink:0;${st.updateReadyReload
              ? 'color:#86efac;border-color:rgba(134,239,172,0.5);background:rgba(34,197,94,0.2);'
              : (st.hasUpdate
                ? 'color:#fecdd3;border-color:rgba(244,63,94,0.5);background:rgba(244,63,94,0.2);'
                : 'color:#86efac;border-color:rgba(134,239,172,0.4);background:rgba(34,197,94,0.14);')}">
              ${st.updateReadyReload ? '待刷新生效' : (st.hasUpdate ? `有新版 v${escHtml(st.latestVersion)}` : '当前最新')}
            </span>
          </div>

          ${st.updateNotice ? `
            <div class="ws-tip" style="margin-top:10px;border-color:rgba(134,239,172,0.4);background:rgba(34,197,94,0.12);color:#dcfce7;">
              ✅ ${escHtml(st.updateNotice)}
            </div>
          ` : ''}

          ${!st.updateReadyReload && st.hasUpdate ? `
            <div class="ws-tip" style="margin-top:10px;">
              ✨ 检测到新版本 <b>v${escHtml(st.latestVersion)}</b>：${escHtml(st.latestSummary || '点击下方即可直接拉取最新更新')}
            </div>
          ` : ''}

          ${st.lastError ? `
            <div style="margin-top:9px;padding:8px 10px;border-radius:10px;background:rgba(244,63,94,0.12);border:1px solid rgba(248,113,113,0.3);font-size:12px;color:#fecaca;line-height:1.55;">
              ⚠ ${escHtml(st.lastError)}
            </div>
          ` : ''}

          <div class="ws-row-gap" style="margin-top:11px;">
            <button type="button" class="ws-btn" id="upd-check-btn" style="flex:1;" ${st.checking || st.updating ? 'disabled' : ''}>
              ${st.checking ? '检查中…' : '🔍 检查更新'}
            </button>
            ${st.updateReadyReload
              ? '<button type="button" class="ws-btn primary" id="upd-reload-btn" style="flex:1;">🔄 立即刷新页面生效</button>'
              : `<button type="button" class="ws-btn primary" id="upd-apply-btn" style="flex:1;" ${st.updating ? 'disabled' : ''}>${st.updating ? '正在拉取更新…' : '⚡ 一键更新'}</button>`}
          </div>
        </div>

        <div class="ws-sec-head"><span>更新提醒设置</span></div>
        <div class="ws-card-list">
          <div class="ws-list-row">
            <div class="ws-row-main">
              <div class="ws-row-title">打开酒馆时自动静默检查更新</div>
              <div class="ws-row-desc">每 6 小时自动检测一次，不弹窗不卡顿</div>
            </div>
            <button type="button" class="ws-switch ${st.autoCheck ? 'on' : ''}" id="upd-sw-auto"></button>
          </div>
          <div class="ws-list-row">
            <div class="ws-row-main">
              <div class="ws-row-title">首页显示更新提示横幅与红点</div>
              <div class="ws-row-desc">有新版本时在首页顶部展示，可直接点一键更新</div>
            </div>
            <button type="button" class="ws-switch ${st.showHomeBanner ? 'on' : ''}" id="upd-sw-banner"></button>
          </div>
        </div>

        <div class="ws-sec-head"><span>更新日志 (Changelog)</span></div>
        <div class="ws-stack">
          ${CHANGELOG.map((log) => `
            <div class="ws-card">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
                <div style="font-weight:700;color:var(--acc-hi);">v${escHtml(log.version)} · ${escHtml(log.title)}</div>
                <span class="ws-sub">${escHtml(log.date)}</span>
              </div>
              <div style="font-size:12px;color:var(--muted);line-height:1.65;">
                ${log.items.map((it) => `<div>• ${escHtml(it)}</div>`).join('')}
              </div>
            </div>
          `).join('')}
        </div>
      `;

      const chkBtn = container.querySelector('#upd-check-btn');
      if (chkBtn) chkBtn.addEventListener('click', () => checkForUpdates(true));
      const appBtn = container.querySelector('#upd-apply-btn');
      if (appBtn) appBtn.addEventListener('click', () => triggerOneClickUpdate());
      const relBtn = container.querySelector('#upd-reload-btn');
      if (relBtn) relBtn.addEventListener('click', reloadNow);

      container.querySelector('#upd-sw-auto').addEventListener('click', () => {
        prefs.autoCheck = !prefs.autoCheck;
        savePrefs();
        paint();
      });
      container.querySelector('#upd-sw-banner').addEventListener('click', () => {
        prefs.showHomeBanner = !prefs.showHomeBanner;
        savePrefs();
        syncHomeBanner();
        paint();
      });
    };

    const onState = () => { if (container.isConnected) paint(); };
    listeners.add(onState);
    paint();
  }

  P.setTimeout(async () => {
    syncHomeBanner();
    if (prefs.autoCheck && Date.now() - (prefs.lastCheckedAt || 0) > CHECK_COOLDOWN_MS) {
      checkForUpdates(false);
    }
  }, 3500);

  P.setInterval(syncHomeBanner, 2500);

  return {
    checkForUpdates,
    triggerOneClickUpdate,
    reloadNow,
    renderPanel,
    getState,
    syncHomeBanner,
    shouldShowBadge,
  };
}
