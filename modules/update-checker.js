/* Lens OS Module: 07 版本与文件级更新检测、首页实时推送横幅与一键更新中心 */
import {
  getHostWindow,
  getRequestHeaders,
  escHtml,
  notify,
} from './shared.js';

export const CURRENT_VERSION = '2.7.5';
export const OFFICIAL_REPO_OWNER = 'nancy692024-cyber';
export const OFFICIAL_REPO_NAME = 'ST-Lens-OS';
export const OFFICIAL_REPO_URL = 'https://github.com/nancy692024-cyber/ST-Lens-OS';

const STORAGE_KEY = 'lens_os_update_prefs_v4';
const CHECK_COOLDOWN_MS = 3 * 60 * 1000; // 3 分钟静默冷却

export const CHANGELOG = [
  {
    version: '2.7.5',
    date: '2026-12-18',
    title: '楼层底部 Token 居中微显（总出字时间 + 总 Token）· 精简 ··· 操作条',
    items: [
      '移除楼层 ··· 展开胶囊里的「提示词」按钮，恢复清爽的「删除 / 修改 / 续写 / 复制」4 项操作条，不再拥挤遮挡。',
      'AI 楼层底部 Token 移至正下方居中，改为无底框、低透明度（浅色微显）、9.5px 小字号展示「总出字时间 · 总 Token」（如 14.2s · 18,420 tok）；轻点该文字依然可直接打开本楼提示词与 Token 透视窗，展开 ··· 时自动隐去。',
    ],
  },
  {
    version: '2.7.4',
    date: '2026-12-18',
    title: '彻底将 Token 显示与提示词查看移回聊天页（移出首页工坊）',
    items: [
      '从首页「✦ 工坊」彻底移除「提示词与原文透视」入口，工坊回归纯首页工具箱（01~06）。',
      '聊天页每条 AI 楼层左下角直接常驻可点击的 Token 胶囊（实时显示 ↑输入 · ↓输出 · 思CoT，旧楼层显示估算 Token），点击或点 ··· 里的「提示词」直接原地弹出独立的提示词与 Token 透视窗，不再跳转首页工坊。',
      '聊天页右上角 ☰ 中控台顶部 Token 徽章改为可直接点击打开透视窗，并在「总控 → 对话设置」置顶新增「🔍 提示词透视 & Token 明细」直达入口。',
    ],
  },
  {
    version: '2.7.3',
    date: '2026-12-18',
    title: '紧急修复 v2.7.2 字符转义语法错误导致插件未加载的问题',
    items: [
      '修复 modules/preset-float.js 与 modules/update-checker.js 中按钮文案里未双写反斜杠的 \\u 字符触发 JS SyntaxError、导致整个扩展模块在启动阶段被浏览器中止加载的严重 Bug。',
      '同步将 modules/escort-guard.js 内的正则后行断言改写为全版本 Safari/WebView 通用语法，彻底杜绝加载兼容性报错。',
    ],
  },
  {
    version: '2.7.2',
    date: '2026-12-18',
    title: '完整找回并升级「🛡️ 护航」独立页签（卡原生思考 · 防路由 · 输入转义 · 流式防截断）',
    items: [
      '在「✦ 透镜预设 & 护航悬浮窗」恢复第 4 页签「🛡️ 护航·N」（同步显示当前已开启护航项数量），完整融合双马尾 v5.5.4 四大核心护航引擎（modules/escort-guard.js）。',
      '① 卡掉思维链/原生思考（禁止/跟随/允许 + 强度参数 + 算力档位 + Session-ID 盐）；② 防路由与破甲（1档特征清洗 / 2档清洗+System降权合并 + 破甲温和化）；③ 输入转义（四档紧凑码点 ⟦U:HEX⟧ / 一档 JSON \\u / 二档断词 ¦ + 范围自选 + 输出端流式实时无感还原）；④ 流式防截断（15s SSE 心跳保活+优雅收尾 / 加强尾置 <xxs_postscript> 校验并输出零闪烁剥离 + 断流超时止损）。',
      '内置 4 套一键护航快捷档位与独立双马尾插件自动共存让位开关；完整保留 v2.7.1 全部修复（高清角色卡、世界书真删不跳顶、条目页不压扁、思维链独立拆分与卡面驱动顺排）。',
    ],
  },
  {
    version: '2.7.1',
    date: '2026-12-18',
    title: '彻底修复世界书/预设/正则删不掉、批量清理滚动跳顶与首页角色卡发糊问题',
    items: [
      '修复「04 · 资产绑定与批量清理」中世界书/预设/正则删除未彻底生效的问题：世界书改为直连酒馆原生 /scripts/world-info.js 删除并同步刷新 #world_info 与 #world_editor_select 及 Select2 下拉框；预设改为直调后端删除 API 并校验状态；正则改为原地数组修改并立即落盘保存；失败时明确提示真实报错。',
      '修复往下拉勾选/删除世界书时页面自动跳回顶部的问题：勾选改为原地更新按钮计数（0 跳动），批量操作栏吸顶，删除完成后精准恢复当前滚动位置。',
      '修复首页角色卡图片发糊问题：恢复加载高清原图（同时保留浏览器磁盘缓存修复与懒加载异步解码，兼顾清晰度与速度）。',
    ],
  },
  {
    version: '2.7.0',
    date: '2026-12-18',
    title: '修复条目页压扁截断 · 拆分思维链与重排卡面驱动 · 轻量20-30楼Token缓存 · 工坊新增资产绑定与批量清理中心',
    items: [
      '彻底修复悬浮窗「📋 条目」页在 iOS/Safari 下分组卡片被压扁裁切的 Flexbox 收缩 Bug，并在多分组时默认折叠清爽展示。',
      '悬浮窗「⚡ 快捷切换」结构优化：将「思维链（标准推演 / 极简省Tok）」从「心理」中独立拆分，并将「卡面驱动（4选1）」移至「抢话」之后。',
      '「02 · 提示词与原文透视」优化缓存策略：默认仅内存滚动保留最近 25 楼（支持 20 / 25 / 30 楼切换与一键清空），单条原始文本限容，绝不占用浏览器本地缓存。',
      '首页「✦ 工坊」全新内置「04 · 资产绑定与批量清理中心」（按需懒加载 0 启动耗时）：支持预设↔正则与角色卡↔世界书↔正则绑定及删除时一键连带清理、一键智能匹配、一键扫描并清理无主世界书，以及批量删除预设 / 世界书 / 正则脚本 / 第三方插件。',
    ],
  },
  {
    version: '2.6.3',
    date: '2026-12-18',
    title: '内置预设升级至「喵-v10-卡面驱动缝合版」 · 悬浮窗同步升级卡面驱动与 6 套场景快切',
    items: [
      '更新内置预设为「喵-v10-卡面驱动缝合版.json」（含卡面剧情驱动 4 选 1、正确读取用户输入与铁壁视角隔离、情之所至防无故发情、新增「半句情话」文风与 SPreset 正则绑定）。',
      '悬浮猫爪「⚡ 快捷切换」同步升级：顶部新增「卡面驱动（4选1）」互斥快切（停驻当下 / 设定造戏 / 主线伏笔 / 矛盾挑事）；一键场景扩展至 6 套（日常默认 / 慢热拉扯 / 主线推进 / 矛盾挑事 / 亲密模式 / 省流快推）。',
      '常用开关新增「🧊 情之所至」「🛡️ 铁壁隔离」，文风快切首项新增「半句情话」（共 15 款一键切换）。',
    ],
  },
  {
    version: '2.6.2',
    date: '2026-12-18',
    title: '全面深度加速酒馆启动与首页渲染 · 精简移除克克卡库联动',
    items: [
      '极速按需懒加载架构：工坊面板、新手指南（81KB）、智能导入（30KB）改为点开时再按需动态加载，更新检测延后至首屏空闲期，中控台与交互辅助错峰启动，首屏关键 JS 体积直降约 50%。',
      '修复首页角色卡每次刷新都强制失效浏览器缓存并拉取 1~5MB 原图的瓶颈：列表改用酒馆缓存缩略图 + 异步解码 + content-visibility 离屏跳过渲染（点开详情仍展示高清原图），二次打开几乎瞬开。',
      '全链路减负：提示词透视拦截器改为同步零开销直通非生成接口；楼层胶囊与首页移除 #chat 全局 subtree 监听（AI 吐字期间 0 触发）；全部后台定时器降频并在切后台时自动休眠。',
      '按需精简移除「克克卡库联动」模块与入口，其余全部模块与功能 100% 完整保留。',
    ],
  },
  {
    version: '2.6.1',
    date: '2026-12-18',
    title: '默认悬浮图标切换为透明镂空猫爪（保留 8 款切换）',
    items: [
      '将默认透明无底悬浮图标设为「8·镂空猫爪」，升级后自动切换并保留所有原思考拦截与自定义方案设置，其余 7 款图标仍可在「✨ 图标与预设」中随时切换。',
    ],
  },
  {
    version: '2.6.0',
    date: '2026-12-18',
    title: '修复悬浮窗显示不全 · 一键切换第二人称 Airp / 第三人称小说 · 8 款透明无底独立悬浮图标',
    items: [
      '彻底修复移动端悬浮窗顶出屏幕上方显示不全的问题：改为 visualViewport 视口严格居中与实底背景，标题栏、页签与原生思考区完整呈现。',
      '悬浮窗顶部新增「🎭 游玩视角一键切换」：一键切换「💬 第二人称 Airp（用你·不抢话·不扮演User）」与「📖 第三人称小说（用他/她·抢话承接·扮演User）」，自动互斥并高亮生效态。',
      '悬浮球升级为「纯透明无背景独立图标」（去掉圆形底框与外框），内置极简星芒、线稿猫耳、新月星辉、轻盈蝶影、透镜棱晶、极简羽笔、星轨环、镂空猫爪 8 款透明图标，可在「✨ 图标与预设」页随时点选切换。',
    ],
  },
  {
    version: '2.5.9',
    date: '2026-12-18',
    title: '紧急修复 iOS / WebKit 下开启悬浮窗卡死「正在初始化」的问题',
    items: [
      '修复 modules/preset-float.js 在 ESM 严格模式下调用原生 fetch 未绑定宿主窗口导致 Safari/WebKit 报 Illegal invocation、酒馆卡在初始化界面的致命 Bug。',
      '非聊天类 API 请求改为零开销同步直通，并移除定时器重复包裹 fetch（彻底兼容与双马尾插件同时运行不冲突）。',
      '加载动画（preloader）期间自动隐藏悬浮球，进入主界面后再优雅浮现。',
    ],
  },
  {
    version: '2.5.8',
    date: '2026-12-18',
    title: '新增可拖动预设悬浮球/悬浮窗 · 缝合禁止原生思考 · 喵预设专属快切 & 自定义方案保存',
    items: [
      '移除预设侧边栏，重构为全屏常驻可拖动悬浮球 + 悬浮窗控制台（自动贴边并记忆坐标，随时可在悬浮窗内开关或调节大小）。',
      '缝合「禁止原生思考」请求级拦截引擎：支持禁止思考 / 跟随预设 / 允许思考三态及 auto/none/minimal/low 强度参数，自动处理 Google thinkingConfig、酒馆自定义 custom_include_body 与 SKIP 跳过思考指令，并实时显示最近一次拦截生效状态。',
      '新增「喵预设专属快速切换」：内置 4 套一键场景（日常默认 / 慢热拉扯 / 亲密模式 / 省流快推）以及字数、推进、人称、抢话、心理、推演、14款文风、Neon/太子/4C 肘击套组和常用开关互斥快切。',
      '支持「我的自定义方案」：随时将当前预设已启用的条目组合与原生思考设置保存为命名方案，支持无限新增、一键切换、覆盖保存与删除。',
    ],
  },
  {
    version: '2.5.7',
    date: '2026-12-18',
    title: '原生预设页常驻「预设侧边栏」浮标 · 彻底修复更新后残留更新提示',
    items: [
      '在酒馆原生「AI 预设」抽屉展开时，右侧自动显示「◧ 预设侧边栏」悬浮标签，点开即可按分组目录快速定位到任意条目、逐条开关、搜索条目或一键切换预设（支持柏宝箱分组、Entry Grouping 以及 ╭── ──╮ 标题分割线自动识别）。',
      '聊天页底部「✦ 模型 ▾ → 切换预设」与「☰ 中控台 → 总控 → 对话预设」全部打通至同一套预设侧边栏，并取消抽屉强制 z-index，彻底兼容第三方预设侧边栏插件。',
      '彻底修复「本地已是最新代码仍一直提示更新 / 待刷新」的问题：优先以酒馆真实 Git 状态（isUpToDate）为准，不受 VPN 环境下 GitHub API 403 限流或旧缓存 commit 干扰；已是最新时自动清除红点与横幅。',
    ],
  },
  {
    version: '2.5.6',
    date: '2026-12-18',
    title: '彻底修复人设面具切换与指令分区 · 新增预设侧边栏',
    items: [
      '彻底修复人设面具识别与切换不刷新问题：改为读取酒馆实时生效人设名与描述精准匹配，点击卡片瞬间点亮紫色选中圆点且不乱跳位置。',
      '面具卡片排版调整：主标题直接显示角色名字，备注以小字胶囊显示在名字旁边。',
      '新建/编辑面具新增独立「指令区」：界面分区编写更清爽，保存时自动以 [人设指令] 合并写入人设描述并随人设一同注入。',
    ],
  },
  {
    version: '2.5.5',
    date: '2026-12-18',
    title: '历史对话重构为侧边栏/悬浮窗双模式 · 修复首页传图重复卡 Bug',
    items: [
      '重写聊天页右上角 💬 历史对话：默认改为纯黑毛玻璃「右侧滑出侧边栏」，顶部一键可切换为「可拖动精致悬浮窗」。',
      '修复首页角色卡在上传图片后同时出现「有图 + 无图问号」两张重复卡的 Bug，支持一键清理残留旧副本。',
    ],
  },
  {
    version: '2.5.3',
    date: '2026-12-18',
    title: '修复角色详情关闭按钮 · 全文件级实时更新检测提醒',
    items: [
      '修复角色卡详情弹窗右上角「×」关闭按钮被封面渐变遮罩挡住的问题。',
      '升级更新检测引擎为文件级实时追踪，仓库有任意文件更新均可提醒并原地一键拉取。',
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

function parseGithubRepo(url) {
  const m = String(url || '').match(/github\.com[/:]([^/\s]+)\/([^/\s.#?]+)/i);
  if (!m) return { owner: OFFICIAL_REPO_OWNER, name: OFFICIAL_REPO_NAME };
  return { owner: m[1], name: m[2].replace(/\.git$/i, '') };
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
    localBranch: 'main',
    baselineCommitSha: '',
    remoteCommitSha: '',
    remoteCommitMsg: '',
    remoteCommitDate: '',
    remoteCommitUrl: OFFICIAL_REPO_URL,
    stGitBehind: false,
    lastGitUpToDate: null, // true | false | null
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

  // 若本地已升级至更高版本，自动清除旧版本残留的远端提交缓存
  if (prefs.lastSeenVersion && compareSemver(CURRENT_VERSION, prefs.lastSeenVersion) > 0) {
    justUpgraded = true;
    prefs.lastSeenVersion = CURRENT_VERSION;
    prefs.latestVersion = CURRENT_VERSION;
    prefs.stGitBehind = false;
    prefs.lastGitUpToDate = true;
    prefs.remoteCommitSha = '';
    prefs.remoteCommitMsg = '';
    prefs.remoteCommitDate = '';
    prefs.dismissedUpdateKey = '';
    prefs.lastCheckedAt = 0;
    savePrefs();
  } else if (!prefs.lastSeenVersion) {
    prefs.lastSeenVersion = CURRENT_VERSION;
    savePrefs();
  }

  function hasVersionUpdate() {
    return Boolean(prefs.latestVersion && compareSemver(prefs.latestVersion, CURRENT_VERSION) > 0);
  }

  function hasFileUpdate() {
    // 若为 Git 安装且酒馆 Git 后端明确返回过 up-to-date 状态，以真实 Git 结果为唯一真源（杜绝 VPN 下 GitHub API 限流导致旧缓存误报！）
    if (prefs.isGitInstall && typeof prefs.lastGitUpToDate === 'boolean') {
      return prefs.lastGitUpToDate === false;
    }
    if (prefs.stGitBehind) return true;
    // 非 Git 手动解压安装：用基线 commit 比对
    if (!prefs.isGitInstall && prefs.remoteCommitSha && prefs.baselineCommitSha) {
      return !sameSha(prefs.baselineCommitSha, prefs.remoteCommitSha);
    }
    return false;
  }

  function hasAnyUpdate() {
    // 若酒馆真实 Git 确认已是最新，且版本号不落后，绝不误报
    if (prefs.isGitInstall && prefs.lastGitUpToDate === true && !hasVersionUpdate()) {
      return false;
    }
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
    const upToDate = !verUpd && !fileUpd;
    const showRemoteCommit = Boolean(
      prefs.remoteCommitSha
      && (!upToDate || !prefs.localCommitSha || sameSha(prefs.localCommitSha, prefs.remoteCommitSha))
    );
    return {
      currentVersion: CURRENT_VERSION,
      latestVersion: prefs.latestVersion,
      latestSummary: prefs.latestSummary,
      latestUrl: prefs.latestUrl || OFFICIAL_REPO_URL,
      repoUrl: OFFICIAL_REPO_URL,
      localCommitSha: prefs.localCommitSha,
      remoteCommitSha: showRemoteCommit ? prefs.remoteCommitSha : '',
      remoteCommitShort: showRemoteCommit ? shortSha(prefs.remoteCommitSha) : '',
      remoteCommitMsg: showRemoteCommit ? prefs.remoteCommitMsg : '',
      remoteCommitDate: showRemoteCommit ? prefs.remoteCommitDate : '',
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
              remoteUrl: String(data.remoteUrl || '').trim(),
            };
          }
        }
      } catch (_) {}
    }
    return { ok: false, commitHash: '', isUpToDate: null, branch: '', remoteUrl: '' };
  }

  async function checkForUpdates(manual = false) {
    if (checking) return getState();
    checking = true;
    lastError = '';
    if (manual) updateNotice = '';
    emitChange();

    try {
      const candidates = await resolveExtensionTargets();
      const localGit = await fetchLocalGitStatus(candidates);
      const repo = parseGithubRepo(localGit.remoteUrl || OFFICIAL_REPO_URL);
      const activeBranch = localGit.branch || prefs.localBranch || 'main';

      // 并行拉取远端 manifest.json 与最新 commit 信息（作为补充展示；Git 安装仍以 localGit.isUpToDate 为真源）
      const [manifestRes, commitData] = await Promise.all([
        (async () => {
          const branches = [activeBranch, 'main', 'master'].filter((v, idx, a) => v && a.indexOf(v) === idx);
          for (const branch of branches) {
            try {
              const rawUrl = `https://raw.githubusercontent.com/${repo.owner}/${repo.name}/${branch}/manifest.json?t=${Date.now()}`;
              const resp = await P.fetch(rawUrl, { cache: 'no-store' });
              if (resp.ok) return { data: await resp.json(), branch };
            } catch (_) {}
          }
          return { data: null, branch: activeBranch };
        })(),
        (async () => {
          try {
            const cResp = await P.fetch(
              `https://api.github.com/repos/${repo.owner}/${repo.name}/commits?sha=${encodeURIComponent(activeBranch)}&per_page=1&_t=${Date.now()}`,
              { cache: 'no-store' }
            );
            if (cResp.ok) {
              const arr = await cResp.json();
              if (Array.isArray(arr) && arr[0] && arr[0].sha) return arr[0];
            }
          } catch (_) {}
          return null;
        })(),
      ]);

      const manifestData = manifestRes.data;
      const usedBranch = manifestRes.branch;

      if (!localGit.ok && !manifestData && !commitData) {
        throw new Error('暂时无法连接 GitHub 读取更新状态，请检查网络或代理后重试');
      }

      if (localGit.ok) {
        prefs.isGitInstall = true;
        if (localGit.branch) prefs.localBranch = localGit.branch;
        if (localGit.commitHash) prefs.localCommitSha = localGit.commitHash;
        prefs.lastGitUpToDate = localGit.isUpToDate;
        prefs.stGitBehind = localGit.isUpToDate === false;
      } else {
        prefs.lastGitUpToDate = null;
        prefs.stGitBehind = false;
      }

      if (manifestData && manifestData.version) {
        prefs.latestVersion = String(manifestData.version).trim();
        prefs.latestSummary = manifestData.releaseNotes || `远端 ${usedBranch} 分支版本 v${prefs.latestVersion}`;
      } else if (localGit.ok && localGit.isUpToDate === true) {
        prefs.latestVersion = CURRENT_VERSION;
      }

      if (commitData && commitData.sha) {
        // 如果真实 Git 说已是最新，但 GitHub API 返回了不同（更旧/缓存）的 SHA，忽略该过时缓存
        const apiStaleWhileUpToDate = Boolean(
          localGit.ok
          && localGit.isUpToDate === true
          && localGit.commitHash
          && !sameSha(localGit.commitHash, commitData.sha)
        );
        if (!apiStaleWhileUpToDate) {
          prefs.remoteCommitSha = String(commitData.sha).trim();
          const rawMsg = (commitData.commit && commitData.commit.message) ? String(commitData.commit.message) : '';
          prefs.remoteCommitMsg = rawMsg.split('\n')[0].trim().slice(0, 60) || '仓库文件已更新';
          prefs.remoteCommitDate = (commitData.commit && ((commitData.commit.committer && commitData.commit.committer.date) || (commitData.commit.author && commitData.commit.author.date))) || '';
          prefs.remoteCommitUrl = commitData.html_url || OFFICIAL_REPO_URL;
        }
      }

      // 当真实 Git 确认本地已是最新时，清理任何过时的远端提交缓存与待刷新标记
      if (localGit.ok && localGit.isUpToDate === true) {
        if (!prefs.remoteCommitSha || (localGit.commitHash && !sameSha(localGit.commitHash, prefs.remoteCommitSha))) {
          prefs.remoteCommitSha = localGit.commitHash || '';
          prefs.remoteCommitMsg = '';
          prefs.remoteCommitDate = '';
        }
      }

      // 非 Git 手动解压安装：首次记录基线 Commit
      if (!prefs.isGitInstall && !prefs.baselineCommitSha && prefs.remoteCommitSha) {
        prefs.baselineCommitSha = prefs.remoteCommitSha;
      }

      prefs.lastCheckedAt = Date.now();
      savePrefs();

      const updKey = getUpdateKey();
      if (hasAnyUpdate()) {
        if (manual || prefs.notifiedUpdateKey !== updKey) {
          prefs.notifiedUpdateKey = updKey;
          savePrefs();
          const msg = hasVersionUpdate()
            ? `发现透镜新版本 v${prefs.latestVersion}！点击首页横幅或工坊 06 一键更新`
            : `检测到透镜仓库有文件更新${prefs.remoteCommitMsg ? '（' + prefs.remoteCommitMsg + '）' : ''}，可一键更新`;
          notify(msg, 'success', '透镜更新提醒');
        }
      } else {
        updateReadyReload = false;
        if (manual) {
          const hashTip = prefs.localCommitSha ? ` (${shortSha(prefs.localCommitSha)})` : '';
          notify(`当前已是最新文件 v${CURRENT_VERSION}${hashTip}`, 'info', '透镜更新');
        }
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

            prefs.isGitInstall = true;
            prefs.stGitBehind = false;
            prefs.lastGitUpToDate = true;
            if (pulledHash) {
              prefs.localCommitSha = pulledHash;
              prefs.remoteCommitSha = pulledHash;
              prefs.baselineCommitSha = pulledHash;
            }
            prefs.remoteCommitMsg = '';
            prefs.remoteCommitDate = '';
            prefs.dismissedUpdateKey = '';
            prefs.lastCheckedAt = Date.now();

            if (data && data.isUpToDate) {
              // 关键修复：本地本来就是最新代码时，不设置 updateReadyReload，直接清除所有更新提示！
              updateReadyReload = false;
              if (!hasVersionUpdate()) prefs.latestVersion = CURRENT_VERSION;
              savePrefs();
              updateNotice = `本地插件已是最新代码${shortHashTip}，无需重复更新。`;
              notify('当前已是最新文件' + shortHashTip, 'info', '透镜更新');
            } else {
              // 真正拉取到了新文件，提示一键刷新生效
              updateReadyReload = true;
              savePrefs();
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

          ${st.remoteCommitShort && st.hasUpdate ? `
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
  }, 3500);

  // 切回酒馆页面时若超过冷却时间，静默检测是否有新文件提交
  D.addEventListener('visibilitychange', () => {
    if (!D.hidden && prefs.autoCheck && Date.now() - (prefs.lastCheckedAt || 0) > CHECK_COOLDOWN_MS) {
      checkForUpdates(false);
    }
  });

  P.setInterval(() => {
    if (D.hidden) return;
    syncHomeBanner();
    syncExtDrawerBadge();
  }, 8000);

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
