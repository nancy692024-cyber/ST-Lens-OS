/* Lens OS Module: Core Lens (100% preserved from 透镜_全局脚本_v4.4) */
export function initCoreLens() {


  function findHostWindow() {
    const candidates = [];
    const add = (w) => {
      if (w && !candidates.includes(w)) candidates.push(w);
    };
    try { add(window.parent); } catch (_) {}
    try { add(window.top); } catch (_) {}
    add(window);
    for (const w of candidates) {
      try {
        if (w.document && (w.document.getElementById('chat') || w.document.getElementById('sheld'))) {
          return w;
        }
      } catch (_) {}
    }
    return candidates[0] || window;
  }

  function startLens() {
    const P = findHostWindow();
    const D = P.document;
    if (!P || !D || !D.body) return;

    const INSTANCE = '__mufyStudioV42';

    // 清理旧版残留
    ['__mufyV2Cleanup', '__mufyV3Cleanup', '__mufyV4Cleanup', '__mufyV41Cleanup'].forEach((fnName) => {
      if (typeof P[fnName] === 'function') {
        try { P[fnName](); } catch (_) {}
      }
    });
    if (P[INSTANCE] && typeof P[INSTANCE].destroy === 'function') {
      try { P[INSTANCE].destroy(); } catch (_) {}
    }

    const STORAGE_KEY = 'mufy_immersive_v4_prefs';
    const LEGACY_V3_KEY = 'mufy_immersive_v3_prefs';

    const FONT_PRESETS = {
      system: {
        label: '系统无衬线（清冷百搭）',
        family: '"PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", sans-serif',
        url: ''
      },
      wenyuan_serif: {
        label: '文渊宋体（文艺小说感）',
        family: '"WenYuan Serif SC VF", "WenYuan Serif SC", "Songti SC", "SimSun", serif',
        url: 'https://fontsapi.zeoseven.com/415/main/result.css'
      },
      lxgw_wenkai: {
        label: '霞鹜文楷（温润手写风）',
        family: '"LXGW WenKai", "Kaiti SC", "STKaiti", serif',
        url: 'https://fontsapi.zeoseven.com/292/main/result.css'
      },
      source_serif: {
        label: '思源宋体（杂志书卷风）',
        family: '"Source Han Serif SC", "Noto Serif SC", "Songti SC", serif',
        url: 'https://fontsapi.zeoseven.com/285/main/result.css'
      },
      songti: {
        label: '典雅宋体（本地衬线）',
        family: '"Songti SC", "Noto Serif SC", "STSong", "SimSun", serif',
        url: ''
      },
      kaiti: {
        label: '传统楷体（本地楷书）',
        family: '"Kaiti SC", "STKaiti", "KaiTi", serif',
        url: ''
      },
      mono: {
        label: '等宽终端风',
        family: '"JetBrains Mono", "SF Mono", "Menlo", "Consolas", monospace',
        url: ''
      },
      custom: {
        label: '自定义外部字体',
        family: '',
        url: ''
      }
    };

    const DEFAULT_PREFS = {
      useCharBg: true,
      bgFit: 'cover',
      customBgUrl: '',
      brightness: 62,
      bgOpacity: 100,
      clarity: 100,
      vignette: 32,
      posX: 50,
      posY: 22,
      bgZoom: 100,
      nativeBrightness: 55,
      nativeClarity: 90,
      charBgOverrides: {},

      headerStyle: 'glass',
      showNotice: true,
      noticeText: '♡ 谨记内容均由AI生成，请享受此刻的故事',
      customSubtitle: '',
      showInlineName: false,

      aiStyle: 'none',
      aiBgColor: '#121218',
      aiBgColor2: '#232038',
      aiBgAlpha: 0,
      aiBlur: 0,
      aiBorderAlpha: 14,
      aiRadius: 14,
      aiPad: 12,

      userStyle: 'bubble',
      userPreset: 'warm',
      userBgColor: '#8a7256',
      userBgColor2: '#4a4070',
      userTextColor: '#f8f8fb',
      userBorderColor: '#ffffff',
      userBgAlpha: 54,
      userBorderAlpha: 24,
      userBlur: 12,
      userRadius: 14,

      mainColor: '#eeeef4',
      italicColor: '#b6b9c4',
      textShadowAmt: 82,
      quoteStyle: 'pill',
      quoteColor: '#ffffff',
      quoteBgColor: '#ffffff',
      quoteBgAlpha: 12,
      quoteAccentColor: '#c4baff',
      quoteBold: false,

      cotStyle: 'pill',
      cotTitle: '✦ 思维深潜区',
      cotColor: '#e2e4f0',
      cotAccent: '#b4aeff',
      cotScale: 85,
      inputStyle: 'glass',
      animOn: true,
      qrOpen: false,

      indent2: false,
      userIndent2: false,
      fontPreset: 'system',
      customFontFamily: '',
      customFontUrl: '',
      fontSize: 15.5,
      lineHeight: 1.82,
      paraGap: 1.0,
      letterSpacing: 0.02,
      chatPx: 16,
      mesGap: 16,
      textAlign: 'justify',

      studioTall: false,
      showPreview: true
    };

    function loadPrefs() {
      try {
        const raw = P.localStorage.getItem(STORAGE_KEY);
        if (!raw) {
          const v3Raw = P.localStorage.getItem(LEGACY_V3_KEY);
          if (v3Raw) {
            const v3 = JSON.parse(v3Raw);
            const migrated = Object.assign({}, DEFAULT_PREFS, v3);
            if (v3.userPreset === 'wire') migrated.userStyle = 'wire';
            if (typeof v3.brightness === 'number') {
              migrated.brightness = Math.max(15, Math.min(100, Math.round(v3.brightness * 0.78)));
            }
            if (!migrated.charBgOverrides || typeof migrated.charBgOverrides !== 'object') {
              migrated.charBgOverrides = {};
            }
            return migrated;
          }
          return Object.assign({}, DEFAULT_PREFS, { charBgOverrides: {} });
        }
        const parsed = JSON.parse(raw);
        const merged = Object.assign({}, DEFAULT_PREFS, parsed);
        if (!merged.charBgOverrides || typeof merged.charBgOverrides !== 'object') {
          merged.charBgOverrides = {};
        }
        return merged;
      } catch (_) {
        return Object.assign({}, DEFAULT_PREFS, { charBgOverrides: {} });
      }
    }

    function savePrefs() {
      try {
        P.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
      } catch (_) {}
    }

    function hexToRgba(hex, alphaPct) {
      let h = String(hex || '#ffffff').replace('#', '').trim();
      if (h.length === 3) h = h.split('').map((c) => c + c).join('');
      if (h.length !== 6) h = 'ffffff';
      const r = parseInt(h.slice(0, 2), 16) || 0;
      const g = parseInt(h.slice(2, 4), 16) || 0;
      const b = parseInt(h.slice(4, 6), 16) || 0;
      const a = Math.max(0, Math.min(1, Number(alphaPct) / 100)).toFixed(2);
      return `rgba(${r}, ${g}, ${b}, ${a})`;
    }

    function cssString(s) {
      return '"' + Array.from(String(s || '')).map((c) => '\\' + c.codePointAt(0).toString(16) + ' ').join('') + '"';
    }

    function safeUrl(value) {
      if (typeof value !== 'string' || !value.trim()) return '';
      const trimmed = value.trim();
      if (/^\/(characters|backgrounds|thumbnail|user)\b/i.test(trimmed)) {
        try { return new URL(trimmed, P.location.href).href; } catch (_) { return trimmed; }
      }
      try {
        const u = new URL(trimmed, P.location.href);
        if (['http:', 'https:', 'blob:', 'data:'].includes(u.protocol)) return u.href;
      } catch (_) {}
      return '';
    }

    function escHtml(str) {
      return String(str || '').replace(/[&<>"']/g, (s) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
      }[s]));
    }

    function getSTContext() {
      try {
        const st = P.SillyTavern || window.SillyTavern;
        return st && typeof st.getContext === 'function' ? st.getContext() : null;
      } catch (_) {
        return null;
      }
    }

    function notify(msg, isError) {
      try {
        const t = P.toastr || window.toastr;
        if (t) {
          if (isError && t.error) t.error(msg, '透镜');
          else if (!isError && t.info) t.info(msg, '透镜');
        }
      } catch (_) {}
    }

    function calcPct(val, min, max) {
      const span = Number(max) - Number(min);
      if (!span) return '0%';
      const pct = Math.max(0, Math.min(100, ((Number(val) - Number(min)) / span) * 100));
      return `${pct.toFixed(1)}%`;
    }

    function updateSliderFill(inp) {
      if (!inp) return;
      inp.style.setProperty('--fill', calcPct(inp.value, inp.min, inp.max));
    }

    let prefs = loadPrefs();
    let dead = false;
    let currentWho = null;
    let lastHeaderSig = '';
    let lastApiLabel = '';
    let activePanelTab = 'bubble';
    let activeApiTab = 'profiles';
    let apiSearchText = '';

    // 三个独立 Shadow DOM 宿主
    let studioHost = null;
    let studioShadow = null;
    let bgHost = null;
    let bgShadow = null;
    let apiHost = null;
    let apiShadow = null;
    let historyHost = null;
    let historyShadow = null;

    // 背景加载状态
    let activeBgCandidatesKey = '';
    let displayedBgUrl = '';
    let bgLoadEpoch = 0;
    let cancelBgLoad = null;
    let bgStatusText = '';
    let bgIsError = false;
    const imageSizes = new Map();
    const cleanupFns = [];

    const bind = (el, ev, fn, opts) => {
      if (!el) return;
      el.addEventListener(ev, fn, opts);
      cleanupFns.push(() => {
        try { el.removeEventListener(ev, fn, opts); } catch (_) {}
      });
    };

    const isMobile = () => P.matchMedia('(max-width: 600px)').matches;

    function getResolvedFontFamily() {
      const fp = FONT_PRESETS[prefs.fontPreset] || FONT_PRESETS.system;
      if (prefs.fontPreset === 'custom') {
        const customName = (prefs.customFontFamily || '').trim();
        const isDirect = /\.(woff2?|ttf|otf)(\?.*)?$/i.test((prefs.customFontUrl || '').trim());
        if (customName) return `${customName}, "PingFang SC", sans-serif`;
        if (isDirect) return '"LensCustomFont", "PingFang SC", sans-serif';
        return FONT_PRESETS.system.family;
      }
      return fp.family;
    }

    // ---------- 1. 宿主页面样式 ----------
    const HOST_STYLE_ID = 'mufy-v42-host-style';
    const oldHostStyle = D.getElementById(HOST_STYLE_ID);
    if (oldHostStyle) oldHostStyle.remove();
    const hostStyleEl = D.createElement('style');
    hostStyleEl.id = HOST_STYLE_ID;
    hostStyleEl.textContent = `
      #mufy-bg-layer {
        position: fixed;
        left: 0;
        top: 0;
        width: 100vw;
        height: 100vh;
        height: 100dvh;
        z-index: 3;
        pointer-events: none;
        overflow: hidden;
        background: #0c0c10;
        isolation: isolate;
      }
      #mufy-bg-layer[hidden] { display: none !important; }
      #mufy-bg-layer .mufy-scene { position: absolute; inset: 0; overflow: hidden; }
      #mufy-bg-layer .mufy-mist {
        position: absolute;
        inset: -48px;
        background-position: center;
        background-size: cover;
        filter: blur(30px) brightness(0.58);
        display: none;
      }
      #mufy-bg-layer .mufy-picture {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
      }
      #mufy-bg-layer .mufy-shade {
        position: absolute;
        inset: 0;
        background: #000000;
        pointer-events: none;
        opacity: 0.35;
      }
      #mufy-bg-vignette {
        position: fixed;
        inset: 0;
        z-index: 4;
        pointer-events: none;
        transition: background 0.12s linear;
      }
      #mufy-bg-vignette[hidden] { display: none !important; }

      #mufy-top-stack {
        position: fixed;
        top: 0;
        left: 50%;
        transform: translateX(-50%);
        width: var(--mufy-width, min(var(--sheldWidth, 100vw), 100vw));
        z-index: 2900;
        pointer-events: none;
        transition: top 0.2s ease;
        font-family: var(--mufy-font, "PingFang SC", sans-serif);
      }
      body.mufy-topbar-open #mufy-top-stack {
        top: var(--mufy-topbar-h, 40px);
      }
      body:has(#chat .welcomePanel) #mufy-top-stack,
      body.mufy-drawer-open #mufy-top-stack,
      body:has(#top-settings-holder .drawer-icon.openIcon) #mufy-top-stack,
      body:has(#top-settings-holder .drawer-content.openDrawer) #mufy-top-stack,
      body:has(#left-nav-panel.openDrawer) #mufy-top-stack,
      body:has(#right-nav-panel.openDrawer) #mufy-top-stack {
        display: none !important;
        opacity: 0 !important;
        visibility: hidden !important;
        pointer-events: none !important;
      }

      #mufy-header {
        box-sizing: border-box;
        height: var(--mufy-header-h, 54px);
        padding: 6px 10px 6px 6px;
        display: flex;
        align-items: center;
        gap: 8px;
        pointer-events: auto !important;
        background: linear-gradient(to bottom, rgba(14, 14, 20, 0.9) 0%, rgba(14, 14, 20, 0.68) 100%);
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      }

      .mufy-icon-btn {
        width: 35px;
        height: 35px;
        flex: 0 0 35px;
        border-radius: 10px;
        border: 1px solid rgba(255, 255, 255, 0.13);
        background: rgba(255, 255, 255, 0.07);
        color: rgba(242, 243, 250, 0.94);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        padding: 0;
        margin: 0;
        pointer-events: auto !important;
        touch-action: manipulation;
        -webkit-tap-highlight-color: transparent;
        transition: background-color 0.16s ease, border-color 0.16s ease, transform 0.12s ease;
      }
      .mufy-icon-btn * { pointer-events: none !important; }
      .mufy-icon-btn:hover,
      .mufy-icon-btn.active {
        background: rgba(168, 156, 255, 0.28);
        border-color: rgba(196, 186, 255, 0.54);
        color: #ffffff;
      }
      .mufy-icon-btn:active { transform: scale(0.92); }
      .mufy-icon-btn svg {
        width: 17px;
        height: 17px;
        stroke: currentColor;
        fill: none;
        stroke-width: 1.9;
        stroke-linecap: round;
        stroke-linejoin: round;
      }

      #mufy-back-btn {
        background: transparent;
        border-color: transparent;
        width: 32px;
        flex-basis: 32px;
      }
      #mufy-back-btn:hover { background: rgba(255, 255, 255, 0.1); }

      #mufy-avatar-box {
        width: 38px;
        height: 38px;
        flex: 0 0 38px;
        border-radius: 10px;
        padding: 1.5px;
        border: 1px solid rgba(255, 255, 255, 0.24);
        background: rgba(255, 255, 255, 0.06);
        overflow: hidden;
        box-sizing: border-box;
        cursor: pointer;
        pointer-events: auto !important;
      }
      #mufy-avatar-img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        border-radius: 8px;
        display: block;
        pointer-events: none;
      }
      #mufy-char-meta {
        flex: 1 1 0;
        min-width: 0;
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 2px;
        cursor: pointer;
        pointer-events: auto !important;
      }
      #mufy-char-meta * { pointer-events: none; }
      #mufy-char-name {
        font-size: var(--mufy-ui-lg, 15px);
        font-weight: 600;
        color: #f6f6fc;
        line-height: 1.25;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      #mufy-char-sub {
        font-size: var(--mufy-ui-sm, 11px);
        color: rgba(214, 216, 228, 0.78);
        line-height: 1.2;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      #mufy-header-actions {
        display: flex;
        align-items: center;
        gap: 6px;
        flex: 0 0 auto;
      }

      #mufy-notice-bar {
        box-sizing: border-box;
        height: var(--mufy-notice-h, 32px);
        padding: 4px 12px;
        display: flex;
        align-items: center;
        justify-content: center;
        pointer-events: auto !important;
        background: rgba(14, 14, 20, 0.56);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        border-bottom: 1px solid rgba(255, 255, 255, 0.06);
      }
      #mufy-notice-bar.mufy-hidden { display: none !important; }
      #mufy-notice-pill {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        max-width: 100%;
        color: rgba(232, 234, 244, 0.86);
        font-size: var(--mufy-ui-sm, 11.5px);
      }
      #mufy-notice-text { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      #mufy-notice-close {
        background: none;
        border: none;
        color: rgba(232, 234, 244, 0.72);
        font-size: 16px;
        line-height: 1;
        padding: 2px 5px;
        cursor: pointer;
        pointer-events: auto !important;
      }

      #mufy-api-row {
        order: 1;
        position: relative;
        z-index: 30;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        width: 100%;
        padding: 0 2px;
        box-sizing: border-box;
        pointer-events: auto !important;
      }
      .mufy-api-left,
      .mufy-api-right {
        display: flex;
        align-items: center;
        gap: 6px;
        min-width: 0;
      }
      .mufy-api-left { flex: 1 1 auto; }
      .mufy-api-right { flex: 0 0 auto; }
      .mufy-pill-btn {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        min-height: 31px;
        padding: 5px 11px;
        border-radius: 999px;
        background: linear-gradient(110deg, rgba(34, 34, 46, 0.84), rgba(20, 20, 28, 0.74));
        backdrop-filter: blur(14px);
        -webkit-backdrop-filter: blur(14px);
        border: 1px solid rgba(255, 255, 255, 0.16);
        color: rgba(244, 245, 252, 0.94);
        font-family: var(--mufy-font, "PingFang SC", sans-serif);
        font-size: var(--mufy-ui-sm, 12px);
        line-height: 1.1;
        white-space: nowrap;
        cursor: pointer;
        pointer-events: auto !important;
        touch-action: manipulation;
        -webkit-tap-highlight-color: transparent;
        box-shadow: 0 3px 12px rgba(0, 0, 0, 0.3);
        transition: background-color 0.16s ease, border-color 0.16s ease, transform 0.12s ease;
      }
      .mufy-pill-btn * { pointer-events: none !important; }
      .mufy-pill-btn:hover,
      .mufy-pill-btn.active {
        background: rgba(168, 156, 255, 0.3);
        border-color: rgba(196, 186, 255, 0.54);
        color: #ffffff;
      }
      .mufy-pill-btn:active { transform: scale(0.94); }
      #mufy-api-pill { max-width: min(210px, 48vw); }
      #mufy-api-pill-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

      #mufy-studio-host-v42,
      #mufy-bg-host-v43,
      #mufy-api-host-v42,
      #mufy-history-host-v45 {
        position: fixed !important;
        left: var(--mufy-vp-left, 0px) !important;
        top: var(--mufy-vp-top, 0px) !important;
        width: var(--mufy-vp-w, 100vw) !important;
        height: var(--mufy-vp-h, 100dvh) !important;
        z-index: 2147483000 !important;
        isolation: isolate !important;
        pointer-events: none !important;
      }

      #mufy-ext-menu-v42 {
        align-items: center !important;
        gap: 10px;
      }
    `;
    D.head.appendChild(hostStyleEl);

    const NATIVE_BG_STYLE_ID = 'mufy-v42-native-bg-style';
    const oldNativeStyle = D.getElementById(NATIVE_BG_STYLE_ID);
    if (oldNativeStyle) oldNativeStyle.remove();
    const nativeBgStyleEl = D.createElement('style');
    nativeBgStyleEl.id = NATIVE_BG_STYLE_ID;
    D.head.appendChild(nativeBgStyleEl);

    const CUSTOM_FONT_STYLE_ID = 'mufy-v42-custom-font-style';
    const oldCustomFontStyle = D.getElementById(CUSTOM_FONT_STYLE_ID);
    if (oldCustomFontStyle) oldCustomFontStyle.remove();
    const customFontStyleEl = D.createElement('style');
    customFontStyleEl.id = CUSTOM_FONT_STYLE_ID;
    D.head.appendChild(customFontStyleEl);

    // Shadow DOM 统一样式
    const SHADOW_PANEL_CSS = `
      :host {
        all: initial;
        color-scheme: dark;
        font-family: var(--mufy-font, "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif);
        color: #f2f2fa;
        font-size: 13.5px;
        line-height: 1.45;
      }
      *, *::before, *::after { box-sizing: border-box; }
      [hidden] { display: none !important; }
      button, input, select { font: inherit; }

      .veil {
        position: absolute;
        inset: 0;
        display: flex;
        align-items: flex-start;
        justify-content: flex-end;
        padding: 64px 14px 16px;
        background: transparent;
        pointer-events: none;
      }
      .backdrop-tap {
        position: absolute;
        inset: 0;
        background: transparent;
        pointer-events: auto;
      }

      .panel {
        position: relative;
        z-index: 2;
        pointer-events: auto;
        width: min(404px, 100%);
        max-height: 100%;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        border-radius: 18px;
        background: rgba(17, 17, 24, 0.95);
        backdrop-filter: blur(22px);
        -webkit-backdrop-filter: blur(22px);
        border: 1px solid rgba(255, 255, 255, 0.16);
        box-shadow: 0 18px 52px rgba(0, 0, 0, 0.72);
        transition: opacity 0.14s ease, height 0.2s ease, max-height 0.2s ease;
      }
      .panel.peeking { opacity: 0.24; }

      /* ========== 顶部极简快捷浮卡（完全参考参考图紧凑布局，绝不裁切、一屏全显） ========== */
      .quick-bg-veil {
        align-items: flex-start;
        justify-content: center;
        padding: 62px 16px 16px;
      }
      .quick-bg-card {
        position: relative;
        z-index: 2;
        pointer-events: auto;
        width: min(268px, 78vw);
        height: auto;
        overflow: visible;
        border-radius: 16px;
        padding: 15px 17px 14px;
        background: linear-gradient(155deg, rgba(30, 29, 42, 0.92), rgba(18, 18, 26, 0.94));
        backdrop-filter: blur(20px);
        -webkit-backdrop-filter: blur(20px);
        border: 1px solid rgba(255, 255, 255, 0.14);
        box-shadow: 0 14px 40px rgba(0, 0, 0, 0.62), inset 0 1px 0 rgba(255, 255, 255, 0.08);
        display: flex;
        flex-direction: column;
        gap: 14px;
        transition: opacity 0.14s ease;
      }
      .quick-bg-card.peeking { opacity: 0.32; }

      /* ========== 右上角 💬 历史对话：右侧滑出侧边栏 & 可拖动悬浮窗（一键切换） ========== */
      .hist-veil {
        position: absolute;
        inset: 0;
        display: flex;
        pointer-events: none;
      }
      .hist-veil.mode-sidebar {
        justify-content: flex-end;
        align-items: stretch;
        padding: 0;
        background: rgba(0, 0, 0, 0.46);
        backdrop-filter: blur(3px);
        -webkit-backdrop-filter: blur(3px);
      }
      .hist-veil.mode-float {
        justify-content: center;
        align-items: center;
        padding: max(16px, env(safe-area-inset-top)) 12px max(16px, env(safe-area-inset-bottom));
        background: rgba(0, 0, 0, 0.34);
      }

      @keyframes lensHistSlideIn {
        from { transform: translateX(26px); opacity: 0.2; }
        to { transform: translateX(0); opacity: 1; }
      }
      @keyframes lensHistPopIn {
        from { transform: scale(0.95); opacity: 0.2; }
        to { transform: scale(1); opacity: 1; }
      }

      .hist-drawer {
        position: relative;
        z-index: 3;
        pointer-events: auto;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        background: rgba(11, 11, 16, 0.96);
        backdrop-filter: blur(24px);
        -webkit-backdrop-filter: blur(24px);
        color: #f2f2fa;
        font-family: var(--mufy-font, "PingFang SC", sans-serif);
      }
      .hist-veil.mode-sidebar .hist-drawer {
        width: min(318px, 84vw);
        height: 100%;
        border-left: 1px solid rgba(255, 255, 255, 0.11);
        box-shadow: -16px 0 46px rgba(0, 0, 0, 0.78);
        padding-top: env(safe-area-inset-top);
        padding-bottom: env(safe-area-inset-bottom);
        animation: lensHistSlideIn 0.2s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .hist-veil.mode-float .hist-drawer {
        position: fixed;
        width: min(352px, 92vw);
        height: min(540px, 74dvh);
        max-height: calc(100% - 24px);
        border-radius: 18px;
        border: 1px solid rgba(255, 255, 255, 0.15);
        box-shadow: 0 22px 62px rgba(0, 0, 0, 0.84), inset 0 1px 0 rgba(255, 255, 255, 0.07);
        animation: lensHistPopIn 0.18s cubic-bezier(0.22, 1, 0.36, 1);
      }

      .hist-head {
        flex: 0 0 auto;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 12px 12px 9px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        user-select: none;
      }
      .hist-veil.mode-float .hist-head {
        cursor: grab;
        touch-action: none;
      }
      .hist-veil.mode-float .hist-head:active { cursor: grabbing; }

      .hist-title-left {
        display: flex;
        align-items: center;
        gap: 7px;
        min-width: 0;
      }
      .hist-mini-av {
        width: 24px;
        height: 24px;
        border-radius: 50%;
        object-fit: cover;
        flex-shrink: 0;
        border: 1px solid rgba(255, 255, 255, 0.18);
        background: rgba(255, 255, 255, 0.06);
      }
      .hist-title-txt {
        font-size: 14px;
        font-weight: 700;
        color: #ffffff;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .hist-cnt {
        flex-shrink: 0;
        padding: 1px 6px;
        border-radius: 999px;
        background: rgba(134, 104, 235, 0.22);
        border: 1px solid rgba(183, 158, 255, 0.35);
        color: #dfd4ff;
        font-size: 10.5px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }
      .hist-head-right {
        display: flex;
        align-items: center;
        gap: 5px;
        flex-shrink: 0;
      }
      .hist-mode-btn {
        height: 26px;
        padding: 0 9px;
        border-radius: 999px;
        border: 1px solid rgba(255, 255, 255, 0.13);
        background: rgba(255, 255, 255, 0.06);
        color: rgba(232, 234, 248, 0.9);
        font-size: 11px;
        font-weight: 500;
        cursor: pointer;
        white-space: nowrap;
        touch-action: manipulation;
      }
      .hist-mode-btn:hover { background: rgba(168, 156, 255, 0.22); border-color: rgba(186, 176, 255, 0.42); color: #fff; }
      .hist-x-btn {
        width: 28px;
        height: 28px;
        border-radius: 50%;
        border: 1px solid rgba(255, 255, 255, 0.12);
        background: rgba(255, 255, 255, 0.06);
        color: #ffffff;
        font-size: 16px;
        line-height: 1;
        cursor: pointer;
        display: grid;
        place-items: center;
        touch-action: manipulation;
      }
      .hist-x-btn:hover { background: rgba(255, 255, 255, 0.14); }

      /* 快捷 4 胶囊工具栏 */
      .hist-tools {
        flex: 0 0 auto;
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 5px;
        padding: 8px 10px 6px;
      }
      .hist-tool-btn {
        height: 30px;
        padding: 0 4px;
        border-radius: 9px;
        border: 1px solid rgba(255, 255, 255, 0.1);
        background: rgba(255, 255, 255, 0.055);
        color: rgba(235, 237, 248, 0.92);
        font-size: 11.5px;
        font-weight: 500;
        cursor: pointer;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        touch-action: manipulation;
        transition: background 0.14s ease, border-color 0.14s ease;
      }
      .hist-tool-btn:hover { background: rgba(255, 255, 255, 0.12); color: #ffffff; }
      .hist-tool-btn.pri {
        background: rgba(134, 104, 235, 0.28);
        border-color: rgba(183, 158, 255, 0.46);
        color: #ffffff;
        font-weight: 600;
      }
      .hist-tool-btn.active {
        background: rgba(134, 104, 235, 0.36);
        border-color: rgba(196, 178, 255, 0.65);
        color: #ffffff;
      }

      /* 原地展开「保存并开新对话」紧凑条（无二级弹窗） */
      .hist-save-inline {
        flex: 0 0 auto;
        margin: 2px 10px 6px;
        padding: 9px 10px;
        border-radius: 12px;
        background: rgba(134, 104, 235, 0.11);
        border: 1px solid rgba(183, 158, 255, 0.3);
        display: flex;
        flex-direction: column;
        gap: 7px;
      }
      .hist-save-inline-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
      }
      .hist-save-chk {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        font-size: 11.5px;
        color: rgba(226, 228, 244, 0.88);
        cursor: pointer;
        user-select: none;
      }
      .hist-save-chk.on { color: #dfd4ff; font-weight: 600; }

      .hist-search-wrap {
        flex: 0 0 auto;
        padding: 2px 10px 7px;
      }
      .hist-inp {
        width: 100%;
        height: 32px;
        padding: 0 10px;
        border-radius: 9px;
        border: 1px solid rgba(255, 255, 255, 0.11);
        background: rgba(255, 255, 255, 0.055);
        color: #ffffff;
        font-size: 12.5px;
        outline: none;
      }
      .hist-inp::placeholder { color: rgba(186, 188, 208, 0.56); }
      .hist-inp:focus { border-color: rgba(183, 158, 255, 0.6); background: rgba(255, 255, 255, 0.085); }

      /* 紧凑历史对话列表（一屏可见 5~6 条） */
      .hist-list {
        flex: 1 1 0;
        min-height: 0;
        overflow-y: auto;
        overscroll-behavior: contain;
        -webkit-overflow-scrolling: touch;
        padding: 2px 10px 14px;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .hist-row {
        position: relative;
        border-radius: 12px;
        padding: 9px 10px 8px 11px;
        background: rgba(255, 255, 255, 0.042);
        border: 1px solid rgba(255, 255, 255, 0.07);
        display: flex;
        flex-direction: column;
        gap: 4px;
        cursor: pointer;
        transition: background 0.14s ease, border-color 0.14s ease;
      }
      .hist-row:hover {
        background: rgba(255, 255, 255, 0.08);
        border-color: rgba(183, 158, 255, 0.28);
      }
      .hist-row.is-current {
        background: rgba(134, 104, 235, 0.12);
        border-color: rgba(183, 158, 255, 0.44);
        box-shadow: inset 3px 0 0 #9f83ff;
      }
      .hist-row-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
      }
      .hist-row-title-wrap {
        flex: 1 1 0;
        min-width: 0;
        display: flex;
        align-items: center;
        gap: 5px;
      }
      .hist-row-name {
        font-size: 13px;
        font-weight: 600;
        color: #f6f6fc;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .hist-cur-tag {
        flex-shrink: 0;
        padding: 0 5px;
        height: 16px;
        line-height: 16px;
        border-radius: 999px;
        background: rgba(134, 104, 235, 0.36);
        color: #efe8ff;
        font-size: 9.5px;
        font-weight: 600;
      }
      .hist-more-btn {
        width: 24px;
        height: 24px;
        border-radius: 7px;
        border: none;
        background: transparent;
        color: rgba(206, 208, 226, 0.72);
        font-size: 16px;
        line-height: 1;
        cursor: pointer;
        flex-shrink: 0;
        display: grid;
        place-items: center;
        touch-action: manipulation;
      }
      .hist-more-btn:hover,
      .hist-more-btn.open {
        background: rgba(255, 255, 255, 0.12);
        color: #ffffff;
      }
      .hist-row-preview {
        font-size: 11.5px;
        line-height: 1.48;
        color: rgba(200, 202, 220, 0.76);
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
        word-break: break-word;
      }
      .hist-row-meta {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        font-size: 10.5px;
        color: rgba(162, 165, 188, 0.65);
        font-variant-numeric: tabular-nums;
        margin-top: 1px;
      }
      .hist-row-menu {
        position: absolute;
        top: 34px;
        right: 8px;
        z-index: 15;
        min-width: 126px;
        padding: 4px;
        border-radius: 11px;
        background: rgba(18, 18, 26, 0.98);
        border: 1px solid rgba(183, 158, 255, 0.34);
        box-shadow: 0 12px 30px rgba(0, 0, 0, 0.8);
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .hist-row-menu button {
        width: 100%;
        height: 30px;
        padding: 0 9px;
        border: none;
        border-radius: 7px;
        background: transparent;
        color: rgba(235, 237, 248, 0.92);
        font-size: 12px;
        text-align: left;
        display: flex;
        align-items: center;
        gap: 6px;
        cursor: pointer;
        white-space: nowrap;
      }
      .hist-row-menu button:hover { background: rgba(255, 255, 255, 0.09); }
      .hist-row-menu button.danger { color: #fca5a5; }
      .hist-row-menu button.danger:hover { background: rgba(239, 68, 68, 0.18); }

      .hist-ren-row {
        display: flex;
        align-items: center;
        gap: 5px;
        width: 100%;
      }
      .hist-mini-act {
        height: 28px;
        padding: 0 9px;
        border-radius: 8px;
        border: 1px solid rgba(255, 255, 255, 0.13);
        background: rgba(255, 255, 255, 0.07);
        color: #eef0fa;
        font-size: 11.5px;
        cursor: pointer;
        white-space: nowrap;
      }
      .hist-mini-act.pri {
        border: none;
        background: linear-gradient(135deg, #8e70fa, #6e50de);
        color: #fff;
        font-weight: 600;
      }
      .hist-empty {
        padding: 36px 12px;
        text-align: center;
        color: rgba(182, 184, 204, 0.7);
        font-size: 12.5px;
        line-height: 1.6;
      }

      .q-item {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .q-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        font-size: 13.5px;
        color: rgba(236, 237, 246, 0.92);
        letter-spacing: 0.02em;
      }
      .q-val {
        font-variant-numeric: tabular-nums;
        color: rgba(206, 204, 224, 0.86);
        font-size: 13px;
        font-weight: 500;
      }

      /* 精致带渐变进度的滑块（顶部浮卡与底部透镜面板统一视觉语言） */
      .slider {
        -webkit-appearance: none;
        appearance: none;
        width: 100%;
        height: 7px;
        border-radius: 99px;
        background: linear-gradient(
          to right,
          rgba(164, 146, 255, 0.92) 0%,
          rgba(164, 146, 255, 0.92) var(--fill, 50%),
          rgba(255, 255, 255, 0.16) var(--fill, 50%),
          rgba(255, 255, 255, 0.16) 100%
        );
        outline: none;
        cursor: pointer;
        margin: 2px 0;
      }
      .slider::-webkit-slider-thumb {
        -webkit-appearance: none;
        appearance: none;
        width: 18px;
        height: 18px;
        border-radius: 50%;
        background: #14131d;
        border: 2.5px solid #c9beff;
        box-shadow: 0 0 10px rgba(176, 160, 255, 0.55);
      }
      .slider::-moz-range-thumb {
        width: 16px;
        height: 16px;
        border-radius: 50%;
        background: #14131d;
        border: 2.5px solid #c9beff;
        box-shadow: 0 0 10px rgba(176, 160, 255, 0.55);
      }

      .api-veil {
        align-items: flex-end;
        justify-content: flex-start;
        padding: 12px 12px 68px;
      }
      .api-panel {
        width: min(344px, 100%);
        max-height: min(460px, 66vh);
        padding: 12px;
        gap: 9px;
      }

      .grab-bar {
        display: none;
        width: 44px;
        height: 4px;
        border-radius: 99px;
        background: rgba(255, 255, 255, 0.3);
        margin: 8px auto 0;
        flex-shrink: 0;
        cursor: pointer;
      }

      .head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 10px 14px 9px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.09);
        flex-shrink: 0;
      }
      .title {
        font-size: 15px;
        font-weight: 600;
        color: #ffffff;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        display: flex;
        align-items: center;
        gap: 6px;
        letter-spacing: 0.04em;
      }
      .head-btns {
        display: flex;
        align-items: center;
        gap: 5px;
        flex-shrink: 0;
      }
      .mini-btn {
        min-height: 29px;
        padding: 4px 10px;
        border-radius: 999px;
        border: 1px solid rgba(255, 255, 255, 0.18);
        background: rgba(255, 255, 255, 0.08);
        color: #f2f2fa;
        font-size: 11.5px;
        cursor: pointer;
        white-space: nowrap;
        touch-action: manipulation;
      }
      .mini-btn:hover { background: rgba(255, 255, 255, 0.16); color: #ffffff; }
      .mini-btn.active {
        background: rgba(154, 140, 248, 0.28);
        border-color: rgba(196, 186, 255, 0.56);
        color: #ffffff;
      }
      .mini-btn.primary {
        background: rgba(154, 140, 248, 0.38);
        border-color: rgba(196, 186, 255, 0.62);
        color: #ffffff;
        font-weight: 600;
      }

      .tabs {
        display: flex;
        gap: 4px;
        padding: 7px 10px;
        background: rgba(255, 255, 255, 0.03);
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        flex-shrink: 0;
      }
      .tabs.plain { padding: 0; background: none; border: none; }
      .tab-btn {
        flex: 1;
        min-height: 33px;
        padding: 5px 3px;
        border-radius: 10px;
        border: 1px solid transparent;
        background: transparent;
        color: rgba(224, 226, 240, 0.84);
        font-size: 12.5px;
        font-weight: 500;
        cursor: pointer;
        text-align: center;
        white-space: nowrap;
        touch-action: manipulation;
      }
      .tab-btn.active {
        background: rgba(154, 140, 248, 0.32);
        border-color: rgba(188, 178, 255, 0.56);
        color: #ffffff;
        font-weight: 600;
      }

      /* ========== 内置常驻全项实时预览舞台 ========== */
      .preview-dock {
        flex: 0 0 auto;
        padding: 9px 12px 10px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.09);
        background: rgba(10, 10, 16, 0.55);
      }
      .preview-stage {
        position: relative;
        overflow: hidden;
        border-radius: 13px;
        border: 1px solid rgba(255, 255, 255, 0.12);
        background: linear-gradient(135deg, #1b1a29 0%, #101018 100%);
        padding: 10px 11px;
        max-height: 152px;
        overflow-y: auto;
        font-family: var(--pv-font, "PingFang SC", sans-serif);
      }
      .preview-stage.bg-mode {
        height: 132px;
        padding: 0;
        overflow: hidden;
      }
      .preview-bg-photo {
        position: absolute;
        inset: 0;
        background-size: cover;
        background-position: center 22%;
        opacity: 0.36;
        filter: blur(2px);
        pointer-events: none;
      }
      .preview-content {
        position: relative;
        z-index: 1;
        display: flex;
        flex-direction: column;
        gap: 8px;
        height: 100%;
      }
      .preview-tag {
        position: absolute;
        top: 6px;
        right: 8px;
        z-index: 4;
        font-size: 10px;
        letter-spacing: 0.06em;
        color: rgba(232, 234, 248, 0.78);
        background: rgba(0, 0, 0, 0.48);
        padding: 1px 7px;
        border-radius: 99px;
        pointer-events: none;
      }

      /* 预览：底图实时画布 */
      .pv-bg-canvas {
        position: relative;
        width: 100%;
        height: 132px;
        overflow: hidden;
        background: #0d0d13;
      }
      .pv-bg-mist {
        position: absolute;
        inset: -24px;
        background-size: cover;
        background-position: center;
        filter: blur(22px) brightness(0.6);
      }
      .pv-bg-img {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        display: block;
      }
      .pv-bg-shade {
        position: absolute;
        inset: 0;
        background: #000;
        pointer-events: none;
      }
      .pv-bg-vig {
        position: absolute;
        inset: 0;
        pointer-events: none;
      }
      .pv-bg-empty {
        position: relative;
        z-index: 2;
        height: 100%;
        display: grid;
        place-items: center;
        color: rgba(210, 212, 228, 0.7);
        font-size: 12px;
      }
      .pv-bg-sample-text {
        position: absolute;
        left: 12px;
        right: 12px;
        bottom: 10px;
        z-index: 3;
        font-size: 12px;
        color: rgba(244, 244, 250, 0.92);
        text-shadow: 0 1px 3px rgba(0, 0, 0, 0.85);
        pointer-events: none;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      /* 预览：用户消息（10 种风格） */
      .pv-user-wrap { display: flex; justify-content: flex-end; width: 100%; }
      .pv-user-wrap[data-user-style="plain-left"] { justify-content: flex-start; }
      .pv-user-box {
        position: relative;
        max-width: 88%;
        padding: 7px 11px;
        font-size: clamp(12px, calc(var(--pv-font-size, 15px) * 0.86), 16px);
        line-height: 1.55;
        letter-spacing: var(--pv-ls, 0.02em);
        color: var(--pv-u-color, #f8f8fb);
        background: var(--pv-u-bg, rgba(138, 114, 86, 0.54));
        backdrop-filter: blur(var(--pv-u-blur, 12px));
        -webkit-backdrop-filter: blur(var(--pv-u-blur, 12px));
        border: 1px solid var(--pv-u-border, rgba(255, 255, 255, 0.24));
        border-radius: var(--pv-u-radius, 14px) var(--pv-u-radius, 14px) 4px var(--pv-u-radius, 14px);
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.14), 0 4px 12px rgba(0, 0, 0, 0.26);
        text-shadow: 0 1px 2px rgba(0, 0, 0, 0.4);
      }
      .pv-user-box p { margin: 0; text-indent: var(--pv-u-indent, 0em); }
      .pv-user-wrap[data-user-style="none"] .pv-user-box {
        background: transparent; backdrop-filter: none; -webkit-backdrop-filter: none;
        border: none; border-radius: 0; box-shadow: none; padding: 2px; text-align: right;
        text-shadow: var(--pv-shadow, none);
      }
      .pv-user-wrap[data-user-style="plain-left"] .pv-user-box {
        width: 100%; max-width: 100%; background: transparent; backdrop-filter: none; -webkit-backdrop-filter: none;
        border: none; border-radius: 0; box-shadow: none; padding: 2px; text-align: var(--pv-align, justify);
        text-shadow: var(--pv-shadow, none);
      }
      .pv-user-wrap[data-user-style="rightline"] .pv-user-box {
        background: linear-gradient(to left, var(--pv-u-bg), transparent);
        border: none; border-right: 2.5px solid var(--pv-u-border); border-radius: 8px 0 0 8px; box-shadow: none;
      }
      .pv-user-wrap[data-user-style="underline"] .pv-user-box {
        background: transparent; backdrop-filter: none; border: none;
        border-bottom: 1.5px solid var(--pv-u-border); border-radius: 0; box-shadow: none; padding: 3px 3px 5px;
      }
      .pv-user-wrap[data-user-style="wire"] .pv-user-box { background: rgba(14, 14, 20, 0.16); box-shadow: none; }
      .pv-user-wrap[data-user-style="corner"] .pv-user-box { border: none; border-radius: 4px; box-shadow: none; }
      .pv-user-wrap[data-user-style="corner"] .pv-user-box::before {
        content: ""; position: absolute; top: 0; right: 0; width: 11px; height: 11px;
        border-top: 1.5px solid var(--pv-u-border); border-right: 1.5px solid var(--pv-u-border);
      }
      .pv-user-wrap[data-user-style="corner"] .pv-user-box::after {
        content: ""; position: absolute; bottom: 0; left: 0; width: 11px; height: 11px;
        border-bottom: 1.5px solid var(--pv-u-border); border-left: 1.5px solid var(--pv-u-border);
      }
      .pv-user-wrap[data-user-style="gradient"] .pv-user-box { background: linear-gradient(135deg, var(--pv-u-bg) 0%, var(--pv-u-bg2) 100%); }
      .pv-user-wrap[data-user-style="strip"] .pv-user-box {
        background: linear-gradient(275deg, var(--pv-u-bg) 0%, rgba(24, 24, 34, 0.42) 60%, transparent 100%);
        border: none; border-radius: 12px; box-shadow: none;
      }
      .pv-user-wrap[data-user-style="tag"] .pv-user-box {
        border: 1px solid rgba(255, 255, 255, 0.14); border-top: 2px solid var(--pv-u-border);
        border-radius: 6px 6px 12px 12px;
      }

      /* 预览：AI 消息 + 对话特效 */
      .pv-ai-box {
        position: relative;
        width: 100%;
        font-size: clamp(12.5px, calc(var(--pv-font-size, 15px) * 0.9), 17px);
        line-height: var(--pv-lh, 1.75);
        letter-spacing: var(--pv-ls, 0.02em);
        color: var(--pv-ink, #eeeef4);
        padding: var(--pv-ai-pad, 2px);
        background: var(--pv-ai-bg, transparent);
        backdrop-filter: blur(var(--pv-ai-blur, 0px));
        -webkit-backdrop-filter: blur(var(--pv-ai-blur, 0px));
        border: 1px solid var(--pv-ai-border, transparent);
        border-radius: var(--pv-ai-radius, 12px);
      }
      .pv-ai-box[data-ai-style="leftline"] { border: none; border-left: 2.5px solid var(--pv-q-accent); border-radius: 0 var(--pv-ai-radius) var(--pv-ai-radius) 0; }
      .pv-ai-box[data-ai-style="corner"] { border: none; }
      .pv-ai-box[data-ai-style="corner"]::before { content: ""; position: absolute; top: 0; left: 0; width: 12px; height: 12px; border-top: 1.5px solid rgba(255, 255, 255, 0.5); border-left: 1.5px solid rgba(255, 255, 255, 0.5); }
      .pv-ai-box[data-ai-style="corner"]::after { content: ""; position: absolute; bottom: 0; right: 0; width: 12px; height: 12px; border-bottom: 1.5px solid rgba(255, 255, 255, 0.5); border-right: 1.5px solid rgba(255, 255, 255, 0.5); }
      .pv-ai-box[data-ai-style="floatcard"] { box-shadow: 0 8px 22px rgba(0, 0, 0, 0.48), inset 0 1px 0 rgba(255, 255, 255, 0.1); }
      .pv-ai-box[data-ai-style="gradient"] { background: linear-gradient(105deg, var(--pv-ai-bg) 0%, var(--pv-ai-bg2) 52%, transparent 100%); border: none; }
      .pv-ai-box[data-ai-style="book"] { border: none; border-top: 1px solid rgba(255, 255, 255, 0.18); border-bottom: 1px solid rgba(255, 255, 255, 0.18); border-radius: 2px; background: linear-gradient(to bottom, rgba(16, 16, 22, 0.36), rgba(14, 14, 20, 0.18), rgba(16, 16, 22, 0.36)); }
      .pv-ai-box[data-ai-style="doubleborder"] { border: 1px solid rgba(255, 255, 255, 0.25); outline: 1px solid rgba(255, 255, 255, 0.1); outline-offset: -4px; }
      .pv-ai-box[data-ai-style="glowtop"] { border: 1px solid rgba(255, 255, 255, 0.08); border-top: none; overflow: hidden; }
      .pv-ai-box[data-ai-style="glowtop"]::before { content: ""; position: absolute; top: 0; left: 8%; right: 8%; height: 1.5px; background: linear-gradient(to right, transparent, var(--pv-q-accent), transparent); }
      .pv-ai-box p { margin: 0 0 var(--pv-para-gap, 0.7em) 0; text-align: var(--pv-align, justify); text-align-last: left; text-indent: var(--pv-indent, 0em); text-shadow: var(--pv-shadow, none); }
      .pv-ai-box p:last-child { margin-bottom: 0; }
      .pv-ai-box em { color: var(--pv-muted, #b6b9c4); font-style: italic; }
      .pv-ai-box strong { color: #ffffff; font-weight: 600; }

      .pv-q { color: var(--pv-q-color, #ffffff); font-weight: var(--pv-q-weight, 400); text-shadow: var(--pv-shadow, none); -webkit-box-decoration-break: clone; box-decoration-break: clone; }
      [data-quote-style="pill"] .pv-q { background: var(--pv-q-bg); padding: 1px 5px; border-radius: 5px; box-shadow: inset 0 0 0 0.5px rgba(255, 255, 255, 0.12); }
      [data-quote-style="underline"] .pv-q { padding: 0 2px 1px; border-bottom: 1.5px solid var(--pv-q-accent); }
      [data-quote-style="dashed"] .pv-q { padding: 0 2px 1px; border-bottom: 1.5px dashed var(--pv-q-accent); }
      [data-quote-style="marker"] .pv-q { padding: 0 3px; border-radius: 3px; background: linear-gradient(to top, var(--pv-q-bg) 44%, transparent 44%); }
      [data-quote-style="glow"] .pv-q { padding: 0 3px; background: radial-gradient(ellipse at 50% 70%, var(--pv-q-bg) 0%, transparent 76%); text-shadow: 0 0 6px var(--pv-q-accent), 0 1px 2px rgba(0, 0, 0, 0.85); }
      [data-quote-style="leftbar"] .pv-q { background: var(--pv-q-bg); border-left: 2.5px solid var(--pv-q-accent); padding: 1px 6px; border-radius: 0 5px 5px 0; }
      [data-quote-style="plain"] .pv-q { background: none; padding: 0; }
      [data-quote-style="frame"] .pv-q { background: var(--pv-q-bg); border: 1px solid var(--pv-q-accent); padding: 1px 5px; border-radius: 4px; }
      [data-quote-style="wavy"] .pv-q { text-decoration: underline wavy var(--pv-q-accent); text-underline-offset: 4px; }
      [data-quote-style="gradient-pill"] .pv-q { padding: 1px 6px; border-radius: 6px; background: linear-gradient(95deg, var(--pv-q-bg) 0%, rgba(168, 156, 255, 0.16) 55%, transparent 100%); border-left: 1.5px solid var(--pv-q-accent); }
      [data-quote-style="brackets"] .pv-q { padding: 0 4px; border-left: 1.5px solid var(--pv-q-accent); border-right: 1.5px solid var(--pv-q-accent); border-radius: 4px; }

      .pv-cot summary { list-style: none; cursor: pointer; display: flex; align-items: center; }
      .pv-cot summary::-webkit-details-marker { display: none; }
      .pv-cot-head { display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px; border-radius: 999px; background: rgba(20, 20, 28, 0.62); border: 1px solid rgba(255, 255, 255, 0.15); color: var(--pv-cot-color); font-size: 11.5px; }
      .pv-cot-body { margin-top: 6px; padding: 7px 10px; border-radius: 8px; background: rgba(14, 14, 22, 0.62); border: 1px solid rgba(255, 255, 255, 0.09); border-left: 2px solid var(--pv-cot-accent); color: var(--pv-cot-color); font-size: calc(var(--pv-font-size, 15px) * var(--pv-cot-scale, 0.85) * 0.88); line-height: 1.55; }
      .pv-cot[data-cot-style="thread"] .pv-cot-head { background: transparent; border: none; border-bottom: 1px solid var(--pv-cot-accent); border-radius: 0; padding: 2px 4px; }
      .pv-cot[data-cot-style="thread"] .pv-cot-body { background: transparent; border: none; border-left: 1.5px solid var(--pv-cot-accent); border-radius: 0; }
      .pv-cot[data-cot-style="log"] .pv-cot-head { border-radius: 4px; border: none; border-left: 3px solid var(--pv-cot-accent); background: rgba(255, 255, 255, 0.08); }
      .pv-cot[data-cot-style="divider"] .pv-cot-head { width: 100%; justify-content: center; background: transparent; border: none; padding: 2px 0; }
      .pv-cot[data-cot-style="divider"] .pv-cot-head::before, .pv-cot[data-cot-style="divider"] .pv-cot-head::after { content: ""; flex: 1; height: 1px; background: linear-gradient(to right, transparent, var(--pv-cot-accent), transparent); }
      .pv-cot[data-cot-style="card"] .pv-cot-head { width: 100%; justify-content: space-between; border-radius: 9px; padding: 5px 11px; background: rgba(24, 24, 34, 0.78); }
      .pv-cot[data-cot-style="gradient"] .pv-cot-head { width: 100%; justify-content: space-between; border-radius: 9px; padding: 5px 11px; background: linear-gradient(98deg, rgba(46, 44, 66, 0.78), rgba(24, 24, 34, 0.45) 55%, transparent); border: none; }
      .pv-cot[data-cot-style="minimal"] .pv-cot-head { background: transparent; border: none; padding: 1px 0; opacity: 0.78; }
      .pv-cot[data-cot-style="minimal"] .pv-cot-body { background: transparent; border: none; border-left: 1px dashed var(--pv-cot-accent); border-radius: 0; }
      .pv-cot[data-cot-style="hidden"] { opacity: 0.4; }
      .pv-cot[data-cot-style="hidden"] .pv-cot-head::after { content: "（已隐藏）"; font-size: 10px; opacity: 0.8; }

      .pv-header-bar { display: flex; align-items: center; gap: 8px; padding: 6px 9px; border-radius: 10px; background: linear-gradient(to bottom, rgba(16, 16, 24, 0.9), rgba(16, 16, 24, 0.68)); border: 1px solid rgba(255, 255, 255, 0.08); }
      .pv-header-bar[data-header-style="fade"] { background: linear-gradient(to bottom, rgba(10, 10, 15, 0.7), transparent); border-color: transparent; }
      .pv-header-bar[data-header-style="floating"] { border-radius: 14px; background: linear-gradient(105deg, rgba(36, 35, 52, 0.88), rgba(18, 18, 26, 0.75)); border-color: rgba(255, 255, 255, 0.16); box-shadow: 0 5px 14px rgba(0, 0, 0, 0.35); }
      .pv-av { width: 28px; height: 28px; border-radius: 7px; object-fit: cover; background: rgba(255, 255, 255, 0.12); flex-shrink: 0; }
      .pv-hmeta { min-width: 0; flex: 1; }
      .pv-hname { font-size: 12.5px; font-weight: 600; color: #fff; line-height: 1.2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .pv-hsub { font-size: 10px; color: rgba(214, 216, 228, 0.76); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .pv-notice { font-size: 10.5px; color: rgba(230, 232, 242, 0.84); text-align: center; padding: 3px 8px; border-radius: 8px; background: rgba(14, 14, 20, 0.56); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .pv-input-bar { display: flex; align-items: center; justify-content: space-between; padding: 6px 10px; border-radius: 14px; font-size: 11.5px; color: rgba(210, 212, 226, 0.72); background: rgba(28, 28, 36, 0.78); border: 1px solid rgba(255, 255, 255, 0.14); }
      .pv-input-bar[data-input-style="wire"] { background: rgba(14, 14, 20, 0.3); border-color: rgba(255, 255, 255, 0.25); }
      .pv-input-bar[data-input-style="solid"] { background: rgba(22, 22, 28, 0.96); }
      .pv-input-bar[data-input-style="gradient"] { background: linear-gradient(100deg, rgba(46, 44, 66, 0.84), rgba(24, 24, 34, 0.72) 55%, rgba(18, 18, 26, 0.45)); border: none; border-radius: 11px; }
      .pv-input-bar[data-input-style="pill"] { border-radius: 999px; }
      .pv-input-bar[data-input-style="minimal"] { background: transparent; border: none; border-bottom: 1.5px solid rgba(255, 255, 255, 0.28); border-radius: 0; padding: 5px 2px; }
      .pv-send-dot { width: 22px; height: 22px; border-radius: 50%; background: rgba(255, 255, 255, 0.18); display: grid; place-items: center; font-size: 10px; color: #fff; }

      .pv-typo-box { font-family: var(--pv-font, "PingFang SC", sans-serif); font-size: var(--pv-font-size, 15.5px); line-height: var(--pv-lh, 1.82); letter-spacing: var(--pv-ls, 0.02em); color: var(--pv-ink, #eeeef4); padding: 2px var(--pv-typo-px, 4px); }
      .pv-typo-box p { margin: 0 0 var(--pv-para-gap, 1em) 0; text-align: var(--pv-align, justify); text-align-last: left; text-indent: var(--pv-indent, 0em); text-shadow: var(--pv-shadow, none); }
      .pv-typo-box p:last-child { margin-bottom: 0; }

      /* ========== 底部面板控件区 ========== */
      .body {
        flex: 1 1 0;
        min-height: 0;
        overflow-y: auto;
        overscroll-behavior: contain;
        -webkit-overflow-scrolling: touch;
        padding: 12px 14px 22px;
        display: flex;
        flex-direction: column;
        gap: 12px;
      }

      .sec-title {
        font-size: 12px;
        font-weight: 600;
        color: #d6d0ff;
        letter-spacing: 0.04em;
        margin-top: 2px;
        padding-bottom: 5px;
        border-bottom: 1px dashed rgba(255, 255, 255, 0.13);
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .sec-badge {
        font-size: 11px;
        font-weight: 400;
        color: rgba(220, 222, 238, 0.88);
        background: rgba(255, 255, 255, 0.09);
        padding: 2px 8px;
        border-radius: 999px;
      }

      .row { display: flex; align-items: center; justify-content: space-between; gap: 10px; font-size: 13px; color: #f2f2fa; }
      .hint { font-size: 11.5px; color: rgba(210, 212, 228, 0.78); line-height: 1.5; margin: -4px 0 0; }
      .hint.error { color: #ffb8b8; }

      .switch {
        position: relative;
        width: 44px;
        height: 24px;
        flex: 0 0 44px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.22);
        border: 1px solid rgba(255, 255, 255, 0.22);
        cursor: pointer;
        padding: 0;
        touch-action: manipulation;
        transition: background-color 0.18s ease;
      }
      .switch::after {
        content: "";
        position: absolute;
        top: 2px;
        left: 2px;
        width: 18px;
        height: 18px;
        border-radius: 50%;
        background: #ffffff;
        transition: transform 0.18s ease;
      }
      .switch.on { background: rgba(148, 134, 245, 0.94); border-color: rgba(196, 186, 255, 0.75); }
      .switch.on::after { transform: translateX(20px); }

      .slider-box { display: flex; flex-direction: column; gap: 5px; }
      .slider-head { display: flex; align-items: center; justify-content: space-between; font-size: 12.5px; color: #f0f0f8; }
      .slider-val { font-variant-numeric: tabular-nums; color: #ffffff; font-weight: 600; background: rgba(255, 255, 255, 0.09); padding: 1px 7px; border-radius: 6px; }

      .chip-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 7px; }
      .chip-grid.cols-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
      .chip {
        min-height: 36px;
        padding: 7px 8px;
        border-radius: 10px;
        border: 1px solid rgba(255, 255, 255, 0.16);
        background: rgba(255, 255, 255, 0.07);
        color: #f0f0f8;
        font-size: 12px;
        text-align: center;
        cursor: pointer;
        touch-action: manipulation;
        line-height: 1.25;
      }
      .chip:hover { background: rgba(255, 255, 255, 0.14); }
      .chip.active { background: rgba(152, 138, 245, 0.34); border-color: rgba(196, 186, 255, 0.75); color: #ffffff; font-weight: 600; }

      .swatch-row { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
      .swatch-btn {
        display: flex; align-items: center; justify-content: center; gap: 6px;
        min-height: 34px; padding: 5px 8px; border-radius: 10px;
        border: 1px solid rgba(255, 255, 255, 0.15); background: rgba(255, 255, 255, 0.06);
        color: #f2f2fa; font-size: 11.5px; cursor: pointer; touch-action: manipulation;
      }
      .swatch-btn.active { background: rgba(152, 138, 245, 0.3); border-color: rgba(196, 186, 255, 0.7); font-weight: 600; }
      .swatch-dot { width: 12px; height: 12px; border-radius: 50%; border: 1px solid rgba(255, 255, 255, 0.42); flex-shrink: 0; }

      .inp, .sel {
        width: 100%; min-height: 38px; padding: 8px 11px; border-radius: 10px;
        border: 1px solid rgba(255, 255, 255, 0.18); background: rgba(255, 255, 255, 0.09);
        color: #ffffff; font-size: 13.5px; outline: none;
      }
      .inp::placeholder { color: rgba(200, 202, 218, 0.62); }
      .inp:focus, .sel:focus { border-color: rgba(196, 186, 255, 0.75); }
      .sel option { background: #1b1b24; color: #f4f4fa; }

      .color-pair { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; justify-content: flex-end; }
      .color-item { display: inline-flex; align-items: center; gap: 4px; font-size: 11px; color: rgba(224, 226, 240, 0.86); }
      .color-inp { width: 36px; height: 28px; padding: 0; border: 1px solid rgba(255, 255, 255, 0.28); border-radius: 8px; background: transparent; cursor: pointer; }

      .pop-list { flex: 1 1 auto; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; gap: 6px; max-height: 270px; }
      .pop-item { display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%; min-height: 38px; padding: 8px 11px; border-radius: 10px; border: 1px solid rgba(255, 255, 255, 0.08); background: rgba(255, 255, 255, 0.07); color: #f2f2fa; font-size: 13px; text-align: left; cursor: pointer; touch-action: manipulation; }
      .pop-item:hover { background: rgba(255, 255, 255, 0.14); }
      .pop-item.selected { background: rgba(152, 138, 245, 0.34); border-color: rgba(196, 186, 255, 0.65); color: #ffffff; font-weight: 600; }
      .pop-item-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .pop-note { font-size: 12px; color: rgba(210, 212, 228, 0.82); padding: 8px 4px; line-height: 1.55; }
      .pop-foot { padding-top: 6px; border-top: 1px solid rgba(255, 255, 255, 0.09); }

      @media (max-width: 600px) {
        .veil:not(.quick-bg-veil):not(.api-veil) {
          align-items: flex-end;
          justify-content: center;
          padding: 0;
        }
        .quick-bg-veil {
          align-items: flex-start;
          justify-content: center;
          padding: 60px 14px 16px;
        }
        .api-veil {
          align-items: flex-end;
          justify-content: center;
          padding: 10px 10px max(72px, env(safe-area-inset-bottom));
        }
        .grab-bar { display: block; }
        .studio-panel {
          width: 100%;
          height: 62%;
          max-height: 64%;
          border-radius: 20px 20px 0 0;
          border-left: none;
          border-right: none;
          border-bottom: none;
          padding-bottom: env(safe-area-inset-bottom);
          box-shadow: 0 -14px 40px rgba(0, 0, 0, 0.74);
        }
        .studio-panel.tall { height: 82%; max-height: 84%; }
        .api-panel { width: 100%; max-height: 62%; }
        .inp, .sel { font-size: 16px; }
      }
      @media (max-width: 380px) {
        .chip-grid.cols-3, .swatch-row { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      }
    `;

    // ---------- 2. 挂载主界面 DOM ----------
    let bgLayer = D.getElementById('mufy-bg-layer');
    if (bgLayer) bgLayer.remove();
    bgLayer = D.createElement('div');
    bgLayer.id = 'mufy-bg-layer';
    bgLayer.hidden = true;
    bgLayer.setAttribute('aria-hidden', 'true');
    bgLayer.innerHTML = '<div class="mufy-scene"><div class="mufy-mist"></div><img id="mufy-bg-img" class="mufy-picture" alt=""><div class="mufy-shade"></div></div>';
    D.body.insertBefore(bgLayer, D.body.firstChild);

    let bgVigEl = D.getElementById('mufy-bg-vignette');
    if (bgVigEl) bgVigEl.remove();
    bgVigEl = D.createElement('div');
    bgVigEl.id = 'mufy-bg-vignette';
    bgVigEl.hidden = true;
    bgVigEl.setAttribute('aria-hidden', 'true');
    D.body.insertBefore(bgVigEl, bgLayer.nextSibling);

    const bgSceneEl = bgLayer.querySelector('.mufy-scene');
    const bgMistEl = bgLayer.querySelector('.mufy-mist');
    const bgImgEl = bgLayer.querySelector('#mufy-bg-img');
    const bgShadeEl = bgLayer.querySelector('.mufy-shade');

    let topStack = D.getElementById('mufy-top-stack');
    if (topStack) topStack.remove();
    topStack = D.createElement('div');
    topStack.id = 'mufy-top-stack';
    topStack.innerHTML = `
      <div id="mufy-header">
        <button id="mufy-back-btn" class="mufy-icon-btn" type="button" title="返回首页" aria-label="返回首页">
          <svg viewBox="0 0 24 24"><polyline points="15 18 9 12 15 6"></polyline></svg>
        </button>
        <div id="mufy-avatar-box" title="查看角色卡详情">
          <img id="mufy-avatar-img" src="" alt="" />
        </div>
        <div id="mufy-char-meta" title="查看角色卡详情">
          <div id="mufy-char-name">沉浸对话</div>
          <div id="mufy-char-sub">专属演绎 · 沉浸对话中</div>
        </div>
        <div id="mufy-header-actions">
          <button id="mufy-btn-visual" class="mufy-icon-btn" type="button" title="亮度与清晰度快捷调节" aria-label="亮度与清晰度快捷调节">
            <svg viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="4"></circle>
              <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"></path>
            </svg>
          </button>
          <button id="mufy-btn-history" class="mufy-icon-btn" type="button" title="历史对话" aria-label="历史对话">
            <svg viewBox="0 0 24 24">
              <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>
              <line x1="8.5" y1="10.5" x2="15.5" y2="10.5"></line>
              <line x1="8.5" y1="14" x2="13" y2="14"></line>
            </svg>
          </button>
          <button id="mufy-btn-topbar" class="mufy-icon-btn" type="button" title="展开/收起酒馆顶部菜单栏" aria-label="展开或收起酒馆顶部菜单栏">
            <svg viewBox="0 0 24 24">
              <line x1="4" y1="7" x2="20" y2="7"></line>
              <line x1="4" y1="12" x2="20" y2="12"></line>
              <line x1="4" y1="17" x2="20" y2="17"></line>
            </svg>
          </button>
        </div>
      </div>
      <div id="mufy-notice-bar">
        <div id="mufy-notice-pill">
          <span id="mufy-notice-text"></span>
          <button id="mufy-notice-close" type="button" title="关闭提示" aria-label="关闭提示">×</button>
        </div>
      </div>
    `;
    D.body.appendChild(topStack);

    topStack.querySelector('#mufy-back-btn').addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      returnToHome();
    });
    topStack.querySelector('#mufy-btn-visual').addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      toggleQuickBgCard();
    });
    topStack.querySelector('#mufy-btn-history').addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      toggleHistoryMenu();
    });
    topStack.querySelector('#mufy-btn-topbar').addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const open = D.body.classList.toggle('mufy-topbar-open');
      topStack.querySelector('#mufy-btn-topbar').classList.toggle('active', open);
      updateTopOffset();
    });
    const openCharDetail = (e) => {
      e.preventDefault();
      e.stopPropagation();
      closeAllPopovers();
      const rightIcon = D.getElementById('rightNavDrawerIcon');
      if (rightIcon) rightIcon.click();
      P.setTimeout(syncDrawerOverlayState, 40);
    };
    topStack.querySelector('#mufy-avatar-box').addEventListener('click', openCharDetail);
    topStack.querySelector('#mufy-char-meta').addEventListener('click', openCharDetail);
    topStack.querySelector('#mufy-notice-close').addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      prefs.showNotice = false;
      savePrefs();
      applyAllPrefs();
    });

    function ensureApiRow() {
      const sendForm = D.getElementById('send_form');
      const nonQR = D.getElementById('nonQRFormItems');
      if (!sendForm || !nonQR) return null;
      let row = D.getElementById('mufy-api-row');
      if (row && row.dataset.mufyVer === '4.4') return row;
      if (row) row.remove();

      row = D.createElement('div');
      row.id = 'mufy-api-row';
      row.dataset.mufyVer = '4.4';
      row.innerHTML = `
        <div class="mufy-api-left">
          <button id="mufy-regen-pill" class="mufy-pill-btn" type="button" title="重新生成上一条回复">
            <span>↻</span><span>重说</span>
          </button>
          <button id="mufy-api-pill" class="mufy-pill-btn" type="button" title="快捷切换 API / 模型 / 预设">
            <span style="color:#dcd6ff;">✦</span>
            <span id="mufy-api-pill-text">模型</span>
            <span style="opacity:0.65;font-size:10px;">▾</span>
          </button>
        </div>
        <div class="mufy-api-right">
          <button id="mufy-qr-toggle" class="mufy-pill-btn" type="button" title="展开/收起快捷回复与插件按钮">
            <span>☰</span><span id="mufy-qr-label">快捷栏</span>
          </button>
          <button id="mufy-studio-pill" class="mufy-pill-btn" type="button" title="打开透镜样式设置">
            <span>✦ 样式</span>
          </button>
        </div>
      `;
      sendForm.insertBefore(row, nonQR);

      row.querySelector('#mufy-regen-pill').addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const btn = D.getElementById('option_regenerate');
        if (btn) btn.click();
      });
      row.querySelector('#mufy-api-pill').addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleApiPopover();
      });
      row.querySelector('#mufy-qr-toggle').addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        prefs.qrOpen = !prefs.qrOpen;
        savePrefs();
        applyAllPrefs();
      });
      row.querySelector('#mufy-studio-pill').addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        openStudio(activePanelTab || 'bubble');
      });

      return row;
    }

    function mountExtensionsMenu() {
      if (dead || D.getElementById('mufy-ext-menu-v42')) return;
      const menu = D.querySelector('#extensionsMenu');
      if (!menu) return;
      const item = D.createElement('div');
      item.id = 'mufy-ext-menu-v42';
      item.className = 'list-group-item flex-container flexGap5';
      item.tabIndex = 0;
      item.setAttribute('role', 'button');
      item.innerHTML = '<span style="font-size:16px;width:20px;text-align:center;">✦</span><span>透镜</span>';
      item.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (P.getComputedStyle(menu).display !== 'none') {
          const btn = D.querySelector('#extensionsMenuButton');
          if (btn) btn.click();
        }
        openStudio(activePanelTab || 'bubble');
      });
      menu.appendChild(item);
    }

    function syncDrawerOverlayState() {
      const hasOpenDrawer = !!(
        D.querySelector('#top-settings-holder .drawer-icon.openIcon')
        || D.querySelector('#top-settings-holder .drawer-content.openDrawer')
        || D.querySelector('#left-nav-panel.openDrawer')
        || D.querySelector('#right-nav-panel.openDrawer')
      );
      D.body.classList.toggle('mufy-drawer-open', hasOpenDrawer);
    }

    let sceneVpW = 0;
    let sceneVpH = 0;

    function fitViewport() {
      const v = P.visualViewport;
      const w = (v && v.width) || P.innerWidth || D.documentElement.clientWidth || 390;
      const h = (v && v.height) || P.innerHeight || D.documentElement.clientHeight || 700;
      const ox = (v && v.offsetLeft) || 0;
      const oy = (v && v.offsetTop) || 0;
      [studioHost, bgHost, apiHost, historyHost].forEach((host) => {
        if (!host) return;
        host.style.setProperty('--mufy-vp-w', `${w}px`);
        host.style.setProperty('--mufy-vp-h', `${h}px`);
        host.style.setProperty('--mufy-vp-left', `${ox}px`);
        host.style.setProperty('--mufy-vp-top', `${oy}px`);
      });

      const stageW = P.innerWidth || w;
      const stageH = P.innerHeight || h;
      const active = D.activeElement;
      const typing = !!(active && active.matches && active.matches('input,textarea,[contenteditable="true"],[role="textbox"]'));
      if (stageW !== sceneVpW) {
        sceneVpW = stageW;
        sceneVpH = stageH;
      } else if (!isMobile() || !typing || stageH > sceneVpH) {
        sceneVpH = stageH;
      }
      if (bgLayer.style.width !== `${sceneVpW}px`) bgLayer.style.width = `${sceneVpW}px`;
      if (bgLayer.style.height !== `${sceneVpH}px`) bgLayer.style.height = `${sceneVpH}px`;
    }

    // ---------- 3. 角色识别与背景引擎 ----------
    function identifyCharacter() {
      if (D.querySelector('#chat .welcomePanel')) return null;

      const ctx = getSTContext();
      const base = P.location.href;
      let key = '';
      let name = '';
      let subtitle = '';
      let thumbUrl = '';
      const candidates = [];

      const pushCandidate = (u) => {
        const clean = safeUrl(u);
        if (clean && !candidates.includes(clean)) candidates.push(clean);
      };

      if (ctx) {
        if (typeof ctx.getCurrentChatId === 'function' && !ctx.getCurrentChatId() && (ctx.characterId === undefined || ctx.characterId === null) && !ctx.groupId) {
          return null;
        }
        if (!ctx.groupId && ctx.characters) {
          let ch = null;
          if (ctx.characterId !== undefined && ctx.characterId !== null && ctx.characters[ctx.characterId]) {
            ch = ctx.characters[ctx.characterId];
          } else if (ctx.name2) {
            ch = ctx.characters.find((c) => c && c.name === ctx.name2) || null;
          }
          if (ch) {
            name = ch.name || '';
            if (typeof ch.avatar === 'string' && ch.avatar && ch.avatar !== 'none') {
              key = 'avatar:' + ch.avatar;
              const enc = encodeURIComponent(ch.avatar);
              try { pushCandidate(new URL('/characters/' + enc, base).href); } catch (_) {}
              try { pushCandidate(new URL('characters/' + enc, base).href); } catch (_) {}
              try {
                const th = new URL('/thumbnail?type=avatar&file=' + enc, base).href;
                thumbUrl = th;
                pushCandidate(th);
              } catch (_) {}
            }
            let tags = [];
            if (Array.isArray(ch.tags) && ch.tags.length) tags = ch.tags;
            else if (ch.data && Array.isArray(ch.data.tags) && ch.data.tags.length) tags = ch.data.tags;
            if (tags.length) subtitle = tags.slice(0, 4).join(' / ');
          }
        } else if (ctx.groupId && Array.isArray(ctx.groups)) {
          const grp = ctx.groups.find((g) => g && g.id === ctx.groupId);
          if (grp) {
            key = 'group:' + grp.id;
            name = grp.name || '群聊对话';
            subtitle = Array.isArray(grp.members) ? `群聊 · ${grp.members.length} 位角色` : '群聊对话中';
          }
        }
      }

      const botMesList = D.querySelectorAll('#chat > .mes[is_user="false"]:not(.smallSysMes)');
      const botMes = botMesList.length ? botMesList[botMesList.length - 1] : null;
      if (botMes) {
        if (!name) {
          const nt = botMes.querySelector('.name_text');
          name = botMes.getAttribute('ch_name') || (nt ? nt.textContent.trim() : '');
        }
        const img = botMes.querySelector('.avatar img');
        if (img && img.src && !img.src.startsWith('data:image/svg')) {
          if (!thumbUrl) thumbUrl = img.src;
          try {
            const u = new URL(img.src, base);
            const f = u.searchParams.get('file');
            if (f) {
              if (!key) key = 'avatar:' + f;
              pushCandidate(new URL('/characters/' + encodeURIComponent(f), base).href);
              pushCandidate(new URL('characters/' + encodeURIComponent(f), base).href);
            }
          } catch (_) {}
          pushCandidate(img.src);
        }
      }

      const previewImg = D.getElementById('avatar_load_preview');
      if (previewImg && previewImg.src && !previewImg.src.includes('ai4.png')) {
        if (!thumbUrl) thumbUrl = previewImg.src;
        pushCandidate(previewImg.src);
      }

      if (!name && !candidates.length) return null;

      if (prefs.customSubtitle && prefs.customSubtitle.trim()) {
        subtitle = prefs.customSubtitle.trim();
      } else if (!subtitle) {
        subtitle = '专属演绎 · 沉浸对话中';
      }

      return {
        key: key || ('name:' + (name || 'default')),
        name: name || '沉浸对话',
        subtitle,
        thumbUrl: thumbUrl || candidates[0] || '',
        candidates
      };
    }

    function getEffectiveBgConfig(who) {
      const ov = who && prefs.charBgOverrides ? prefs.charBgOverrides[who.key] : null;
      return {
        customBgUrl: (ov && typeof ov.customBgUrl === 'string' && ov.customBgUrl.trim())
          ? ov.customBgUrl.trim()
          : (prefs.customBgUrl || '').trim(),
        fit: (ov && ov.fit) || prefs.bgFit || 'cover',
        brightness: ov && typeof ov.brightness === 'number' ? ov.brightness : prefs.brightness,
        bgOpacity: ov && typeof ov.bgOpacity === 'number' ? ov.bgOpacity : prefs.bgOpacity,
        clarity: ov && typeof ov.clarity === 'number' ? ov.clarity : prefs.clarity,
        posX: ov && typeof ov.posX === 'number' ? ov.posX : prefs.posX,
        posY: ov && typeof ov.posY === 'number' ? ov.posY : prefs.posY,
        zoom: ov && typeof ov.zoom === 'number' ? ov.zoom : prefs.bgZoom,
        hasOverride: !!ov
      };
    }

    function setBgSetting(field, value, perChar) {
      if (perChar && currentWho) {
        if (!prefs.charBgOverrides[currentWho.key]) prefs.charBgOverrides[currentWho.key] = {};
        prefs.charBgOverrides[currentWho.key][field] = value;
      } else {
        if (currentWho && prefs.charBgOverrides[currentWho.key] && field in prefs.charBgOverrides[currentWho.key]) {
          prefs.charBgOverrides[currentWho.key][field] = value;
        }
        const mapKey = { fit: 'bgFit', zoom: 'bgZoom' }[field] || field;
        prefs[mapKey] = value;
      }
    }

    function preloadImage(url, registerCancel) {
      return new Promise((resolve, reject) => {
        const image = new P.Image();
        let settled = false;
        const finish = (err) => {
          if (settled) return;
          settled = true;
          P.clearTimeout(timer);
          image.onload = image.onerror = null;
          if (err) reject(err);
          else resolve(image);
        };
        const timer = P.setTimeout(() => finish(new Error('timeout')), 15000);
        image.onload = () => {
          if (image.naturalWidth > 0) finish();
          else finish(new Error('empty'));
        };
        image.onerror = () => finish(new Error('error'));
        if (registerCancel) {
          registerCancel(() => {
            finish(new Error('cancelled'));
            try { image.removeAttribute('src'); } catch (_) {}
          });
        }
        image.referrerPolicy = 'no-referrer';
        image.src = url;
      });
    }

    function setBackgroundActive(on) {
      bgLayer.hidden = !on;
      bgVigEl.hidden = !on;
      D.body.classList.toggle('mufy-bg-loaded', !!on);
      paintNativeBackground();
    }

    function clearBackgroundScene() {
      setBackgroundActive(false);
      displayedBgUrl = '';
      bgImgEl.removeAttribute('src');
      bgMistEl.style.backgroundImage = 'none';
      bgMistEl.style.display = 'none';
    }

    function paintNativeBackground() {
      const onWelcome = !!D.querySelector('#chat .welcomePanel');
      if (bgLayer.hidden || onWelcome) {
        const b = Math.max(10, Math.min(130, Number(prefs.nativeBrightness) || 55));
        const c = Math.max(0, Math.min(100, Number(prefs.nativeClarity) || 90));
        const blur = ((100 - c) * 0.14).toFixed(1);
        const css = `#bg1, #bg_custom { filter: brightness(${b}%) blur(${blur}px) !important; }`;
        if (nativeBgStyleEl.textContent !== css) nativeBgStyleEl.textContent = css;
      } else if (nativeBgStyleEl.textContent !== '') {
        nativeBgStyleEl.textContent = '';
      }
    }

    function paintBackgroundScene(url) {
      if (!url) return;
      fitViewport();
      const cfg = getEffectiveBgConfig(currentWho);
      const brightness = Math.max(0, Math.min(100, Number(cfg.brightness)));
      const opacity = Math.max(0, Math.min(100, Number(cfg.bgOpacity)));
      const clarity = Math.max(0, Math.min(100, Number(cfg.clarity)));
      const posX = Math.max(0, Math.min(100, Number(cfg.posX)));
      const posY = Math.max(0, Math.min(100, Number(cfg.posY)));
      const zoom = Math.max(100, Math.min(160, Number(cfg.zoom)));
      const fit = cfg.fit === 'contain' ? 'contain' : 'cover';

      bgSceneEl.style.filter = 'none';
      bgShadeEl.style.opacity = (1 - brightness / 100).toFixed(3);
      bgImgEl.style.opacity = (opacity / 100).toFixed(3);
      bgMistEl.style.opacity = (opacity / 100).toFixed(3);

      const size = imageSizes.get(url);
      const cw = bgSceneEl.clientWidth || bgLayer.clientWidth || P.innerWidth;
      const ch = bgSceneEl.clientHeight || bgLayer.clientHeight || P.innerHeight;
      const isContain = fit === 'contain' && size && size.width && size.height && cw && ch;

      if (isContain) {
        const ratio = Math.min(cw / size.width, ch / size.height);
        const iw = size.width * ratio;
        const ih = size.height * ratio;
        bgImgEl.style.objectFit = 'contain';
        bgImgEl.style.objectPosition = `${posX}% ${posY}%`;
        bgImgEl.style.width = `${iw}px`;
        bgImgEl.style.height = `${ih}px`;
        bgImgEl.style.left = `${((cw - iw) * posX) / 100}px`;
        bgImgEl.style.top = `${((ch - ih) * posY) / 100}px`;
        const mask = 'linear-gradient(to right,transparent,#000 7%,#000 93%,transparent),linear-gradient(to bottom,transparent,#000 7%,#000 93%,transparent)';
        bgImgEl.style.setProperty('-webkit-mask-image', mask);
        bgImgEl.style.setProperty('mask-image', mask);
        bgImgEl.style.setProperty('-webkit-mask-composite', 'source-in');
        bgImgEl.style.setProperty('mask-composite', 'intersect');
        bgMistEl.style.display = 'block';
        bgMistEl.style.backgroundImage = `url(${cssString(url)})`;
      } else {
        bgImgEl.style.objectFit = 'cover';
        bgImgEl.style.objectPosition = `${posX}% ${posY}%`;
        bgImgEl.style.width = '100%';
        bgImgEl.style.height = '100%';
        bgImgEl.style.left = '0';
        bgImgEl.style.top = '0';
        bgImgEl.style.setProperty('-webkit-mask-image', 'none');
        bgImgEl.style.setProperty('mask-image', 'none');
        bgMistEl.style.display = 'none';
        bgMistEl.style.backgroundImage = 'none';
      }

      bgImgEl.style.filter = clarity >= 100 ? 'none' : `blur(${((100 - clarity) * 0.14).toFixed(2)}px)`;
      bgImgEl.style.transform = zoom === 100 ? 'none' : `scale(${(zoom / 100).toFixed(3)})`;
      bgImgEl.style.transformOrigin = `${posX}% ${posY}%`;

      if (bgImgEl.getAttribute('src') !== url) {
        bgImgEl.referrerPolicy = 'no-referrer';
        bgImgEl.src = url;
      }

      const vig = Math.max(0, Math.min(90, Number(prefs.vignette) || 0)) / 100;
      const vigTop = Math.min(0.92, vig + 0.14).toFixed(2);
      const vigMid = (vig * 0.62).toFixed(2);
      const vigBot = Math.min(0.95, vig + 0.28).toFixed(2);
      bgVigEl.style.background = `linear-gradient(to bottom,
        rgba(10,10,16,${vigTop}) 0%,
        rgba(10,10,16,${vigMid}) 26%,
        rgba(10,10,16,${vigMid}) 70%,
        rgba(10,10,16,${vigBot}) 100%)`;
    }

    function updateBgStatusUI() {
      if (!studioShadow) return;
      const el = studioShadow.querySelector('#bg-status');
      if (!el) return;
      el.textContent = bgStatusText;
      el.classList.toggle('error', !!bgIsError);
      el.hidden = !bgStatusText;
    }

    function syncBackground(force) {
      if (dead) return;
      const onWelcome = !!D.querySelector('#chat .welcomePanel');
      if (onWelcome || !currentWho) {
        activeBgCandidatesKey = '';
        if (cancelBgLoad) { cancelBgLoad(); cancelBgLoad = null; }
        clearBackgroundScene();
        bgStatusText = onWelcome ? '当前位于首页，显示酒馆原背景。' : '';
        bgIsError = false;
        updateBgStatusUI();
        return;
      }

      const cfg = getEffectiveBgConfig(currentWho);
      const list = [];
      if (cfg.customBgUrl) {
        const cu = safeUrl(cfg.customBgUrl);
        if (cu) list.push(cu);
      }
      if (prefs.useCharBg && currentWho.candidates.length) {
        for (const u of currentWho.candidates) {
          if (!list.includes(u)) list.push(u);
        }
      }

      if (!list.length) {
        activeBgCandidatesKey = '';
        if (cancelBgLoad) { cancelBgLoad(); cancelBgLoad = null; }
        clearBackgroundScene();
        bgStatusText = prefs.useCharBg ? '未检测到角色卡图片，当前使用酒馆原背景。' : '已关闭角色卡底图，当前使用酒馆原背景。';
        bgIsError = false;
        updateBgStatusUI();
        return;
      }

      const key = list.join('|');
      if (!force && key === activeBgCandidatesKey) {
        if (displayedBgUrl && !bgLayer.hidden) paintBackgroundScene(displayedBgUrl);
        return;
      }

      activeBgCandidatesKey = key;
      const epoch = ++bgLoadEpoch;
      if (cancelBgLoad) { cancelBgLoad(); cancelBgLoad = null; }

      bgStatusText = '正在加载角色底图…';
      bgIsError = false;
      updateBgStatusUI();

      const customTarget = cfg.customBgUrl ? safeUrl(cfg.customBgUrl) : '';
      const roleName = currentWho.name;
      let idx = 0;

      const tryNext = () => {
        if (dead || epoch !== bgLoadEpoch) return;
        if (idx >= list.length) {
          cancelBgLoad = null;
          clearBackgroundScene();
          bgStatusText = '底图加载失败，已回退酒馆原背景。';
          bgIsError = true;
          updateBgStatusUI();
          return;
        }
        const candidateUrl = list[idx++];
        preloadImage(candidateUrl, (cancel) => { cancelBgLoad = cancel; }).then((img) => {
          if (dead || epoch !== bgLoadEpoch) return;
          cancelBgLoad = null;
          displayedBgUrl = candidateUrl;
          imageSizes.set(candidateUrl, { width: img.naturalWidth, height: img.naturalHeight });
          setBackgroundActive(true);
          paintBackgroundScene(candidateUrl);
          bgStatusText = customTarget && candidateUrl === customTarget
            ? '已加载自定义底图'
            : `已加载「${roleName}」角色卡原图`;
          bgIsError = false;
          updateBgStatusUI();
          updateStudioPreview();
        }).catch(() => {
          if (dead || epoch !== bgLoadEpoch) return;
          tryNext();
        });
      };

      tryNext();
    }

    function syncCharacterUI(force) {
      if (dead) return;
      const who = identifyCharacter();
      currentWho = who;

      const sig = who ? `${who.key}|${who.name}|${who.subtitle}|${who.thumbUrl}` : 'welcome';
      if (force || sig !== lastHeaderSig) {
        lastHeaderSig = sig;
        const nameEl = topStack.querySelector('#mufy-char-name');
        const subEl = topStack.querySelector('#mufy-char-sub');
        const avEl = topStack.querySelector('#mufy-avatar-img');
        if (nameEl) nameEl.textContent = who ? who.name : '沉浸对话';
        if (subEl) subEl.textContent = who ? who.subtitle : '专属演绎 · 沉浸对话中';
        if (avEl) {
          if (who && who.thumbUrl) {
            if (avEl.getAttribute('src') !== who.thumbUrl) {
              avEl.style.visibility = 'visible';
              avEl.onerror = () => { avEl.style.visibility = 'hidden'; };
              avEl.src = who.thumbUrl;
            }
          } else {
            avEl.style.visibility = 'hidden';
            avEl.removeAttribute('src');
          }
        }
      }

      syncBackground(force);
      updateStudioPreview();
    }

    // ---------- 4. 字体与全局视觉变量应用 ----------
    function syncWebFont() {
      const preset = FONT_PRESETS[prefs.fontPreset] || FONT_PRESETS.system;
      const url = prefs.fontPreset === 'custom' ? (prefs.customFontUrl || '').trim() : preset.url;
      const LINK_ID = 'mufy-v42-webfont-link';
      let linkEl = D.getElementById(LINK_ID);

      if (!url) {
        if (linkEl) linkEl.remove();
        customFontStyleEl.textContent = '';
        return;
      }

      const isDirectFont = /\.(woff2?|ttf|otf)(\?.*)?$/i.test(url);
      if (isDirectFont) {
        if (linkEl) linkEl.remove();
        const alias = (prefs.customFontFamily || '').trim() || 'LensCustomFont';
        customFontStyleEl.textContent = `@font-face { font-family: ${cssString(alias)}; src: url(${cssString(url)}); font-display: swap; }`;
      } else {
        customFontStyleEl.textContent = '';
        if (!linkEl) {
          linkEl = D.createElement('link');
          linkEl.id = LINK_ID;
          linkEl.rel = 'stylesheet';
          D.head.appendChild(linkEl);
        }
        if (linkEl.href !== url) linkEl.href = url;
      }
    }

    function updateTopOffset() {
      syncDrawerOverlayState();
      const topOpen = D.body.classList.contains('mufy-topbar-open')
        || D.body.classList.contains('mufy-drawer-open');
      const headerH = prefs.headerStyle === 'floating' ? 62 : 54;
      const noticeH = prefs.showNotice ? 32 : 0;
      const topBarH = topOpen ? 40 : 0;
      D.documentElement.style.setProperty('--mufy-top-offset', `${topBarH + headerH + noticeH}px`);
    }

    function applyAllPrefs() {
      const root = D.documentElement;
      const body = D.body;
      body.classList.add('mufy-js-active');
      body.classList.toggle('mufy-qr-collapsed', !prefs.qrOpen);
      body.classList.toggle('mufy-anim-on', !!prefs.animOn);

      syncWebFont();
      const fontFamily = getResolvedFontFamily();

      root.style.setProperty('--mufy-font', fontFamily);
      root.style.setProperty('--mufy-font-size', `${prefs.fontSize}px`);
      root.style.setProperty('--mufy-line-height', `${prefs.lineHeight}`);
      root.style.setProperty('--mufy-para-gap', `${prefs.paraGap}em`);
      root.style.setProperty('--mufy-letter-spacing', `${prefs.letterSpacing}em`);
      root.style.setProperty('--mufy-chat-px', `${prefs.chatPx}px`);
      root.style.setProperty('--mufy-mes-gap', `${prefs.mesGap}px`);
      root.style.setProperty('--mufy-text-align', prefs.textAlign || 'justify');
      root.style.setProperty('--mufy-indent', prefs.indent2 ? '2em' : '0em');
      root.style.setProperty('--mufy-user-indent', prefs.userIndent2 ? '2em' : '0em');
      root.style.setProperty('--mufy-show-inline-name', prefs.showInlineName ? 'flex' : 'none');

      body.setAttribute('data-mufy-header-style', prefs.headerStyle || 'glass');

      root.style.setProperty('--mufy-ink', prefs.mainColor);
      root.style.setProperty('--mufy-muted', prefs.italicColor);
      const shA = (Math.max(0, Math.min(100, prefs.textShadowAmt)) / 100).toFixed(2);
      const shGlow = (Math.max(0, Math.min(100, prefs.textShadowAmt)) / 200).toFixed(2);
      root.style.setProperty('--mufy-text-shadow', prefs.textShadowAmt > 0
        ? `0 1px 2px rgba(0, 0, 0, ${shA}), 0 0 10px rgba(0, 0, 0, ${shGlow})`
        : 'none');

      body.setAttribute('data-mufy-quote-style', prefs.quoteStyle || 'pill');
      root.style.setProperty('--mufy-quote-color', prefs.quoteColor);
      root.style.setProperty('--mufy-quote-bg', hexToRgba(prefs.quoteBgColor, prefs.quoteBgAlpha));
      root.style.setProperty('--mufy-quote-accent', prefs.quoteAccentColor);
      root.style.setProperty('--mufy-quote-weight', prefs.quoteBold ? '600' : '400');

      body.setAttribute('data-mufy-ai-style', prefs.aiStyle || 'none');
      if (prefs.aiStyle === 'none') {
        root.style.setProperty('--mufy-ai-bg', 'transparent');
        root.style.setProperty('--mufy-ai-bg2', 'transparent');
        root.style.setProperty('--mufy-ai-blur', '0px');
        root.style.setProperty('--mufy-ai-border', 'transparent');
        root.style.setProperty('--mufy-ai-pad', '2px 2px 0');
      } else {
        root.style.setProperty('--mufy-ai-bg', hexToRgba(prefs.aiBgColor, prefs.aiBgAlpha));
        root.style.setProperty('--mufy-ai-bg2', hexToRgba(prefs.aiBgColor2 || '#232038', Math.max(18, prefs.aiBgAlpha * 0.78)));
        root.style.setProperty('--mufy-ai-blur', `${prefs.aiBlur}px`);
        root.style.setProperty('--mufy-ai-border', `rgba(255, 255, 255, ${(prefs.aiBorderAlpha / 100).toFixed(2)})`);
        root.style.setProperty('--mufy-ai-radius', `${prefs.aiRadius}px`);
        root.style.setProperty('--mufy-ai-pad', `${prefs.aiPad}px ${Math.round(prefs.aiPad * 1.15)}px`);
      }

      body.setAttribute('data-mufy-user-style', prefs.userStyle || 'bubble');
      root.style.setProperty('--mufy-user-bg', hexToRgba(prefs.userBgColor, prefs.userBgAlpha));
      root.style.setProperty('--mufy-user-bg2', hexToRgba(prefs.userBgColor2 || '#4a4070', Math.max(20, prefs.userBgAlpha * 0.85)));
      root.style.setProperty('--mufy-user-color', prefs.userTextColor || '#f8f8fb');
      root.style.setProperty('--mufy-user-blur', `${prefs.userBlur}px`);
      root.style.setProperty('--mufy-user-radius', `${prefs.userRadius}px`);
      const borderA = ['wire', 'corner', 'rightline', 'underline'].includes(prefs.userStyle)
        ? Math.max(45, prefs.userBorderAlpha)
        : prefs.userBorderAlpha;
      root.style.setProperty('--mufy-user-border', hexToRgba(prefs.userBorderColor || '#ffffff', borderA));

      body.setAttribute('data-mufy-cot-style', prefs.cotStyle || 'pill');
      const safeCotTitle = String(prefs.cotTitle || '✦ 思维深潜区').replace(/\\/g, '\\\\').replace(/"/g, '\\"');
      root.style.setProperty('--mufy-cot-title', `"${safeCotTitle}"`);
      root.style.setProperty('--mufy-cot-color', prefs.cotColor);
      root.style.setProperty('--mufy-cot-accent', prefs.cotAccent);
      root.style.setProperty('--mufy-cot-scale', (prefs.cotScale / 100).toFixed(2));
      body.setAttribute('data-mufy-input-style', prefs.inputStyle || 'glass');

      const noticeBar = topStack.querySelector('#mufy-notice-bar');
      const noticeTextEl = topStack.querySelector('#mufy-notice-text');
      if (noticeTextEl) noticeTextEl.textContent = prefs.noticeText || '';
      if (noticeBar) noticeBar.classList.toggle('mufy-hidden', !prefs.showNotice);

      const qrBtn = D.getElementById('mufy-qr-toggle');
      if (qrBtn) qrBtn.classList.toggle('active', !!prefs.qrOpen);

      if (displayedBgUrl && !bgLayer.hidden) {
        paintBackgroundScene(displayedBgUrl);
      } else {
        paintNativeBackground();
      }
      updateTopOffset();
      updateStudioPreview();
    }

    function renderSlider(label, key, min, max, step, val, unit, extraAttr) {
      const pct = calcPct(val, min, max);
      return `
        <div class="slider-box">
          <div class="slider-head">
            <span>${label}</span>
            <span class="slider-val" data-val-for="${key}">${val}${unit}</span>
          </div>
          <input class="slider" type="range" min="${min}" max="${max}" step="${step}" data-range="${key}" data-unit="${unit}" ${extraAttr || ''} value="${val}" style="--fill:${pct}">
        </div>
      `;
    }

    // ---------- 5. 右上角第一个按钮（☀️）：参考图同款超紧凑快捷浮卡（亮度 / 清晰度 / 透明度） ----------
    function renderQuickBgCard() {
      if (!bgShadow) return;
      const cfg = getEffectiveBgConfig(currentWho);
      const onNative = bgLayer.hidden || !!D.querySelector('#chat .welcomePanel');

      const brightVal = onNative ? prefs.nativeBrightness : cfg.brightness;
      const brightMax = onNative ? 120 : 100;
      const brightMin = onNative ? 10 : 0;
      const clarityVal = onNative ? prefs.nativeClarity : cfg.clarity;
      const opacityVal = cfg.bgOpacity;

      bgShadow.innerHTML = `
        <style>${SHADOW_PANEL_CSS}</style>
        <div class="veil quick-bg-veil">
          <div class="backdrop-tap" data-close="1"></div>
          <section class="quick-bg-card" role="dialog" aria-label="快捷亮度与清晰度调节">
            <div class="q-item">
              <div class="q-head"><span>亮度调节</span><span class="q-val" data-qval="brightness">${brightVal}%</span></div>
              <input class="slider" type="range" min="${brightMin}" max="${brightMax}" step="1" data-qrange="brightness" value="${brightVal}" style="--fill:${calcPct(brightVal, brightMin, brightMax)}">
            </div>
            <div class="q-item">
              <div class="q-head"><span>清晰度调节</span><span class="q-val" data-qval="clarity">${clarityVal}%</span></div>
              <input class="slider" type="range" min="0" max="100" step="1" data-qrange="clarity" value="${clarityVal}" style="--fill:${calcPct(clarityVal, 0, 100)}">
            </div>
            ${onNative ? '' : `
              <div class="q-item">
                <div class="q-head"><span>透明度调节</span><span class="q-val" data-qval="bgOpacity">${opacityVal}%</span></div>
                <input class="slider" type="range" min="0" max="100" step="1" data-qrange="bgOpacity" value="${opacityVal}" style="--fill:${calcPct(opacityVal, 0, 100)}">
              </div>
            `}
          </section>
        </div>
      `;

      const cardEl = bgShadow.querySelector('.quick-bg-card');
      bgShadow.querySelector('[data-close]').addEventListener('click', closeAllPopovers);

      bgShadow.querySelectorAll('[data-qrange]').forEach((inp) => {
        const key = inp.getAttribute('data-qrange');
        const valEl = bgShadow.querySelector(`[data-qval="${key}"]`);
        const startPeek = () => cardEl.classList.add('peeking');
        const endPeek = () => cardEl.classList.remove('peeking');
        inp.addEventListener('pointerdown', startPeek);
        inp.addEventListener('touchstart', startPeek, { passive: true });
        inp.addEventListener('pointerup', endPeek);
        inp.addEventListener('touchend', endPeek, { passive: true });
        inp.addEventListener('touchcancel', endPeek, { passive: true });

        inp.addEventListener('input', () => {
          const num = Number(inp.value);
          updateSliderFill(inp);
          if (valEl) valEl.textContent = `${num}%`;
          if (onNative) {
            if (key === 'brightness') prefs.nativeBrightness = num;
            else if (key === 'clarity') prefs.nativeClarity = num;
          } else {
            setBgSetting(key, num, false);
          }
          applyAllPrefs();
        });
        inp.addEventListener('change', () => {
          endPeek();
          savePrefs();
        });
      });
    }

    function toggleQuickBgCard() {
      try {
        const wasOpen = !!bgHost;
        closeAllPopovers();
        if (wasOpen) return;

        bgHost = D.createElement('div');
        bgHost.id = 'mufy-bg-host-v43';
        D.body.appendChild(bgHost);
        bgShadow = bgHost.attachShadow({ mode: 'open' });
        fitViewport();
        renderQuickBgCard();
        if (P.__lensOS && P.__lensOS.registerShadowRoot) P.__lensOS.registerShadowRoot(bgShadow);
        const bVis = topStack.querySelector('#mufy-btn-visual');
        if (bVis) bVis.classList.add('active');
      } catch (err) {
        console.error('[透镜] 快捷调节浮窗出错:', err);
        notify('打开快捷调节失败：' + (err && err.message ? err.message : String(err)), true);
      }
    }


    // ---------- 5B. 右上角第二个按钮（💬）：右侧滑出侧边栏 / 可拖动精致悬浮窗（一键切换） ----------
    const HIST_MODE_KEY = 'lens_history_view_mode_v1';

    function loadHistViewMode() {
      try {
        const m = P.localStorage.getItem(HIST_MODE_KEY);
        return m === 'float' ? 'float' : 'sidebar';
      } catch (_) {
        return 'sidebar';
      }
    }

    function saveHistViewMode(mode) {
      try { P.localStorage.setItem(HIST_MODE_KEY, mode); } catch (_) {}
    }

    function getSTHeaders() {
      const ctx = getSTContext();
      if (ctx && typeof ctx.getRequestHeaders === 'function') {
        try { return ctx.getRequestHeaders(); } catch (_) {}
      }
      if (typeof P.getRequestHeaders === 'function') {
        try { return P.getRequestHeaders(); } catch (_) {}
      }
      return { 'Content-Type': 'application/json' };
    }

    function stripJsonl(name) {
      return String(name || '').trim().replace(/\.jsonl$/i, '');
    }

    function ensureJsonl(name) {
      const bare = stripJsonl(name);
      return bare ? `${bare}.jsonl` : '';
    }

    function cleanHistoryPreview(raw) {
      let s = String(raw || '');
      if (!s.trim()) return '（暂无消息内容）';
      const contentMatch = s.match(/<content>([\s\S]*?)(?:<\/content>|$)/i);
      if (contentMatch && contentMatch[1] && contentMatch[1].trim().length >= 8) {
        s = contentMatch[1];
      }
      s = s
        .replace(/<mm_cot>[\s\S]*?<\/mm_cot>/gi, ' ')
        .replace(/<think>[\s\S]*?<\/think>/gi, ' ')
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<script[\s\S]*?<\/script>/gi, ' ')
        .replace(/<details[\s\S]*?<\/details>/gi, ' ')
        .replace(/<!--[\s\S]*?-->/g, ' ')
        .replace(/\[状态栏开始\][\s\S]*?\[状态栏结束\]/g, ' ')
        .replace(/\[行动选项开始\][\s\S]*?\[行动选项结束\]/g, ' ')
        .replace(/\[附栏开始[\s\S]*?\[附栏结束\]/g, ' ')
        .replace(/\[小剧场开始[\s\S]*?\[小剧场结束\]/g, ' ')
        .replace(/<[^>]+>/g, ' ')
        .replace(/\*\*|__|~~|`/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (!s) {
        s = String(raw || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      }
      return s || '（暂无消息内容）';
    }

    function formatHistoryDate(raw) {
      if (!raw) return '';
      if (typeof raw === 'number' && Number.isFinite(raw)) {
        const d = new Date(raw);
        if (!Number.isNaN(d.getTime())) {
          const pad = (n) => String(n).padStart(2, '0');
          return `${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
        }
      }
      const str = String(raw).trim();
      const zh = str.match(/(\d{4})年(\d{1,2})月(\d{1,2})日\s*(\d{1,2}:\d{2})?/);
      if (zh) {
        const pad = (n) => String(n).padStart(2, '0');
        return `${pad(zh[2])}/${pad(zh[3])}${zh[4] ? ' ' + zh[4] : ''}`;
      }
      const stTs = str.match(/(\d{4})-(\d{2})-(\d{2})@(\d{2})h(\d{2})m/);
      if (stTs) return `${stTs[2]}/${stTs[3]} ${stTs[4]}:${stTs[5]}`;
      const d = new Date(str);
      if (!Number.isNaN(d.getTime())) {
        const pad = (n) => String(n).padStart(2, '0');
        return `${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
      }
      return str;
    }

    function getActiveChatContextMeta() {
      const ctx = getSTContext();
      if (!ctx) return null;
      const isGroup = Boolean(ctx.groupId);
      const chatId = stripJsonl(typeof ctx.getCurrentChatId === 'function' ? ctx.getCurrentChatId() : '');
      if (isGroup) {
        const grp = Array.isArray(ctx.groups) ? ctx.groups.find((g) => g && g.id === ctx.groupId) : null;
        return {
          isGroup: true,
          groupId: ctx.groupId,
          avatar: '',
          name: (grp && grp.name) || (currentWho && currentWho.name) || '群聊',
          thumb: (grp && grp.avatar_url) || (currentWho && currentWho.thumbUrl) || '',
          currentChat: chatId || stripJsonl(grp && grp.chat_id),
        };
      }
      const chars = Array.isArray(ctx.characters) ? ctx.characters : [];
      let ch = (ctx.characterId != null && chars[ctx.characterId]) ? chars[ctx.characterId] : null;
      if (!ch && ctx.name2) ch = chars.find((c) => c && c.name === ctx.name2) || null;
      if (!ch) return null;
      return {
        isGroup: false,
        groupId: '',
        avatar: ch.avatar || '',
        name: ch.name || (currentWho && currentWho.name) || '当前角色',
        thumb: ch.avatar ? `/thumbnail?type=avatar&file=${encodeURIComponent(ch.avatar)}` : ((currentWho && currentWho.thumbUrl) || ''),
        currentChat: chatId || stripJsonl(ch.chat),
      };
    }

    async function startNewSTChat() {
      const ctx = getSTContext();
      try {
        if (ctx && typeof ctx.saveChat === 'function') await ctx.saveChat();
      } catch (_) {}
      if (ctx && typeof ctx.doNewChat === 'function') {
        try {
          await ctx.doNewChat({ deleteCurrentChat: false });
          notify('已开启新对话');
          return;
        } catch (_) {}
      }
      const btn = D.getElementById('option_start_new_chat');
      if (btn) {
        btn.click();
        return;
      }
      if (ctx && typeof ctx.executeSlashCommandsWithOptions === 'function') {
        ctx.executeSlashCommandsWithOptions('/newchat');
      }
    }

    async function fetchSavedChatsList(meta) {
      if (!meta) return [];
      const headers = getSTHeaders();
      let rawList = [];
      try {
        if (meta.isGroup) {
          const resp = await P.fetch('/api/chats/search', {
            method: 'POST',
            headers,
            body: JSON.stringify({ query: '', group_id: meta.groupId }),
          });
          if (resp.ok) rawList = await resp.json();
        } else {
          const resp = await P.fetch('/api/characters/chats', {
            method: 'POST',
            headers,
            body: JSON.stringify({ avatar_url: meta.avatar, simple: false }),
          });
          if (resp.ok) rawList = await resp.json();
        }
      } catch (err) {
        console.warn('[透镜] 读取历史对话失败:', err);
      }
      const arr = Array.isArray(rawList) ? rawList : (rawList && typeof rawList === 'object' ? Object.values(rawList) : []);
      return arr
        .filter((item) => item && typeof item === 'object' && item.file_name)
        .map((item) => {
          const bare = stripJsonl(item.file_name);
          const rawDate = item.last_mes || item.last_mes_time || '';
          const tsNum = typeof rawDate === 'number' ? rawDate : (Date.parse(String(rawDate).replace(/年|月/g, '/').replace(/日/, '')) || 0);
          return {
            fileName: item.file_name,
            bareName: bare,
            preview: cleanHistoryPreview(item.mes || ''),
            dateText: formatHistoryDate(rawDate || bare),
            tsNum,
            fileSize: item.file_size || '',
            chatItems: item.chat_items != null ? Number(item.chat_items) : null,
            isCurrent: meta.currentChat && bare === meta.currentChat,
          };
        })
        .sort((a, b) => Number(b.isCurrent) - Number(a.isCurrent) || (b.tsNum - a.tsNum));
    }

    async function toggleHistoryMenu() {
      if (historyHost) {
        closeAllPopovers();
        return;
      }

      const meta = getActiveChatContextMeta();
      if (!meta) {
        closeAllPopovers();
        const optChat = D.getElementById('option_select_chat');
        if (optChat) optChat.click();
        return;
      }

      closeAllPopovers();
      historyHost = D.createElement('div');
      historyHost.id = 'mufy-history-host-v45';
      D.body.appendChild(historyHost);
      historyShadow = historyHost.attachShadow({ mode: 'open' });
      fitViewport();
      if (P.__lensOS && P.__lensOS.registerShadowRoot) P.__lensOS.registerShadowRoot(historyShadow);
      const bHist = topStack.querySelector('#mufy-btn-history');
      if (bHist) bHist.classList.add('active');

      let viewMode = loadHistViewMode(); // 'sidebar' | 'float'
      let floatPos = null; // { left, top } once dragged
      let chats = [];
      let loading = true;
      let searchKw = '';
      let saveBoxOpen = false;
      let saveNameDraft = '';
      let saveAlsoFav = false;
      let savingBusy = false;
      let openMenuFile = '';
      let renamingFile = '';
      let renameDraft = '';

      const reloadList = async () => {
        loading = true;
        paint();
        chats = await fetchSavedChatsList(meta);
        loading = false;
        paint();
      };

      const paint = () => {
        if (!historyShadow) return;
        const listElPrev = historyShadow.querySelector('.hist-list');
        const savedScroll = listElPrev ? listElPrev.scrollTop : 0;

        const kw = searchKw.trim().toLowerCase();
        const filtered = kw
          ? chats.filter((c) => (c.bareName + ' ' + c.preview + ' ' + c.dateText).toLowerCase().includes(kw))
          : chats;

        const floatInlineStyle = (viewMode === 'float' && floatPos)
          ? `left:${floatPos.left}px;top:${floatPos.top}px;`
          : '';

        historyShadow.innerHTML = `
          <style>${SHADOW_PANEL_CSS}</style>
          <div class="hist-veil mode-${viewMode}">
            <div class="backdrop-tap" data-close="1"></div>
            <aside class="hist-drawer" id="hist-drawer" role="dialog" aria-label="历史对话" style="${floatInlineStyle}">
              <div class="hist-head" id="hist-drag-handle" title="${viewMode === 'float' ? '按住拖动悬浮窗' : ''}">
                <div class="hist-title-left">
                  ${meta.thumb ? `<img class="hist-mini-av" src="${escHtml(meta.thumb)}" alt="">` : ''}
                  <span class="hist-title-txt">历史对话</span>
                  <span class="hist-cnt">${chats.length}</span>
                </div>
                <div class="hist-head-right">
                  <button type="button" class="hist-mode-btn" id="hl-mode-toggle" title="切换侧边栏 / 悬浮窗">
                    ${viewMode === 'sidebar' ? '◫ 悬浮窗' : '◧ 侧边栏'}
                  </button>
                  <button type="button" class="hist-x-btn" id="hl-close" aria-label="关闭">×</button>
                </div>
              </div>

              <div class="hist-tools">
                <button type="button" class="hist-tool-btn pri" id="hl-new">+ 新对话</button>
                <button type="button" class="hist-tool-btn ${saveBoxOpen ? 'active' : ''}" id="hl-save-toggle">存并新开</button>
                <button type="button" class="hist-tool-btn" id="hl-import">导入</button>
                <button type="button" class="hist-tool-btn" id="hl-native" title="酒馆原生记录与备份">原生</button>
              </div>

              ${saveBoxOpen ? `
                <div class="hist-save-inline">
                  <input class="hist-inp" id="hl-save-inp" type="text" placeholder="给当前存档命名（留空保留原名）…" value="${escHtml(saveNameDraft)}">
                  <div class="hist-save-inline-row">
                    <span class="hist-save-chk ${saveAlsoFav ? 'on' : ''}" id="hl-save-fav">${saveAlsoFav ? '★' : '☆'} 同步收藏到首页</span>
                    <div style="display:flex;gap:5px;">
                      <button type="button" class="hist-mini-act" id="hl-save-cancel">取消</button>
                      <button type="button" class="hist-mini-act pri" id="hl-save-go" ${savingBusy ? 'disabled' : ''}>${savingBusy ? '保存中…' : '保存并新开'}</button>
                    </div>
                  </div>
                </div>
              ` : ''}

              <div class="hist-search-wrap">
                <input class="hist-inp" id="hl-search" type="text" placeholder="搜索存档名或聊天内容…" value="${escHtml(searchKw)}">
              </div>

              <div class="hist-list">
                ${loading
                  ? '<div class="hist-empty">正在读取历史对话…</div>'
                  : (filtered.length
                    ? filtered.map((c) => {
                      const isRenaming = renamingFile === c.fileName;
                      const isMenuOpen = openMenuFile === c.fileName;
                      const metaParts = [];
                      if (c.chatItems != null) metaParts.push(`${c.chatItems} 条`);
                      if (c.fileSize) metaParts.push(c.fileSize);
                      return `
                        <div class="hist-row ${c.isCurrent ? 'is-current' : ''}" data-open-file="${escHtml(c.bareName)}">
                          ${isRenaming ? `
                            <div class="hist-ren-row">
                              <input class="hist-inp" id="hl-ren-inp" style="height:28px;font-size:12px;" value="${escHtml(renameDraft)}">
                              <button type="button" class="hist-mini-act pri" data-ren-ok="${escHtml(c.fileName)}">保存</button>
                              <button type="button" class="hist-mini-act" data-ren-cancel="1">取消</button>
                            </div>
                          ` : `
                            <div class="hist-row-top">
                              <div class="hist-row-title-wrap">
                                <span class="hist-row-name">${escHtml(c.bareName)}</span>
                                ${c.isCurrent ? '<span class="hist-cur-tag">当前</span>' : ''}
                              </div>
                              <button type="button" class="hist-more-btn ${isMenuOpen ? 'open' : ''}" data-more-file="${escHtml(c.fileName)}" aria-label="更多操作">⋮</button>
                            </div>
                          `}
                          ${isMenuOpen ? `
                            <div class="hist-row-menu" data-card-menu="1">
                              <button type="button" data-act="rename" data-file="${escHtml(c.fileName)}" data-bare="${escHtml(c.bareName)}">✏️ 重命名</button>
                              <button type="button" data-act="fav" data-file="${escHtml(c.fileName)}" data-bare="${escHtml(c.bareName)}">★ 收藏到首页</button>
                              <button type="button" data-act="export" data-file="${escHtml(c.fileName)}" data-bare="${escHtml(c.bareName)}">⬇ 导出存档</button>
                              <button type="button" class="danger" data-act="delete" data-file="${escHtml(c.fileName)}" data-bare="${escHtml(c.bareName)}">🗑️ 删除对话</button>
                            </div>
                          ` : ''}
                          <div class="hist-row-preview">${escHtml(c.preview)}</div>
                          <div class="hist-row-meta">
                            <span>${escHtml(metaParts.join(' · ') || '点击切换')}</span>
                            <span>${escHtml(c.dateText)}</span>
                          </div>
                        </div>
                      `;
                    }).join('')
                    : '<div class="hist-empty">没有找到符合条件的历史对话</div>')}
              </div>
            </aside>
          </div>
        `;

        const newList = historyShadow.querySelector('.hist-list');
        if (newList && savedScroll) newList.scrollTop = savedScroll;

        // 关闭与模式切换
        historyShadow.querySelector('[data-close]').addEventListener('click', closeAllPopovers);
        historyShadow.querySelector('#hl-close').addEventListener('click', (e) => { e.stopPropagation(); closeAllPopovers(); });
        historyShadow.querySelector('#hl-mode-toggle').addEventListener('click', (e) => {
          e.stopPropagation();
          viewMode = viewMode === 'sidebar' ? 'float' : 'sidebar';
          floatPos = null;
          saveHistViewMode(viewMode);
          paint();
        });

        // 悬浮窗模式支持标题栏拖动
        if (viewMode === 'float') {
          const handle = historyShadow.querySelector('#hist-drag-handle');
          const drawer = historyShadow.querySelector('#hist-drawer');
          if (handle && drawer) {
            handle.addEventListener('pointerdown', (e) => {
              if (e.target && e.target.closest && e.target.closest('button')) return;
              const rect = drawer.getBoundingClientRect();
              const startX = e.clientX;
              const startY = e.clientY;
              const origL = rect.left;
              const origT = rect.top;
              drawer.style.left = `${origL}px`;
              drawer.style.top = `${origT}px`;
              const onMove = (mv) => {
                const vw = P.innerWidth || 390;
                const vh = P.innerHeight || 700;
                const nl = Math.max(6, Math.min(vw - rect.width - 6, origL + (mv.clientX - startX)));
                const nt = Math.max(6, Math.min(vh - 60, origT + (mv.clientY - startY)));
                floatPos = { left: Math.round(nl), top: Math.round(nt) };
                drawer.style.left = `${floatPos.left}px`;
                drawer.style.top = `${floatPos.top}px`;
              };
              const onUp = () => {
                P.removeEventListener('pointermove', onMove);
                P.removeEventListener('pointerup', onUp);
                P.removeEventListener('pointercancel', onUp);
              };
              P.addEventListener('pointermove', onMove);
              P.addEventListener('pointerup', onUp);
              P.addEventListener('pointercancel', onUp);
            });
          }
        }

        // 顶部 4 个快捷操作
        historyShadow.querySelector('#hl-new').addEventListener('click', () => {
          closeAllPopovers();
          startNewSTChat();
        });
        historyShadow.querySelector('#hl-save-toggle').addEventListener('click', () => {
          saveBoxOpen = !saveBoxOpen;
          paint();
          if (saveBoxOpen) {
            const si = historyShadow.querySelector('#hl-save-inp');
            if (si) si.focus();
          }
        });
        historyShadow.querySelector('#hl-import').addEventListener('click', () => {
          const fileInp = D.getElementById('chat_import_file');
          if (fileInp) { closeAllPopovers(); fileInp.click(); return; }
          closeAllPopovers();
          const optChat = D.getElementById('option_select_chat');
          if (optChat) optChat.click();
        });
        historyShadow.querySelector('#hl-native').addEventListener('click', () => {
          closeAllPopovers();
          const optChat = D.getElementById('option_select_chat');
          if (optChat) optChat.click();
        });

        // 原地「保存并新开」控件事件
        const saveInp = historyShadow.querySelector('#hl-save-inp');
        if (saveInp) saveInp.addEventListener('input', () => { saveNameDraft = saveInp.value; });
        const saveFav = historyShadow.querySelector('#hl-save-fav');
        if (saveFav) saveFav.addEventListener('click', () => { saveAlsoFav = !saveAlsoFav; paint(); });
        const saveCancel = historyShadow.querySelector('#hl-save-cancel');
        if (saveCancel) saveCancel.addEventListener('click', () => { saveBoxOpen = false; paint(); });
        const saveGo = historyShadow.querySelector('#hl-save-go');
        if (saveGo) {
          saveGo.addEventListener('click', async () => {
            if (savingBusy) return;
            const customName = saveNameDraft.trim().replace(/[\\/:*?"<>|]/g, '_');
            savingBusy = true;
            paint();
            try {
              const ctx = getSTContext();
              if (ctx && typeof ctx.saveChat === 'function') await ctx.saveChat();
              if (customName && meta.currentChat && customName !== meta.currentChat) {
                const resp = await P.fetch('/api/chats/rename', {
                  method: 'POST',
                  headers: getSTHeaders(),
                  body: JSON.stringify({
                    is_group: meta.isGroup,
                    avatar_url: meta.avatar,
                    original_file: ensureJsonl(meta.currentChat),
                    renamed_file: ensureJsonl(customName),
                  }),
                });
                if (!resp.ok) notify('重命名未成功，已按原名保存当前对话', true);
              }
              if (saveAlsoFav && P.__lensOS && P.__lensOS.modules && P.__lensOS.modules.homeHub && typeof P.__lensOS.modules.homeHub.bookmarkCurrentChat === 'function') {
                try { P.__lensOS.modules.homeHub.bookmarkCurrentChat(); } catch (_) {}
              }
              closeAllPopovers();
              await startNewSTChat();
            } catch (err) {
              savingBusy = false;
              notify('保存并开启新对话失败：' + (err && err.message ? err.message : String(err)), true);
              paint();
            }
          });
        }

        // 搜索框
        const sInp = historyShadow.querySelector('#hl-search');
        if (sInp) {
          sInp.addEventListener('input', () => {
            searchKw = sInp.value;
            const pos = sInp.selectionStart;
            paint();
            const nxt = historyShadow.querySelector('#hl-search');
            if (nxt) { nxt.focus(); try { nxt.setSelectionRange(pos, pos); } catch (_) {} }
          });
        }

        // 点击空白处收起行内 ⋮ 菜单
        historyShadow.querySelector('#hist-drawer').addEventListener('click', (e) => {
          if (!openMenuFile) return;
          if (e.target && e.target.closest && (e.target.closest('[data-card-menu]') || e.target.closest('[data-more-file]'))) return;
          openMenuFile = '';
          paint();
        });

        // ⋮ 按钮
        historyShadow.querySelectorAll('[data-more-file]').forEach((b) => {
          b.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            const fn = b.getAttribute('data-more-file');
            openMenuFile = openMenuFile === fn ? '' : fn;
            renamingFile = '';
            paint();
          });
        });

        // 原地重命名
        const renInp = historyShadow.querySelector('#hl-ren-inp');
        if (renInp) {
          renInp.focus();
          renInp.addEventListener('click', (e) => e.stopPropagation());
          renInp.addEventListener('input', () => { renameDraft = renInp.value; });
        }
        const renCancel = historyShadow.querySelector('[data-ren-cancel]');
        if (renCancel) renCancel.addEventListener('click', (e) => { e.stopPropagation(); renamingFile = ''; paint(); });
        const renOk = historyShadow.querySelector('[data-ren-ok]');
        if (renOk) {
          renOk.addEventListener('click', async (e) => {
            e.stopPropagation();
            const origFile = renOk.getAttribute('data-ren-ok');
            const cleanNew = renameDraft.trim().replace(/[\\/:*?"<>|]/g, '_');
            if (!cleanNew || cleanNew === stripJsonl(origFile)) { renamingFile = ''; paint(); return; }
            try {
              const resp = await P.fetch('/api/chats/rename', {
                method: 'POST',
                headers: getSTHeaders(),
                body: JSON.stringify({
                  is_group: meta.isGroup,
                  avatar_url: meta.avatar,
                  original_file: ensureJsonl(origFile),
                  renamed_file: ensureJsonl(cleanNew),
                }),
              });
              if (!resp.ok) throw new Error('HTTP ' + resp.status);
              if (meta.currentChat === stripJsonl(origFile)) meta.currentChat = cleanNew;
              notify(`已重命名为「${cleanNew}」`);
              renamingFile = '';
              await reloadList();
            } catch (err) {
              notify('重命名失败：' + (err && err.message ? err.message : String(err)), true);
            }
          });
        }

        // ⋮ 子菜单动作：重命名 / 收藏到首页 / 导出 / 删除
        historyShadow.querySelectorAll('[data-act]').forEach((b) => {
          b.addEventListener('click', async (e) => {
            e.preventDefault();
            e.stopPropagation();
            const act = b.getAttribute('data-act');
            const fileName = b.getAttribute('data-file');
            const bare = b.getAttribute('data-bare');
            const foundChat = chats.find((x) => x.fileName === fileName);
            openMenuFile = '';

            if (act === 'rename') {
              renamingFile = fileName;
              renameDraft = bare;
              paint();
              return;
            }
            if (act === 'fav') {
              const hhMod = P.__lensOS && P.__lensOS.modules && P.__lensOS.modules.homeHub;
              if (hhMod && typeof hhMod.toggleFavChatItem === 'function') {
                const key = meta.isGroup ? `group:${meta.groupId}|${bare}` : `char:${meta.avatar}|${bare}`;
                hhMod.toggleFavChatItem({
                  key,
                  type: meta.isGroup ? 'group' : 'char',
                  avatar: meta.avatar,
                  groupId: meta.groupId,
                  charName: meta.name,
                  chatName: bare,
                  file: bare,
                  preview: (foundChat && foundChat.preview ? foundChat.preview : '').slice(0, 80),
                  date: (foundChat && foundChat.dateText) || '',
                  thumb: meta.thumb,
                });
              } else {
                notify('收藏模块未就绪', true);
              }
              paint();
              return;
            }
            if (act === 'export') {
              try {
                const url = meta.isGroup ? '/api/chats/group/get' : '/api/chats/get';
                const body = meta.isGroup
                  ? { id: bare }
                  : { ch_name: meta.name, file_name: bare, avatar_url: meta.avatar };
                const resp = await P.fetch(url, { method: 'POST', headers: getSTHeaders(), body: JSON.stringify(body) });
                if (!resp.ok) throw new Error('HTTP ' + resp.status);
                const data = await resp.json();
                const lines = Array.isArray(data) ? data.map((row) => JSON.stringify(row)).join('\n') : JSON.stringify(data, null, 2);
                const blob = new Blob([lines], { type: 'application/x-ndjson;charset=utf-8' });
                const dlUrl = URL.createObjectURL(blob);
                const a = D.createElement('a');
                a.href = dlUrl;
                a.download = ensureJsonl(bare);
                D.body.appendChild(a);
                a.click();
                a.remove();
                setTimeout(() => URL.revokeObjectURL(dlUrl), 1500);
                notify(`已导出 ${ensureJsonl(bare)}`);
              } catch (err) {
                notify('导出失败：' + (err && err.message ? err.message : String(err)), true);
              }
              paint();
              return;
            }
            if (act === 'delete') {
              if (!P.confirm(`确定要永久删除对话「${bare}」吗？此操作无法撤销。`)) { paint(); return; }
              try {
                const url = meta.isGroup ? '/api/chats/group/delete' : '/api/chats/delete';
                const body = meta.isGroup
                  ? { id: bare }
                  : { chatfile: ensureJsonl(bare), avatar_url: meta.avatar };
                const resp = await P.fetch(url, { method: 'POST', headers: getSTHeaders(), body: JSON.stringify(body) });
                if (!resp.ok) throw new Error('HTTP ' + resp.status);
                chats = chats.filter((x) => x.fileName !== fileName);
                notify(`已删除对话「${bare}」`);
                paint();
              } catch (err) {
                notify('删除失败：' + (err && err.message ? err.message : String(err)), true);
              }
            }
          });
        });

        // 点击列表项直接切换历史对话
        historyShadow.querySelectorAll('[data-open-file]').forEach((rowEl) => {
          rowEl.addEventListener('click', async (e) => {
            if (e.target && e.target.closest && (e.target.closest('button') || e.target.closest('input') || e.target.closest('[data-card-menu]'))) return;
            if (renamingFile) return;
            const bare = rowEl.getAttribute('data-open-file');
            if (!bare) return;
            const ctx = getSTContext();
            closeAllPopovers();
            try {
              if (meta.isGroup && ctx && typeof ctx.openGroupChat === 'function') {
                await ctx.openGroupChat(meta.groupId, bare);
              } else if (ctx && typeof ctx.openCharacterChat === 'function') {
                await ctx.openCharacterChat(bare);
              } else {
                const optChat = D.getElementById('option_select_chat');
                if (optChat) optChat.click();
              }
            } catch (err) {
              notify('切换对话失败：' + (err && err.message ? err.message : String(err)), true);
            }
          });
        });
      };

      await reloadList();
    }

    // ---------- 6. 模型 / 预设弹窗 ----------
    function triggerSTChange(el, newVal) {
      if (!el) return;
      el.value = newVal;
      const jq = P.$ || P.jQuery;
      if (jq) {
        jq(el).val(newVal).trigger('input').trigger('change');
      } else {
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }
      P.setTimeout(() => {
        syncApiLabel(true);
        if (apiHost) renderApiShadow();
      }, 160);
    }

    function getActiveModelSelect() {
      const sourceSel = D.getElementById('chat_completion_source');
      const src = sourceSel ? sourceSel.value : '';
      const map = {
        openai: 'model_openai_select',
        claude: 'model_claude_select',
        makersuite: 'model_google_select',
        vertexai: 'model_vertexai_select',
        openrouter: 'model_openrouter_select',
        custom: 'model_custom_select',
        deepseek: 'model_deepseek_select',
        xai: 'model_xai_select',
        mistralai: 'model_mistralai_select',
        groq: 'model_groq_select',
        cohere: 'model_cohere_select',
        perplexity: 'model_perplexity_select',
        ai21: 'model_ai21_select',
        nanogpt: 'model_nanogpt_select',
        aimlapi: 'model_aimlapi_select',
        moonshot: 'model_moonshot_select',
        zai: 'model_zai_select',
        pollinations: 'model_pollinations_select'
      };
      if (src && map[src]) {
        const el = D.getElementById(map[src]);
        if (el) return { el, src };
      }
      if (src) {
        const el = D.querySelector(`select[id="model_${src}_select"], #openai_api select[id*="${src}"]`);
        if (el) return { el, src };
      }
      const vis = Array.from(D.querySelectorAll('#openai_api select[id^="model_"], #api_div select[id^="model_"]'))
        .find((s) => s.offsetParent !== null);
      return { el: vis || null, src };
    }

    function getCurrentModelName() {
      const { el, src } = getActiveModelSelect();
      if (src === 'custom') {
        const customInp = D.getElementById('custom_model_id');
        if (customInp && customInp.value && customInp.value.trim()) {
          return customInp.value.trim().replace(/^models\//i, '');
        }
      }
      if (el && el.selectedIndex >= 0) {
        const opt = el.options[el.selectedIndex];
        const txt = (opt ? opt.textContent.trim() : '') || el.value || '';
        if (txt && txt !== 'None') return txt.replace(/^models\//i, '');
      }
      const ctx = getSTContext();
      if (ctx && ctx.chatCompletionSettings) {
        const s = ctx.chatCompletionSettings;
        const m = s.custom_model_id || s.openai_model || s.claude_model || s.google_model || s.deepseek_model || s.openrouter_model;
        if (m) return String(m).replace(/^models\//i, '');
      }
      const profileSel = D.getElementById('connection_profiles');
      if (profileSel && profileSel.selectedIndex >= 0) {
        const opt = profileSel.options[profileSel.selectedIndex];
        const txt = opt ? opt.textContent.trim() : '';
        if (opt && opt.value && txt && !/^<.*>$/.test(txt)) return txt;
      }
      return src ? src.toUpperCase() : '切换 API';
    }

    function syncApiLabel(force) {
      ensureApiRow();
      const label = getCurrentModelName();
      if (!force && label === lastApiLabel) return;
      lastApiLabel = label;
      const el = D.getElementById('mufy-api-pill-text');
      if (el) el.textContent = label;
    }

    function renderApiShadow() {
      if (!apiShadow) return;
      const profileSel = D.getElementById('connection_profiles');
      const sourceSel = D.getElementById('chat_completion_source');
      const presetSel = D.getElementById('settings_preset_openai');
      const { el: modelSel, src } = getActiveModelSelect();
      const customInp = D.getElementById('custom_model_id');

      let bodyHtml = '';
      if (activeApiTab === 'profiles') {
        const opts = profileSel ? Array.from(profileSel.options).filter((o) => o.value && o.textContent.trim()) : [];
        if (opts.length) {
          bodyHtml += '<div class="pop-list">';
          opts.forEach((o) => {
            const sel = profileSel.value === o.value;
            bodyHtml += `<button type="button" class="pop-item ${sel ? 'selected' : ''}" data-act="profile" data-val="${escHtml(o.value)}"><span class="pop-item-name">${escHtml(o.textContent.trim())}</span><span>${sel ? '✓' : ''}</span></button>`;
          });
          bodyHtml += '</div>';
        } else {
          bodyHtml += '<div class="pop-note">暂无保存的连接配置，请切到「渠道 / 模型」直接选择模型。</div>';
        }
      } else if (activeApiTab === 'models') {
        if (sourceSel && sourceSel.options.length) {
          bodyHtml += '<div class="row" style="gap:8px;"><span style="flex-shrink:0;opacity:0.82;">渠道</span><select id="src-sel" class="sel">';
          Array.from(sourceSel.options).forEach((o) => {
            bodyHtml += `<option value="${escHtml(o.value)}" ${sourceSel.value === o.value ? 'selected' : ''}>${escHtml(o.textContent.trim())}</option>`;
          });
          bodyHtml += '</select></div>';
        }
        if (src === 'custom' && customInp) {
          bodyHtml += `<div class="row" style="gap:6px;"><input id="custom-model-inp" class="inp" type="text" placeholder="输入模型名" value="${escHtml(customInp.value)}"><button id="custom-model-apply" class="mini-btn primary" type="button">应用</button></div>`;
        }
        const mOpts = modelSel ? Array.from(modelSel.options).filter((o) => o.value || o.textContent.trim()) : [];
        if (mOpts.length > 8) {
          bodyHtml += `<input id="model-search" class="inp" type="text" placeholder="搜索模型名称…" value="${escHtml(apiSearchText)}">`;
        }
        if (mOpts.length) {
          const kw = apiSearchText.trim().toLowerCase();
          const filtered = kw ? mOpts.filter((o) => (o.textContent + ' ' + o.value).toLowerCase().includes(kw)) : mOpts;
          bodyHtml += '<div class="pop-list">';
          filtered.slice(0, 120).forEach((o) => {
            const sel = modelSel.value === o.value;
            const clean = (o.textContent.trim() || o.value).replace(/^models\//i, '');
            bodyHtml += `<button type="button" class="pop-item ${sel ? 'selected' : ''}" data-act="model" data-val="${escHtml(o.value)}"><span class="pop-item-name">${escHtml(clean)}</span><span>${sel ? '✓' : ''}</span></button>`;
          });
          if (!filtered.length) bodyHtml += '<div class="pop-note">未找到匹配的模型。</div>';
          bodyHtml += '</div>';
        } else {
          bodyHtml += '<div class="pop-note">当前渠道暂无下拉模型列表，可点底部打开完整 API 设置。</div>';
        }
      } else if (activeApiTab === 'presets') {
        bodyHtml += '<button type="button" id="open-preset-sidebar-btn" class="pop-item selected" style="justify-content:center;">⚡ 打开预设快切 &amp; 防思考悬浮窗</button>';
        const pOpts = presetSel ? Array.from(presetSel.options).filter((o) => o.value || o.textContent.trim()) : [];
        if (pOpts.length) {
          bodyHtml += '<div class="pop-list">';
          pOpts.forEach((o) => {
            const sel = presetSel.value === o.value;
            bodyHtml += `<button type="button" class="pop-item ${sel ? 'selected' : ''}" data-act="preset" data-val="${escHtml(o.value)}"><span class="pop-item-name">${escHtml(o.textContent.trim())}</span><span>${sel ? '✓' : ''}</span></button>`;
          });
          bodyHtml += '</div>';
        } else {
          bodyHtml += '<div class="pop-note">未检测到可用预设。</div>';
        }
      }

      apiShadow.innerHTML = `
        <style>${SHADOW_PANEL_CSS}</style>
        <div class="veil api-veil">
          <div class="backdrop-tap" data-close="1"></div>
          <section class="panel api-panel" role="dialog" aria-label="快捷切换模型">
            <div class="tabs plain">
              <button type="button" class="tab-btn ${activeApiTab === 'profiles' ? 'active' : ''}" data-apitab="profiles">连接配置</button>
              <button type="button" class="tab-btn ${activeApiTab === 'models' ? 'active' : ''}" data-apitab="models">渠道 / 模型</button>
              <button type="button" class="tab-btn ${activeApiTab === 'presets' ? 'active' : ''}" data-apitab="presets">切换预设</button>
            </div>
            ${bodyHtml}
            <div class="pop-foot">
              <button type="button" id="open-full-api" class="pop-item" style="justify-content:center;">⚙ 打开完整 API 设置</button>
            </div>
          </section>
        </div>
      `;

      apiShadow.querySelector('[data-close]').addEventListener('click', closeAllPopovers);
      apiShadow.querySelectorAll('[data-apitab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeApiTab = btn.getAttribute('data-apitab');
          renderApiShadow();
        });
      });
      apiShadow.querySelectorAll('[data-act="profile"]').forEach((btn) => {
        btn.addEventListener('click', () => {
          triggerSTChange(profileSel, btn.getAttribute('data-val'));
          closeAllPopovers();
        });
      });
      apiShadow.querySelectorAll('[data-act="model"]').forEach((btn) => {
        btn.addEventListener('click', () => {
          triggerSTChange(modelSel, btn.getAttribute('data-val'));
          if (src === 'custom' && customInp) triggerSTChange(customInp, btn.getAttribute('data-val'));
          closeAllPopovers();
        });
      });
      apiShadow.querySelectorAll('[data-act="preset"]').forEach((btn) => {
        btn.addEventListener('click', () => {
          triggerSTChange(presetSel, btn.getAttribute('data-val'));
          closeAllPopovers();
        });
      });
      const srcEl = apiShadow.querySelector('#src-sel');
      if (srcEl) srcEl.addEventListener('change', () => triggerSTChange(sourceSel, srcEl.value));
      const searchEl = apiShadow.querySelector('#model-search');
      if (searchEl) {
        searchEl.addEventListener('input', () => {
          apiSearchText = searchEl.value;
          const pos = searchEl.selectionStart;
          renderApiShadow();
          const next = apiShadow && apiShadow.querySelector('#model-search');
          if (next) {
            next.focus();
            try { next.setSelectionRange(pos, pos); } catch (_) {}
          }
        });
      }
      const applyCustomBtn = apiShadow.querySelector('#custom-model-apply');
      if (applyCustomBtn && customInp) {
        applyCustomBtn.addEventListener('click', () => {
          const inp = apiShadow.querySelector('#custom-model-inp');
          if (inp) {
            triggerSTChange(customInp, inp.value.trim());
            closeAllPopovers();
          }
        });
      }
      const psBtn = apiShadow.querySelector('#open-preset-sidebar-btn');
      if (psBtn) {
        psBtn.addEventListener('click', () => {
          closeAllPopovers();
          if (P.__lensPresetFloatV1 && typeof P.__lensPresetFloatV1.open === 'function') {
            P.__lensPresetFloatV1.open('quick');
          }
        });
      }
      const fullBtn = apiShadow.querySelector('#open-full-api');
      if (fullBtn) {
        fullBtn.addEventListener('click', () => {
          closeAllPopovers();
          const apiDrawer = D.querySelector('#sys-settings-button .drawer-icon');
          if (apiDrawer) apiDrawer.click();
        });
      }
    }

    function toggleApiPopover() {
      try {
        const wasOpen = !!apiHost;
        closeAllPopovers();
        if (wasOpen) return;

        const profileSel = D.getElementById('connection_profiles');
        const hasProfiles = profileSel && Array.from(profileSel.options).some((o) => o.value && o.textContent.trim());
        if (!hasProfiles && activeApiTab === 'profiles') activeApiTab = 'models';

        apiHost = D.createElement('div');
        apiHost.id = 'mufy-api-host-v42';
        D.body.appendChild(apiHost);
        apiShadow = apiHost.attachShadow({ mode: 'open' });
        fitViewport();
        renderApiShadow();
        if (P.__lensOS && P.__lensOS.registerShadowRoot) P.__lensOS.registerShadowRoot(apiShadow);
        const pill = D.getElementById('mufy-api-pill');
        if (pill) pill.classList.add('active');
      } catch (err) {
        console.error('[透镜] 模型弹窗错误:', err);
        notify('打开模型弹窗失败：' + (err && err.message ? err.message : String(err)), true);
      }
    }

    // ---------- 7. 底部「✦ 样式」主面板：✦ 透镜（5 Tab：底图 / 消息 / 对话 / 字体 / 界面 + 全项实时预览 + 防跳顶） ----------
    function syncPreviewVars(stage) {
      if (!stage) return;
      stage.style.setProperty('--pv-font', getResolvedFontFamily());
      stage.style.setProperty('--pv-font-size', `${prefs.fontSize}px`);
      stage.style.setProperty('--pv-lh', `${prefs.lineHeight}`);
      stage.style.setProperty('--pv-para-gap', `${prefs.paraGap}em`);
      stage.style.setProperty('--pv-ls', `${prefs.letterSpacing}em`);
      stage.style.setProperty('--pv-align', prefs.textAlign || 'justify');
      stage.style.setProperty('--pv-indent', prefs.indent2 ? '2em' : '0em');
      stage.style.setProperty('--pv-u-indent', prefs.userIndent2 ? '2em' : '0em');
      stage.style.setProperty('--pv-typo-px', `${Math.min(20, Math.round(prefs.chatPx * 0.45))}px`);

      stage.style.setProperty('--pv-ink', prefs.mainColor);
      stage.style.setProperty('--pv-muted', prefs.italicColor);
      const shA = (Math.max(0, Math.min(100, prefs.textShadowAmt)) / 100).toFixed(2);
      const shGlow = (Math.max(0, Math.min(100, prefs.textShadowAmt)) / 200).toFixed(2);
      stage.style.setProperty('--pv-shadow', prefs.textShadowAmt > 0
        ? `0 1px 2px rgba(0, 0, 0, ${shA}), 0 0 10px rgba(0, 0, 0, ${shGlow})`
        : 'none');

      stage.style.setProperty('--pv-q-color', prefs.quoteColor);
      stage.style.setProperty('--pv-q-bg', hexToRgba(prefs.quoteBgColor, prefs.quoteBgAlpha));
      stage.style.setProperty('--pv-q-accent', prefs.quoteAccentColor);
      stage.style.setProperty('--pv-q-weight', prefs.quoteBold ? '600' : '400');

      if (prefs.aiStyle === 'none') {
        stage.style.setProperty('--pv-ai-bg', 'transparent');
        stage.style.setProperty('--pv-ai-bg2', 'transparent');
        stage.style.setProperty('--pv-ai-blur', '0px');
        stage.style.setProperty('--pv-ai-border', 'transparent');
        stage.style.setProperty('--pv-ai-pad', '2px');
      } else {
        stage.style.setProperty('--pv-ai-bg', hexToRgba(prefs.aiBgColor, prefs.aiBgAlpha));
        stage.style.setProperty('--pv-ai-bg2', hexToRgba(prefs.aiBgColor2 || '#232038', Math.max(18, prefs.aiBgAlpha * 0.78)));
        stage.style.setProperty('--pv-ai-blur', `${prefs.aiBlur}px`);
        stage.style.setProperty('--pv-ai-border', `rgba(255, 255, 255, ${(prefs.aiBorderAlpha / 100).toFixed(2)})`);
        stage.style.setProperty('--pv-ai-radius', `${prefs.aiRadius}px`);
        stage.style.setProperty('--pv-ai-pad', `${Math.max(6, Math.round(prefs.aiPad * 0.78))}px ${Math.max(8, Math.round(prefs.aiPad * 0.9))}px`);
      }

      stage.style.setProperty('--pv-u-bg', hexToRgba(prefs.userBgColor, prefs.userBgAlpha));
      stage.style.setProperty('--pv-u-bg2', hexToRgba(prefs.userBgColor2 || '#4a4070', Math.max(20, prefs.userBgAlpha * 0.85)));
      stage.style.setProperty('--pv-u-color', prefs.userTextColor || '#f8f8fb');
      stage.style.setProperty('--pv-u-blur', `${prefs.userBlur}px`);
      stage.style.setProperty('--pv-u-radius', `${prefs.userRadius}px`);
      const borderA = ['wire', 'corner', 'rightline', 'underline'].includes(prefs.userStyle)
        ? Math.max(45, prefs.userBorderAlpha)
        : prefs.userBorderAlpha;
      stage.style.setProperty('--pv-u-border', hexToRgba(prefs.userBorderColor || '#ffffff', borderA));

      stage.style.setProperty('--pv-cot-color', prefs.cotColor);
      stage.style.setProperty('--pv-cot-accent', prefs.cotAccent);
      stage.style.setProperty('--pv-cot-scale', (prefs.cotScale / 100).toFixed(2));
    }

    function updateStudioPreview() {
      if (!studioShadow) return;
      const dock = studioShadow.querySelector('.preview-dock');
      if (!dock) return;
      dock.hidden = !prefs.showPreview;
      if (!prefs.showPreview) return;

      const stage = dock.querySelector('.preview-stage');
      if (!stage) return;
      syncPreviewVars(stage);
      stage.classList.toggle('bg-mode', activePanelTab === 'bg');

      const bgPhoto = stage.querySelector('.preview-bg-photo');
      if (bgPhoto) {
        bgPhoto.hidden = activePanelTab === 'bg';
        bgPhoto.style.backgroundImage = displayedBgUrl ? `url(${cssString(displayedBgUrl)})` : 'none';
      }

      const content = stage.querySelector('.preview-content');
      if (!content) return;
      content.setAttribute('data-quote-style', prefs.quoteStyle || 'pill');

      const roleName = currentWho ? currentWho.name : '角色预览';
      const roleSub = (prefs.customSubtitle && prefs.customSubtitle.trim())
        ? prefs.customSubtitle.trim()
        : (currentWho ? currentWho.subtitle : '校园 / 慢热 / 沉浸演绎');
      const roleAv = currentWho && currentWho.thumbUrl ? currentWho.thumbUrl : '';

      if (activePanelTab === 'bg') {
        const cfg = getEffectiveBgConfig(currentWho);
        const bgUrl = displayedBgUrl || (currentWho && currentWho.thumbUrl) || '';
        const shadeOp = (1 - Math.max(0, Math.min(100, Number(cfg.brightness))) / 100).toFixed(3);
        const imgOp = (Math.max(0, Math.min(100, Number(cfg.bgOpacity))) / 100).toFixed(3);
        const blurPx = cfg.clarity >= 100 ? '0px' : `${((100 - cfg.clarity) * 0.14).toFixed(1)}px`;
        const vig = Math.max(0, Math.min(90, Number(prefs.vignette) || 0)) / 100;
        const vigBg = `linear-gradient(to bottom, rgba(10,10,16,${Math.min(0.92, vig + 0.14).toFixed(2)}) 0%, rgba(10,10,16,${(vig * 0.62).toFixed(2)}) 30%, rgba(10,10,16,${Math.min(0.95, vig + 0.28).toFixed(2)}) 100%)`;
        const isContain = cfg.fit === 'contain';
        content.innerHTML = bgUrl ? `
          <div class="pv-bg-canvas">
            <div class="pv-bg-mist" style="display:${isContain ? 'block' : 'none'};background-image:url(${escHtml(bgUrl)});opacity:${imgOp};"></div>
            <img class="pv-bg-img" src="${escHtml(bgUrl)}" alt="" style="object-fit:${isContain ? 'contain' : 'cover'};object-position:${cfg.posX}% ${cfg.posY}%;opacity:${imgOp};filter:${cfg.clarity >= 100 ? 'none' : 'blur(' + blurPx + ')'};transform:${cfg.zoom === 100 ? 'none' : 'scale(' + (cfg.zoom / 100).toFixed(2) + ')'};transform-origin:${cfg.posX}% ${cfg.posY}%;">
            <div class="pv-bg-shade" style="opacity:${shadeOp};"></div>
            <div class="pv-bg-vig" style="background:${vigBg};"></div>
            <div class="pv-bg-sample-text">底图实时预览 · 亮度 ${cfg.brightness}% · 清晰度 ${cfg.clarity}% · 透明度 ${cfg.bgOpacity}%</div>
          </div>
        ` : `
          <div class="pv-bg-canvas"><div class="pv-bg-empty">当前无角色底图（使用酒馆原背景）</div></div>
        `;
      } else if (activePanelTab === 'bubble') {
        content.innerHTML = `
          <div class="pv-user-wrap" data-user-style="${escHtml(prefs.userStyle || 'bubble')}">
            <div class="pv-user-box"><p>早自习下课后，顺手把温热的豆浆推过桌角。</p></div>
          </div>
          <div class="pv-ai-box" data-ai-style="${escHtml(prefs.aiStyle || 'none')}">
            <p><em>他垂眼看了一眼桌上的糖纸，指节轻敲桌面。</em> <span class="pv-q">“行，两清了，这颗糖算明天的利息。”</span></p>
          </div>
        `;
      } else if (activePanelTab === 'quote_cot') {
        const cotOpen = content.querySelector('.pv-cot') && content.querySelector('.pv-cot').open;
        content.innerHTML = `
          <details class="pv-cot" data-cot-style="${escHtml(prefs.cotStyle || 'pill')}" ${cotOpen ? 'open' : ''}>
            <summary><span class="pv-cot-head"><span>${escHtml(prefs.cotTitle || '✦ 思维深潜区')}</span><span style="opacity:0.7;font-size:9px;">▾</span></span></summary>
            <div class="pv-cot-body">捕捉到对方微小的停顿，语气放缓半分，保留克制与余温。</div>
          </details>
          <div class="pv-ai-box" data-ai-style="${escHtml(prefs.aiStyle || 'none')}">
            <p><em>晚风穿过走廊，吹动翻开的书页。</em> <span class="pv-q">“我看着你上车再走。”</span></p>
          </div>
        `;
      } else if (activePanelTab === 'typo') {
        content.innerHTML = `
          <div class="pv-typo-box">
            <p>暮色落进玻璃窗，他偏过头看了你一眼，<span class="pv-q">“下一班车还有五分钟。”</span></p>
            <p>风声掠过站牌，<strong>段落间距、行高、字号与首行缩进</strong>都会在这里实时生效。</p>
          </div>
        `;
      } else if (activePanelTab === 'ui') {
        content.innerHTML = `
          <div class="pv-header-bar" data-header-style="${escHtml(prefs.headerStyle || 'glass')}">
            ${roleAv ? `<img class="pv-av" src="${escHtml(roleAv)}" alt="">` : '<div class="pv-av"></div>'}
            <div class="pv-hmeta">
              <div class="pv-hname">${escHtml(roleName)}</div>
              <div class="pv-hsub">${escHtml(roleSub)}</div>
            </div>
            <span style="font-size:10px;opacity:0.65;">${prefs.showInlineName ? '楼层显名 ✓' : '极简顶栏'}</span>
          </div>
          ${prefs.showNotice ? `<div class="pv-notice">${escHtml(prefs.noticeText || '顶部公告预览')}</div>` : ''}
          <div class="pv-input-bar" data-input-style="${escHtml(prefs.inputStyle || 'glass')}">
            <span>发送消息…</span>
            <span class="pv-send-dot">➤</span>
          </div>
        `;
      }
    }

    function renderStudioBody(resetScroll) {
      if (!studioShadow) return;
      const bodyEl = studioShadow.querySelector('.body');
      const panelEl = studioShadow.querySelector('.panel');
      if (!bodyEl || !panelEl) return;

      const savedScroll = resetScroll ? 0 : bodyEl.scrollTop;

      const aiStyles = [
        { id: 'none', name: '全屏无框沉浸' },
        { id: 'glass', name: '暗色磨砂玻璃' },
        { id: 'mist', name: '轻雾半透纸片' },
        { id: 'leftline', name: '极简左竖线框' },
        { id: 'corner', name: '对角折角线框' },
        { id: 'floatcard', name: '柔光暗影浮卡' },
        { id: 'gradient', name: '横框渐隐幕布' },
        { id: 'book', name: '小说书页风' },
        { id: 'doubleborder', name: '杂志双线画框' },
        { id: 'glowtop', name: '顶部星光细线' }
      ];

      const userStyles = [
        { id: 'none', name: '无气泡·右对齐' },
        { id: 'plain-left', name: '无气泡·左对齐' },
        { id: 'bubble', name: '经典磨砂气泡' },
        { id: 'rightline', name: '右竖线轻引文' },
        { id: 'underline', name: '极简底线托衬' },
        { id: 'wire', name: '通透极细线框' },
        { id: 'corner', name: '对角折角框' },
        { id: 'gradient', name: '双色渐变气泡' },
        { id: 'strip', name: '横向渐变条' },
        { id: 'tag', name: '微光便签卡' }
      ];

      const userPalettes = [
        { id: 'warm', name: '暖棕玻璃', color: '#8a7256', color2: '#5a4a38', border: '#f5e6d3', alpha: 54, blur: 12 },
        { id: 'cool', name: '冷灰磨砂', color: '#5c6474', color2: '#333845', border: '#e2e8f0', alpha: 46, blur: 12 },
        { id: 'purple', name: '雾紫微光', color: '#6d5db8', color2: '#3a3266', border: '#d8d0ff', alpha: 48, blur: 12 },
        { id: 'dark', name: '深墨实底', color: '#1e1e28', color2: '#121218', border: '#c8cad8', alpha: 84, blur: 8 },
        { id: 'rose', name: '玫瑰雾粉', color: '#8c5a6c', color2: '#4d3242', border: '#f5d0de', alpha: 50, blur: 12 },
        { id: 'lake', name: '湖蓝微光', color: '#466d85', color2: '#253d52', border: '#cde6f5', alpha: 50, blur: 12 }
      ];

      const quoteStyles = [
        { id: 'pill', name: '磨砂高光条' },
        { id: 'underline', name: '精致实线下划线' },
        { id: 'dashed', name: '温柔虚线下划线' },
        { id: 'marker', name: '荧光渐变底线' },
        { id: 'glow', name: '星芒微光字' },
        { id: 'leftbar', name: '左竖杠浅底' },
        { id: 'plain', name: '纯色高亮' },
        { id: 'frame', name: '复古细线框' },
        { id: 'wavy', name: '微光波浪线' },
        { id: 'gradient-pill', name: '横向渐变高光' },
        { id: 'brackets', name: '双侧柔光角标' }
      ];

      const cotStyles = [
        { id: 'pill', name: '磨砂药丸' },
        { id: 'thread', name: '星轨细线' },
        { id: 'log', name: '左竖条日志' },
        { id: 'divider', name: '居中分割条' },
        { id: 'card', name: '暗色卡片' },
        { id: 'gradient', name: '渐变横框条' },
        { id: 'minimal', name: '无框极简轻字' },
        { id: 'hidden', name: '完全隐藏' }
      ];

      const inputStyles = [
        { id: 'glass', name: '磨砂玻璃' },
        { id: 'wire', name: '极简透明框' },
        { id: 'solid', name: '深色实底' },
        { id: 'gradient', name: '渐变横框条' },
        { id: 'pill', name: '悬浮全圆角' },
        { id: 'minimal', name: '无框底线' }
      ];

      const headerStyles = [
        { id: 'glass', name: '磨砂暗幕' },
        { id: 'fade', name: '渐隐透明' },
        { id: 'floating', name: '悬浮胶囊' }
      ];

      const bgCfg = getEffectiveBgConfig(currentWho);
      const charBadge = currentWho ? `当前：${escHtml(currentWho.name)}` : '当前：首页';
      const userHasBox = !['none', 'plain-left'].includes(prefs.userStyle);
      let html = '';

      if (activePanelTab === 'bg') {
        html = `
          <div class="sec-title"><span>角色卡与自定义底图</span><span class="sec-badge">${charBadge}</span></div>
          <div class="row">
            <span>自动使用角色卡作聊天底图</span>
            <button type="button" class="switch ${prefs.useCharBg ? 'on' : ''}" data-toggle="useCharBg" aria-label="自动使用角色卡底图"></button>
          </div>
          <p id="bg-status" class="hint ${bgIsError ? 'error' : ''}" ${bgStatusText ? '' : 'hidden'}>${escHtml(bgStatusText)}</p>
          <div class="chip-grid">
            <button type="button" class="chip ${bgCfg.fit === 'cover' ? 'active' : ''}" data-bgfit="cover">铺满背景（等比裁切）</button>
            <button type="button" class="chip ${bgCfg.fit === 'contain' ? 'active' : ''}" data-bgfit="contain">完整显示（柔雾补边）</button>
          </div>
          ${renderSlider('亮度调节', 'bg_brightness', 0, 100, 1, bgCfg.brightness, '%', 'data-bg-field="brightness"')}
          ${renderSlider('清晰度调节', 'bg_clarity', 0, 100, 1, bgCfg.clarity, '%', 'data-bg-field="clarity"')}
          ${renderSlider('透明度调节', 'bg_opacity', 0, 100, 1, bgCfg.bgOpacity, '%', 'data-bg-field="bgOpacity"')}
          ${renderSlider('上下暗幕浓度', 'vignette', 0, 90, 1, prefs.vignette, '%')}
          ${renderSlider('上下焦距位置', 'bg_posY', 0, 100, 1, bgCfg.posY, '%', 'data-bg-field="posY"')}
          ${renderSlider('左右水平位置', 'bg_posX', 0, 100, 1, bgCfg.posX, '%', 'data-bg-field="posX"')}
          ${renderSlider('底图画面缩放', 'bg_zoom', 100, 160, 1, bgCfg.zoom, '%', 'data-bg-field="zoom"')}
          <div class="row" style="gap:6px;">
            <input class="inp" type="text" id="bg-url-inp" placeholder="${currentWho ? '为当前角色指定底图直链（留空用角色卡）' : '全局自定义底图直链'}" value="${escHtml(bgCfg.customBgUrl)}">
            <button type="button" id="reload-bg" class="mini-btn primary">重载</button>
          </div>
          ${currentWho ? `
            <div class="row" style="gap:6px;">
              <button type="button" id="save-char-bg" class="chip" style="flex:1;">仅保存为「${escHtml(currentWho.name)}」专属底图</button>
              ${bgCfg.hasOverride ? '<button type="button" id="clear-char-bg" class="chip" style="flex:0 0 auto;">恢复全局</button>' : ''}
            </div>
          ` : ''}
          <div class="sec-title"><span>酒馆原背景调节（首页 / 关闭角色底图时）</span></div>
          ${renderSlider('原背景亮度', 'nativeBrightness', 10, 120, 1, prefs.nativeBrightness, '%')}
          ${renderSlider('原背景清晰度', 'nativeClarity', 0, 100, 1, prefs.nativeClarity, '%')}
        `;
      } else if (activePanelTab === 'bubble') {
        html = `
          <div class="sec-title"><span>用户消息样式（可不显示气泡 / 10种风格）</span></div>
          <div class="chip-grid">
            ${userStyles.map((u) => `<button type="button" class="chip ${prefs.userStyle === u.id ? 'active' : ''}" data-userstyle="${u.id}">${u.name}</button>`).join('')}
          </div>
          <div class="row">
            <span>用户文字 / 边框颜色</span>
            <div class="color-pair">
              <label class="color-item">字色<input class="color-inp" type="color" data-color="userTextColor" value="${prefs.userTextColor}"></label>
              <label class="color-item">边框<input class="color-inp" type="color" data-color="userBorderColor" value="${prefs.userBorderColor}"></label>
            </div>
          </div>
          ${userHasBox ? `
            <div class="swatch-row">
              ${userPalettes.map((p) => `<button type="button" class="swatch-btn ${prefs.userPreset === p.id ? 'active' : ''}" data-userpalette="${p.id}"><span class="swatch-dot" style="background:${p.color};"></span><span>${p.name}</span></button>`).join('')}
            </div>
            <div class="row">
              <span>底色 1 / 渐变副色 2</span>
              <div class="color-pair">
                <label class="color-item">主底<input class="color-inp" type="color" data-color="userBgColor" value="${prefs.userBgColor}"></label>
                <label class="color-item">副色<input class="color-inp" type="color" data-color="userBgColor2" value="${prefs.userBgColor2}"></label>
              </div>
            </div>
            ${renderSlider('用户底色不透明度', 'userBgAlpha', 0, 95, 1, prefs.userBgAlpha, '%')}
            ${renderSlider('用户磨砂模糊度', 'userBlur', 0, 24, 1, prefs.userBlur, 'px')}
            ${renderSlider('用户圆角大小', 'userRadius', 0, 26, 1, prefs.userRadius, 'px')}
          ` : '<p class="hint">当前为「不显示气泡」纯净文字模式，直接以文字排版呈现。</p>'}

          <div class="sec-title"><span>AI 消息框样式（10种风格）</span></div>
          <div class="chip-grid">
            ${aiStyles.map((p) => `<button type="button" class="chip ${prefs.aiStyle === p.id ? 'active' : ''}" data-aistyle="${p.id}">${p.name}</button>`).join('')}
          </div>
          ${prefs.aiStyle !== 'none' ? `
            <div class="row">
              <span>AI 框底色 / 渐变副色</span>
              <div class="color-pair">
                <label class="color-item">主底<input class="color-inp" type="color" data-color="aiBgColor" value="${prefs.aiBgColor}"></label>
                <label class="color-item">副色<input class="color-inp" type="color" data-color="aiBgColor2" value="${prefs.aiBgColor2}"></label>
              </div>
            </div>
            ${renderSlider('AI 框底色不透明度', 'aiBgAlpha', 0, 95, 1, prefs.aiBgAlpha, '%')}
            ${renderSlider('AI 框磨砂模糊度', 'aiBlur', 0, 24, 1, prefs.aiBlur, 'px')}
            ${renderSlider('AI 框圆角', 'aiRadius', 0, 24, 1, prefs.aiRadius, 'px')}
            ${renderSlider('AI 框内边距', 'aiPad', 6, 24, 1, prefs.aiPad, 'px')}
          ` : '<p class="hint">当前为全屏无框沉浸模式；选择其他风格可调节底色、模糊与边距。</p>'}
        `;
      } else if (activePanelTab === 'quote_cot') {
        html = `
          <div class="sec-title"><span>“”对话内容样式（11种特效）</span></div>
          <div class="chip-grid">
            ${quoteStyles.map((p) => `<button type="button" class="chip ${prefs.quoteStyle === p.id ? 'active' : ''}" data-qstyle="${p.id}">${p.name}</button>`).join('')}
          </div>
          <div class="row">
            <span>对话字色 / 底色 / 线条色</span>
            <div class="color-pair">
              <input class="color-inp" type="color" title="对话文字色" data-color="quoteColor" value="${prefs.quoteColor}">
              <input class="color-inp" type="color" title="高亮底色" data-color="quoteBgColor" value="${prefs.quoteBgColor}">
              <input class="color-inp" type="color" title="线条/边框色" data-color="quoteAccentColor" value="${prefs.quoteAccentColor}">
            </div>
          </div>
          ${renderSlider('对话高光底色浓度', 'quoteBgAlpha', 0, 60, 1, prefs.quoteBgAlpha, '%')}
          <div class="row">
            <span>“”对话内容加粗</span>
            <button type="button" class="switch ${prefs.quoteBold ? 'on' : ''}" data-toggle="quoteBold" aria-label="对话加粗"></button>
          </div>
          <div class="row">
            <span>正文颜色 / 动作斜体颜色</span>
            <div class="color-pair">
              <label class="color-item">正文<input class="color-inp" type="color" data-color="mainColor" value="${prefs.mainColor}"></label>
              <label class="color-item">斜体<input class="color-inp" type="color" data-color="italicColor" value="${prefs.italicColor}"></label>
            </div>
          </div>
          ${renderSlider('文字暗影护眼强度', 'textShadowAmt', 0, 100, 2, prefs.textShadowAmt, '%')}

          <div class="sec-title"><span>思维链折叠样式（8种）</span></div>
          <div class="chip-grid">
            ${cotStyles.map((p) => `<button type="button" class="chip ${prefs.cotStyle === p.id ? 'active' : ''}" data-cotstyle="${p.id}">${p.name}</button>`).join('')}
          </div>
          <input class="inp" type="text" data-text="cotTitle" placeholder="思维链折叠标题（如 ✦ 思维深潜区）" value="${escHtml(prefs.cotTitle)}">
          <div class="row">
            <span>思维链文字 / 强调色</span>
            <div class="color-pair">
              <label class="color-item">文字<input class="color-inp" type="color" data-color="cotColor" value="${prefs.cotColor}"></label>
              <label class="color-item">强调<input class="color-inp" type="color" data-color="cotAccent" value="${prefs.cotAccent}"></label>
            </div>
          </div>
          ${renderSlider('思维链字号比例', 'cotScale', 70, 110, 1, prefs.cotScale, '%')}
        `;
      } else if (activePanelTab === 'typo') {
        html = `
          <div class="sec-title"><span>全局字体与字号（正文 / 按钮 / 顶栏 / 首页全联动）</span></div>
          <select class="sel" id="font-sel">
            ${Object.entries(FONT_PRESETS).map(([k, v]) => `<option value="${k}" ${prefs.fontPreset === k ? 'selected' : ''}>${v.label}</option>`).join('')}
          </select>
          ${prefs.fontPreset === 'custom' ? `
            <input class="inp" type="text" data-text="customFontFamily" placeholder="字体名（直链字体可留空）" value="${escHtml(prefs.customFontFamily)}">
            <input class="inp" type="text" data-text="customFontUrl" placeholder="字体 CSS (ZeoSeven result.css) 或 woff2/ttf 直链" value="${escHtml(prefs.customFontUrl)}">
          ` : ''}
          ${renderSlider('全局基准字号（同步缩放所有按钮与首页）', 'fontSize', 12, 24, 0.5, prefs.fontSize, 'px')}
          ${renderSlider('行距（行高）', 'lineHeight', 1.3, 2.4, 0.05, prefs.lineHeight, '')}
          ${renderSlider('段间距', 'paraGap', 0.2, 2.2, 0.05, prefs.paraGap, 'em')}
          ${renderSlider('字间距', 'letterSpacing', -0.02, 0.15, 0.01, prefs.letterSpacing, 'em')}
          ${renderSlider('左右页面边距', 'chatPx', 4, 48, 1, prefs.chatPx, 'px')}
          ${renderSlider('楼层上下间距', 'mesGap', 6, 48, 1, prefs.mesGap, 'px')}

          <div class="sec-title"><span>首行缩进与对齐</span></div>
          <div class="row">
            <span>AI 正文首行缩进两字符（2em）</span>
            <button type="button" class="switch ${prefs.indent2 ? 'on' : ''}" data-toggle="indent2" aria-label="AI首行缩进"></button>
          </div>
          <div class="row">
            <span>用户消息首行缩进两字符</span>
            <button type="button" class="switch ${prefs.userIndent2 ? 'on' : ''}" data-toggle="userIndent2" aria-label="用户首行缩进"></button>
          </div>
          <div class="chip-grid">
            <button type="button" class="chip ${prefs.textAlign === 'justify' ? 'active' : ''}" data-align="justify">两端对齐（书本感）</button>
            <button type="button" class="chip ${prefs.textAlign === 'left' ? 'active' : ''}" data-align="left">经典左对齐</button>
          </div>
        `;
      } else if (activePanelTab === 'ui') {
        html = `
          <div class="sec-title"><span>角色顶栏样式与公告</span></div>
          <div class="chip-grid cols-3">
            ${headerStyles.map((h) => `<button type="button" class="chip ${prefs.headerStyle === h.id ? 'active' : ''}" data-headerstyle="${h.id}">${h.name}</button>`).join('')}
          </div>
          <div class="row">
            <span>显示顶部悬浮公告条</span>
            <button type="button" class="switch ${prefs.showNotice ? 'on' : ''}" data-toggle="showNotice" aria-label="显示公告条"></button>
          </div>
          <input class="inp" type="text" data-text="noticeText" placeholder="顶部公告文案" value="${escHtml(prefs.noticeText)}">
          <input class="inp" type="text" data-text="customSubtitle" placeholder="顶栏副标题（留空自动读取角色卡标签）" value="${escHtml(prefs.customSubtitle)}">
          <div class="row">
            <span>在楼层内显示 AI 名字（群聊推荐）</span>
            <button type="button" class="switch ${prefs.showInlineName ? 'on' : ''}" data-toggle="showInlineName" aria-label="显示AI名字"></button>
          </div>

          <div class="sec-title"><span>底部输入框风格（6种）</span></div>
          <div class="chip-grid cols-3">
            ${inputStyles.map((i) => `<button type="button" class="chip ${prefs.inputStyle === i.id ? 'active' : ''}" data-inputstyle="${i.id}">${i.name}</button>`).join('')}
          </div>
          <div class="row">
            <span>消息进场微动效</span>
            <button type="button" class="switch ${prefs.animOn ? 'on' : ''}" data-toggle="animOn" aria-label="微动效"></button>
          </div>

          <div class="sec-title"><span>配置备份与迁移</span></div>
          <div class="row" style="gap:8px;">
            <button type="button" id="export-cfg" class="chip" style="flex:1;">复制当前配置代码</button>
            <button type="button" id="import-cfg" class="chip" style="flex:1;">粘贴导入配置</button>
          </div>
        `;
      }

      bodyEl.innerHTML = html;

      // 绑定控件事件
      bodyEl.querySelectorAll('[data-toggle]').forEach((sw) => {
        sw.addEventListener('click', () => {
          const k = sw.getAttribute('data-toggle');
          prefs[k] = !prefs[k];
          sw.classList.toggle('on', !!prefs[k]);
          savePrefs();
          applyAllPrefs();
          if (k === 'useCharBg') syncCharacterUI(true);
        });
      });

      bodyEl.querySelectorAll('[data-range]').forEach((inp) => {
        const k = inp.getAttribute('data-range');
        const bgField = inp.getAttribute('data-bg-field');
        const unit = inp.getAttribute('data-unit') || '';
        const valEl = bodyEl.querySelector(`[data-val-for="${k}"]`);
        const startPeek = () => { if (!prefs.showPreview) panelEl.classList.add('peeking'); };
        const endPeek = () => panelEl.classList.remove('peeking');
        inp.addEventListener('pointerdown', startPeek);
        inp.addEventListener('touchstart', startPeek, { passive: true });
        inp.addEventListener('pointerup', endPeek);
        inp.addEventListener('touchend', endPeek, { passive: true });
        inp.addEventListener('touchcancel', endPeek, { passive: true });
        inp.addEventListener('input', () => {
          const num = Number(inp.value);
          updateSliderFill(inp);
          if (valEl) valEl.textContent = `${num}${unit}`;
          if (bgField) setBgSetting(bgField, num, false);
          else prefs[k] = num;
          applyAllPrefs();
        });
        inp.addEventListener('change', () => {
          endPeek();
          const num = Number(inp.value);
          if (bgField) setBgSetting(bgField, num, false);
          else prefs[k] = num;
          savePrefs();
        });
      });

      bodyEl.querySelectorAll('[data-color]').forEach((inp) => {
        const k = inp.getAttribute('data-color');
        inp.addEventListener('input', () => {
          prefs[k] = inp.value;
          if (k === 'userBgColor' || k === 'userBgColor2') {
            prefs.userPreset = 'custom';
            bodyEl.querySelectorAll('[data-userpalette]').forEach((b) => b.classList.remove('active'));
          }
          applyAllPrefs();
        });
        inp.addEventListener('change', () => {
          prefs[k] = inp.value;
          savePrefs();
        });
      });

      bodyEl.querySelectorAll('[data-text]').forEach((inp) => {
        const k = inp.getAttribute('data-text');
        inp.addEventListener('input', () => {
          prefs[k] = inp.value;
          applyAllPrefs();
          if (k === 'customSubtitle') syncCharacterUI(true);
        });
        inp.addEventListener('change', () => {
          prefs[k] = inp.value;
          savePrefs();
        });
      });

      // 底图 Tab 专属控件（原地切换高亮，绝不跳顶）
      bodyEl.querySelectorAll('[data-bgfit]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const fitVal = btn.getAttribute('data-bgfit');
          setBgSetting('fit', fitVal, false);
          savePrefs();
          applyAllPrefs();
          bodyEl.querySelectorAll('[data-bgfit]').forEach((b) => {
            b.classList.toggle('active', b.getAttribute('data-bgfit') === fitVal);
          });
        });
      });
      const bgUrlInp = bodyEl.querySelector('#bg-url-inp');
      if (bgUrlInp) {
        bgUrlInp.addEventListener('change', () => {
          const val = bgUrlInp.value.trim();
          if (currentWho) setBgSetting('customBgUrl', val, true);
          else prefs.customBgUrl = val;
          savePrefs();
          syncBackground(true);
        });
      }
      const reloadBgBtn = bodyEl.querySelector('#reload-bg');
      if (reloadBgBtn) {
        reloadBgBtn.addEventListener('click', () => {
          if (bgUrlInp) {
            const val = bgUrlInp.value.trim();
            if (currentWho) setBgSetting('customBgUrl', val, true);
            else prefs.customBgUrl = val;
            savePrefs();
          }
          syncCharacterUI(true);
        });
      }
      const saveCharBtn = bodyEl.querySelector('#save-char-bg');
      if (saveCharBtn && currentWho) {
        saveCharBtn.addEventListener('click', () => {
          const cur = getEffectiveBgConfig(currentWho);
          prefs.charBgOverrides[currentWho.key] = {
            customBgUrl: cur.customBgUrl,
            fit: cur.fit,
            brightness: cur.brightness,
            bgOpacity: cur.bgOpacity,
            clarity: cur.clarity,
            posX: cur.posX,
            posY: cur.posY,
            zoom: cur.zoom
          };
          savePrefs();
          bgStatusText = `已为「${currentWho.name}」单独保存底图参数 ✓`;
          bgIsError = false;
          renderStudioBody(false);
        });
      }
      const clearCharBtn = bodyEl.querySelector('#clear-char-bg');
      if (clearCharBtn && currentWho) {
        clearCharBtn.addEventListener('click', () => {
          delete prefs.charBgOverrides[currentWho.key];
          savePrefs();
          applyAllPrefs();
          syncBackground(true);
          renderStudioBody(false);
        });
      }

      // 用户消息样式
      bodyEl.querySelectorAll('[data-userstyle]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const prevHasBox = !['none', 'plain-left'].includes(prefs.userStyle);
          const st = btn.getAttribute('data-userstyle');
          prefs.userStyle = st;
          const nextHasBox = !['none', 'plain-left'].includes(st);
          if (st === 'wire') { prefs.userBgAlpha = 18; prefs.userBlur = 8; }
          else if (st === 'bubble' && prefs.userBgAlpha < 25) { prefs.userBgAlpha = 54; prefs.userBlur = 12; }
          savePrefs();
          applyAllPrefs();
          if (prevHasBox !== nextHasBox || st === 'wire' || st === 'bubble') {
            renderStudioBody(false);
          } else {
            bodyEl.querySelectorAll('[data-userstyle]').forEach((b) => {
              b.classList.toggle('active', b.getAttribute('data-userstyle') === st);
            });
          }
        });
      });

      // 用户快捷配色（原地更新色块和滑块）
      bodyEl.querySelectorAll('[data-userpalette]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const p = userPalettes.find((x) => x.id === btn.getAttribute('data-userpalette'));
          if (!p) return;
          prefs.userPreset = p.id;
          prefs.userBgColor = p.color;
          prefs.userBgColor2 = p.color2;
          prefs.userBorderColor = p.border;
          prefs.userBgAlpha = p.alpha;
          prefs.userBlur = p.blur;
          savePrefs();
          applyAllPrefs();
          bodyEl.querySelectorAll('[data-userpalette]').forEach((b) => {
            b.classList.toggle('active', b.getAttribute('data-userpalette') === p.id);
          });
          const syncField = (sel, val) => {
            const e = bodyEl.querySelector(sel);
            if (e) { e.value = val; if (e.type === 'range') updateSliderFill(e); }
          };
          syncField('[data-color="userBgColor"]', p.color);
          syncField('[data-color="userBgColor2"]', p.color2);
          syncField('[data-color="userBorderColor"]', p.border);
          syncField('[data-range="userBgAlpha"]', p.alpha);
          syncField('[data-range="userBlur"]', p.blur);
          const v1 = bodyEl.querySelector('[data-val-for="userBgAlpha"]');
          if (v1) v1.textContent = `${p.alpha}%`;
          const v2 = bodyEl.querySelector('[data-val-for="userBlur"]');
          if (v2) v2.textContent = `${p.blur}px`;
        });
      });

      // AI 消息框样式
      bodyEl.querySelectorAll('[data-aistyle]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const st = btn.getAttribute('data-aistyle');
          prefs.aiStyle = st;
          const defaults = {
            none: { aiBgAlpha: 0, aiBlur: 0 },
            glass: { aiBgColor: '#14141c', aiBgAlpha: 52, aiBlur: 14, aiBorderAlpha: 14, aiPad: 14 },
            mist: { aiBgColor: '#1c1c26', aiBgAlpha: 34, aiBlur: 8, aiBorderAlpha: 9, aiPad: 12 },
            leftline: { aiBgColor: '#12121a', aiBgAlpha: 30, aiBlur: 6, aiPad: 12 },
            corner: { aiBgColor: '#101018', aiBgAlpha: 42, aiBlur: 10, aiPad: 14 },
            floatcard: { aiBgColor: '#161620', aiBgAlpha: 74, aiBlur: 16, aiBorderAlpha: 16, aiPad: 15 },
            gradient: { aiBgColor: '#26233a', aiBgColor2: '#161622', aiBgAlpha: 68, aiBlur: 12, aiPad: 14 },
            book: { aiBgColor: '#14141c', aiBgAlpha: 32, aiBlur: 6, aiPad: 14 },
            doubleborder: { aiBgColor: '#14141d', aiBgAlpha: 58, aiBlur: 12, aiPad: 16 },
            glowtop: { aiBgColor: '#151520', aiBgAlpha: 54, aiBlur: 12, aiPad: 14 }
          };
          if (defaults[st]) Object.assign(prefs, defaults[st]);
          savePrefs();
          applyAllPrefs();
          renderStudioBody(false);
        });
      });

      const bindSimpleChips = (attr, prefKey) => {
        bodyEl.querySelectorAll(`[${attr}]`).forEach((btn) => {
          btn.addEventListener('click', () => {
            const val = btn.getAttribute(attr);
            prefs[prefKey] = val;
            savePrefs();
            applyAllPrefs();
            bodyEl.querySelectorAll(`[${attr}]`).forEach((b) => {
              b.classList.toggle('active', b.getAttribute(attr) === val);
            });
          });
        });
      };
      bindSimpleChips('data-qstyle', 'quoteStyle');
      bindSimpleChips('data-cotstyle', 'cotStyle');
      bindSimpleChips('data-inputstyle', 'inputStyle');
      bindSimpleChips('data-headerstyle', 'headerStyle');
      bindSimpleChips('data-align', 'textAlign');

      const fontSel = bodyEl.querySelector('#font-sel');
      if (fontSel) {
        fontSel.addEventListener('change', () => {
          const prevCustom = prefs.fontPreset === 'custom';
          prefs.fontPreset = fontSel.value;
          savePrefs();
          applyAllPrefs();
          if (prevCustom !== (prefs.fontPreset === 'custom')) {
            renderStudioBody(false);
          }
        });
      }

      const expBtn = bodyEl.querySelector('#export-cfg');
      if (expBtn) {
        expBtn.addEventListener('click', () => {
          const str = JSON.stringify(prefs);
          if (P.navigator && P.navigator.clipboard) {
            P.navigator.clipboard.writeText(str).then(() => {
              expBtn.textContent = '已复制到剪贴板 ✓';
              P.setTimeout(() => { if (expBtn.isConnected) expBtn.textContent = '复制当前配置代码'; }, 1600);
            }).catch(() => P.prompt('复制以下配置代码：', str));
          } else {
            P.prompt('复制以下配置代码：', str);
          }
        });
      }
      const impBtn = bodyEl.querySelector('#import-cfg');
      if (impBtn) {
        impBtn.addEventListener('click', () => {
          const raw = P.prompt('粘贴之前导出的配置代码：');
          if (!raw) return;
          try {
            const parsed = JSON.parse(raw);
            prefs = Object.assign({}, DEFAULT_PREFS, parsed);
            if (!prefs.charBgOverrides || typeof prefs.charBgOverrides !== 'object') prefs.charBgOverrides = {};
            savePrefs();
            applyAllPrefs();
            syncCharacterUI(true);
            renderStudioBody(false);
          } catch (_) {
            P.alert('配置格式无效，请检查是否完整复制。');
          }
        });
      }

      bodyEl.scrollTop = savedScroll;
      P.requestAnimationFrame(() => {
        if (bodyEl.isConnected) bodyEl.scrollTop = savedScroll;
      });
    }

    function mountStudioShell() {
      if (!studioShadow) return;
      studioShadow.innerHTML = `
        <style>${SHADOW_PANEL_CSS}</style>
        <div class="veil">
          <div class="backdrop-tap" data-close="1"></div>
          <section class="panel studio-panel ${prefs.studioTall ? 'tall' : ''}" role="dialog" aria-label="透镜">
            <div class="grab-bar" id="grab-toggle" title="点击切换半屏 / 展开"></div>
            <div class="head">
              <div class="title">✦ 透镜</div>
              <div class="head-btns">
                <button type="button" id="workshop-jump-btn" class="mini-btn" title="打开透镜工坊">工坊</button>
                <button type="button" id="preview-toggle" class="mini-btn ${prefs.showPreview ? 'active' : ''}">预览</button>
                ${isMobile() ? `<button type="button" id="height-btn" class="mini-btn">${prefs.studioTall ? '半屏' : '展开'}</button>` : ''}
                <button type="button" id="reset-btn" class="mini-btn">重置</button>
                <button type="button" id="close-btn" class="mini-btn primary">完成</button>
              </div>
            </div>
            <div class="tabs">
              <button type="button" class="tab-btn ${activePanelTab === 'bg' ? 'active' : ''}" data-tab="bg">底图</button>
              <button type="button" class="tab-btn ${activePanelTab === 'bubble' ? 'active' : ''}" data-tab="bubble">消息</button>
              <button type="button" class="tab-btn ${activePanelTab === 'quote_cot' ? 'active' : ''}" data-tab="quote_cot">对话</button>
              <button type="button" class="tab-btn ${activePanelTab === 'typo' ? 'active' : ''}" data-tab="typo">字体</button>
              <button type="button" class="tab-btn ${activePanelTab === 'ui' ? 'active' : ''}" data-tab="ui">界面</button>
            </div>
            <div class="preview-dock" ${prefs.showPreview ? '' : 'hidden'}>
              <div class="preview-stage">
                <div class="preview-bg-photo"></div>
                <span class="preview-tag">实时预览</span>
                <div class="preview-content"></div>
              </div>
            </div>
            <div class="body"></div>
          </section>
        </div>
      `;

      const panelEl = studioShadow.querySelector('.panel');

      studioShadow.querySelector('[data-close]').addEventListener('click', closeAllPopovers);
      studioShadow.querySelector('#close-btn').addEventListener('click', closeAllPopovers);

      const wsBtn = studioShadow.querySelector('#workshop-jump-btn');
      if (wsBtn) {
        wsBtn.addEventListener('click', () => {
          closeAllPopovers();
          if (P.__lensOS && typeof P.__lensOS.openWorkshop === 'function') {
            P.__lensOS.openWorkshop('home');
          }
        });
      }
      const pvBtn = studioShadow.querySelector('#preview-toggle');
      if (pvBtn) {
        pvBtn.addEventListener('click', () => {
          prefs.showPreview = !prefs.showPreview;
          savePrefs();
          pvBtn.classList.toggle('active', !!prefs.showPreview);
          updateStudioPreview();
        });
      }

      const toggleTall = () => {
        prefs.studioTall = !prefs.studioTall;
        savePrefs();
        panelEl.classList.toggle('tall', !!prefs.studioTall);
        const hb = studioShadow.querySelector('#height-btn');
        if (hb) hb.textContent = prefs.studioTall ? '半屏' : '展开';
      };
      const hbEl = studioShadow.querySelector('#height-btn');
      if (hbEl) hbEl.addEventListener('click', toggleTall);
      const gbEl = studioShadow.querySelector('#grab-toggle');
      if (gbEl) gbEl.addEventListener('click', toggleTall);

      studioShadow.querySelector('#reset-btn').addEventListener('click', () => {
        if (!P.confirm('确定恢复所有透镜外观设置为默认吗？')) return;
        prefs = Object.assign({}, DEFAULT_PREFS, { charBgOverrides: {} });
        savePrefs();
        applyAllPrefs();
        syncCharacterUI(true);
        renderStudioBody(false);
        updateStudioPreview();
      });

      studioShadow.querySelectorAll('[data-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activePanelTab = btn.getAttribute('data-tab');
          studioShadow.querySelectorAll('[data-tab]').forEach((b) => {
            b.classList.toggle('active', b.getAttribute('data-tab') === activePanelTab);
          });
          renderStudioBody(true);
          updateStudioPreview();
        });
      });

      renderStudioBody(true);
      updateStudioPreview();
      if (P.__lensOS && P.__lensOS.registerShadowRoot) P.__lensOS.registerShadowRoot(studioShadow);
    }

    function openStudio(tabName) {
      try {
        const validTabs = ['bg', 'bubble', 'quote_cot', 'typo', 'ui'];
        const nextTab = validTabs.includes(tabName) ? tabName : (validTabs.includes(activePanelTab) ? activePanelTab : 'bubble');
        const wasOpen = !!studioHost && activePanelTab === nextTab;
        closeAllPopovers();
        if (wasOpen) return;
        activePanelTab = nextTab;

        studioHost = D.createElement('div');
        studioHost.id = 'mufy-studio-host-v42';
        D.body.appendChild(studioHost);
        studioShadow = studioHost.attachShadow({ mode: 'open' });
        fitViewport();
        mountStudioShell();

        const bPill = D.getElementById('mufy-studio-pill');
        if (bPill) bPill.classList.add('active');
      } catch (err) {
        console.error('[透镜] 打开面板出错:', err);
        notify('打开透镜面板出错：' + (err && err.message ? err.message : String(err)), true);
      }
    }

    function closeAllPopovers() {
      if (studioHost) { studioHost.remove(); studioHost = null; studioShadow = null; }
      if (bgHost) { bgHost.remove(); bgHost = null; bgShadow = null; }
      if (apiHost) { apiHost.remove(); apiHost = null; apiShadow = null; }
      if (historyHost) { historyHost.remove(); historyHost = null; historyShadow = null; }
      const bVis = topStack.querySelector('#mufy-btn-visual');
      const bHist = topStack.querySelector('#mufy-btn-history');
      const bApi = D.getElementById('mufy-api-pill');
      const bPill = D.getElementById('mufy-studio-pill');
      if (bVis) bVis.classList.remove('active');
      if (bHist) bHist.classList.remove('active');
      if (bApi) bApi.classList.remove('active');
      if (bPill) bPill.classList.remove('active');
    }

    function returnToHome() {
      closeAllPopovers();
      D.body.classList.remove('mufy-topbar-open');
      const tb = topStack.querySelector('#mufy-btn-topbar');
      if (tb) tb.classList.remove('active');

      const closeChatBtn = D.getElementById('option_close_chat');
      if (closeChatBtn) { closeChatBtn.click(); return; }
      const ctx = getSTContext();
      if (ctx && typeof ctx.closeCurrentChat === 'function') { ctx.closeCurrentChat(); return; }
      if (ctx && typeof ctx.executeSlashCommandsWithOptions === 'function') { ctx.executeSlashCommandsWithOptions('/closechat'); return; }
      if (ctx && typeof ctx.executeSlashCommands === 'function') { ctx.executeSlashCommands('/closechat'); return; }
      const rightIcon = D.getElementById('rightNavDrawerIcon');
      if (rightIcon) rightIcon.click();
    }

    // ---------- 8. 视口、抽屉、事件监听与生命周期 ----------
    const clearPeek = () => {
      const p1 = studioShadow && studioShadow.querySelector('.panel');
      if (p1) p1.classList.remove('peeking');
      const p2 = bgShadow && bgShadow.querySelector('.quick-bg-card');
      if (p2) p2.classList.remove('peeking');
    };
    bind(P, 'pointerup', clearPeek);
    bind(P, 'touchend', clearPeek, { passive: true });
    bind(P, 'mouseup', clearPeek);
    bind(D, 'keydown', (e) => { if (e.key === 'Escape') closeAllPopovers(); });

    let vpFrame = null;
    const scheduleViewport = () => {
      if (vpFrame !== null || dead) return;
      vpFrame = P.requestAnimationFrame(() => {
        vpFrame = null;
        if (dead) return;
        fitViewport();
        if (displayedBgUrl && !bgLayer.hidden) paintBackgroundScene(displayedBgUrl);
      });
    };
    bind(P, 'resize', scheduleViewport);
    if (P.visualViewport) {
      bind(P.visualViewport, 'resize', scheduleViewport);
      bind(P.visualViewport, 'scroll', scheduleViewport);
    }

    let obsTimer = null;
    const domObserver = new P.MutationObserver(() => {
      if (dead) return;
      syncDrawerOverlayState();
      if (obsTimer !== null) return;
      obsTimer = P.setTimeout(() => {
        obsTimer = null;
        if (dead) return;
        ensureApiRow();
        mountExtensionsMenu();
        syncCharacterUI(false);
        updateTopOffset();
      }, 90);
    });
    const chatRoot = D.getElementById('chat');
    if (chatRoot) domObserver.observe(chatRoot, { childList: true });
    const topHolder = D.getElementById('top-settings-holder');
    if (topHolder) domObserver.observe(topHolder, { subtree: true, attributes: true, attributeFilter: ['class'] });
    ['left-nav-panel', 'right-nav-panel'].forEach((id) => {
      const el = D.getElementById(id);
      if (el) domObserver.observe(el, { attributes: true, attributeFilter: ['class'] });
    });

    const ctx = getSTContext();
    const boundEvents = [];
    if (ctx && ctx.eventSource && ctx.eventTypes) {
      const onRefresh = () => {
        P.setTimeout(() => {
          if (dead) return;
          ensureApiRow();
          mountExtensionsMenu();
          syncCharacterUI(true);
          syncApiLabel(true);
          updateTopOffset();
        }, 120);
      };
      ['CHAT_CHANGED', 'APP_READY', 'CHARACTER_EDITED', 'CHARACTER_PAGE_LOADED', 'CONNECTION_PROFILE_LOADED', 'SETTINGS_LOADED_AFTER', 'MESSAGE_RECEIVED'].forEach((evName) => {
        const ev = ctx.eventTypes[evName];
        if (ev) {
          ctx.eventSource.on(ev, onRefresh);
          boundEvents.push([ev, onRefresh]);
        }
      });
    }

    const timerId = P.setInterval(() => {
      if (dead || D.hidden) return;
      syncDrawerOverlayState();
      ensureApiRow();
      mountExtensionsMenu();
      syncCharacterUI(false);
      syncApiLabel(false);
      updateTopOffset();
    }, 4500);

    function destroy() {
      if (dead) return;
      dead = true;
      ++bgLoadEpoch;
      if (cancelBgLoad) { cancelBgLoad(); cancelBgLoad = null; }
      P.clearInterval(timerId);
      if (obsTimer !== null) P.clearTimeout(obsTimer);
      if (vpFrame !== null) P.cancelAnimationFrame(vpFrame);
      try { domObserver.disconnect(); } catch (_) {}
      closeAllPopovers();
      cleanupFns.forEach((fn) => { try { fn(); } catch (_) {} });
      if (ctx && ctx.eventSource) {
        boundEvents.forEach(([ev, fn]) => {
          try { ctx.eventSource.removeListener(ev, fn); } catch (_) {}
        });
      }
      [
        HOST_STYLE_ID, NATIVE_BG_STYLE_ID, CUSTOM_FONT_STYLE_ID,
        'mufy-v42-webfont-link', 'mufy-bg-layer', 'mufy-bg-vignette',
        'mufy-top-stack', 'mufy-api-row', 'mufy-ext-menu-v42',
        'mufy-studio-host-v42', 'mufy-bg-host-v43', 'mufy-api-host-v42', 'mufy-history-host-v45'
      ].forEach((id) => {
        const el = D.getElementById(id);
        if (el) el.remove();
      });
      D.body.classList.remove(
        'mufy-js-active', 'mufy-bg-loaded', 'mufy-topbar-open',
        'mufy-drawer-open', 'mufy-qr-collapsed', 'mufy-anim-on'
      );
      [
        'data-mufy-ai-style', 'data-mufy-user-style', 'data-mufy-quote-style',
        'data-mufy-cot-style', 'data-mufy-input-style', 'data-mufy-header-style'
      ].forEach((attr) => D.body.removeAttribute(attr));
      if (P[INSTANCE] && P[INSTANCE].destroy === destroy) delete P[INSTANCE];
    }

    P[INSTANCE] = { destroy, openStudio, toggleQuickBgCard, toggleApiPopover, toggleHistoryMenu };
    bind(window, 'pagehide', (e) => { if (!e.persisted) destroy(); });

    fitViewport();
    ensureApiRow();
    mountExtensionsMenu();
    applyAllPrefs();
    syncCharacterUI(true);
    syncApiLabel(true);
    syncDrawerOverlayState();
  }


  try {
    startLens();
  } catch (err) {
    console.error('[Lens OS · CoreLens] 启动失败:', err);
  }
}
