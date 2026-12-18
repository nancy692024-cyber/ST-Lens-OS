/* Lens OS Module: 07 版本更新检测、更新推送横幅与更新日志中心 */
import {
  getHostWindow,
  getRequestHeaders,
  escHtml,
  notify,
} from './shared.js';

export const CURRENT_VERSION = '2.5.0';

const STORAGE_KEY = 'lens_os_update_prefs_v1';
const CHECK_COOLDOWN_MS = 6 * 60 * 60 * 1000; // 6 小时冷却

export const CHANGELOG = [
  {
    version: '2.5.0',
    date: '2026-12-18',
    title: '紧凑双菜单 · 内置某猫/喵-v10 预设 · 教程全面重写与报错/Termux 指南',
    items: [
      '左下角 ≡ 对话选项与 🪄 扩展魔棒弹出菜单全面紧凑化，单屏容纳更多常用项。',
      '内置「某猫预设（原味直导版）」与「喵-v10（自改进阶版）」两套可选预设，在「03 · 智能导入 & 预设」或指南中可一键自选安装并应用。',
      '全面重写「01 · 新手 & 平台迁移指南」：去特定平台直白命名，补充 $指令/元指令用法、API 接入、三层结构写卡/搬卡教程、世界书蓝绿灯详解、人设面具与完整对应名词表。',
      '新增「🩺 报错后台」专页：涵盖 9 大高频报错速查，以及手机端 Termux 后台日志查看、重启与防杀后台实操教程。',
    ],
  },
  {
    version: '2.4.1',
    date: '2026-12-18',
    title: '纯净首页 · 角色卡自由行列布局 · 平台迁移速通 · 更新推送',
    items: [
      '首页彻底隐藏底部输入框与欢迎助手提示文字/附挂插件栏，主界面干干净净。',
      '首页「角色卡」页新增「⊞ 布局」面板：支持自定义每行列数（自动 / 1~5 列）、每页行数分页（不限 / 2~8 行）、卡片比例、间距以及 @作者 / 简介精简开关。',
      '修复「✦ 透镜工坊」全部功能标号，统一按 01 ~ 07 严格顺序排列。',
      '新手指南新增「🔄 平台迁移速通」专属标签页，提供网页端平台 → 酒馆 1 对 1 功能对照表与避坑指南。',
      '新增「07 · 版本更新与推送中心」，支持绑定 GitHub 仓库自动检测新版本、首页更新横幅与红点推送及酒馆一键更新。',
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

function parseGithubRepo(raw) {
  const s = String(raw || '').trim();
  if (!s) return null;
  if (/your-username/i.test(s)) return null;
  const urlMatch = s.match(/github\.com\/([^/\s]+)\/([^/\s#?]+)/i);
  if (urlMatch) {
    return { owner: urlMatch[1], repo: urlMatch[2].replace(/\.git$/i, '') };
  }
  const shortMatch = s.match(/^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/);
  if (shortMatch) {
    return { owner: shortMatch[1], repo: shortMatch[2].replace(/\.git$/i, '') };
  }
  return null;
}

export function initUpdateChecker() {
  const P = getHostWindow();
  const D = P.document;

  const DEFAULT_PREFS = {
    repoUrl: '',
    autoCheck: true,
    showHomeBanner: true,
    dismissedVersion: '',
    lastSeenVersion: '',
    lastCheckedAt: 0,
    latestVersion: '',
    latestSummary: '',
    latestUrl: '',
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

  async function hydrateRepoFromManifest() {
    if (prefs.repoUrl) return;
    try {
      const url = new URL('../manifest.json', import.meta.url);
      const resp = await P.fetch(url.href);
      if (resp.ok) {
        const mf = await resp.json();
        if (mf && mf.homePage && parseGithubRepo(mf.homePage)) {
          prefs.repoUrl = mf.homePage;
          savePrefs();
        }
      }
    } catch (_) {}
  }

  function hasNewVersion() {
    return Boolean(prefs.latestVersion && compareSemver(prefs.latestVersion, CURRENT_VERSION) > 0);
  }

  function shouldShowBadge() {
    return hasNewVersion() && prefs.dismissedVersion !== prefs.latestVersion;
  }

  function getState() {
    return {
      currentVersion: CURRENT_VERSION,
      latestVersion: prefs.latestVersion,
      latestSummary: prefs.latestSummary,
      latestUrl: prefs.latestUrl,
      repoUrl: prefs.repoUrl,
      autoCheck: prefs.autoCheck,
      showHomeBanner: prefs.showHomeBanner,
      lastCheckedAt: prefs.lastCheckedAt,
      hasUpdate: hasNewVersion(),
      showBadge: shouldShowBadge(),
      justUpgraded,
      checking,
      lastError,
    };
  }

  async function checkForUpdates(manual = false) {
    if (checking) return getState();
    await hydrateRepoFromManifest();
    const parsed = parseGithubRepo(prefs.repoUrl);
    if (!parsed) {
      lastError = '尚未填写有效的 GitHub 仓库地址（例如 https://github.com/你的用户名/lens-os）';
      if (manual) notify(lastError, 'warning', '透镜更新检测');
      emitChange();
      return getState();
    }

    checking = true;
    lastError = '';
    emitChange();

    const { owner, repo } = parsed;
    let foundManifest = null;
    let usedBranch = 'main';

    try {
      for (const branch of ['main', 'master']) {
        const rawUrl = `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/manifest.json?t=${Date.now()}`;
        const resp = await P.fetch(rawUrl, { cache: 'no-store' });
        if (resp.ok) {
          foundManifest = await resp.json();
          usedBranch = branch;
          break;
        }
      }

      if (!foundManifest) {
        const apiResp = await P.fetch(`https://api.github.com/repos/${owner}/${repo}/releases/latest`);
        if (apiResp.ok) {
          const rel = await apiResp.json();
          foundManifest = {
            version: String(rel.tag_name || '').replace(/^v/i, ''),
            releaseNotes: rel.body || rel.name || '',
            htmlUrl: rel.html_url || `https://github.com/${owner}/${repo}`,
          };
        }
      }

      if (!foundManifest || !foundManifest.version) {
        throw new Error('未在仓库根目录找到 manifest.json（请确认仓库为公开且根目录包含 manifest.json）');
      }

      prefs.latestVersion = String(foundManifest.version).trim();
      prefs.latestSummary = foundManifest.releaseNotes || `远端 ${usedBranch} 分支已发布 v${prefs.latestVersion}`;
      prefs.latestUrl = foundManifest.htmlUrl || `https://github.com/${owner}/${repo}`;
      prefs.lastCheckedAt = Date.now();
      savePrefs();

      if (hasNewVersion()) {
        if (manual || prefs.dismissedVersion !== prefs.latestVersion) {
          notify(`发现透镜新版本 v${prefs.latestVersion}！点击「✦ 工坊 → 07 版本更新」查看并升级`, 'success', '透镜更新推送');
        }
      } else if (manual) {
        notify(`当前已是最新版本 v${CURRENT_VERSION}`, 'info', '透镜更新检测');
      }
    } catch (err) {
      lastError = err && err.message ? err.message : String(err);
      if (manual) notify('检查更新失败：' + lastError, 'error', '透镜更新检测');
    } finally {
      checking = false;
      emitChange();
    }

    return getState();
  }

  async function triggerNativeSTUpdate() {
    try {
      const headers = getRequestHeaders();
      const resp = await P.fetch('/api/extensions/update', {
        method: 'POST',
        headers,
        body: JSON.stringify({ extensionName: 'third-party/lens-os', global: false }),
      });
      if (resp.ok) {
        const data = await resp.json().catch(() => ({}));
        if (data && data.isUpToDate) {
          notify('酒馆提示本地仓库已是最新，刷新页面即可生效', 'info', '透镜更新');
        } else {
          notify('更新拉取成功！请刷新酒馆页面加载新版本', 'success', '透镜更新');
        }
        return true;
      }
    } catch (_) {}

    if (P.__lensOS && P.__lensOS.closeWorkshop) P.__lensOS.closeWorkshop();
    const extIcon = D.querySelector('#extensions-settings-button .drawer-icon');
    if (extIcon) extIcon.click();
    notify('已为你打开「扩展插件」面板，请点「管理扩展」更新透镜插件', 'info', '透镜更新');
    return false;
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
    const showNew = prefs.showHomeBanner && shouldShowBadge();
    const showUpgraded = prefs.showHomeBanner && justUpgraded;

    if (!showNew && !showUpgraded) {
      if (banner) banner.hidden = true;
      return;
    }

    if (!banner) {
      banner = D.createElement('div');
      banner.id = 'lens-update-banner';
      head.insertAdjacentElement('afterend', banner);
    }
    banner.hidden = false;
    banner.innerHTML = `
      <div class="lens-upd-main" id="lens-upd-open">
        ${showNew
          ? `✨ 发现透镜新版本 <b>v${escHtml(prefs.latestVersion)}</b>（当前 v${CURRENT_VERSION}）· 点击查看并更新 ›`
          : `🎉 已升级至 <b>Lens OS v${CURRENT_VERSION}</b> · 点击查看本次更新亮点 ›`}
      </div>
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
    banner.querySelector('#lens-upd-dismiss').addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      dismissCurrentBanner();
    });
  }

  function renderPanel(container) {
    const paint = () => {
      const st = getState();
      const timeText = st.lastCheckedAt ? new Date(st.lastCheckedAt).toLocaleString() : '尚未检查';
      container.innerHTML = `
        <div class="ws-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <div>
              <div style="font-size:15px;font-weight:700;color:#fff;">Lens OS v${escHtml(st.currentVersion)}</div>
              <div class="ws-sub" style="margin-top:3px;">上次检查：${escHtml(timeText)}</div>
            </div>
            <span class="ws-badge" style="${st.hasUpdate
              ? 'color:#fecdd3;border-color:rgba(244,63,94,0.5);background:rgba(244,63,94,0.2);'
              : 'color:#86efac;border-color:rgba(134,239,172,0.4);background:rgba(34,197,94,0.14);'}">
              ${st.hasUpdate ? `有新版本 v${escHtml(st.latestVersion)}` : '当前版本正常'}
            </span>
          </div>
          ${st.hasUpdate ? `
            <div class="ws-tip" style="margin-top:10px;">
              ✨ 检测到远端新版本 <b>v${escHtml(st.latestVersion)}</b>：${escHtml(st.latestSummary || '可点击下方一键拉取更新')}
            </div>
          ` : ''}
          ${st.lastError ? `<div style="margin-top:8px;font-size:12px;color:#fca5a5;">⚠ ${escHtml(st.lastError)}</div>` : ''}
          <div class="ws-row-gap" style="margin-top:11px;">
            <button type="button" class="ws-btn primary" id="upd-check-btn" style="flex:1;">${st.checking ? '检查中…' : '🔍 立即检查更新'}</button>
            <button type="button" class="ws-btn" id="upd-apply-btn" style="flex:1;">⚡ 酒馆一键更新</button>
          </div>
        </div>

        <div class="ws-sec-head"><span>更新推送源（GitHub 仓库地址）</span></div>
        <div class="ws-card">
          <div class="ws-row-gap">
            <input class="ws-inp" id="upd-repo-inp" type="text" placeholder="如：https://github.com/你的用户名/ST-Lens-OS" value="${escHtml(st.repoUrl)}">
            <button type="button" class="ws-btn primary" id="upd-save-repo">保存</button>
          </div>
          <div class="ws-sub" style="margin-top:7px;line-height:1.55;">
            填好公开 GitHub 仓库地址（或直接改 <code>manifest.json</code> 里的 <code>homePage</code>）后，只要仓库更新了更高版本号，所有用户打开酒馆都会自动收到首页横幅与红点更新推送！
          </div>
        </div>

        <div class="ws-sec-head"><span>推送提醒偏好</span></div>
        <div class="ws-card-list">
          <div class="ws-list-row">
            <div class="ws-row-main">
              <div class="ws-row-title">启动酒馆时自动静默检查更新</div>
              <div class="ws-row-desc">每 6 小时自动检测一次，不卡顿不弹窗打扰</div>
            </div>
            <button type="button" class="ws-switch ${st.autoCheck ? 'on' : ''}" id="upd-sw-auto"></button>
          </div>
          <div class="ws-list-row">
            <div class="ws-row-main">
              <div class="ws-row-title">首页显示更新推送横幅与红点</div>
              <div class="ws-row-desc">有新版本或刚升级完成时在首页顶部显示提示条</div>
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

      container.querySelector('#upd-check-btn').addEventListener('click', () => checkForUpdates(true));
      container.querySelector('#upd-apply-btn').addEventListener('click', triggerNativeSTUpdate);
      container.querySelector('#upd-save-repo').addEventListener('click', () => {
        prefs.repoUrl = container.querySelector('#upd-repo-inp').value.trim();
        prefs.dismissedVersion = '';
        savePrefs();
        notify('已保存更新仓库地址', 'success', '透镜更新');
        checkForUpdates(true);
      });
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
    await hydrateRepoFromManifest();
    syncHomeBanner();
    if (prefs.autoCheck && Date.now() - (prefs.lastCheckedAt || 0) > CHECK_COOLDOWN_MS) {
      checkForUpdates(false);
    }
  }, 3500);

  P.setInterval(syncHomeBanner, 2500);

  return { checkForUpdates, renderPanel, getState, syncHomeBanner, shouldShowBadge };
}
