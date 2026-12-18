/* Lens OS Module: 06 插件自身美化与 AI 美化文档 */
import {
  getHostWindow,
  escHtml,
  notify,
  copyText,
  downloadTextFile,
  broadcastShadowTheme,
} from './shared.js';

const STORAGE_KEY = 'lens_os_plugin_theme_v1';

export const THEME_GUIDE_DOC = "# ✦ Lens OS（透镜前端重构插件）美化与皮肤开发文档（发给 AI 专用）\n\n> **使用说明**：请直接把本完整文档发送给任意 AI（如 Gemini / ChatGPT / Claude / DeepSeek），并在末尾补充你想要的风格描述（例如：“请根据这份文档，为我写一套「奶油复古报刊风」或「冰川蓝冷调纯黑风」的自定义 CSS，要求文字高对比、不刺眼、手机端紧凑美观”）。\n> 然后把 AI 输出的 CSS 代码粘贴到 **「✦ 透镜工坊 → 06 插件美化 → 自定义 CSS 注入框」**，点击 **「保存并立即生效」** 即可完成换肤！\n\n---\n\n## 一、架构说明（写给 AI 看的技术约束）\n\n1. **双层生效机制**：你在「自定义 CSS 注入框」里编写的 CSS 会被 Lens OS **同时注入到两个位置**：\n   - 宿主页面 `<head>`（影响首页角色卡中心、聊天页顶栏/输入栏、酒馆原菜单）；\n   - Lens OS 的所有 **Shadow DOM**（影响「✦ 透镜工坊」、「☰ 透镜中控台」、「角色详情弹窗」、「✦ 透镜样式面板」）。\n2. **推荐优先覆盖 CSS 变量（`:root` 与 `:host` 同时声明）**：\n   - 为了让皮肤同时在宿主 DOM 和 Shadow DOM 中零遗漏生效，请务必使用 `:root, :host { ... }` 声明变量！\n3. **禁止破坏的核心布局规则**：\n   - 不要给 `.scroll-box` / `.content` / `.mm-scroll` 写 `overflow: hidden` 或写死过小高度，以免手机端无法滚动；\n   - 不要隐藏 `#top-settings-holder`（首页顶部 9 个原生酒馆图标）；\n   - 不要覆盖 FontAwesome 图标字体（`[class*=\"fa-\"]`, `.fa`, `.fa-solid`）。\n\n---\n\n## 二、全部可自定义 CSS 变量清单（Design Tokens）\n\n```css\n:root, :host {\n  /* 1. 背景层级 */\n  --lens-bg: #13131a;                    /* 面板主背景 */\n  --lens-bg-elev: #1c1b25;               /* 次级抬升层（分段器/弹层背景） */\n  --lens-bg-deep: #0b0b10;               /* 深色凹槽（代码块/面具卡片底色） */\n  --lens-card: rgba(38, 37, 48, 0.86);   /* 通用卡片背景 */\n  --lens-card-hover: rgba(50, 48, 63, 0.94); /* 卡片悬浮背景 */\n  --lens-pill: rgba(255, 255, 255, 0.06);/* 胶囊/标签底色 */\n\n  /* 2. 边框线 */\n  --lens-edge: rgba(255, 255, 255, 0.10);       /* 常规细边框 */\n  --lens-edge-strong: rgba(255, 255, 255, 0.18);/* 强调边框/输入框边框 */\n\n  /* 3. 文字颜色 */\n  --lens-ink: #f4f4fa;                   /* 主文字色 */\n  --lens-muted: rgba(190, 192, 212, 0.8);/* 副标题/描述文字 */\n  --lens-dim: rgba(154, 156, 178, 0.66); /* 辅助小字/计数 */\n\n  /* 4. 品牌强调色 */\n  --lens-accent: #8668eb;                /* 主强调色（按钮/激活态/开关） */\n  --lens-accent-hi: #b79eff;             /* 高亮强调色（图标/下划线/链接） */\n  --lens-accent-soft: rgba(134, 104, 235, 0.22); /* 强调色浅底 */\n\n  /* 5. 形状与质感 */\n  --lens-radius: 14px;                   /* 全局卡片圆角 (4px ~ 24px) */\n  --lens-blur: 14px;                     /* 磨砂玻璃模糊度 */\n  --lens-font: \"PingFang SC\", \"Noto Sans SC\", sans-serif;\n\n  /* 6. 联动聊天页「沉浸暗幕」变量（可选一起定制） */\n  --mufy-accent: rgba(166, 154, 255, 0.72);\n  --mufy-quote-accent: rgba(196, 186, 255, 0.65);\n  --mufy-cot-accent: rgba(180, 174, 255, 0.55);\n}\n```\n\n---\n\n## 三、核心组件选择器速查表（深度精修用）\n\n### 1. 首页角色卡中心（宿主 DOM）\n| 选择器 | 作用说明 |\n|---|---|\n| `#lens-home-head` | 首页顶部品牌与「卡库 / ✦ 工坊」按钮行 |\n| `#lens-home-tabs` / `.lens-htab` / `.lens-htab.active` | 首页四等分导航栏（角色卡 / 最近会话 / 收藏对话 / 收藏角色） |\n| `.lens-chars-search-box` | 角色卡搜索框容器 |\n| `.lens-mode-seg` / `.lens-mode-btn.active` | 「全部角色 / 按作者」分段切换胶囊 |\n| `.lens-tag-chip` / `.lens-tag-chip.active` | 角色标签筛选胶囊 |\n| `.lens-char-card` / `.lens-char-scrim` / `.lens-char-name` | 角色卡双列立绘卡片与底部渐变信息层 |\n| `.lens-creator-row` | 按作者列表的单行作者卡片 |\n| `#lens-layout-panel` / `.lens-lp-pill.active` | 首页角色卡自定义行列布局面板与选项胶囊 |\n| `.lens-pager` / `.lens-pager-btn` | 首页角色卡按行数分页时的底部分页器 |\n| `#lens-update-banner` | 首页顶部版本更新推送横幅 |\n| `.lens-fav-card` / `.lens-fav-card.pinned` | 收藏对话 / 收藏角色列表卡片与置顶态 |\n\n### 2. 聊天页组件（宿主 DOM）\n| 选择器 | 作用说明 |\n|---|---|\n| `#mufy-header` / `#mufy-char-name` / `.mufy-icon-btn` | 聊天页顶部角色信息栏与右侧图标按钮 |\n| `#mufy-notice-bar` | 顶部公告条 |\n| `#mufy-api-row` / `.mufy-pill-btn` | 输入框上方的「重说 / 模型 / 快捷栏 / 样式」胶囊栏 |\n| `.mufy-action-dock` / `.mufy-dock-trigger` / `.mufy-dock-drawer` | AI 楼层左下角 `···` 折叠操作胶囊 |\n| `#send_form #nonQRFormItems` | 底部输入框整体容器 |\n\n### 3. 透镜工坊 & 中控台（Shadow DOM 内部）\n| 选择器 | 作用说明 |\n|---|---|\n| `.ws-shell` / `.ws-head` / `.ws-tile` | 透镜工坊主窗口、顶栏与首页 7 功能宫格卡片 |\n| `.ws-card` / `.ws-card-list` / `.ws-list-row` | 工坊二级页的分组卡片与列表行 |\n| `.ws-btn` / `.ws-btn.primary` / `.ws-switch.on` | 按钮与拨动开关 |\n| `.ws-prompt-blk` / `.ws-src-badge` / `.ws-mark` | 提示词透视区块、来源标签与搜索命中高亮 |\n| `.ws-tok-box` / `.ws-code` | Token 仪表盘卡片与思维链/原文代码展示框 |\n| `.shell` / `.seg` / `.seg-btn.active` / `.mask-card` | 右上角 `☰` 中控台抽屉、3栏分段器与人设面具卡 |\n\n---\n\n## 四、示例皮肤代码（AI 可参考此格式输出）\n\n### 示例：极简纯黑 OLED + 冷银流光风\n```css\n:root, :host {\n  --lens-bg: #000000;\n  --lens-bg-elev: #0a0a0e;\n  --lens-bg-deep: #000000;\n  --lens-card: rgba(16, 16, 22, 0.92);\n  --lens-card-hover: rgba(26, 26, 36, 0.98);\n  --lens-edge: rgba(255, 255, 255, 0.12);\n  --lens-accent: #cbd5e1;\n  --lens-accent-hi: #f8fafc;\n  --lens-accent-soft: rgba(226, 232, 240, 0.16);\n  --lens-radius: 12px;\n}\n.ws-btn.primary,\n.ws-seg-btn.active,\n.seg-btn.active,\n#chat > .welcomePanel #lens-home-body button.lens-mode-btn.active {\n  color: #09090d !important;\n}\n```\n";

