/* Lens OS Module: 07 版本与文件级更新检测、首页实时推送横幅与一键更新中心 */
import {
  getHostWindow,
  getRequestHeaders,
  escHtml,
  notify,
} from './shared.js';

export const CURRENT_VERSION = '2.5.6';
export const OFFICIAL_REPO_OWNER = 'nancy692024-cyber';
export const OFFICIAL_REPO_NAME = 'ST-Lens-OS';
export const OFFICIAL_REPO_URL = 'https://github.com/nancy692024-cyber/ST-Lens-OS';

const STORAGE_KEY = 'lens_os_update_prefs_v3';
const CHECK_COOLDOWN_MS = 3 * 60 * 1000; // 3 分钟静默冷却，仓库有任意文件提交都能快速提示

export const CHANGELOG = [
  {
    version: '2.5.6',
    date: '2026-12-18',
    title: '彻底修复人设面具切换与指令分区 · 新增预设侧边栏 & 修复原生侧栏层级',
    items: [
      '彻底修复人设面具识别与切换不刷新问题：改为读取酒馆实时生效人设名与描述精准匹配，点击卡片瞬间点亮紫色选中圆点且不乱跳位置。',
      '面具卡片排版调整：主标题直接显示角色名字，备注以小字胶囊显示在名字旁边。',
      '新建/编辑面具新增独立「指令区」：界面分区编写更清爽，保存时自动以 [人设指令] 合并写入人设描述并随人设一同注入，卡片中也独立展示指令预览。',
      '修复酒馆原生/第三方预设侧边栏（如柏宝箱）被抽屉 z-index 遮挡的问题；同时将中控台「对话预设」升级为右侧滑出侧边栏，支持一键切换预设与按分组折叠开关条目。',
    ],
  },
  {
    version: '2.5.5',
    date: '2026-12-18',
    title: '历史对话重构为侧边栏/悬浮窗双模式 · 修复首页传图重复卡 Bug',
    items: [
      '重写聊天页右上角 💬 历史对话：默认改为纯黑毛玻璃「右侧滑出侧边栏」，顶部一键可切换为「可拖动精致悬浮窗」（自动记忆偏好）。',
      '紧凑单行时间线列表一屏可见 5~6 条历史记录，顶部集成「+ 新对话 / 原地存并新开 / 导入 / 原生」，每条支持 ⋮ 重命名、一键收藏到首页、导出与删除。',
      '修复首页角色卡在上传图片后同时出现「有图 + 无图问号」两张重复卡的 Bug：新增头像防缓存刷新、同内容重复卡自动合并（优先显示带图立绘）、并在详情弹窗提供一键清理残留无图副本按钮。',
    ],
  },
  {
    version: '2.5.4',
    date: '2026-12-18',
    title: '重构顶部历史对话按钮 · 3 项快捷菜单 & 卡片式历史存档页',
    items: [
      '点击聊天页右上角 💬 按钮，由原来的原生弹窗升级为精致 3 项暗幕下拉菜单：「保存并开启新对话」、「开启新对话」、「历史保存对话」。',
      '「保存并开启新对话」支持自定义存档命名与一键收藏到首页后自动开启新对话。',
      '全新卡片式「历史保存对话」视图：头像 + 标题 + 智能去标签正文预览块 + 消息数与时间，支持搜索、一键切换、⋮ 重命名/导出/删除，并保留「导入」与「原生」入口。',
    ],
  },
  {
    version: '2.5.3',
    date: '2026-12-18',
    title: '修复角色详情关闭按钮 · 全文件级实时更新检测提醒',
    items: [
      '修复角色卡详情弹窗右上角「×」关闭按钮被封面渐变遮罩挡住导致点击无反应的问题。',
      '升级更新检测引擎为「文件级实时追踪」：除了对比版本号，还同时比对本地 Git Commit 与 GitHub 仓库最新提交，只要仓库有任意文件更新（即使未改版本号）也会立即弹出首页横幅、红点与提示通知。',
      '自动检测冷却由 6 小时缩短为 3 分钟，并支持切回页面时静默检查，点击一键更新即可原地拉取最新文件。',
    ],
  },
  {
    version: '2.5.2',
    date: '2026-12-18',
    title: '自绘暗幕排序菜单 · 收窄首页边距 · 消除后台无效重绘',
    items: [
      '将首页角色卡「最新添加」排序下拉框重构为自绘暗幕毛玻璃菜单，彻底解决手机端点击闪退问题。',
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
      '彻底重构扩展设置抽屉中的 Lens OS 快捷面板，改为精致 2 列暗幕网格卡片。',
    ],
  },
  {
    version: '2.5.0',
    date: '2026-12-18',
    title: '紧凑双菜单 · 内置某猫/喵-v10 预设 · 教程全面重写与报错/Termux 指南',
    items: [
      '左下角 ≡ 对话选项与 🪄 扩展魔棒弹出菜单全面紧凑化，单屏容纳更多常用项。',
      '内置「某猫预设（原味直导版）」与「喵-v10（自改进阶版）」两套可选预设，支持一键自选安装并应用。',
      '全面重写「01 · 新手 & 平台迁移指南」，新增「🩺 报错后台」专页（9 大报错速查 + Termux 后台日志与防杀后台实操）。',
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

function sameSha(a, b) {
  const sa = String(a || '').trim().toLowerCase();
  const sb = String(b || '').trim().toLowerCase();
  if (!sa || !sb) return false;
  return sa.startsWith(sb) || sb.startsWith(sa);
}

function shortSha(sha) {
  return String(sha || '').trim().slice(0, 7);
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
    dismissedUpdateKey: '',
    notifiedUpdateKey: '',
    lastSeenVersion: '',
    lastCheckedAt: 0,
    latestVersion: '',
    latestSummary: '',
    latestUrl: OFFICIAL_REPO_URL,
    localCommitSha: '',
    baselineCommitSha: '',
    remoteCommitSha: '',
    remoteCommitMsg: '',
    remoteCommitDate: '',
    remoteCommitUrl: OFFICIAL_REPO_URL,
    stGitBehind: false,
    isGitInstall: false,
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
    syncExtDrawerBadge();
  }

  if (prefs.lastSeenVersion && compareSemver(CURRENT_VERSION, prefs.lastSeenVersion) > 0) {
    justUpgraded = true;
    prefs.lastSeenVersion = CURRENT_VERSION;
    savePrefs();
  } else if (!prefs.lastSeenVersion) {
    prefs.lastSeenVersion = CURRENT_VERSION;
    savePrefs();
  }

  function hasVersionUpdate() {
    return Boolean(prefs.latestVersion && compareSemver(prefs.latestVersion, CURRENT_VERSION) > 0);
  }

  function hasFileUpdate() {
    if (prefs.stGitBehind) return true;
    if (prefs.remoteCommitSha) {
      if (prefs.localCommitSha) {
        return !sameSha(prefs.localCommitSha, prefs.remoteCommitSha);
      }
      if (prefs.baselineCommitSha) {
        return !sameSha(prefs.baselineCommitSha, prefs.remoteCommitSha);
      }
    }
    return false;
  }

  function hasAnyUpdate() {
    return hasVersionUpdate() || hasFileUpdate();
  }

  function getUpdateKey() {
    const ver = prefs.latestVersion || CURRENT_VERSION;
    const sha = shortSha(prefs.remoteCommitSha) || (prefs.stGitBehind ? 'git-behind' : 'none');
    return `${ver}@${sha}`;
  }

  function shouldShowBadge() {
    if (updateReadyReload) return false;
    return hasAnyUpdate() && prefs.dismissedUpdateKey !== getUpdateKey();
  }

  function getState() {
    const verUpd = hasVersionUpdate();
    const fileUpd = hasFileUpdate();
    return {
      currentVersion: CURRENT_VERSION,
      latestVersion: prefs.latestVersion,
      latestSummary: prefs.latestSummary,
      latestUrl: prefs.latestUrl || OFFICIAL_REPO_URL,
      repoUrl: OFFICIAL_REPO_URL,
      localCommitSha: prefs.localCommitSha,
      remoteCommitSha: prefs.remoteCommitSha,
      remoteCommitShort: shortSha(prefs.remoteCommitSha),
      remoteCommitMsg: prefs.remoteCommitMsg,
      remoteCommitDate: prefs.remoteCommitDate,
      remoteCommitUrl: prefs.remoteCommitUrl || OFFICIAL_REPO_URL,
      isGitInstall: prefs.isGitInstall,
      autoCheck: prefs.autoCheck,
      showHomeBanner: prefs.showHomeBanner,
      lastCheckedAt: prefs.lastCheckedAt,
      hasVersionUpdate: verUpd,
      hasFileUpdate: fileUpd,
      hasUpdate: verUpd || fileUpd,
      updateKey: getUpdateKey(),
      showBadge: shouldShowBadge(),
      justUpgraded,
      checking,
      updating,
      updateReadyReload,
      updateNotice,
      lastError,
    };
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

  async function fetchLocalGitStatus(candidates) {
    const headers = getRequestHeaders();
    for (const payload of candidates) {
      try {
        const resp = await P.fetch('/api/extensions/version', {
          method: 'POST',
          headers,
          body: JSON.stringify(payload),
        });
        if (resp.ok) {
          const data = await resp.json().catch(() => null);
          if (data && (data.currentCommitHash || typeof data.isUpToDate === 'boolean')) {
            return {
              ok: true,
              commitHash: String(data.currentCommitHash || '').trim(),
              isUpToDate: typeof data.isUpToDate === 'boolean' ? data.isUpToDate : null,
              branch: String(data.currentBranchName || '').trim(),
            };
          }
        }
      } catch (_) {}
    }
    return { ok: false, commitHash: '', isUpToDate: null, branch: '' };
  }

  async function checkForUpdates(manual = false) {
    if (checking) return getState();
    checking = true;
    lastError = '';
    emitChange();

    try {
      const candidates = await resolveExtensionTargets();
      const [localGit, remoteRes] = await Promise.all([
        fetchLocalGitStatus(candidates),
        (async () => {
          let manifestData = null;
          let usedBranch = 'main';
          let commitData = null;

          // 1. 拉取远端最新 commit（只要仓库有任何文件提交，SHA 立刻变化）
          try {
            const cResp = await P.fetch(
              `https://api.github.com/repos/${OFFICIAL_REPO_OWNER}/${OFFICIAL_REPO_NAME}/commits?per_page=1&_t=${Date.now()}`,
              { cache: 'no-store' }
            );
            if (cResp.ok) {
              const arr = await cResp.json();
              if (Array.isArray(arr) && arr[0] && arr[0].sha) {
                commitData = arr[0];
              }
            }
          } catch (_) {}

          // 2. 拉取远端 manifest.json（检测版本号变化）
          for (const branch of ['main', 'master']) {
            try {
              const rawUrl = `https://raw.githubusercontent.com/${OFFICIAL_REPO_OWNER}/${OFFICIAL_REPO_NAME}/${branch}/manifest.json?t=${Date.now()}`;
              const resp = await P.fetch(rawUrl, { cache: 'no-store' });
              if (resp.ok) {
                manifestData = await resp.json();
                usedBranch = branch;
                break;
              }
            } catch (_) {}
          }

          return { manifestData, usedBranch, commitData };
        })(),
      ]);

      const { manifestData, usedBranch, commitData } = remoteRes;

      if (!localGit.ok && !manifestData && !commitData) {
        throw new Error('暂时无法连接 GitHub 读取更新状态，请检查网络或代理后重试');
      }

      if (localGit.ok) {
        prefs.isGitInstall = true;
        if (localGit.commitHash) prefs.localCommitSha = localGit.commitHash;
        prefs.stGitBehind = localGit.isUpToDate === false;
      } else {
        prefs.stGitBehind = false;
      }

      if (manifestData && manifestData.version) {
        prefs.latestVersion = String(manifestData.version).trim();
        prefs.latestSummary = manifestData.releaseNotes || `远端 ${usedBranch} 分支版本 v${prefs.latestVersion}`;
      }

      if (commitData && commitData.sha) {
        prefs.remoteCommitSha = String(commitData.sha).trim();
        const rawMsg = (commitData.commit && commitData.commit.message) ? String(commitData.commit.message) : '';
        prefs.remoteCommitMsg = rawMsg.split('\n')[0].trim().slice(0, 60) || '仓库文件已更新';
        prefs.remoteCommitDate = (commitData.commit && ((commitData.commit.committer && commitData.commit.committer.date) || (commitData.commit.author && commitData.commit.author.date))) || '';
        prefs.remoteCommitUrl = commitData.html_url || OFFICIAL_REPO_URL;

        // 非 Git 手动解压安装：首次记录基线 Commit，之后只要有新文件提交就会触发提示
        if (!prefs.localCommitSha && !prefs.baselineCommitSha) {
          prefs.baselineCommitSha = prefs.remoteCommitSha;
        }
      }

      prefs.lastCheckedAt = Date.now();
      savePrefs();

      const updKey = getUpdateKey();
      if (hasAnyUpdate()) {
        if (manual || prefs.notifiedUpdateKey !== updKey) {
          prefs.notifiedUpdateKey = updKey;
          savePrefs();
          const msg = hasVersionUpdate()
            ? `发现透镜新版本 v${prefs.latestVersion}！点击首页横幅或工坊 07 一键更新`
            : `检测到透镜仓库有文件更新（${shortSha(prefs.remoteCommitSha) || '新提交'}${prefs.remoteCommitMsg ? ' · ' + prefs.remoteCommitMsg : ''}），可一键更新`;
          notify(msg, 'success', '透镜更新提醒');
        }
      } else if (manual) {
        const hashTip = prefs.localCommitSha ? ` (${shortSha(prefs.localCommitSha)})` : '';
        notify(`当前已是最新文件 v${CURRENT_VERSION}${hashTip}`, 'info', '透镜更新');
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
            const pulledHash = (data && data.shortCommitHash) ? String(data.shortCommitHash).trim() : '';
            const shortHashTip = pulledHash ? ` (${pulledHash})` : '';

            if (pulledHash) {
              prefs.localCommitSha = pulledHash;
              prefs.baselineCommitSha = pulledHash;
            } else if (prefs.remoteCommitSha) {
              prefs.localCommitSha = prefs.remoteCommitSha;
              prefs.baselineCommitSha = prefs.remoteCommitSha;
            }
            prefs.stGitBehind = false;
            savePrefs();

            if (data && data.isUpToDate) {
              updateReadyReload = true;
              updateNotice = `本地插件已是最新代码${shortHashTip}，如刚拉取完点击下方刷新即可生效。`;
              notify('本地插件已是最新文件' + shortHashTip, 'info', '透镜更新');
            } else {
              updateReadyReload = true;
              updateNotice = `最新文件已拉取完成${shortHashTip}！点击下方「立即刷新页面」即可启用。`;
              notify('更新拉取成功' + shortHashTip + '！点击刷新即可生效', 'success', '透镜更新');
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
    if (hasAnyUpdate()) prefs.dismissedUpdateKey = getUpdateKey();
    if (justUpgraded) {
      justUpgraded = false;
      prefs.lastSeenVersion = CURRENT_VERSION;
    }
    savePrefs();
    emitChange();
  }

  function syncExtDrawerBadge() {
    const updBtn = D.getElementById('lens-ext-update-now');
    if (!updBtn || updBtn.disabled || updBtn.dataset.readyReload === '1') return;
    if (hasAnyUpdate()) {
      updBtn.textContent = hasVersionUpdate()
        ? `⚡ 更新至 v${prefs.latestVersion}`
        : `⚡ 有文件更新 · 升级`;
    } else {
      updBtn.textContent = '⚡ 一键更新插件';
    }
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
      if (banner) {
        banner.hidden = true;
        banner.dataset.lensSig = '';
      }
      return;
    }

    const verUpd = hasVersionUpdate();
    const commitTag = shortSha(prefs.remoteCommitSha);
    const bannerSig = `${showNew ? 'N' : 'U'}|${verUpd ? 'V' : 'F'}|${updateReadyReload ? 'R' : '0'}|${updating ? 'B' : '0'}|${prefs.latestVersion}|${commitTag}|${CURRENT_VERSION}`;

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

    let mainText = '';
    if (updateReadyReload) {
      mainText = '✅ <b>Lens OS</b> 最新文件已拉取完毕，刷新页面即可生效';
    } else if (showNew) {
      if (verUpd) {
        mainText = `✨ 发现透镜新版本 <b>v${escHtml(prefs.latestVersion)}</b>${commitTag ? ` (#${escHtml(commitTag)})` : ''}（当前 v${CURRENT_VERSION}）`;
      } else {
        const note = prefs.remoteCommitMsg ? ` · ${escHtml(prefs.remoteCommitMsg)}` : '';
        mainText = `✨ 检测到透镜文件有更新${commitTag ? ` <b>#${escHtml(commitTag)}</b>` : ''}${note}`;
      }
    } else {
      mainText = `🎉 已升级至 <b>Lens OS v${CURRENT_VERSION}</b> · 点此查看更新内容 ›`;
    }

    banner.innerHTML = `
      <div class="lens-upd-main" id="lens-upd-open">${mainText}</div>
      ${actionHtml}
      <button type="button" class="lens-upd-close" id="lens-upd-dismiss" title="忽略本次提醒" aria-label="关闭">×</button>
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
      const commitDateText = st.remoteCommitDate ? new Date(st.remoteCommitDate).toLocaleString() : '';
      const badgeStyle = st.updateReadyReload
        ? 'color:#86efac;border-color:rgba(134,239,172,0.5);background:rgba(34,197,94,0.2);'
        : (st.hasUpdate
          ? 'color:#fecdd3;border-color:rgba(244,63,94,0.5);background:rgba(244,63,94,0.2);'
          : 'color:#86efac;border-color:rgba(134,239,172,0.4);background:rgba(34,197,94,0.14);');
      const badgeText = st.updateReadyReload
        ? '待刷新生效'
        : (st.hasVersionUpdate
          ? `有新版 v${st.latestVersion}`
          : (st.hasFileUpdate ? '有文件更新' : '当前最新'));

      container.innerHTML = `
        <div class="ws-card">
          <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;">
            <div style="min-width:0;">
              <div style="font-size:15px;font-weight:700;color:#fff;">
                Lens OS v${escHtml(st.currentVersion)}
                ${st.localCommitSha ? `<span class="ws-sub" style="font-weight:500;margin-left:4px;">#${escHtml(shortSha(st.localCommitSha))}</span>` : ''}
              </div>
              <div class="ws-sub" style="margin-top:3px;">上次检查：${escHtml(timeText)}</div>
              <a href="${escHtml(OFFICIAL_REPO_URL)}" target="_blank" rel="noopener noreferrer" style="display:inline-block;margin-top:4px;font-size:11.5px;color:var(--lens-accent-hi);text-decoration:none;">
                GitHub · ${escHtml(OFFICIAL_REPO_OWNER)}/${escHtml(OFFICIAL_REPO_NAME)} ↗
              </a>
            </div>
            <span class="ws-badge" style="flex-shrink:0;${badgeStyle}">${escHtml(badgeText)}</span>
          </div>

          ${st.remoteCommitShort ? `
            <div style="margin-top:9px;padding:7px 10px;border-radius:10px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.07);font-size:11.5px;color:var(--lens-muted);line-height:1.55;">
              <div>远端最新提交：<b style="color:#fff;">#${escHtml(st.remoteCommitShort)}</b>${commitDateText ? ` · ${escHtml(commitDateText)}` : ''}</div>
              ${st.remoteCommitMsg ? `<div style="margin-top:2px;color:rgba(220,222,238,0.86);">提交说明：${escHtml(st.remoteCommitMsg)}</div>` : ''}
            </div>
          ` : ''}

          ${st.updateNotice ? `
            <div class="ws-tip" style="margin-top:10px;border-color:rgba(134,239,172,0.4);background:rgba(34,197,94,0.12);color:#dcfce7;">
              ✅ ${escHtml(st.updateNotice)}
            </div>
          ` : ''}

          ${!st.updateReadyReload && st.hasUpdate ? `
            <div class="ws-tip" style="margin-top:10px;">
              ✨ ${st.hasVersionUpdate
                ? `检测到新版本 <b>v${escHtml(st.latestVersion)}</b>，点击下方即可原地拉取升级。`
                : `检测到仓库有新的文件更新（即使版本号未变也可直接拉取），点击下方一键同步。`}
            </div>
          ` : ''}

          ${st.lastError ? `
            <div style="margin-top:9px;padding:8px 10px;border-radius:10px;background:rgba(244,63,94,0.12);border:1px solid rgba(248,113,113,0.3);font-size:12px;color:#fecaca;line-height:1.55;">
              ⚠ ${escHtml(st.lastError)}
            </div>
          ` : ''}

          <div class="ws-row-gap" style="margin-top:11px;">
            <button type="button" class="ws-btn" id="upd-check-btn" style="flex:1;" ${st.checking || st.updating ? 'disabled' : ''}>
              ${st.checking ? '检查中…' : '🔍 立即检查更新'}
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
              <div class="ws-row-title">自动追踪仓库文件更新</div>
              <div class="ws-row-desc">打开或切回酒馆时静默检查（3 分钟冷却），只要有文件提交就提醒</div>
            </div>
            <button type="button" class="ws-switch ${st.autoCheck ? 'on' : ''}" id="upd-sw-auto"></button>
          </div>
          <div class="ws-list-row">
            <div class="ws-row-main">
              <div class="ws-row-title">首页显示更新提示横幅与红点</div>
              <div class="ws-row-desc">检测到新版本或新文件提交时在首页顶部展示，可直接点一键更新</div>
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

  // 启动后自动检查（3 分钟冷却）
  P.setTimeout(() => {
    syncHomeBanner();
    syncExtDrawerBadge();
    if (prefs.autoCheck && Date.now() - (prefs.lastCheckedAt || 0) > CHECK_COOLDOWN_MS) {
      checkForUpdates(false);
    }
  }, 2500);

  // 切回酒馆页面时若超过冷却时间，静默检测是否有新文件提交
  D.addEventListener('visibilitychange', () => {
    if (!D.hidden && prefs.autoCheck && Date.now() - (prefs.lastCheckedAt || 0) > CHECK_COOLDOWN_MS) {
      checkForUpdates(false);
    }
  });

  P.setInterval(() => {
    syncHomeBanner();
    syncExtDrawerBadge();
  }, 2500);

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
