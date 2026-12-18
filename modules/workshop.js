/* Lens OS Module: ✦ 透镜工坊 (独立二级全屏工具箱 · 手机端零裁切 · 绝不修改 ☰ 中控台) */
import {
  getHostWindow,
  escHtml,
  registerShadowRoot,
  unregisterShadowRoot,
} from './shared.js';

const WORKSHOP_CSS = `
  :host {
    all: initial;
    display: block;
    width: 100%;
    height: 100%;
    color-scheme: dark;
    font-family: var(--lens-font, "PingFang SC", "Hiragino Sans GB", "Noto Sans SC", sans-serif);
    color: var(--lens-ink, #f4f4fa);
    font-size: 13.5px;
    line-height: 1.45;
  }
  *, *::before, *::after { box-sizing: border-box; }
  [hidden] { display: none !important; }
  button, input, select, textarea { font: inherit; color: inherit; -webkit-tap-highlight-color: transparent; }

  .ws-root {
    --bg: var(--lens-bg, #13131a);
    --elev: var(--lens-bg-elev, #1c1b25);
    --deep: var(--lens-bg-deep, #0b0b10);
    --card: var(--lens-card, rgba(38, 37, 48, 0.86));
    --card-hi: var(--lens-card-hover, rgba(50, 48, 63, 0.94));
    --edge: var(--lens-edge, rgba(255, 255, 255, 0.1));
    --edge-s: var(--lens-edge-strong, rgba(255, 255, 255, 0.18));
    --ink: var(--lens-ink, #f4f4fa);
    --muted: var(--lens-muted, rgba(190, 192, 212, 0.8));
    --dim: var(--lens-dim, rgba(154, 156, 178, 0.66));
    --acc: var(--lens-accent, #8668eb);
    --acc-hi: var(--lens-accent-hi, #b79eff);
    --acc-soft: var(--lens-accent-soft, rgba(134, 104, 235, 0.22));
    --rad: var(--lens-radius, 14px);
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    background: rgba(5, 5, 10, 0.72);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    display: flex;
    align-items: center;
    justify-content: center;
    pointer-events: auto;
  }

  .ws-shell {
    width: min(560px, 100%);
    height: min(760px, 100%);
    background: var(--bg);
    border: 1px solid var(--edge-s);
    border-radius: 20px;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    box-shadow: 0 24px 64px rgba(0, 0, 0, 0.78);
  }
  @media (max-width: 620px) {
    .ws-shell {
      width: 100%;
      height: 100%;
      border: none;
      border-radius: 0;
    }
  }

  .ws-head {
    flex: 0 0 auto;
    padding: calc(12px + env(safe-area-inset-top)) 14px 12px;
    border-bottom: 1px solid var(--edge);
    background: var(--bg);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }
  .ws-head-left { display: flex; align-items: center; gap: 9px; min-width: 0; flex: 1; }
  .ws-icon-btn {
    width: 34px; height: 34px; border-radius: 10px;
    border: 1px solid var(--edge); background: rgba(255,255,255,0.06);
    color: var(--ink); display: grid; place-items: center;
    cursor: pointer; flex-shrink: 0; font-size: 16px;
  }
  .ws-icon-btn:hover { background: rgba(255,255,255,0.14); }
  .ws-title { font-size: 16px; font-weight: 700; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .ws-subtitle { font-size: 11px; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

  .scroll-box {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    overflow-x: hidden;
    overscroll-behavior: contain;
    -webkit-overflow-scrolling: touch;
    padding: 14px 14px calc(36px + env(safe-area-inset-bottom));
  }
  .ws-stack { display: flex; flex-direction: column; gap: 11px; width: 100%; }
  .ws-stack > * { flex-shrink: 0; }

  /* 7大功能宫格 */
  .ws-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
  .ws-tile {
    display: flex; flex-direction: column; align-items: flex-start; gap: 5px;
    padding: 13px 13px; border-radius: var(--rad);
    background: var(--card); border: 1px solid var(--edge);
    text-align: left; cursor: pointer; touch-action: manipulation;
    transition: background 0.15s ease, border-color 0.15s ease, transform 0.12s ease;
  }
  .ws-tile:hover { background: var(--card-hi); border-color: rgba(183, 158, 255, 0.42); }
  .ws-tile:active { transform: scale(0.98); }
  .ws-tile.wide { grid-column: 1 / -1; flex-direction: row; align-items: center; justify-content: space-between; }
  .ws-tile-ico { font-size: 20px; line-height: 1; }
  .ws-tile-name { font-size: 14px; font-weight: 700; color: #fff; }
  .ws-tile-desc { font-size: 11.5px; color: var(--muted); line-height: 1.42; }

  .ws-sec-head {
    display: flex; align-items: center; justify-content: space-between; gap: 8px;
    font-size: 12.5px; font-weight: 600; color: var(--ink); padding: 2px 2px 0;
  }
  .ws-sub { font-size: 11.5px; font-weight: 400; color: var(--dim); }

  .ws-seg-2 { display: grid; grid-template-columns: repeat(2, 1fr); gap: 4px; padding: 4px; border-radius: 999px; background: var(--elev); border: 1px solid var(--edge); }
  .ws-seg-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; padding: 4px; border-radius: 999px; background: var(--elev); border: 1px solid var(--edge); }
  .ws-seg-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 3px; padding: 3px; border-radius: 999px; background: var(--elev); border: 1px solid var(--edge); }
  .ws-seg-4 .ws-seg-btn { font-size: 11.5px; padding: 0 2px; }
  .ws-seg-btn {
    height: 33px; border: none; border-radius: 999px; background: transparent;
    color: var(--muted); font-size: 12.5px; font-weight: 500; cursor: pointer; white-space: nowrap;
  }
  .ws-seg-btn.active { background: var(--acc); color: #fff; font-weight: 600; }

  .ws-card {
    border-radius: var(--rad); background: var(--card); border: 1px solid var(--edge);
    padding: 13px 14px;
  }
  .ws-card-list {
    border-radius: var(--rad); background: var(--card); border: 1px solid var(--edge); overflow: hidden;
  }
  .ws-list-row {
    display: flex; align-items: center; justify-content: space-between; gap: 10px;
    padding: 11px 13px; border-bottom: 1px solid var(--edge);
  }
  .ws-list-row:last-child { border-bottom: none; }
  .ws-row-main { flex: 1 1 0; min-width: 0; }
  .ws-row-title { font-size: 13.5px; color: var(--ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .ws-row-desc { font-size: 11px; color: var(--dim); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .ws-row-right { display: inline-flex; align-items: center; gap: 8px; flex-shrink: 0; }
  .ws-row-gap { display: flex; align-items: center; gap: 8px; }

  .ws-inp, .ws-sel, .ws-textarea {
    width: 100%; min-width: 0; padding: 8px 11px; border-radius: 10px;
    border: 1px solid var(--edge-s); background: rgba(255,255,255,0.06);
    color: #fff; font-size: 13px; outline: none;
  }
  .ws-inp:focus, .ws-sel:focus, .ws-textarea:focus { border-color: var(--acc-hi); }
  .ws-sel option { background: #181822; color: #f4f4fa; }
  .ws-textarea { min-height: 115px; resize: vertical; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; line-height: 1.5; }

  .ws-btn {
    height: 36px; padding: 0 13px; border-radius: 10px;
    border: 1px solid var(--edge-s); background: rgba(255,255,255,0.07);
    color: var(--ink); font-size: 12.5px; font-weight: 500;
    cursor: pointer; white-space: nowrap;
  }
  .ws-btn:hover { background: rgba(255,255,255,0.14); }
  .ws-btn.primary { background: var(--acc); border-color: transparent; color: #fff; font-weight: 600; }

  .ws-mini-pill {
    height: 26px; padding: 0 9px; border-radius: 999px;
    border: 1px solid var(--edge); background: rgba(255,255,255,0.06);
    color: var(--muted); font-size: 11px; cursor: pointer; white-space: nowrap;
  }
  .ws-mini-pill.active { background: var(--acc-soft); border-color: var(--acc-hi); color: #fff; }

  .ws-switch {
    position: relative; width: 42px; height: 24px; flex: 0 0 42px;
    border-radius: 999px; border: 1px solid rgba(255,255,255,0.16);
    background: rgba(255,255,255,0.16); padding: 0; cursor: pointer;
  }
  .ws-switch::after {
    content: ""; position: absolute; top: 2px; left: 2px;
    width: 18px; height: 18px; border-radius: 50%; background: #fff;
    transition: transform 0.16s ease;
  }
  .ws-switch.on { background: var(--acc); border-color: var(--acc-hi); }
  .ws-switch.on::after { transform: translateX(18px); }

  .ws-chip-row { display: flex; flex-wrap: wrap; gap: 6px; }
  .ws-chip {
    height: 27px; padding: 0 10px; border-radius: 999px;
    border: 1px solid var(--edge); background: rgba(255,255,255,0.06);
    color: var(--muted); font-size: 11.5px; cursor: pointer;
  }
  .ws-chip.active { background: var(--acc-soft); border-color: var(--acc-hi); color: #fff; font-weight: 600; }

  .ws-badge {
    display: inline-flex; align-items: center; padding: 2px 8px; border-radius: 999px;
    font-size: 11px; font-weight: 600; border: 1px solid var(--edge);
  }
  .ws-tip {
    padding: 9px 11px; border-radius: 10px;
    background: var(--acc-soft); border: 1px solid rgba(183, 158, 255, 0.28);
    font-size: 12px; color: #e8e2ff; line-height: 1.5;
  }
  .ws-empty { padding: 26px 14px; text-align: center; font-size: 12.5px; color: var(--dim); }

  /* Prompt Inspector */
  .ws-prompt-blk {
    border-radius: 12px; background: var(--deep); border: 1px solid var(--edge);
    overflow: hidden;
  }
  .ws-pblk-head {
    display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
    padding: 8px 11px; background: rgba(255,255,255,0.03); border-bottom: 1px solid var(--edge);
  }
  .ws-src-badge {
    font-size: 11px; font-weight: 600; padding: 2px 8px; border-radius: 6px;
    background: var(--acc-soft); color: #e4dcff;
  }
  .ws-src-badge.cat-plugin { background: rgba(244, 114, 182, 0.2); color: #fbcfe8; }
  .ws-src-badge.cat-worldinfo { background: rgba(34, 197, 94, 0.2); color: #bbf7d0; }
  .ws-src-badge.cat-character { background: rgba(56, 189, 248, 0.2); color: #bae6fd; }
  .ws-src-badge.cat-preset { background: rgba(251, 191, 36, 0.2); color: #fde68a; }
  .ws-src-badge.cat-an { background: rgba(251, 146, 60, 0.2); color: #fed7aa; }
  .ws-pblk-body {
    padding: 9px 11px; font-size: 12px; line-height: 1.6; color: var(--ink);
    white-space: pre-wrap; word-break: break-word; max-height: 240px; overflow-y: auto;
  }
  .ws-mark { background: #facc15; color: #111; border-radius: 3px; padding: 0 2px; font-weight: 600; }

  .ws-tok-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
  .ws-tok-box {
    padding: 10px 12px; border-radius: 12px; background: var(--card); border: 1px solid var(--edge);
  }
  .ws-tok-k { font-size: 11px; color: var(--dim); }
  .ws-tok-v { font-size: 18px; font-weight: 700; color: #fff; margin-top: 2px; font-variant-numeric: tabular-nums; }

  .ws-code {
    padding: 10px 12px; border-radius: 10px; background: var(--deep); border: 1px solid var(--edge);
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    font-size: 12px; line-height: 1.6; color: #e2e0f6;
    white-space: pre-wrap; word-break: break-word; max-height: 240px; overflow-y: auto;
  }

  /* Dropzone */
  .ws-dropzone {
    padding: 24px 16px; border-radius: var(--rad);
    border: 1.5px dashed rgba(183, 158, 255, 0.45);
    background: rgba(134, 104, 235, 0.08);
    text-align: center; cursor: pointer;
    transition: background 0.15s ease, border-color 0.15s ease;
  }
  .ws-dropzone:hover, .ws-dropzone.drag { background: rgba(134, 104, 235, 0.18); border-color: var(--acc-hi); }

  /* Skin Grid */
  .ws-skin-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .ws-skin-btn {
    display: flex; align-items: center; gap: 8px; padding: 10px 12px;
    border-radius: 11px; border: 1px solid var(--edge); background: var(--card);
    color: var(--ink); font-size: 12.5px; cursor: pointer; text-align: left;
  }
  .ws-skin-btn.active { background: var(--acc-soft); border-color: var(--acc-hi); color: #fff; font-weight: 600; }
  .ws-skin-dot { width: 13px; height: 13px; border-radius: 50%; flex-shrink: 0; border: 1px solid rgba(255,255,255,0.4); }

  /* Steps & Guide Accordion */
  .ws-step-list { display: flex; flex-direction: column; gap: 8px; margin-top: 8px; }
  .ws-step { display: flex; align-items: flex-start; gap: 8px; font-size: 12px; color: var(--muted); line-height: 1.55; }
  .ws-step > span {
    width: 20px; height: 20px; border-radius: 50%; flex-shrink: 0;
    background: var(--acc-soft); color: var(--acc-hi); font-size: 11px; font-weight: 700;
    display: grid; place-items: center; margin-top: 1px;
  }
  .ws-acc-head {
    width: 100%; padding: 12px 14px; border: none; background: transparent;
    display: flex; align-items: center; justify-content: space-between; gap: 10px;
    cursor: pointer;
  }
  .ws-acc-body {
    padding: 0 14px 13px; border-top: 1px dashed var(--edge); padding-top: 10px;
    font-size: 12.5px; color: var(--muted); line-height: 1.65;
  }
  code {
    background: rgba(255,255,255,0.08); padding: 1px 5px; border-radius: 5px;
    font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11.5px; color: #e4dcff;
  }

  @supports (-webkit-touch-callout: none) {
    @media (max-width: 600px) {
      .ws-inp, .ws-sel, .ws-textarea { font-size: 16px; }
    }
  }
`;