const SKINS = [
  {
    id: 'violet', name: '暗幕紫 (默认)', dot: '#8668eb',
    vars: {
      '--lens-bg': '#13131a', '--lens-bg-elev': '#1c1b25', '--lens-bg-deep': '#0b0b10',
      '--lens-card': 'rgba(38, 37, 48, 0.86)', '--lens-card-hover': 'rgba(50, 48, 63, 0.94)',
      '--lens-edge': 'rgba(255, 255, 255, 0.10)', '--lens-accent': '#8668eb', '--lens-accent-hi': '#b79eff',
      '--lens-accent-soft': 'rgba(134, 104, 235, 0.22)',
    },
  },
  {
    id: 'oled', name: '纯黑 OLED', dot: '#27272a',
    vars: {
      '--lens-bg': '#000000', '--lens-bg-elev': '#0b0b0f', '--lens-bg-deep': '#000000',
      '--lens-card': '#111116', '--lens-card-hover': '#1a1a22',
      '--lens-edge': 'rgba(255, 255, 255, 0.11)', '--lens-accent': '#94a3b8', '--lens-accent-hi': '#e2e8f0',
      '--lens-accent-soft': 'rgba(148, 163, 184, 0.18)',
    },
  },
  {
    id: 'glacier', name: '雾蓝极夜', dot: '#38bdf8',
    vars: {
      '--lens-bg': '#0d1420', '--lens-bg-elev': '#131d2e', '--lens-bg-deep': '#080d16',
      '--lens-card': 'rgba(24, 36, 56, 0.88)', '--lens-card-hover': 'rgba(32, 48, 74, 0.95)',
      '--lens-edge': 'rgba(148, 197, 255, 0.14)', '--lens-accent': '#38bdf8', '--lens-accent-hi': '#7dd3fc',
      '--lens-accent-soft': 'rgba(56, 189, 248, 0.20)',
    },
  },
  {
    id: 'parchment', name: '暖棕书卷', dot: '#c08b5c',
    vars: {
      '--lens-bg': '#171311', '--lens-bg-elev': '#211b18', '--lens-bg-deep': '#0f0c0a',
      '--lens-card': 'rgba(46, 37, 32, 0.88)', '--lens-card-hover': 'rgba(60, 48, 41, 0.95)',
      '--lens-edge': 'rgba(245, 220, 196, 0.13)', '--lens-accent': '#c08b5c', '--lens-accent-hi': '#e7c29f',
      '--lens-accent-soft': 'rgba(192, 139, 92, 0.22)',
    },
  },
  {
    id: 'rose', name: '玫瑰夜幕', dot: '#e879a8',
    vars: {
      '--lens-bg': '#191117', '--lens-bg-elev': '#241822', '--lens-bg-deep': '#100a0f',
      '--lens-card': 'rgba(50, 33, 46, 0.88)', '--lens-card-hover': 'rgba(64, 42, 58, 0.95)',
      '--lens-edge': 'rgba(255, 200, 224, 0.13)', '--lens-accent': '#e879a8', '--lens-accent-hi': '#f9a8d4',
      '--lens-accent-soft': 'rgba(232, 121, 168, 0.22)',
    },
  },
];

function hexToRgba(hex, alpha) {
  let h = String(hex || '#8668eb').replace('#', '').trim();
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  if (h.length !== 6) h = '8668eb';
  const r = parseInt(h.slice(0, 2), 16) || 0;
  const g = parseInt(h.slice(2, 4), 16) || 0;
  const b = parseInt(h.slice(4, 6), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function initThemeStudio() {
  const P = getHostWindow();
  const D = P.document;
  const HOST_STYLE_ID = 'lens-os-user-theme-style';

  function loadCfg() {
    const def = { skinId: 'violet', customAccent: '', radius: 14, customCss: '' };
    try {
      const raw = P.localStorage.getItem(STORAGE_KEY);
      if (!raw) return def;
      return Object.assign(def, JSON.parse(raw));
    } catch (_) { return def; }
  }

  let cfg = loadCfg();

  function saveCfg() {
    try { P.localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg)); } catch (_) {}
  }

  function buildThemeCss() {
    const skin = SKINS.find((s) => s.id === cfg.skinId) || SKINS[0];
    const vars = Object.assign({}, skin.vars);
    if (cfg.customAccent) {
      vars['--lens-accent'] = cfg.customAccent;
      vars['--lens-accent-hi'] = cfg.customAccent;
      vars['--lens-accent-soft'] = hexToRgba(cfg.customAccent, 0.22);
    }
    vars['--lens-radius'] = `${Number(cfg.radius) || 14}px`;
    const varLines = Object.entries(vars).map(([k, v]) => `  ${k}: ${v};`).join('\n');
    return `:root, :host {\n${varLines}\n}\n${cfg.customCss || ''}`;
  }

  function applyTheme() {
    const css = buildThemeCss();
    let el = D.getElementById(HOST_STYLE_ID);
    if (!el) {
      el = D.createElement('style');
      el.id = HOST_STYLE_ID;
      D.head.appendChild(el);
    }
    el.textContent = css;
    broadcastShadowTheme();
  }

  function importSkin(data) {
    if (!data || typeof data !== 'object') return;
    if (data.skinId) cfg.skinId = data.skinId;
    if (data.accent || data.customAccent) cfg.customAccent = data.accent || data.customAccent;
    if (data.radius != null) cfg.radius = Number(data.radius);
    if (typeof data.customCss === 'string') cfg.customCss = data.customCss;
    saveCfg();
    applyTheme();
  }

  applyTheme();

  function renderPanel(container) {
    const paint = () => {
      const curSkin = SKINS.find((s) => s.id === cfg.skinId) || SKINS[0];
      const curAccent = cfg.customAccent || curSkin.dot;
      container.innerHTML = `
        <div class="ws-sec-head">
          <span>选择插件内置皮肤</span>
          <span class="ws-sub">同步作用于首页 / 工坊 / 中控台</span>
        </div>
        <div class="ws-skin-grid">
          ${SKINS.map((s) => `
            <button type="button" class="ws-skin-btn ${cfg.skinId === s.id ? 'active' : ''}" data-skin="${s.id}">
              <span class="ws-skin-dot" style="background:${s.dot};"></span>
              <span>${escHtml(s.name)}</span>
            </button>
          `).join('')}
        </div>

        <div class="ws-card">
          <div class="ws-row-gap" style="justify-content:space-between;align-items:center;margin-bottom:10px;">
            <span style="font-size:13px;color:#fff;">主强调色自定义</span>
            <div style="display:flex;align-items:center;gap:8px;">
              <input type="color" id="ts-accent" value="${escHtml(curAccent)}" style="width:36px;height:28px;border:1px solid var(--lens-edge-strong);border-radius:8px;background:transparent;cursor:pointer;">
              ${cfg.customAccent ? '<button type="button" class="ws-mini-pill" id="ts-accent-reset">恢复默认</button>' : ''}
            </div>
          </div>
          <div class="ws-row-gap" style="justify-content:space-between;align-items:center;margin-bottom:4px;">
            <span style="font-size:13px;color:#fff;">全局卡片圆角</span>
            <span class="ws-sub" id="ts-rad-val">${cfg.radius}px</span>
          </div>
          <input type="range" id="ts-rad" min="4" max="24" step="1" value="${cfg.radius}" style="width:100%;accent-color:var(--lens-accent);">
        </div>

        <div class="ws-sec-head">
          <span>自定义 CSS 注入（粘贴 AI 生成的美化代码）</span>
          <button type="button" class="ws-mini-pill" id="ts-clear-css">清空代码</button>
        </div>
        <textarea class="ws-textarea" id="ts-css" placeholder="把 AI 根据下方开发文档生成的 CSS 粘贴到这里…">${escHtml(cfg.customCss)}</textarea>
        <div class="ws-row-gap">
          <button type="button" class="ws-btn primary" id="ts-apply-css" style="flex:1;">保存并立即生效</button>
          <button type="button" class="ws-btn" id="ts-export-skin" style="flex:1;">复制皮肤配置分享</button>
        </div>

        <div class="ws-sec-head" style="margin-top:6px;">
          <span>📄 给 AI 的插件美化开发文档</span>
          <span class="ws-sub">THEME_GUIDE.md</span>
        </div>
        <div class="ws-card">
          <div style="font-size:12.5px;color:var(--lens-muted);line-height:1.65;">
            把这份文档直接发给任意 AI，AI 就能精准看懂本插件全部 <code>--lens-*</code> 变量与 DOM/Shadow DOM 类名，帮大家零报错写出专属美化皮肤！
          </div>
          <div class="ws-row-gap" style="margin-top:10px;">
            <button type="button" class="ws-btn primary" id="ts-copy-doc" style="flex:1;">📋 一键复制完整文档</button>
            <button type="button" class="ws-btn" id="ts-dl-doc" style="flex:1;">⬇ 下载 THEME_GUIDE.md</button>
          </div>
          <button type="button" class="ws-btn" id="ts-copy-prompt" style="width:100%;margin-top:8px;">✨ 复制「带提问模板的 AI 美化指令」</button>
        </div>
      `;

      container.querySelectorAll('[data-skin]').forEach((b) => {
        b.addEventListener('click', () => {
          cfg.skinId = b.getAttribute('data-skin');
          cfg.customAccent = '';
          saveCfg();
          applyTheme();
          paint();
          notify('已切换插件皮肤', 'success');
        });
      });
      const acc = container.querySelector('#ts-accent');
      if (acc) {
        acc.addEventListener('input', () => { cfg.customAccent = acc.value; applyTheme(); });
        acc.addEventListener('change', () => { cfg.customAccent = acc.value; saveCfg(); applyTheme(); paint(); });
      }
      const accR = container.querySelector('#ts-accent-reset');
      if (accR) accR.addEventListener('click', () => { cfg.customAccent = ''; saveCfg(); applyTheme(); paint(); });
      const rad = container.querySelector('#ts-rad');
      if (rad) {
        rad.addEventListener('input', () => {
          cfg.radius = Number(rad.value);
          const v = container.querySelector('#ts-rad-val');
          if (v) v.textContent = `${cfg.radius}px`;
          applyTheme();
        });
        rad.addEventListener('change', () => { cfg.radius = Number(rad.value); saveCfg(); });
      }
      container.querySelector('#ts-apply-css').addEventListener('click', () => {
        cfg.customCss = container.querySelector('#ts-css').value;
        saveCfg();
        applyTheme();
        notify('自定义 CSS 已保存并实时生效', 'success');
      });
      container.querySelector('#ts-clear-css').addEventListener('click', () => {
        cfg.customCss = '';
        saveCfg();
        applyTheme();
        paint();
        notify('已清空自定义 CSS', 'info');
      });
      container.querySelector('#ts-export-skin').addEventListener('click', () => {
        copyText(JSON.stringify(Object.assign({ lensOsSkin: true }, cfg), null, 2), '已复制皮肤 JSON，可分享给他人通过「智能导入」一键应用');
      });
      container.querySelector('#ts-copy-doc').addEventListener('click', () => copyText(THEME_GUIDE_DOC, '已复制《给 AI 的美化开发文档》，直接发给 AI 即可'));
      container.querySelector('#ts-dl-doc').addEventListener('click', () => downloadTextFile('LensOS_THEME_GUIDE.md', THEME_GUIDE_DOC));
      container.querySelector('#ts-copy-prompt').addEventListener('click', () => {
        const tpl = '你好！我正在使用 SillyTavern 的「透镜前端重构插件 (Lens OS)」，下面附上了官方美化开发文档。请你严格按照文档中的变量与选择器规范，为我设计一套【在这里填你想要的风格，比如：冷色调纯黑琉璃风 / 复古奶油报刊风 / 樱花粉磨砂风】的完整 CSS 代码（仅输出可直接粘贴的 CSS）：\n\n---\n' + THEME_GUIDE_DOC;
        copyText(tpl, '已复制含提示词模板的完整文档');
      });
    };
    paint();
  }

  return { applyTheme, getShadowThemeCss: buildThemeCss, importSkin, renderPanel };
}