const PAGE_META = {
  home: { title: '✦ 透镜工坊 (Lens OS)', sub: '独立前端工具箱 · 100% 保留 ☰ 原版中控台' },
  guide: { title: '01 · 新手 & 平台迁移指南', sub: '网页端 1 对 1 对照 · 写卡/世界书教程 · 报错与 Termux · 词典' },
  inspector: { title: '02 · 提示词透视 & AI 原始回复', sub: '关键词搜索、来源插件归属、原生思维链与全量 Token' },
  importer: { title: '03 · 智能导入 & 内置预设', sub: '文件指纹识别导入 + 自选安装某猫原味 / 喵-v10 预设' },
  assets: { title: '04 · 资产绑定与批量清理', sub: '预设/角色卡绑定一键删 · 智能匹配 · 无主世界书扫描 · 批量删除' },
  menus: { title: '05 · 酒馆菜单自选', sub: '自由显示、隐藏或置顶 ≡ 与 🪄 菜单项' },
  theme: { title: '06 · 插件美化 & AI 开发文档', sub: '5 套内置皮肤、自定义 CSS 注入与 THEME_GUIDE.md' },
  updates: { title: '07 · 版本更新与一键升级', sub: '自动检测新版本、原地一键更新与更新日志' },
};

export function initWorkshop(modules) {
  const P = getHostWindow();
  const D = P.document;
  let hostEl = null;
  let shadow = null;
  let currentPage = 'home';
  let pageState = {};

  function fitViewport() {
    if (!hostEl) return;
    const v = P.visualViewport;
    const w = Math.round((v && v.width) || P.innerWidth || 390);
    const h = Math.round((v && v.height) || P.innerHeight || 700);
    const ox = Math.round((v && v.offsetLeft) || 0);
    const oy = Math.round((v && v.offsetTop) || 0);
    hostEl.style.left = `${ox}px`;
    hostEl.style.top = `${oy}px`;
    hostEl.style.width = `${w}px`;
    hostEl.style.height = `${h}px`;
  }

  function renderPage() {
    if (!shadow) return;
    const meta = PAGE_META[currentPage] || PAGE_META.home;
    const isHome = currentPage === 'home';

    shadow.innerHTML = `
      <style>${WORKSHOP_CSS}</style>
      <div class="ws-root" id="ws-backdrop">
        <section class="ws-shell" role="dialog" aria-label="${escHtml(meta.title)}">
          <header class="ws-head">
            <div class="ws-head-left">
              ${isHome ? '' : '<button type="button" class="ws-icon-btn" id="ws-back" title="返回工坊主页">‹</button>'}
              <div style="min-width:0;">
                <div class="ws-title">${escHtml(meta.title)}</div>
                <div class="ws-subtitle">${escHtml(meta.sub)}</div>
              </div>
            </div>
            <button type="button" class="ws-icon-btn" id="ws-close" title="关闭">×</button>
          </header>
          <div class="scroll-box">
            <div class="ws-stack" id="ws-body"></div>
          </div>
        </section>
      </div>
    `;

    registerShadowRoot(shadow);

    shadow.querySelector('#ws-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'ws-backdrop') closeWorkshop();
    });
    shadow.querySelector('#ws-close').addEventListener('click', closeWorkshop);
    const backBtn = shadow.querySelector('#ws-back');
    if (backBtn) backBtn.addEventListener('click', () => { currentPage = 'home'; pageState = {}; renderPage(); });

    const body = shadow.querySelector('#ws-body');
    if (currentPage === 'home') {
      const turnCnt = modules.promptInspector ? modules.promptInspector.getHistory().length : 0;
      const updSt = modules.updateChecker ? modules.updateChecker.getState() : { currentVersion: '2.7.0', hasUpdate: false, latestVersion: '' };
      body.innerHTML = `
        <div class="ws-grid">
          <button type="button" class="ws-tile wide" data-go="guide" style="background:linear-gradient(105deg,var(--acc-soft),var(--card));border-color:rgba(183,158,255,0.4);">
            <div>
              <div class="ws-tile-name">📖 01 · 新手 & 网页端迁移保姆指南</div>
              <div class="ws-tile-desc" style="margin-top:3px;">网页端/某猫对照表 · $指令/写卡/世界书教程 · 常见报错与 Termux 后台</div>
            </div>
            <span style="font-size:18px;color:var(--acc-hi);">›</span>
          </button>

          <button type="button" class="ws-tile" data-go="inspector">
            <div class="ws-tile-ico">🔍</div>
            <div class="ws-tile-name">02 · 提示词与原文透视</div>
            <div class="ws-tile-desc">搜关键词、标预设/插件来源、看原生思维链与全量 Token（已捕获 ${turnCnt} 轮）</div>
          </button>

          <button type="button" class="ws-tile" data-go="importer">
            <div class="ws-tile-ico">📥</div>
            <div class="ws-tile-name">03 · 智能导入 & 预设</div>
            <div class="ws-tile-desc">识别 PNG/JSON/ZIP 自动导入，内置可选「某猫原味」「喵-v10」预设</div>
          </button>

          <button type="button" class="ws-tile wide" data-go="assets" style="background:linear-gradient(105deg,rgba(134,104,235,0.14),rgba(255,255,255,0.03));border-color:rgba(183,158,255,0.34);">
            <div>
              <div class="ws-tile-name">🗂️ 04 · 资产绑定与批量清理中心</div>
              <div class="ws-tile-desc" style="margin-top:3px;">预设↔正则 / 角色卡↔世界书↔正则绑定与一键连带删除 · 智能匹配 · 扫描无主世界书 · 批量删预设/世界书/正则/插件</div>
            </div>
            <span style="font-size:18px;color:var(--acc-hi);">›</span>
          </button>

          <button type="button" class="ws-tile" data-go="menus">
            <div class="ws-tile-ico">🎛️</div>
            <div class="ws-tile-name">05 · 酒馆菜单自选</div>
            <div class="ws-tile-desc">自由显示、隐藏或置顶左下角 ≡ 与 🪄 里的任意功能与第三方插件</div>
          </button>

          <button type="button" class="ws-tile" data-go="theme">
            <div class="ws-tile-ico">🎨</div>
            <div class="ws-tile-name">06 · 插件美化 & 文档</div>
            <div class="ws-tile-desc">5 套皮肤一键切、自定义 CSS 与 AI 皮肤开发文档</div>
          </button>

          <button type="button" class="ws-tile wide" data-go="updates">
            <div>
              <div class="ws-tile-name">🚀 07 · 版本更新与推送中心 ${updSt.hasUpdate ? `<span class="ws-badge" style="margin-left:6px;color:#fecdd3;border-color:rgba(244,63,94,0.5);background:rgba(244,63,94,0.22);">NEW v${escHtml(updSt.latestVersion)}</span>` : ''}</div>
              <div class="ws-tile-desc" style="margin-top:3px;">当前 v${escHtml(updSt.currentVersion)} · 一键在线检测并拉取最新更新，查看完整更新日志</div>
            </div>
            <span style="font-size:18px;color:var(--acc-hi);">›</span>
          </button>
        </div>
        <div class="ws-tip">
          ✦ 提示：聊天页右上角 <b>☰ 三条横杠</b> 100% 维持原版中控台（总控 / 世界与正则 / 设置）；底部 <b>✦ 样式</b> 维持原版阅读排版美化面板，互不干扰。
        </div>
      `;
      body.querySelectorAll('[data-go]').forEach((b) => {
        b.addEventListener('click', () => {
          currentPage = b.getAttribute('data-go');
          pageState = {};
          renderPage();
        });
      });
    } else {
      const pageToModKey = {
        menus: 'menuCustomizer',
        inspector: 'promptInspector',
        theme: 'themeStudio',
        importer: 'smartImporter',
        assets: 'assetManager',
        guide: 'newbieGuide',
        updates: 'updateChecker',
      };
      const modKey = pageToModKey[currentPage];
      const existingMod = modKey ? modules[modKey] : null;
      if (existingMod && typeof existingMod.renderPanel === 'function') {
        existingMod.renderPanel(body, pageState);
      } else if (modules.ensure && typeof modules.ensure[currentPage] === 'function') {
        const expectedPage = currentPage;
        body.innerHTML = '<div class="ws-empty">正在按需加载模块…</div>';
        modules.ensure[currentPage]().then((loaded) => {
          if (!shadow || currentPage !== expectedPage || !body.isConnected) return;
          if (loaded && typeof loaded.renderPanel === 'function') {
            body.innerHTML = '';
            loaded.renderPanel(body, pageState);
          } else {
            body.innerHTML = '<div class="ws-empty">模块加载失败，请刷新页面后重试</div>';
          }
        });
      }
    }
  }

  function openWorkshop(page = 'home', state = {}) {
    currentPage = PAGE_META[page] ? page : 'home';
    pageState = state || {};
    if (!hostEl) {
      hostEl = D.createElement('div');
      hostEl.id = 'lens-os-workshop-host';
      hostEl.style.cssText = 'position:fixed!important;left:0;top:0;width:100vw;height:100dvh;z-index:2147483645!important;isolation:isolate!important;pointer-events:none!important;';
      D.body.appendChild(hostEl);
      shadow = hostEl.attachShadow({ mode: 'open' });
    }
    fitViewport();
    renderPage();
  }

  function closeWorkshop() {
    if (shadow) unregisterShadowRoot(shadow);
    if (hostEl) { hostEl.remove(); hostEl = null; shadow = null; }
  }

  P.addEventListener('resize', fitViewport);
  if (P.visualViewport) {
    P.visualViewport.addEventListener('resize', fitViewport);
    P.visualViewport.addEventListener('scroll', fitViewport);
  }
  D.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && hostEl) {
      if (currentPage !== 'home') { currentPage = 'home'; pageState = {}; renderPage(); }
      else closeWorkshop();
    }
  });

  return { openWorkshop, closeWorkshop };
}
