/* Lens OS Module: Control Center (100% preserved from 透镜·中控面板_v1.2 — 三条横杠维持原样) */
export function initControlCenter() {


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

  function startLensControlCenter() {
    const P = findHostWindow();
    const D = P.document;
    if (!P || !D || !D.body) return;

    const INSTANCE = '__lensControlCenterV1';
    if (P[INSTANCE] && typeof P[INSTANCE].destroy === 'function') {
      try { P[INSTANCE].destroy(); } catch (_) {}
    }

    const STORAGE_KEY = 'lens_control_center_v1_prefs';
    const HOST_ID = 'lens-cc-host-v1';
    const HOST_STYLE_ID = 'lens-cc-host-style-v1';
    const EXT_BTN_ID = 'lens-cc-ext-btn';

    const DEFAULT_PREFS = {
      activeTab: 'control', // control | world | settings
      oledMode: false,
      autoCollapseCot: false
    };

    function loadPrefs() {
      try {
        const raw = P.localStorage.getItem(STORAGE_KEY);
        if (!raw) return Object.assign({}, DEFAULT_PREFS);
        const parsed = JSON.parse(raw);
        return {
          activeTab: ['control', 'world', 'settings'].includes(parsed.activeTab) ? parsed.activeTab : 'control',
          oledMode: !!parsed.oledMode,
          autoCollapseCot: !!parsed.autoCollapseCot
        };
      } catch (_) {
        return Object.assign({}, DEFAULT_PREFS);
      }
    }

    function savePrefs() {
      try {
        P.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
      } catch (_) {}
    }

    function getSTContext() {
      try {
        const st = P.SillyTavern || window.SillyTavern;
        return st && typeof st.getContext === 'function' ? st.getContext() : null;
      } catch (_) {
        return null;
      }
    }

    function escHtml(str) {
      return String(str == null ? '' : str).replace(/[&<>"']/g, (s) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
      }[s]));
    }

    function notifyST(msg, type) {
      try {
        const t = P.toastr || window.toastr;
        if (!t) return;
        if (type === 'error' && t.error) t.error(msg, '透镜中控');
        else if (type === 'success' && t.success) t.success(msg, '透镜中控');
        else if (t.info) t.info(msg, '透镜中控');
      } catch (_) {}
    }

    function runSlashCommand(cmd) {
      const ctx = getSTContext();
      if (!ctx) return Promise.resolve(false);
      if (typeof ctx.executeSlashCommandsWithOptions === 'function') {
        return Promise.resolve(ctx.executeSlashCommandsWithOptions(cmd)).then(() => true).catch(() => false);
      }
      if (typeof ctx.executeSlashCommands === 'function') {
        return Promise.resolve(ctx.executeSlashCommands(cmd)).then(() => true).catch(() => false);
      }
      return Promise.resolve(false);
    }

    function triggerSTInput(el, val) {
      if (!el) return;
      el.value = val;
      const jq = P.$ || P.jQuery;
      if (jq) {
        jq(el).val(val).trigger('input').trigger('change');
      } else {
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }

    function copyText(text, okMsg) {
      if (!text) { showToast('没有可复制的内容', true); return; }
      const fallback = () => {
        const ta = D.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', 'readonly');
        ta.style.cssText = 'position:fixed;top:-9999px;left:-9999px;';
        D.body.appendChild(ta);
        ta.select();
        let ok = false;
        try { ok = D.execCommand('copy'); } catch (_) {}
        ta.remove();
        showToast(ok ? (okMsg || '已复制') : '复制失败', !ok);
      };
      if (P.navigator && P.navigator.clipboard && typeof P.navigator.clipboard.writeText === 'function') {
        P.navigator.clipboard.writeText(text).then(() => showToast(okMsg || '已复制')).catch(fallback);
      } else {
        fallback();
      }
    }

    let prefs = loadPrefs();
    let dead = false;
    let isOpen = false;
    let hostEl = null;
    let shadow = null;

    // 视图与筛选状态
    let wiFilter = 'active';   // active | all | inactive
    let wiSearch = '';
    let wiShowAll = false;
    let rxFilter = 'all';      // all | enabled | disabled | char | global
    let rxSearch = '';
    let rxShowAll = false;
    let greetingExpanded = false;

    // 弹层状态
    let activeOverlay = null;
    // null | 'model' | 'preset' | 'an' | 'hide' | 'confirm_new' | 'persona_modal' | 'greetings_modal' | 'wi_entries' | 'rx_detail'
    let overlaySearch = '';
    let personaMode = 'list'; // list | edit | create
    let personaEditId = null;
    let personaMenuId = null;
    let lastSelectedPersonaId = '';
    let lastSelectedPersonaAt = 0;
    let personaOrderSnapshot = [];
    let presetSideTab = 'entries'; // entries | switch
    let presetCollapsedGroups = new Set();
    let wiEntriesBook = '';
    let wiEntriesData = null;
    let wiEntriesLoading = false;
    let wiEntriesError = '';
    let wiEntriesSearch = '';
    let wiExpandedEntryUid = null;
    let rxDetailItem = null;

    let toastTimer = null;
    let toastMsg = '';
    let toastErr = false;
    const cleanupFns = [];

    const bind = (el, ev, fn, opts) => {
      if (!el) return;
      el.addEventListener(ev, fn, opts);
      cleanupFns.push(() => {
        try { el.removeEventListener(ev, fn, opts); } catch (_) {}
      });
    };

    // ---------- 1. 宿主轻量样式 ----------
    const oldHostStyle = D.getElementById(HOST_STYLE_ID);
    if (oldHostStyle) oldHostStyle.remove();
    const hostStyleEl = D.createElement('style');
    hostStyleEl.id = HOST_STYLE_ID;
    hostStyleEl.textContent = `
      #${HOST_ID} {
        position: fixed !important;
        left: var(--lens-cc-left, 0px) !important;
        top: var(--lens-cc-top, 0px) !important;
        width: var(--lens-cc-w, 100vw) !important;
        height: var(--lens-cc-h, 100dvh) !important;
        z-index: 2147483647 !important;
        isolation: isolate !important;
        pointer-events: none !important;
      }
      #${EXT_BTN_ID} {
        align-items: center !important;
        gap: 10px;
      }
    `;
    D.head.appendChild(hostStyleEl);

    function fitViewport() {
      if (!hostEl) return;
      const v = P.visualViewport;
      const w = Math.round((v && v.width) || P.innerWidth || D.documentElement.clientWidth || 390);
      const h = Math.round((v && v.height) || P.innerHeight || D.documentElement.clientHeight || 700);
      const ox = Math.round((v && v.offsetLeft) || 0);
      const oy = Math.round((v && v.offsetTop) || 0);
      hostEl.style.setProperty('--lens-cc-w', `${w}px`);
      hostEl.style.setProperty('--lens-cc-h', `${h}px`);
      hostEl.style.setProperty('--lens-cc-left', `${ox}px`);
      hostEl.style.setProperty('--lens-cc-top', `${oy}px`);

      // 软键盘弹出检测：高度明显变矮时给根容器打标记，弹窗自动贴顶避让
      const rootEl = shadow && shadow.querySelector('#cc-root');
      if (rootEl) {
        const kbOpen = h < 520 && w <= 640;
        rootEl.classList.toggle('kb-open', kbOpen);
      }
    }

    // ---------- 2. 读取酒馆真实状态 ----------
    function getCurrentCharacterObj() {
      const ctx = getSTContext();
      if (!ctx || ctx.groupId) return null;
      if (ctx.characters && ctx.characterId !== undefined && ctx.characterId !== null && ctx.characters[ctx.characterId]) {
        return ctx.characters[ctx.characterId];
      }
      return null;
    }

    function getCharMeta() {
      const ctx = getSTContext();
      const onWelcome = !!D.querySelector('#chat > .welcomePanel');
      let name = '';
      let sub = '';
      let avatar = '';
      let isGroup = false;
      let mesCount = 0;
      let hiddenCount = 0;
      let estChars = 0;

      if (ctx && Array.isArray(ctx.chat)) {
        mesCount = ctx.chat.length;
        for (let i = 0; i < ctx.chat.length; i++) {
          const m = ctx.chat[i];
          if (!m) continue;
          if (m.is_system) hiddenCount++;
          else if (typeof m.mes === 'string') estChars += m.mes.length;
        }
      }

      if (onWelcome) {
        return {
          name: '酒馆中控台',
          sub: '当前位于首页',
          avatar: '',
          isGroup: false,
          onWelcome: true,
          mesCount: 0,
          hiddenCount: 0,
          estTokens: 0
        };
      }

      if (ctx) {
        if (ctx.groupId && Array.isArray(ctx.groups)) {
          const grp = ctx.groups.find((g) => g && g.id === ctx.groupId);
          if (grp) {
            isGroup = true;
            name = grp.name || '群聊对话';
            sub = Array.isArray(grp.members) ? `群聊 · ${grp.members.length} 位角色` : '群聊';
          }
        } else {
          const ch = getCurrentCharacterObj();
          if (ch) {
            name = ch.name || '';
            avatar = ch.avatar || '';
            let tags = [];
            if (Array.isArray(ch.tags) && ch.tags.length) tags = ch.tags;
            else if (ch.data && Array.isArray(ch.data.tags) && ch.data.tags.length) tags = ch.data.tags;
            sub = tags.slice(0, 4).join(' / ');
          }
        }
      }

      if (!name) {
        const headerName = D.getElementById('mufy-char-name');
        name = (headerName && headerName.textContent.trim()) || (ctx && ctx.name2) || '当前对话';
      }
      if (!sub) {
        const headerSub = D.getElementById('mufy-char-sub');
        sub = (headerSub && headerSub.textContent.trim()) || '沉浸演绎中';
      }

      return {
        name,
        sub,
        avatar,
        isGroup,
        onWelcome: false,
        mesCount,
        hiddenCount,
        estTokens: Math.round(estChars * 0.65)
      };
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
      return src ? src.toUpperCase() : '未选择模型';
    }

    function getPresetSelect() {
      const ids = ['settings_preset_openai', 'settings_preset_textgenerationwebui', 'settings_preset_novel', 'settings_preset_kobold'];
      for (const id of ids) {
        const el = D.getElementById(id);
        if (el && el.options && el.options.length) return el;
      }
      return D.getElementById('settings_preset_openai');
    }

    function getCurrentPresetName() {
      const sel = getPresetSelect();
      if (!sel || sel.selectedIndex < 0) return '默认预设';
      const opt = sel.options[sel.selectedIndex];
      return (opt && opt.textContent.trim()) || sel.value || '默认预设';
    }

    // ---------- 3. 原生图标与顶栏模块 ----------
    const SVG = {
      back: '<svg viewBox="0 0 24 24"><polyline points="15 18 9 12 15 6"/></svg>',
      close: '<svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
      search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
      dotsV: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="none"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg>',
      info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>',
      sliders: '<svg viewBox="0 0 24 24"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>',
      plug: '<svg viewBox="0 0 24 24"><path d="M12 22v-5"/><path d="M9 8V2"/><path d="M15 8V2"/><path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z"/></svg>',
      code: '<svg viewBox="0 0 24 24"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>',
      book: '<svg viewBox="0 0 24 24"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
      userCog: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M20 21a8 8 0 1 0-16 0"/></svg>',
      image: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>',
      puzzle: '<svg viewBox="0 0 24 24"><path d="M19.439 7.85c-.049.322.059.648.289.878l1.568 1.568c.47.47.706 1.087.706 1.704s-.235 1.233-.706 1.704l-1.611 1.611a.98.98 0 0 1-.837.276c-.47-.07-.802-.48-.968-.925a2.501 2.501 0 1 0-3.214 3.214c.446.166.855.497.925.968a.979.979 0 0 1-.276.837l-1.61 1.61a2.404 2.404 0 0 1-1.705.707 2.402 2.402 0 0 1-1.704-.706l-1.568-1.568a1.026 1.026 0 0 0-.877-.29c-.493.074-.84.504-1.02.968a2.5 2.5 0 1 1-3.237-3.237c.464-.18.894-.527.967-1.02a1.026 1.026 0 0 0-.289-.877l-1.568-1.568A2.402 2.402 0 0 1 1.998 12c0-.617.236-1.234.706-1.704L4.23 8.77c.24-.24.581-.353.917-.303.515.077.877.528 1.073 1.01a2.5 2.5 0 1 0 3.259-3.259c-.482-.196-.933-.558-1.01-1.073-.05-.336.062-.676.303-.917l1.525-1.525A2.402 2.402 0 0 1 12 1.998c.617 0 1.234.236 1.704.706l1.568 1.568c.23.23.556.338.877.29.493-.074.84-.504 1.02-.968a2.5 2.5 0 1 1 3.237 3.237c-.464.18-.894.527-.967 1.02Z"/></svg>',
      mask: '<svg viewBox="0 0 24 24"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>',
      users: '<svg viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
      chatPlus: '<svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><line x1="12" y1="8" x2="12" y2="14"/><line x1="9" y1="11" x2="15" y2="11"/></svg>',
      history: '<svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/></svg>',
      branch: '<svg viewBox="0 0 24 24"><line x1="6" y1="3" x2="6" y2="15"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/></svg>',
      note: '<svg viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>',
      eyeOff: '<svg viewBox="0 0 24 24"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>',
      home: '<svg viewBox="0 0 24 24"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>',
      chevron: '<svg viewBox="0 0 24 24"><polyline points="9 18 15 12 9 6"/></svg>',
      check: '<svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>',
      spark: '<svg viewBox="0 0 24 24"><path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z"/></svg>'
    };

    const KNOWN_TOPBAR_ITEMS = [
      { key: 'ai', label: 'AI 预设', icon: 'sliders', selectors: ['#ai-config-button .drawer-icon', '#leftNavDrawerIcon'] },
      { key: 'api', label: 'API 连接', icon: 'plug', selectors: ['#sys-settings-button .drawer-icon'] },
      { key: 'format', label: '高级格式化', icon: 'code', selectors: ['#advanced-formatting-button .drawer-icon'] },
      { key: 'wi', label: '世界书', icon: 'book', selectors: ['#WI-SP-button .drawer-icon'] },
      { key: 'user', label: '用户设置', icon: 'userCog', selectors: ['#user-settings-button .drawer-icon'] },
      { key: 'bg', label: '背景设置', icon: 'image', selectors: ['#backgrounds-button .drawer-icon'] },
      { key: 'ext', label: '扩展插件', icon: 'puzzle', selectors: ['#extensions-settings-button .drawer-icon'] },
      { key: 'persona', label: '人设管理', icon: 'mask', selectors: ['#persona-management-button .drawer-icon'] },
      { key: 'char', label: '角色列表', icon: 'users', selectors: ['#rightNavDrawerIcon', '#rm_button_characters .drawer-icon'] }
    ];

    function findNativeDrawerIcon(selectors) {
      for (const sel of selectors) {
        const el = D.querySelector(sel);
        if (el) return el;
      }
      return null;
    }

    function openNativeDrawer(key) {
      const item = KNOWN_TOPBAR_ITEMS.find((x) => x.key === key);
      if (!item) return;
      const target = findNativeDrawerIcon(item.selectors);
      if (!target) {
        showToast('未找到对应的酒馆菜单入口', true);
        return;
      }
      closePanel();
      P.setTimeout(() => { target.click(); }, 40);
    }

    // ---------- 4. 世界书（含内部条目读取与逐条开关） ----------
    function getWorldInfoList() {
      const sel = D.getElementById('world_info');
      const items = [];
      if (sel && sel.options) {
        for (let i = 0; i < sel.options.length; i++) {
          const opt = sel.options[i];
          const val = opt.value;
          const label = (opt.textContent || '').trim();
          if (!label && !val) continue;
          items.push({
            value: val,
            name: label || val,
            active: !!opt.selected
          });
        }
      }
      const ch = getCurrentCharacterObj();
      const charWorld = (ch && ch.data && ch.data.extensions && ch.data.extensions.world) || '';
      const extraWorlds = (ch && ch.data && ch.data.extensions && Array.isArray(ch.data.extensions.extra_worlds))
        ? ch.data.extensions.extra_worlds : [];
      return { items, charWorld, extraWorlds, hasSelect: !!sel };
    }

    function toggleWorldInfoBook(val) {
      const sel = D.getElementById('world_info');
      if (!sel) {
        showToast('未检测到酒馆世界书组件', true);
        return;
      }
      let nextState = false;
      let bookName = val;
      for (let i = 0; i < sel.options.length; i++) {
        if (sel.options[i].value === val) {
          sel.options[i].selected = !sel.options[i].selected;
          nextState = sel.options[i].selected;
          bookName = (sel.options[i].textContent || '').trim() || val;
          break;
        }
      }
      const jq = P.$ || P.jQuery;
      if (jq) jq(sel).trigger('change');
      else sel.dispatchEvent(new Event('change', { bubbles: true }));
      showToast(`${nextState ? '已启用' : '已停用'}「${bookName}」`);
      updateHeaderBadges();
      updateWorldListOnly();
    }

    async function fetchWorldInfoBookData(bookName) {
      const ctx = getSTContext();
      if (ctx && typeof ctx.loadWorldInfo === 'function') {
        const res = await ctx.loadWorldInfo(bookName);
        if (res && res.entries) return res;
      }
      const headers = (ctx && typeof ctx.getRequestHeaders === 'function')
        ? ctx.getRequestHeaders()
        : { 'Content-Type': 'application/json' };
      const resp = await P.fetch('/api/worldinfo/get', {
        method: 'POST',
        headers,
        body: JSON.stringify({ name: bookName })
      });
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      return await resp.json();
    }

    async function saveWorldInfoBookData(bookName, data) {
      const ctx = getSTContext();
      if (ctx && typeof ctx.saveWorldInfo === 'function') {
        await ctx.saveWorldInfo(bookName, data, true);
        return;
      }
      const headers = (ctx && typeof ctx.getRequestHeaders === 'function')
        ? ctx.getRequestHeaders()
        : { 'Content-Type': 'application/json' };
      const resp = await P.fetch('/api/worldinfo/edit', {
        method: 'POST',
        headers,
        body: JSON.stringify({ name: bookName, data })
      });
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
    }

    async function openWorldEntriesModal(bookName) {
      activeOverlay = 'wi_entries';
      wiEntriesBook = bookName;
      wiEntriesData = null;
      wiEntriesLoading = true;
      wiEntriesError = '';
      wiEntriesSearch = '';
      wiExpandedEntryUid = null;
      renderOverlay();
      try {
        const data = await fetchWorldInfoBookData(bookName);
        if (activeOverlay !== 'wi_entries' || wiEntriesBook !== bookName) return;
        wiEntriesData = data;
        wiEntriesLoading = false;
        const cap = shadow && shadow.querySelector('#wi-modal-cap');
        const total = data && data.entries ? Object.keys(data.entries).length : 0;
        if (cap) cap.textContent = total ? `${total} 条` : '';
        updateWiEntriesListOnly();
      } catch (err) {
        if (activeOverlay !== 'wi_entries' || wiEntriesBook !== bookName) return;
        wiEntriesLoading = false;
        wiEntriesError = '读取世界书条目失败：' + (err && err.message ? err.message : String(err));
        updateWiEntriesListOnly();
      }
    }

    async function toggleWorldEntry(uidKey) {
      if (!wiEntriesData || !wiEntriesData.entries || !wiEntriesData.entries[uidKey]) return;
      const entry = wiEntriesData.entries[uidKey];
      entry.disable = !entry.disable;
      updateWiEntriesListOnly();
      try {
        await saveWorldInfoBookData(wiEntriesBook, wiEntriesData);
        showToast(entry.disable ? '已关闭该条目' : '已开启该条目');
      } catch (err) {
        entry.disable = !entry.disable;
        updateWiEntriesListOnly();
        showToast('保存条目失败：' + (err && err.message ? err.message : ''), true);
      }
    }

    async function toggleWorldEntryConstant(uidKey) {
      if (!wiEntriesData || !wiEntriesData.entries || !wiEntriesData.entries[uidKey]) return;
      const entry = wiEntriesData.entries[uidKey];
      entry.constant = !entry.constant;
      updateWiEntriesListOnly();
      try {
        await saveWorldInfoBookData(wiEntriesBook, wiEntriesData);
        showToast(entry.constant ? '已切换为蓝灯常驻' : '已切换为绿灯关键词触发');
      } catch (_) {
        entry.constant = !entry.constant;
        updateWiEntriesListOnly();
        showToast('切换灯色失败', true);
      }
    }

    // ---------- 5. 正则脚本 ----------
    function getRegexScripts() {
      const ctx = getSTContext();
      const globalMeta = (ctx && ctx.extensionSettings && Array.isArray(ctx.extensionSettings.regex))
        ? ctx.extensionSettings.regex : [];
      const ch = getCurrentCharacterObj();
      const charMeta = (ch && ch.data && ch.data.extensions && Array.isArray(ch.data.extensions.regex_scripts))
        ? ch.data.extensions.regex_scripts : [];

      const findMeta = (id, name, scope) => {
        const pool = scope === '角色' ? charMeta : globalMeta;
        return pool.find((x) => x && ((id && x.id === id) || x.scriptName === name)) || null;
      };

      const list = [];
      const scanContainer = (containerId, scopeLabel) => {
        const box = D.getElementById(containerId);
        if (!box) return;
        const rows = box.querySelectorAll('.regex-script-label');
        rows.forEach((row, idx) => {
          const id = row.getAttribute('id') || '';
          const nameEl = row.querySelector('.regex_script_name');
          const name = (nameEl && nameEl.textContent.trim()) || `正则脚本 #${idx + 1}`;
          const disableChk = row.querySelector('input.disable_regex');
          const isDisabled = disableChk ? !!disableChk.checked : row.classList.contains('disabled');
          const meta = findMeta(id, name, scopeLabel);
          list.push({
            uid: `${containerId}::${idx}`,
            id,
            containerId,
            idx,
            name,
            scope: scopeLabel,
            enabled: !isDisabled,
            findRegex: meta ? (meta.findRegex || '') : '',
            replaceString: meta ? (meta.replaceString || '') : '',
            markdownOnly: meta ? !!meta.markdownOnly : false,
            promptOnly: meta ? !!meta.promptOnly : false
          });
        });
      };
      scanContainer('saved_scoped_regex_scripts', '角色');
      scanContainer('saved_regex_scripts', '全局');
      return list;
    }

    function toggleRegexScript(containerId, idx) {
      const box = D.getElementById(containerId);
      if (!box) return;
      const rows = box.querySelectorAll('.regex-script-label');
      const row = rows[idx];
      if (!row) return;
      const chk = row.querySelector('input.disable_regex');
      const toggleBtn = row.querySelector('.regex-toggle-on, .regex-toggle-off, label.regex_bulk_checkbox');
      if (chk) chk.click();
      else if (toggleBtn) toggleBtn.click();
      else {
        showToast('未能触发正则开关，请点「完整管理」操作', true);
        return;
      }
      P.setTimeout(() => {
        showToast('已更新正则状态');
        updateRegexListOnly();
      }, 90);
    }

    // ---------- 6. 开场白 ----------
    function extractGreetingSnippet(raw) {
      const str = String(raw || '').trim();
      if (!str) return '（空开场白）';
      const lines = str
        .replace(/<style[\s\S]*?<\/style>/gi, '')
        .replace(/<script[\s\S]*?<\/script>/gi, '')
        .replace(/<[^>]+>/g, '\n')
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean);
      return lines.slice(0, 2).join(' · ') || str.slice(0, 80);
    }

    function getGreetingState() {
      const ctx = getSTContext();
      if (!ctx || !Array.isArray(ctx.chat) || !ctx.chat.length) {
        return { available: false, count: 0, index: 0, text: '', canSwitch: false, list: [] };
      }
      const m0 = ctx.chat[0];
      if (!m0 || m0.is_user) {
        return { available: false, count: 0, index: 0, text: '', canSwitch: false, list: [] };
      }
      const ch = getCurrentCharacterObj();
      const alt = (ch && ch.data && Array.isArray(ch.data.alternate_greetings)) ? ch.data.alternate_greetings : [];
      let swipes = Array.isArray(m0.swipes) && m0.swipes.length ? m0.swipes.slice() : [m0.mes || ''];
      if (swipes.length <= 1 && alt.length) {
        swipes = [m0.mes || (ch && ch.first_mes) || '', ...alt];
      }
      const idx = typeof m0.swipe_id === 'number' && m0.swipe_id >= 0 && m0.swipe_id < swipes.length ? m0.swipe_id : 0;
      const text = String(swipes[idx] || m0.mes || '').trim();
      return {
        available: true,
        count: swipes.length,
        index: idx,
        text,
        canSwitch: ctx.chat.length === 1 && swipes.length > 1,
        list: swipes
      };
    }

    async function jumpToGreeting(targetIdx) {
      const ctx = getSTContext();
      const state = getGreetingState();
      if (!state.available || state.count <= 1) return;
      if (!state.canSwitch) {
        showToast('已有后续对话，请先开启新对话再切换开场白', true);
        return;
      }
      const clamped = ((targetIdx % state.count) + state.count) % state.count;
      const m0 = ctx.chat[0];
      if (!m0) return;

      const diff = clamped - state.index;
      const mes0 = D.querySelector('#chat > .mes[mesid="0"]');
      if (mes0 && (diff === 1 || diff === -1)) {
        const btn = mes0.querySelector(diff === 1 ? '.swipe_right' : '.swipe_left');
        if (btn) {
          btn.click();
          P.setTimeout(() => {
            showToast(`已切换至开场白 #${clamped + 1}`);
            updateGreetingSectionOnly();
            if (activeOverlay === 'greetings_modal') updateGreetingsModalListOnly();
          }, 120);
          return;
        }
      }

      try {
        m0.swipes = state.list.slice();
        m0.swipe_id = clamped;
        m0.mes = state.list[clamped];
        if (Array.isArray(m0.swipe_info) && !m0.swipe_info[clamped]) {
          m0.swipe_info[clamped] = {};
        }
        if (typeof ctx.saveChat === 'function') await ctx.saveChat();
        if (typeof ctx.reloadCurrentChat === 'function') {
          await ctx.reloadCurrentChat();
        } else if (typeof ctx.updateMessageBlock === 'function') {
          ctx.updateMessageBlock(0, m0);
        }
        showToast(`已跳转至开场白 #${clamped + 1}`);
        activeOverlay = null;
        renderOverlay();
        updateGreetingSectionOnly();
      } catch (err) {
        showToast('跳转开场白失败：' + (err && err.message ? err.message : ''), true);
      }
    }

    // ---------- 7. 人设面具（精准实时匹配 + 指令分区读写） ----------
    const PERSONA_DIR_MARKER = '[人设指令]';

    function splitPersonaDescription(raw) {
      const text = String(raw || '');
      const idx = text.search(/(?:^|\r?\n)\s*(?:\[人设指令\]|【人设指令】)\s*(?:\r?\n|$)/);
      if (idx === -1) return { desc: text, directive: '' };
      const desc = text.slice(0, idx).replace(/\s+$/, '');
      const directive = text.slice(idx).replace(/^(?:\r?\n)?\s*(?:\[人设指令\]|【人设指令】)\s*(?:\r?\n)?/, '').trim();
      return { desc, directive };
    }

    function joinPersonaDescription(desc, directive) {
      const d = String(desc || '').trimEnd();
      const dir = String(directive || '').trim();
      if (!dir) return d;
      if (!d) return `${PERSONA_DIR_MARKER}\n${dir}`;
      return `${d}\n\n${PERSONA_DIR_MARKER}\n${dir}`;
    }

    function getPersonaState(opts = {}) {
      const ctx = getSTContext();
      const pu = (ctx && ctx.powerUserSettings) || P.power_user || {};
      const personasMap = (pu && pu.personas && typeof pu.personas === 'object') ? pu.personas : {};
      const descMap = (pu && pu.persona_descriptions && typeof pu.persona_descriptions === 'object') ? pu.persona_descriptions : {};
      const ch = getCurrentCharacterObj();
      const charAvatar = ch ? ch.avatar : '';
      const chatLockedId = (ctx && ctx.chatMetadata && ctx.chatMetadata.persona) || '';

      const liveNameEl = D.getElementById('your_name');
      const liveDescEl = D.getElementById('persona_description');
      const liveTitleEl = D.getElementById('persona_description_title');
      const liveDepthEl = D.getElementById('persona_description_depth');
      const livePosEl = D.getElementById('persona_description_position');

      const liveName = String((liveNameEl && liveNameEl.value) || (ctx && ctx.name1) || '').trim();
      const liveDesc = (liveDescEl && typeof liveDescEl.value === 'string') ? liveDescEl.value : null;
      const liveTitle = (liveTitleEl && typeof liveTitleEl.value === 'string') ? liveTitleEl.value.trim() : null;

      const list = [];
      const seen = new Set();
      let charBoundId = '';

      const pushEntry = (file, fallbackName, fallbackDesc) => {
        if (!file || seen.has(file)) return;
        seen.add(file);
        const info = descMap[file] || {};
        const conns = Array.isArray(info.connections) ? info.connections : [];
        const isCharBound = !!(charAvatar && conns.some((c) => c && c.type === 'character' && c.id === charAvatar));
        if (isCharBound) charBoundId = file;
        const rawDesc = info.description !== undefined ? String(info.description) : String(fallbackDesc || '');
        const split = splitPersonaDescription(rawDesc);
        list.push({
          id: file,
          name: String(personasMap[file] || fallbackName || file.replace(/\.[^.]+$/, '')).trim(),
          title: String(info.title || '').trim(),
          description: rawDesc,
          descOnly: split.desc,
          directive: split.directive,
          position: typeof info.position === 'number' ? info.position : 0,
          depth: typeof info.depth === 'number' ? info.depth : 2,
          isDefault: pu.default_persona === file,
          isCurrent: false,
          isCharBound,
          isChatBound: !!(chatLockedId && chatLockedId === file)
        });
      };

      Object.keys(personasMap).forEach((file) => pushEntry(file, personasMap[file], ''));
      D.querySelectorAll('#user_avatar_block .avatar-container').forEach((card) => {
        const file = card.getAttribute('imgfile') || '';
        const nameEl = card.querySelector('.ch_name');
        const descEl = card.querySelector('.ch_description');
        pushEntry(file, nameEl ? nameEl.textContent.trim() : '', descEl ? descEl.textContent.trim() : '');
      });

      // 精准识别当前生效面具（不再误回退为 default_persona！）
      let currentId = '';
      const findById = (id) => (id ? list.find((x) => x.id === id) : null);

      // 1) 刚点击切换时的乐观锁定（防 ST 异步延迟导致点不亮）
      if (lastSelectedPersonaId) {
        const picked = findById(lastSelectedPersonaId);
        const freshClick = (Date.now() - lastSelectedPersonaAt) < 1800;
        if (picked && (freshClick || !liveName || picked.name === liveName)) {
          currentId = picked.id;
        }
      }

      // 2) 检查 ST 上下文 / 全局 user_avatar（仅当与实时名字一致或无实时名字时采信）
      if (!currentId) {
        const liveAv = (ctx && typeof ctx.user_avatar === 'string' && ctx.user_avatar)
          || (typeof P.user_avatar === 'string' && P.user_avatar)
          || '';
        const hit = findById(liveAv);
        if (hit && (!liveName || hit.name === liveName)) currentId = hit.id;
      }

      // 3) 检查原生人设页已选中 DOM（仅当名字与实时生效一致）
      if (!currentId) {
        const selDom = D.querySelector('#user_avatar_block .avatar-container.selected, #user_avatar_block .avatar-container.selected_avatar');
        const domId = selDom ? (selDom.getAttribute('imgfile') || '') : '';
        const hit = findById(domId);
        if (hit && (!liveName || hit.name === liveName)) currentId = hit.id;
      }

      // 4) 核心真源：按酒馆当前实时生效的 your_name / ctx.name1 + persona_description + title 精确匹配
      if (!currentId && liveName) {
        const nameMatches = list.filter((p) => p.name === liveName);
        if (nameMatches.length === 1) {
          currentId = nameMatches[0].id;
        } else if (nameMatches.length > 1) {
          const scoreMatch = (p) => {
            let s = 0;
            if (liveDesc !== null && p.description.trim() === liveDesc.trim()) s += 200;
            if (liveTitle !== null && liveTitle !== '' && p.title === liveTitle) s += 80;
            if (chatLockedId && p.id === chatLockedId) s += 40;
            if (charBoundId && p.id === charBoundId) s += 30;
            if (p.isDefault) s += 10;
            return s;
          };
          nameMatches.sort((a, b) => scoreMatch(b) - scoreMatch(a));
          currentId = nameMatches[0].id;
        }
      }

      // 5) 最终兜底：仅在完全无法获知实时面具时采用锁定/默认
      if (!currentId) {
        currentId = chatLockedId || charBoundId || pu.default_persona || (list[0] ? list[0].id : '');
      }

      list.forEach((p) => { p.isCurrent = Boolean(currentId && p.id === currentId); });

      let current = list.find((p) => p.isCurrent) || null;
      if (!current) {
        const fallbackRaw = liveDesc || '';
        const fallbackSplit = splitPersonaDescription(fallbackRaw);
        current = {
          id: currentId || 'default',
          name: liveName || 'User',
          title: liveTitle || '',
          description: fallbackRaw,
          descOnly: fallbackSplit.desc,
          directive: fallbackSplit.directive,
          position: livePosEl ? Number(livePosEl.value) : 0,
          depth: liveDepthEl ? Number(liveDepthEl.value) : 2,
          isDefault: true,
          isCurrent: true,
          isCharBound: false,
          isChatBound: false
        };
      } else if (liveDesc !== null && liveName && current.name === liveName && liveDesc.trim() && !current.description.trim()) {
        current.description = liveDesc;
        const sp = splitPersonaDescription(liveDesc);
        current.descOnly = sp.desc;
        current.directive = sp.directive;
      }

      const lockChatBtn = D.getElementById('lock_persona_chat_button');
      const lockCharBtn = D.getElementById('lock_persona_char_button');
      const lockedChat = !!(chatLockedId || (lockChatBtn && lockChatBtn.classList.contains('active')));
      const lockedChar = !!(charBoundId || (lockCharBtn && lockCharBtn.classList.contains('active')));
      if (!charBoundId && lockCharBtn && lockCharBtn.classList.contains('active') && current) {
        charBoundId = current.id;
      }

      // 保持面具库内点击切换时卡片顺序稳定不乱跳；首次打开时当前面具置顶
      let ordered = list.slice();
      if (opts.preserveOrder && personaOrderSnapshot.length) {
        const rank = new Map(personaOrderSnapshot.map((id, i) => [id, i]));
        ordered.sort((a, b) => {
          const ra = rank.has(a.id) ? rank.get(a.id) : 99999;
          const rb = rank.has(b.id) ? rank.get(b.id) : 99999;
          return ra - rb;
        });
      } else {
        ordered.sort((a, b) => Number(b.isCurrent) - Number(a.isCurrent));
      }

      const boundCharPersona = list.find((p) => p.id === charBoundId) || null;
      const boundChatPersona = list.find((p) => p.id === chatLockedId) || null;

      return {
        current,
        list: ordered,
        lockedChat,
        lockedChar,
        boundCharPersona,
        boundChatPersona,
        charAvatar
      };
    }

    function positionLabel(pos) {
      const map = {
        0: '在角色提示词中',
        2: '在提示词顶部',
        3: '在提示词底部',
        4: '按深度插入对话',
        9: '仅作参考不注入'
      };
      return map[Number(pos)] || '默认位置';
    }

    async function switchPersona(item) {
      if (!item) return;

      // 1. 乐观高亮：点击瞬间立刻点亮圆点与更新顶部徽章（零延迟反馈）
      lastSelectedPersonaId = item.id;
      lastSelectedPersonaAt = Date.now();
      personaMenuId = null;
      updateHeaderBadges();
      if (prefs.activeTab === 'settings') renderTabContent(false);
      if (activeOverlay === 'persona_modal' && personaMode === 'list') updatePersonaModalInPlace();

      // 2. 驱动酒馆原生切换
      const cards = D.querySelectorAll('#user_avatar_block .avatar-container');
      let switched = false;
      for (let i = 0; i < cards.length; i++) {
        if (cards[i].getAttribute('imgfile') === item.id) {
          const av = cards[i].querySelector('.avatar') || cards[i];
          av.click();
          switched = true;
          break;
        }
      }
      if (!switched) {
        const ctx = getSTContext();
        if (ctx && typeof ctx.setUserAvatar === 'function') {
          try { await ctx.setUserAvatar(item.id); switched = true; } catch (_) {}
        }
      }
      if (!switched && item.name) {
        const ok = await runSlashCommand(`/persona ${item.name}`);
        if (!ok) {
          lastSelectedPersonaId = '';
          showToast('切换失败，请先打开一次原生人设页再试', true);
          if (activeOverlay === 'persona_modal' && personaMode === 'list') updatePersonaModalInPlace();
          return;
        }
      }

      const syncAfter = () => {
        if (dead) return;
        updateHeaderBadges();
        if (prefs.activeTab === 'settings') renderTabContent(false);
        if (activeOverlay === 'persona_modal' && personaMode === 'list') updatePersonaModalInPlace();
      };
      P.setTimeout(() => { showToast(`已切换为「${item.name}」`); syncAfter(); }, 180);
      P.setTimeout(syncAfter, 560);
    }

    function savePersonaItem(mode, id, payload) {
      const ctx = getSTContext();
      const pu = (ctx && ctx.powerUserSettings) || P.power_user;
      if (!pu) {
        showToast('未获取到酒馆人设配置对象', true);
        return;
      }
      if (!pu.personas) pu.personas = {};
      if (!pu.persona_descriptions) pu.persona_descriptions = {};

      const name = String(payload.name || '').trim();
      if (!name) { showToast('请填写角色名字', true); return; }

      let targetId = id;
      if (mode === 'create') {
        const safeSlug = name.replace(/[^a-zA-Z0-9_\u4e00-\u9fa5]/g, '_').slice(0, 24) || 'persona';
        targetId = `${Date.now()}_${safeSlug}.png`;
      }

      const combinedDesc = joinPersonaDescription(payload.descOnly !== undefined ? payload.descOnly : payload.description, payload.directive || '');

      pu.personas[targetId] = name;
      const prevInfo = pu.persona_descriptions[targetId] || {};
      pu.persona_descriptions[targetId] = Object.assign({}, prevInfo, {
        title: String(payload.title || '').trim(),
        description: combinedDesc,
        position: Number(payload.position) || 0,
        depth: Math.max(0, Number(payload.depth) || 0)
      });

      const pState = getPersonaState();
      if (pState.current && pState.current.id === targetId) {
        const descEl = D.getElementById('persona_description');
        const depthEl = D.getElementById('persona_description_depth');
        const posEl = D.getElementById('persona_description_position');
        const titleEl = D.getElementById('persona_description_title');
        const nameEl = D.getElementById('your_name');
        if (descEl) triggerSTInput(descEl, combinedDesc);
        if (titleEl) triggerSTInput(titleEl, String(payload.title || '').trim());
        if (posEl) triggerSTInput(posEl, String(payload.position || 0));
        if (depthEl) triggerSTInput(depthEl, String(payload.depth || 0));
        if (nameEl && nameEl.value !== name) triggerSTInput(nameEl, name);
      }

      if (ctx && typeof ctx.saveSettingsDebounced === 'function') {
        ctx.saveSettingsDebounced();
      }

      if (mode === 'create' && personaOrderSnapshot.length) {
        personaOrderSnapshot = [targetId].concat(personaOrderSnapshot);
      }
      personaMode = 'list';
      personaEditId = null;
      showToast(mode === 'create' ? `已新建面具「${name}」` : `已保存面具「${name}」`);
      updateHeaderBadges();
      if (prefs.activeTab === 'settings') renderTabContent(false);
      if (activeOverlay === 'persona_modal') renderOverlay();
    }

    function setPersonaDefault(id, name) {
      const ctx = getSTContext();
      const pu = (ctx && ctx.powerUserSettings) || P.power_user;
      if (!pu) return;
      pu.default_persona = id;
      if (ctx && typeof ctx.saveSettingsDebounced === 'function') ctx.saveSettingsDebounced();
      personaMenuId = null;
      showToast(`已设「${name}」为全局默认面具`);
      if (prefs.activeTab === 'settings') renderTabContent(false);
      if (activeOverlay === 'persona_modal' && personaMode === 'list') updatePersonaModalInPlace();
    }

    function toggleBindPersonaToChar(personaId) {
      const ctx = getSTContext();
      const pu = (ctx && ctx.powerUserSettings) || P.power_user;
      const ch = getCurrentCharacterObj();
      if (!ch || !ch.avatar) {
        showToast('请先进入角色对话后再绑定', true);
        return;
      }
      if (!pu || !pu.persona_descriptions) {
        const btn = D.getElementById('lock_persona_char_button');
        if (btn) {
          btn.click();
          P.setTimeout(() => {
            if (activeOverlay === 'persona_modal' && personaMode === 'list') updatePersonaModalInPlace();
            if (prefs.activeTab === 'settings') renderTabContent(false);
          }, 140);
        }
        return;
      }
      const charAv = ch.avatar;
      if (!pu.persona_descriptions[personaId]) pu.persona_descriptions[personaId] = { description: '', position: 0, depth: 2 };
      const curInfo = pu.persona_descriptions[personaId];
      if (!Array.isArray(curInfo.connections)) curInfo.connections = [];
      const alreadyBound = curInfo.connections.some((c) => c && c.type === 'character' && c.id === charAv);

      Object.keys(pu.persona_descriptions).forEach((k) => {
        const d = pu.persona_descriptions[k];
        if (d && Array.isArray(d.connections)) {
          d.connections = d.connections.filter((c) => !(c && c.type === 'character' && c.id === charAv));
        }
      });

      if (!alreadyBound) {
        curInfo.connections.push({ type: 'character', id: charAv });
      }
      if (ctx && typeof ctx.saveSettingsDebounced === 'function') ctx.saveSettingsDebounced();
      personaMenuId = null;
      showToast(alreadyBound ? `已解除与「${ch.name}」的绑定` : `已绑定面具至「${ch.name}」`);
      if (prefs.activeTab === 'settings') renderTabContent(false);
      if (activeOverlay === 'persona_modal' && personaMode === 'list') updatePersonaModalInPlace();
    }

    function toggleBindPersonaToChat() {
      const b = D.getElementById('lock_persona_chat_button');
      if (b) {
        b.click();
        P.setTimeout(() => {
          showToast('已更新当前对话的面具锁定');
          if (prefs.activeTab === 'settings') renderTabContent(false);
          if (activeOverlay === 'persona_modal' && personaMode === 'list') updatePersonaModalInPlace();
        }, 120);
      } else {
        runSlashCommand('/persona-lock').then(() => {
          P.setTimeout(() => {
            showToast('已切换对话面具锁定');
            if (prefs.activeTab === 'settings') renderTabContent(false);
            if (activeOverlay === 'persona_modal' && personaMode === 'list') updatePersonaModalInPlace();
          }, 120);
        });
      }
    }

    // ---------- 8. 作者注释 & 透镜联动 ----------
    function getAuthorNoteState() {
      const promptEl = D.getElementById('extension_floating_prompt');
      const depthEl = D.getElementById('extension_floating_depth');
      const freqEl = D.getElementById('extension_floating_interval');
      return {
        available: !!promptEl,
        prompt: promptEl ? promptEl.value : '',
        depth: depthEl ? depthEl.value : '4',
        freq: freqEl ? freqEl.value : '1'
      };
    }

    function saveAuthorNote(promptVal, depthVal, freqVal) {
      const promptEl = D.getElementById('extension_floating_prompt');
      const depthEl = D.getElementById('extension_floating_depth');
      const freqEl = D.getElementById('extension_floating_interval');
      if (!promptEl) {
        showToast('未找到酒馆作者注释组件', true);
        return;
      }
      triggerSTInput(promptEl, promptVal);
      if (depthEl) triggerSTInput(depthEl, String(depthVal));
      if (freqEl) triggerSTInput(freqEl, String(freqVal));
      activeOverlay = null;
      renderOverlay();
      if (prefs.activeTab === 'control') renderTabContent(false);
      showToast('作者注释已保存');
    }

    function isNativeTopbarOpen() {
      return D.body.classList.contains('mufy-topbar-open');
    }

    function toggleNativeTopbar() {
      const next = !isNativeTopbarOpen();
      D.body.classList.toggle('mufy-topbar-open', next);
      const headerStyle = D.body.getAttribute('data-mufy-header-style') || 'glass';
      const headerH = headerStyle === 'floating' ? 62 : 54;
      const noticeBar = D.getElementById('mufy-notice-bar');
      const noticeH = (noticeBar && !noticeBar.classList.contains('mufy-hidden')) ? 32 : 0;
      const topBarH = next ? 40 : 0;
      D.documentElement.style.setProperty('--mufy-top-offset', `${topBarH + headerH + noticeH}px`);
      showToast(next ? '已展开酒馆原生顶栏' : '已隐藏酒馆原生顶栏');
      const sw = shadow && shadow.querySelector('#sw-topbar');
      if (sw) sw.classList.toggle('on', next);
    }

    function openLensStyleStudio() {
      closePanel();
      P.setTimeout(() => {
        if (P.__mufyStudioV42 && typeof P.__mufyStudioV42.openStudio === 'function') {
          P.__mufyStudioV42.openStudio();
        } else {
          const pill = D.getElementById('mufy-studio-pill');
          if (pill) pill.click();
          else notifyST('未检测到「透镜」全局脚本', 'info');
        }
      }, 40);
    }

    function openLensQuickVisual() {
      closePanel();
      P.setTimeout(() => {
        if (P.__mufyStudioV42 && typeof P.__mufyStudioV42.toggleQuickBgCard === 'function') {
          P.__mufyStudioV42.toggleQuickBgCard();
        } else {
          const btn = D.getElementById('mufy-btn-visual');
          if (btn) btn.click();
        }
      }, 40);
    }

    function applyAutoCollapseCot() {
      if (!prefs.autoCollapseCot) return;
      D.querySelectorAll('#chat .mes_reasoning_details[open]').forEach((det) => {
        if (!det.dataset.lensUserOpened) det.removeAttribute('open');
      });
    }

    // ---------- 9. Shadow DOM 样式（全面手机端适配 + 彻底根治弹窗塌陷） ----------
    const SHADOW_CSS = `
      :host {
        all: initial;
        color-scheme: dark;
        font-family: var(--mufy-font, "PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", sans-serif);
        color: #f2f2fa;
        font-size: 13.5px;
        line-height: 1.45;
        -webkit-text-size-adjust: 100%;
      }
      *, *::before, *::after { box-sizing: border-box; }
      [hidden] { display: none !important; }
      button, input, select, textarea { font: inherit; color: inherit; -webkit-tap-highlight-color: transparent; }

      .root {
        --bg: #13131a;
        --bg-elev: #1c1b25;
        --bg-modal: #181720;
        --bg-deep: #0b0b10;
        --bg-card: rgba(38, 37, 48, 0.82);
        --bg-card-hover: rgba(50, 48, 63, 0.94);
        --bg-pill: rgba(255, 255, 255, 0.06);
        --edge: rgba(255, 255, 255, 0.09);
        --edge-strong: rgba(255, 255, 255, 0.16);
        --ink: #f4f4fa;
        --muted: rgba(188, 190, 210, 0.78);
        --dim: rgba(154, 156, 178, 0.64);
        --accent: #8668eb;
        --accent-hi: #b79eff;
        --accent-soft: rgba(134, 104, 235, 0.22);
        --ok-bg: #0c351e;
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        display: flex;
        justify-content: flex-end;
        background: rgba(6, 6, 10, 0.62);
        backdrop-filter: blur(8px);
        -webkit-backdrop-filter: blur(8px);
        pointer-events: auto;
        animation: ccFadeIn 0.16s ease-out;
      }
      .root.oled {
        --bg: #000000;
        --bg-elev: #0c0c10;
        --bg-modal: #0b0b0f;
        --bg-deep: #000000;
        --bg-card: #121218;
        --bg-card-hover: #1b1b24;
        --bg-pill: rgba(255, 255, 255, 0.05);
        --edge: rgba(255, 255, 255, 0.08);
      }

      @keyframes ccFadeIn { from { opacity: 0; } to { opacity: 1; } }
      @keyframes ccSlideIn { from { transform: translateX(18px); opacity: 0.75; } to { transform: translateX(0); opacity: 1; } }
      @keyframes ccPopIn { from { transform: scale(0.96) translateY(8px); opacity: 0; } to { transform: scale(1) translateY(0); opacity: 1; } }
      @keyframes ccSheetUp { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }

      .backdrop { position: absolute; inset: 0; }

      .shell {
        position: relative;
        z-index: 2;
        width: min(430px, 100%);
        height: 100%;
        display: flex;
        flex-direction: column;
        background: var(--bg);
        border-left: 1px solid var(--edge);
        box-shadow: -14px 0 42px rgba(0, 0, 0, 0.7);
        overflow: hidden;
        animation: ccSlideIn 0.18s cubic-bezier(0.22, 1, 0.36, 1);
      }
      @media (max-width: 600px) {
        .shell { width: 100%; border-left: none; }
      }

      /* 独立覆盖层宿主：脱离主 flex 流，铺满整个 shell */
      #cc-overlay-mount {
        position: absolute;
        inset: 0;
        z-index: 40;
        pointer-events: none;
      }

      /* 顶部 Mufy 风格 Toast */
      .toast-wrap {
        position: absolute;
        top: max(12px, env(safe-area-inset-top));
        left: 14px;
        right: 14px;
        z-index: 90;
        pointer-events: none;
        display: flex;
        justify-content: center;
      }
      .toast {
        display: inline-flex;
        align-items: center;
        gap: 9px;
        width: 100%;
        max-width: 390px;
        padding: 10px 14px;
        border-radius: 12px;
        background: var(--ok-bg);
        border: 1px solid rgba(134, 239, 172, 0.3);
        color: #dcfce7;
        font-size: 13px;
        font-weight: 500;
        box-shadow: 0 12px 30px rgba(0, 0, 0, 0.58);
        animation: ccFadeIn 0.14s ease-out;
      }
      .toast.err { background: #3b1219; border-color: rgba(248, 113, 113, 0.38); color: #fecaca; }
      .toast-dot {
        width: 18px; height: 18px; border-radius: 50%;
        background: #4ade80; color: #052e16;
        display: grid; place-items: center; flex-shrink: 0;
      }
      .toast.err .toast-dot { background: #f87171; color: #450a0a; }
      .toast-dot svg { width: 12px; height: 12px; stroke: currentColor; fill: none; stroke-width: 3; }

      /* 顶部身份栏 */
      .header {
        flex: 0 0 auto;
        padding: calc(10px + env(safe-area-inset-top)) 14px 10px;
        background: var(--bg);
        border-bottom: 1px solid var(--edge);
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .head-top { display: flex; align-items: center; gap: 8px; min-width: 0; }
      .back-btn {
        width: 34px; height: 34px; border-radius: 10px;
        border: 1px solid var(--edge); background: var(--bg-pill);
        color: var(--ink); display: grid; place-items: center;
        cursor: pointer; flex-shrink: 0; touch-action: manipulation;
      }
      .back-btn:active { transform: scale(0.92); }
      .back-btn svg { width: 18px; height: 18px; stroke: currentColor; fill: none; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }

      .head-info { flex: 1 1 0; min-width: 0; }
      .char-title {
        font-size: 16px; font-weight: 700; color: #ffffff;
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis; line-height: 1.25;
      }
      .char-sub {
        font-size: 11.5px; color: var(--muted);
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 2px;
      }
      .style-pill {
        display: inline-flex; align-items: center; gap: 4px;
        height: 30px; padding: 0 11px; border-radius: 999px;
        border: 1px solid rgba(183, 158, 255, 0.34);
        background: rgba(134, 104, 235, 0.16);
        color: #dfd4ff; font-size: 12px; font-weight: 500;
        cursor: pointer; flex-shrink: 0; touch-action: manipulation;
      }
      .style-pill:active { transform: scale(0.95); }
      .style-pill svg { width: 12px; height: 12px; fill: currentColor; stroke: none; }

      .meta-badges { display: flex; flex-wrap: wrap; gap: 6px; }
      .badge {
        display: inline-flex; align-items: center; gap: 4px;
        padding: 3px 9px; border-radius: 999px;
        background: var(--bg-pill); border: 1px solid var(--edge);
        font-size: 11px; color: var(--muted); font-variant-numeric: tabular-nums;
      }
      .badge.clickable { cursor: pointer; touch-action: manipulation; }
      .badge.clickable:hover { border-color: rgba(183, 158, 255, 0.45); color: #ffffff; }
      .badge.accent {
        background: rgba(134, 104, 235, 0.16);
        border-color: rgba(183, 158, 255, 0.28);
        color: #d7cbff;
      }

      /* 胶囊三栏分段 */
      .seg-wrap { padding: 9px 14px 5px; flex: 0 0 auto; }
      .seg {
        display: grid; grid-template-columns: repeat(3, 1fr);
        padding: 4px; border-radius: 999px;
        background: var(--bg-elev); border: 1px solid var(--edge); gap: 4px;
      }
      .seg-btn {
        height: 34px; border: none; border-radius: 999px;
        background: transparent; color: var(--muted);
        font-size: 13px; font-weight: 500; cursor: pointer;
        touch-action: manipulation;
        transition: background-color 0.16s ease, color 0.16s ease;
      }
      .seg-btn.active {
        background: linear-gradient(95deg, #8668eb, #7255d8);
        color: #ffffff; font-weight: 600;
        box-shadow: 0 3px 12px rgba(114, 85, 216, 0.42);
      }

      /* 主滚动区 */
      .content {
        flex: 1 1 auto;
        min-height: 0;
        display: block;
        overflow-y: auto;
        overflow-x: hidden;
        overscroll-behavior: contain;
        -webkit-overflow-scrolling: touch;
        padding: 8px 14px calc(34px + env(safe-area-inset-bottom));
      }
      .content-inner {
        display: flex;
        flex-direction: column;
        gap: 12px;
        width: 100%;
      }
      .content-inner > * { flex-shrink: 0; }

      .sec-label {
        display: flex; align-items: center; justify-content: space-between;
        font-size: 12.5px; font-weight: 600; color: var(--ink);
        padding: 4px 2px 0; margin-bottom: -4px;
      }
      .sec-sub { font-size: 11px; font-weight: 400; color: var(--dim); }
      .sec-link {
        background: none; border: none; padding: 3px 4px;
        color: var(--accent-hi); font-size: 11.5px; cursor: pointer;
        touch-action: manipulation;
      }

      .filter-row {
        display: flex; align-items: center; gap: 6px;
        overflow-x: auto; scrollbar-width: none; padding: 1px 0;
      }
      .filter-row::-webkit-scrollbar { display: none; }
      .fpill {
        flex: 0 0 auto;
        height: 28px; padding: 0 10px; border-radius: 999px;
        border: 1px solid var(--edge); background: var(--bg-pill);
        color: var(--muted); font-size: 11.5px; cursor: pointer;
        white-space: nowrap; touch-action: manipulation;
      }
      .fpill.active {
        background: var(--accent-soft);
        border-color: rgba(183, 158, 255, 0.55);
        color: #ffffff; font-weight: 600;
      }

      .dual-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
      .quick-card {
        display: flex; flex-direction: column; gap: 4px;
        padding: 11px 12px; border-radius: 13px;
        background: var(--bg-card); border: 1px solid var(--edge);
        text-align: left; cursor: pointer; touch-action: manipulation; min-width: 0;
      }
      .quick-card:active { transform: scale(0.98); }
      .quick-card:hover { background: var(--bg-card-hover); border-color: rgba(183, 158, 255, 0.34); }
      .qc-k { font-size: 11px; color: var(--dim); display: flex; align-items: center; justify-content: space-between; }
      .qc-v { font-size: 13.5px; font-weight: 600; color: #ffffff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

      .topbar-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 7px; }
      .tb-tile {
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        gap: 6px; padding: 11px 6px; border-radius: 12px;
        background: var(--bg-card); border: 1px solid var(--edge);
        color: var(--ink); font-size: 11.5px; cursor: pointer; touch-action: manipulation;
      }
      .tb-tile:hover { background: var(--bg-card-hover); border-color: rgba(183, 158, 255, 0.35); }
      .tb-tile:active { transform: scale(0.95); }
      .tb-tile svg { width: 18px; height: 18px; stroke: var(--accent-hi); fill: none; stroke-width: 1.85; stroke-linecap: round; stroke-linejoin: round; }

      .card-list {
        flex-shrink: 0;
        border-radius: 14px;
        background: var(--bg-card);
        border: 1px solid var(--edge);
        overflow: hidden;
      }
      .list-row {
        width: 100%; min-height: 44px;
        display: flex; align-items: center; justify-content: space-between;
        gap: 10px; padding: 11px 13px;
        background: transparent; border: none; border-bottom: 1px solid var(--edge);
        color: var(--ink); font-size: 13.5px; text-align: left;
        cursor: pointer; touch-action: manipulation;
      }
      .list-row:last-child { border-bottom: none; }
      .list-row:hover { background: rgba(255, 255, 255, 0.04); }
      .list-row.static-row { cursor: default; }
      .list-row.static-row:hover { background: transparent; }

      .row-click-area {
        flex: 1 1 0; min-width: 0;
        display: flex; flex-direction: column; gap: 2px;
        cursor: pointer; padding: 1px 0;
      }
      .row-click-area:hover .row-title { color: #ffffff; }
      .row-main { flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
      .row-title {
        font-size: 13.5px; color: var(--ink);
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      }
      .row-desc {
        font-size: 11.5px; color: var(--dim); line-height: 1.4;
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      }
      .row-right { display: inline-flex; align-items: center; gap: 7px; flex-shrink: 0; color: var(--muted); }
      .row-icon {
        width: 17px; height: 17px; stroke: var(--muted); fill: none;
        stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; flex-shrink: 0;
      }
      .list-more-btn {
        width: 100%; padding: 11px; border: none;
        background: rgba(255, 255, 255, 0.03);
        color: var(--accent-hi); font-size: 12px; cursor: pointer;
        border-top: 1px solid var(--edge);
      }
      .list-more-btn:hover { background: rgba(134, 104, 235, 0.14); color: #ffffff; }

      .switch {
        position: relative; width: 42px; height: 24px; flex: 0 0 42px;
        border-radius: 999px; border: 1px solid rgba(255, 255, 255, 0.16);
        background: rgba(255, 255, 255, 0.16); padding: 0; cursor: pointer;
        touch-action: manipulation; transition: background-color 0.16s ease, border-color 0.16s ease;
      }
      .switch::after {
        content: ""; position: absolute; top: 2px; left: 2px;
        width: 18px; height: 18px; border-radius: 50%; background: #ffffff;
        transition: transform 0.16s ease;
      }
      .switch.on { background: var(--accent); border-color: rgba(183, 158, 255, 0.72); }
      .switch.on::after { transform: translateX(18px); }

      /* 设置页置顶人设面具大卡 */
      .mask-card {
        flex-shrink: 0;
        border-radius: 14px; background: var(--bg-card); border: 1px solid var(--edge);
        padding: 14px; display: flex; flex-direction: column; gap: 10px;
        cursor: pointer; touch-action: manipulation;
      }
      .mask-card:hover { background: var(--bg-card-hover); border-color: rgba(183, 158, 255, 0.42); }
      .mask-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
      .mask-name {
        font-size: 16px; font-weight: 700; color: #ffffff;
        display: flex; align-items: center; gap: 6px; min-width: 0;
      }
      .mask-name span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .mask-tag {
        font-size: 10.5px; font-weight: 500; padding: 2px 7px; border-radius: 999px;
        background: var(--accent-soft); color: #dfd4ff; flex-shrink: 0;
      }
      .mask-kv {
        display: grid; grid-template-columns: 42px 1fr; gap: 6px 10px;
        font-size: 13px; line-height: 1.5;
      }
      .mask-k { color: var(--dim); }
      .mask-v {
        color: #ececf5; display: -webkit-box; -webkit-line-clamp: 2;
        -webkit-box-orient: vertical; overflow: hidden; word-break: break-word;
      }
      .mask-foot {
        display: flex; align-items: center; justify-content: space-between;
        padding-top: 8px; border-top: 1px dashed var(--edge);
        font-size: 11.5px; color: var(--accent-hi);
      }

      /* 开场白卡片 */
      .greet-card {
        flex-shrink: 0;
        border-radius: 14px; background: var(--bg-card); border: 1px solid var(--edge);
        padding: 12px 13px; display: flex; flex-direction: column; gap: 9px;
      }
      .greet-bar { display: flex; align-items: center; justify-content: space-between; gap: 6px; flex-wrap: wrap; }
      .greet-nav { display: inline-flex; align-items: center; gap: 6px; }
      .mini-btn {
        height: 30px; padding: 0 10px; border-radius: 8px;
        border: 1px solid var(--edge-strong); background: rgba(255, 255, 255, 0.06);
        color: var(--ink); font-size: 12px; cursor: pointer; touch-action: manipulation;
        display: inline-flex; align-items: center; justify-content: center; gap: 4px;
      }
      .mini-btn:hover { background: rgba(255, 255, 255, 0.13); }
      .mini-btn.primary {
        background: var(--accent); border-color: rgba(183, 158, 255, 0.65);
        color: #ffffff; font-weight: 600;
      }
      .mini-btn.accent-ghost {
        background: rgba(134, 104, 235, 0.16);
        border-color: rgba(183, 158, 255, 0.34);
        color: #dfd4ff;
      }
      .mini-btn:disabled { opacity: 0.4; cursor: not-allowed; }
      .greet-text {
        font-size: 12.5px; line-height: 1.6; color: var(--muted);
        white-space: pre-wrap; word-break: break-word;
      }
      .greet-text.clamped {
        display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;
      }

      /* 搜索输入 & 快捷指令 */
      .search-wrap { position: relative; display: flex; align-items: center; width: 100%; min-width: 0; }
      .search-ico {
        position: absolute; left: 10px; width: 15px; height: 15px;
        stroke: var(--dim); fill: none; stroke-width: 2; pointer-events: none;
      }
      .search-inp, .textarea {
        width: 100%; min-width: 0; padding: 8px 11px; border-radius: 10px;
        border: 1px solid var(--edge-strong); background: rgba(255, 255, 255, 0.06);
        color: #ffffff; font-size: 13.5px; outline: none;
      }
      .search-wrap .search-inp { padding-left: 32px; }
      .search-inp:focus, .textarea:focus { border-color: rgba(183, 158, 255, 0.65); }
      .textarea { min-height: 112px; resize: vertical; line-height: 1.55; }

      .cmd-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 7px; }
      .cmd-btn {
        height: 36px; padding: 0 8px; border-radius: 10px;
        border: 1px solid var(--edge); background: var(--bg-card);
        color: var(--ink); font-size: 12px; cursor: pointer;
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        touch-action: manipulation;
      }
      .cmd-btn:hover { background: var(--bg-card-hover); border-color: rgba(183, 158, 255, 0.35); }
      .cmd-btn:active { transform: scale(0.96); }
      .cmd-runner { display: flex; gap: 6px; }

      .scope-pill {
        font-size: 10.5px; padding: 2px 6px; border-radius: 6px;
        background: rgba(255, 255, 255, 0.08); color: var(--muted); flex-shrink: 0;
        border: none;
      }
      .scope-pill.char { background: rgba(134, 104, 235, 0.22); color: #dfd4ff; }
      .scope-pill.blue { background: rgba(59, 130, 246, 0.22); color: #93c5fd; cursor: pointer; }
      .scope-pill.green { background: rgba(34, 197, 94, 0.2); color: #86efac; cursor: pointer; }
      .empty-box { padding: 20px 12px; text-align: center; font-size: 12.5px; color: var(--dim); }

      /* ========== Mufy 居中大弹窗（彻底根治高度塌陷，手机端 1:1 复刻 41742.jpg） ========== */
      .modal-veil {
        position: absolute; inset: 0;
        width: 100%; height: 100%;
        pointer-events: auto;
        background: rgba(0, 0, 0, 0.68);
        backdrop-filter: blur(6px);
        -webkit-backdrop-filter: blur(6px);
        display: flex; align-items: center; justify-content: center;
        padding: calc(14px + env(safe-area-inset-top)) 12px calc(14px + env(safe-area-inset-bottom));
        animation: ccFadeIn 0.14s ease-out;
      }
      .root.kb-open .modal-veil {
        align-items: flex-start;
        padding-top: max(8px, env(safe-area-inset-top));
        padding-bottom: 8px;
      }

      /* 关键修复：显式高度（占可用视口 ~80%），绝不依赖 auto + flex-basis:0 */
      .mufy-modal {
        width: min(404px, 100%);
        height: min(680px, calc(var(--lens-cc-h, 100dvh) - 64px));
        max-height: 100%;
        background: var(--bg-modal);
        border: 1px solid var(--edge-strong);
        border-radius: 18px;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        box-shadow: 0 22px 60px rgba(0, 0, 0, 0.8);
        animation: ccPopIn 0.18s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .root.kb-open .mufy-modal {
        height: 100%;
      }
      .mufy-modal.form-mode {
        height: auto;
        max-height: 100%;
      }

      .mm-head {
        flex: 0 0 auto;
        display: flex; align-items: center; justify-content: space-between;
        padding: 15px 15px 10px; gap: 10px;
      }
      .mm-title-group { display: flex; align-items: baseline; gap: 8px; min-width: 0; flex: 1; }
      .mm-title {
        font-size: 17.5px; font-weight: 700; color: #ffffff;
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      }
      .mm-cap { font-size: 12.5px; color: var(--dim); font-variant-numeric: tabular-nums; white-space: nowrap; flex-shrink: 0; }
      .mm-x {
        width: 32px; height: 32px; border-radius: 8px; border: none;
        background: transparent; color: var(--muted);
        display: grid; place-items: center; cursor: pointer; flex-shrink: 0;
      }
      .mm-x:hover { background: rgba(255, 255, 255, 0.08); color: #ffffff; }
      .mm-x svg { width: 18px; height: 18px; stroke: currentColor; fill: none; stroke-width: 2; stroke-linecap: round; }

      .mm-toolbar {
        flex: 0 0 auto;
        display: flex; align-items: center; gap: 8px;
        padding: 2px 15px 12px;
      }
      .mm-toolbar .search-wrap { flex: 1 1 0; min-width: 0; }
      .mm-toolbar .search-inp {
        height: 36px; border-radius: 10px;
        background: rgba(255, 255, 255, 0.07);
        border: 1px solid rgba(255, 255, 255, 0.08);
      }
      .mm-new-btn {
        height: 36px; padding: 0 13px; border-radius: 10px; border: none;
        background: linear-gradient(95deg, #8668eb, #7357db);
        color: #ffffff; font-size: 13px; font-weight: 600;
        white-space: nowrap; cursor: pointer; flex-shrink: 0;
        touch-action: manipulation;
      }
      .mm-new-btn:active { transform: scale(0.96); }

      /* 关键修复：flex: 1 1 auto + min-height: 0，搭配有界父容器，任何手机端都不塌陷 */
      .mm-scroll {
        flex: 1 1 auto;
        min-height: 0;
        display: block;
        overflow-y: auto;
        overflow-x: hidden;
        overscroll-behavior: contain;
        padding: 2px 15px 14px;
        -webkit-overflow-scrolling: touch;
      }
      .mm-stack { display: flex; flex-direction: column; gap: 11px; width: 100%; }
      .mm-stack > * { flex-shrink: 0; }

      .mm-sec { font-size: 13px; font-weight: 600; color: var(--ink); margin-top: 2px; }
      .mm-bind-empty {
        width: 100%; padding: 12px 10px; border-radius: 11px;
        border: 1px dashed rgba(255, 255, 255, 0.2);
        background: rgba(255, 255, 255, 0.02);
        color: var(--dim); font-size: 12.5px; text-align: center;
        cursor: pointer; touch-action: manipulation;
      }
      .mm-bind-empty:hover { border-color: rgba(183, 158, 255, 0.48); color: var(--muted); }
      .mm-bind-filled {
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
        padding: 10px 12px; border-radius: 11px;
        border: 1px solid rgba(183, 158, 255, 0.38);
        background: rgba(134, 104, 235, 0.15);
        font-size: 12.5px; color: #f2ecff;
      }
      .mm-bind-filled > span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

      /* Mufy 单张面具库纯黑卡片 */
      .mm-card {
        position: relative;
        border-radius: 14px;
        background: var(--bg-deep);
        border: 1px solid rgba(255, 255, 255, 0.12);
        padding: 13px 14px;
        display: flex; flex-direction: column; gap: 10px;
        cursor: pointer; touch-action: manipulation;
        transition: border-color 0.14s ease, background-color 0.14s ease;
      }
      .mm-card:hover { border-color: rgba(183, 158, 255, 0.36); }
      .mm-card.active {
        border-color: rgba(167, 139, 250, 0.78);
        background: linear-gradient(160deg, rgba(134, 104, 235, 0.14), rgba(11, 11, 16, 0.98));
      }
      .mm-card-top {
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
      }
      .mm-card-left { display: flex; align-items: center; gap: 10px; min-width: 0; flex: 1; }
      .mm-radio {
        width: 20px; height: 20px; border-radius: 50%; flex-shrink: 0;
        border: 1.8px solid rgba(255, 255, 255, 0.36);
        display: grid; place-items: center;
      }
      .mm-card.active .mm-radio {
        border-color: #a78bfa;
        background: #8668eb;
      }
      .mm-radio-dot {
        width: 8px; height: 8px; border-radius: 50%; background: #ffffff;
        display: none;
      }
      .mm-card.active .mm-radio-dot { display: block; }

      /* 人设名字旁备注小字 & 指令区预览 & 醒目选中圆点 */
      .mask-remark,
      .mm-card-remark {
        font-size: 11px;
        font-weight: 400;
        color: rgba(196, 198, 220, 0.72);
        background: rgba(255, 255, 255, 0.06);
        border: 1px solid rgba(255, 255, 255, 0.09);
        padding: 1px 7px;
        border-radius: 999px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        max-width: 120px;
        flex-shrink: 1;
      }
      .mm-card.active .mm-radio {
        border-color: #c4b5fd !important;
        background: #8668eb !important;
        box-shadow: 0 0 10px rgba(134, 104, 235, 0.72);
      }
      .mm-v.is-directive,
      .mask-v.is-directive {
        color: #d7cbff;
        background: rgba(134, 104, 235, 0.1);
        border-left: 2px solid rgba(183, 158, 255, 0.6);
        padding: 3px 7px;
        border-radius: 0 6px 6px 0;
      }
      .pf-dir-box {
        border-radius: 12px;
        padding: 10px;
        background: rgba(134, 104, 235, 0.08);
        border: 1px solid rgba(183, 158, 255, 0.24);
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .pf-dir-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
      }
      .pf-dir-badge {
        font-size: 10.5px;
        color: #d6caff;
        opacity: 0.85;
      }

      /* ========== 对话预设右侧滑出侧边栏（切换预设 + 当前预设条目/分组开关） ========== */
      @keyframes ccSlideRight {
        from { transform: translateX(28px); opacity: 0.2; }
        to { transform: translateX(0); opacity: 1; }
      }
      .side-veil {
        position: absolute; inset: 0;
        width: 100%; height: 100%;
        pointer-events: auto;
        background: rgba(0, 0, 0, 0.56);
        backdrop-filter: blur(4px);
        -webkit-backdrop-filter: blur(4px);
        display: flex;
        justify-content: flex-end;
        align-items: stretch;
      }
      .side-drawer {
        width: min(350px, 88vw);
        height: 100%;
        background: var(--bg-deep);
        border-left: 1px solid var(--edge-strong);
        box-shadow: -18px 0 48px rgba(0, 0, 0, 0.84);
        display: flex;
        flex-direction: column;
        overflow: hidden;
        padding-top: env(safe-area-inset-top);
        padding-bottom: env(safe-area-inset-bottom);
        animation: ccSlideRight 0.2s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .side-head {
        flex: 0 0 auto;
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
        padding: 12px 13px 10px;
        border-bottom: 1px solid var(--edge);
      }
      .side-tabs {
        flex: 0 0 auto;
        display: grid; grid-template-columns: 1fr 1fr; gap: 4px;
        margin: 9px 12px 6px;
        padding: 3px;
        border-radius: 999px;
        background: var(--bg-card);
        border: 1px solid var(--edge);
      }
      .side-tab-btn {
        height: 30px; border: none; border-radius: 999px;
        background: transparent; color: var(--muted);
        font-size: 12px; font-weight: 500; cursor: pointer;
      }
      .side-tab-btn.active {
        background: var(--accent); color: #ffffff; font-weight: 600;
      }
      .side-bar {
        flex: 0 0 auto;
        padding: 2px 12px 8px;
        display: flex; flex-direction: column; gap: 7px;
      }
      .side-scroll {
        flex: 1 1 0; min-height: 0;
        overflow-y: auto; overscroll-behavior: contain;
        -webkit-overflow-scrolling: touch;
        padding: 2px 12px 18px;
        display: flex; flex-direction: column; gap: 7px;
      }
      .ps-group {
        border-radius: 12px;
        border: 1px solid var(--edge);
        background: rgba(255, 255, 255, 0.03);
        overflow: hidden;
      }
      .ps-group-head {
        width: 100%; border: none;
        background: rgba(255, 255, 255, 0.04);
        padding: 8px 11px;
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
        color: #efefff; font-size: 12.5px; font-weight: 600;
        cursor: pointer; text-align: left;
      }
      .ps-group-cnt {
        font-size: 11px; font-weight: 500; color: var(--dim);
        font-variant-numeric: tabular-nums; flex-shrink: 0;
      }
      .ps-group-body {
        display: flex; flex-direction: column;
        border-top: 1px solid rgba(255, 255, 255, 0.06);
      }
      .ps-row {
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
        padding: 8px 10px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.05);
      }
      .ps-row:last-child { border-bottom: none; }
      .ps-row-main { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 2px; }
      .ps-row-name {
        font-size: 12.5px; color: #f2f2fa;
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      }
      .ps-row.off .ps-row-name { color: var(--dim); }
      .ps-row-sub {
        font-size: 10.5px; color: var(--dim);
        font-variant-numeric: tabular-nums;
      }

      .mm-card-headtxt {
        font-size: 14px; font-weight: 600; color: #f6f6fc;
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      }
      .mm-more-btn {
        width: 28px; height: 28px; border-radius: 8px; border: none;
        background: rgba(255, 255, 255, 0.1); color: var(--muted);
        display: grid; place-items: center; cursor: pointer; flex-shrink: 0;
      }
      .mm-more-btn:hover { background: rgba(255, 255, 255, 0.18); color: #ffffff; }
      .mm-more-btn svg { width: 16px; height: 16px; }

      .mm-kv {
        display: grid; grid-template-columns: 40px 1fr; gap: 6px 10px;
        font-size: 12.5px; line-height: 1.48;
      }
      .mm-k { color: var(--dim); }
      .mm-v {
        color: #ececf6; display: -webkit-box; -webkit-line-clamp: 2;
        -webkit-box-orient: vertical; overflow: hidden; word-break: break-word;
      }
      .mm-inline-menu {
        display: flex; flex-wrap: wrap; gap: 6px;
        padding-top: 8px; border-top: 1px dashed var(--edge);
      }

      .mm-tip {
        flex: 0 0 auto;
        margin: 0 15px 14px;
        padding: 9px 11px;
        border-radius: 10px;
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid var(--edge);
        display: flex; align-items: center; gap: 7px;
        font-size: 11.5px; color: var(--muted); line-height: 1.35;
      }
      .mm-tip svg { width: 15px; height: 15px; stroke: currentColor; fill: none; stroke-width: 1.8; flex-shrink: 0; }

      /* ========== 底部弹层 (Bottom Sheet：同样根治高度塌陷) ========== */
      .sheet-veil {
        position: absolute; inset: 0;
        width: 100%; height: 100%;
        pointer-events: auto;
        background: rgba(0, 0, 0, 0.62);
        display: flex; align-items: flex-end; justify-content: center;
        animation: ccFadeIn 0.14s ease-out;
      }
      .sheet {
        width: 100%;
        max-height: calc(var(--lens-cc-h, 100dvh) * 0.84);
        background: var(--bg-elev);
        border-top: 1px solid var(--edge-strong);
        border-radius: 18px 18px 0 0;
        display: flex; flex-direction: column; overflow: hidden;
        padding-bottom: env(safe-area-inset-bottom);
        box-shadow: 0 -14px 40px rgba(0, 0, 0, 0.72);
        animation: ccSheetUp 0.18s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .sheet.tall-list {
        height: min(560px, calc(var(--lens-cc-h, 100dvh) * 0.76));
      }
      .sheet-head {
        flex: 0 0 auto;
        display: flex; align-items: center; justify-content: space-between;
        padding: 12px 14px; border-bottom: 1px solid var(--edge); gap: 8px;
      }
      .sheet-title {
        font-size: 14.5px; font-weight: 600; color: #ffffff;
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      }
      .sheet-body {
        flex: 1 1 auto;
        min-height: 0;
        max-height: calc(var(--lens-cc-h, 100dvh) * 0.84 - 56px);
        display: block;
        overflow-y: auto;
        overscroll-behavior: contain;
        padding: 12px 14px 16px;
        -webkit-overflow-scrolling: touch;
      }
      .sheet-stack { display: flex; flex-direction: column; gap: 9px; width: 100%; }
      .sheet-stack > * { flex-shrink: 0; }

      .opt-item {
        width: 100%; min-height: 40px;
        display: flex; align-items: center; justify-content: space-between;
        gap: 10px; padding: 9px 12px; border-radius: 11px;
        border: 1px solid var(--edge); background: var(--bg-card);
        color: var(--ink); font-size: 13px; text-align: left; cursor: pointer;
      }
      .opt-item > span:first-child { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .opt-item.active {
        background: var(--accent-soft);
        border-color: rgba(183, 158, 255, 0.56);
        color: #ffffff; font-weight: 600;
      }
      .field-row { display: flex; flex-direction: column; gap: 5px; }
      .field-label { font-size: 12px; color: var(--muted); }
      .field-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
      .sel {
        width: 100%; padding: 8px 10px; border-radius: 10px;
        border: 1px solid var(--edge-strong); background: rgba(255, 255, 255, 0.06);
        color: #ffffff; font-size: 13px; outline: none;
      }
      .sel option { background: #181822; color: #f4f4fa; }
      .sheet-actions { display: flex; gap: 8px; margin-top: 4px; }
      .sheet-actions .mini-btn { flex: 1; height: 38px; font-size: 13px; }

      /* 世界书条目卡片 */
      .entry-card {
        border-radius: 12px; background: var(--bg-deep);
        border: 1px solid var(--edge); padding: 11px 12px;
        display: flex; flex-direction: column; gap: 6px;
      }
      .entry-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
      .entry-name { font-size: 13px; font-weight: 600; color: #f4f4fa; overflow-wrap: anywhere; }
      .entry-keys { font-size: 11px; color: var(--dim); overflow-wrap: anywhere; }
      .entry-body {
        font-size: 12px; line-height: 1.55; color: var(--muted);
        white-space: pre-wrap; overflow-wrap: anywhere;
        padding-top: 6px; border-top: 1px dashed var(--edge);
        max-height: 220px; overflow-y: auto;
      }

      /* 开场白目录卡片 */
      .gr-item {
        border-radius: 12px; background: var(--bg-deep);
        border: 1px solid var(--edge); padding: 10px 12px;
        display: flex; flex-direction: column; gap: 5px;
        cursor: pointer; text-align: left; width: 100%;
      }
      .gr-item.active {
        border-color: rgba(167, 139, 250, 0.72);
        background: rgba(134, 104, 235, 0.16);
      }
      .gr-item-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 12px; font-weight: 600; color: var(--accent-hi); }
      .gr-item-txt {
        font-size: 12.5px; color: var(--ink); line-height: 1.48;
        display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
      }

      .code-box {
        padding: 9px 10px; border-radius: 9px;
        background: var(--bg-deep); border: 1px solid var(--edge);
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        font-size: 11.5px; color: #dcd8ff; overflow-wrap: anywhere;
        white-space: pre-wrap; max-height: 180px; overflow-y: auto;
      }

      /* 仅对 iOS Safari 避免输入框自动放大；Android 保持精致 13.5px 紧凑字号 */
      @supports (-webkit-touch-callout: none) {
        @media (max-width: 600px) {
          .search-inp, .textarea, .sel { font-size: 16px; }
        }
      }
    `;

    // ---------- 10. Toast 提示 ----------
    function showToast(msg, isErr) {
      toastMsg = msg;
      toastErr = !!isErr;
      if (toastTimer) P.clearTimeout(toastTimer);
      renderToastOnly();
      toastTimer = P.setTimeout(() => {
        toastMsg = '';
        renderToastOnly();
      }, 2200);
    }

    function renderToastOnly() {
      if (!shadow) return;
      const wrap = shadow.querySelector('#cc-toast-wrap');
      if (!wrap) return;
      if (!toastMsg) { wrap.innerHTML = ''; return; }
      wrap.innerHTML = `
        <div class="toast ${toastErr ? 'err' : ''}" role="status">
          <span class="toast-dot">${toastErr ? '!' : SVG.check}</span>
          <span>${escHtml(toastMsg)}</span>
        </div>
      `;
    }

    // ---------- 11. 顶部栏局部更新 ----------
    function updateHeaderBadges() {
      if (!shadow) return;
      const meta = getCharMeta();
      const wi = getWorldInfoList();
      const activeWiCount = wi.items.filter((x) => x.active).length + (wi.charWorld ? 1 : 0);
      const pState = getPersonaState();

      const tEl = shadow.querySelector('#cc-char-title');
      const sEl = shadow.querySelector('#cc-char-sub');
      const bEl = shadow.querySelector('#cc-header-badges');
      if (tEl) tEl.textContent = meta.name;
      if (sEl) sEl.textContent = meta.sub;
      if (bEl) {
        bEl.innerHTML = `
          ${meta.onWelcome ? '' : `<button type="button" class="badge clickable accent" id="badge-open-inspector" title="查看本轮提示词与 Token 明细">🔍 ${meta.mesCount} 楼${meta.estTokens ? ` · ~${meta.estTokens} tok` : ''}</button>`}
          <button type="button" class="badge clickable ${activeWiCount ? 'accent' : ''}" id="badge-jump-wi">世界书 ${activeWiCount}</button>
          <button type="button" class="badge clickable" id="badge-open-persona">面具 · ${escHtml(pState.current.name)}</button>
        `;
        const bInsp = bEl.querySelector('#badge-open-inspector');
        if (bInsp) bInsp.addEventListener('click', () => {
          closePanel();
          if (P.__lensOS && typeof P.__lensOS.openPromptInspector === 'function') {
            P.setTimeout(() => P.__lensOS.openPromptInspector({ subTab: 'prompt' }), 30);
          }
        });
        const bWi = bEl.querySelector('#badge-jump-wi');
        if (bWi) bWi.addEventListener('click', () => switchTab('world'));
        const bPs = bEl.querySelector('#badge-open-persona');
        if (bPs) bPs.addEventListener('click', () => openPersonaModal());
      }
    }

    // ---------- 12. 各 Tab 内容渲染 ----------
    function buildControlTabHtml() {
      const meta = getCharMeta();
      const modelName = getCurrentModelName();
      const presetName = getCurrentPresetName();
      const topbarOn = isNativeTopbarOpen();
      const an = getAuthorNoteState();

      const tilesHtml = KNOWN_TOPBAR_ITEMS.map((item) => {
        const exists = !!findNativeDrawerIcon(item.selectors);
        return `
          <button type="button" class="tb-tile" data-native="${item.key}" ${exists ? '' : 'style="opacity:0.45;"'}>
            ${SVG[item.icon] || ''}
            <span>${item.label}</span>
          </button>
        `;
      }).join('');

      return `
        <div class="sec-label"><span>模型与预设</span><span class="sec-sub">点击快切</span></div>
        <div class="dual-grid">
          <button type="button" class="quick-card" data-open-overlay="model">
            <div class="qc-k"><span>当前模型</span><span>▾</span></div>
            <div class="qc-v">${escHtml(modelName)}</div>
          </button>
          <button type="button" class="quick-card" data-open-overlay="preset">
            <div class="qc-k"><span>对话预设</span><span>▾</span></div>
            <div class="qc-v">${escHtml(presetName)}</div>
          </button>
        </div>

        <div class="sec-label"><span>酒馆菜单栏</span><span class="sec-sub">直达原生抽屉</span></div>
        <div class="topbar-grid">${tilesHtml}</div>

        <div class="card-list">
          <div class="list-row static-row">
            <div class="row-main">
              <div class="row-title">临时展开原生顶部菜单栏</div>
              <div class="row-desc">在聊天顶部常驻显示酒馆原生图标栏</div>
            </div>
            <button type="button" class="switch ${topbarOn ? 'on' : ''}" id="sw-topbar" aria-label="切换原生顶部菜单栏"></button>
          </div>
        </div>

        <div class="sec-label"><span>对话设置</span></div>
        <div class="card-list">
          <button type="button" class="list-row" data-act="open_inspector">
            <div class="row-main">
              <div class="row-title">🔍 提示词透视 &amp; Token 明细</div>
              <div class="row-desc">查看本轮发送提示词、来源插件归属、思维链与全量 Token</div>
            </div>
            <span class="row-right" style="color:var(--acc-hi);font-size:15px;">›</span>
          </button>
          <button type="button" class="list-row" data-act="new_chat">
            <div class="row-main"><div class="row-title">开启新对话</div></div>
            <span class="row-right">${SVG.chatPlus.replace('<svg', '<svg class="row-icon"')}</span>
          </button>
          <button type="button" class="list-row" data-act="history">
            <div class="row-main"><div class="row-title">历史保存对话导入和管理</div></div>
            <span class="row-right">${SVG.history.replace('<svg', '<svg class="row-icon"')}</span>
          </button>
          <button type="button" class="list-row" data-act="branch">
            <div class="row-main"><div class="row-title">从当前进度创建新分支</div></div>
            <span class="row-right">${SVG.branch.replace('<svg', '<svg class="row-icon"')}</span>
          </button>
          <button type="button" class="list-row" data-open-overlay="an">
            <div class="row-main">
              <div class="row-title">作者注释 (Author's Note)</div>
              <div class="row-desc">${an.prompt ? escHtml(an.prompt.slice(0, 38)) : '未填写 · 深度 ' + escHtml(an.depth)}</div>
            </div>
            <span class="row-right">${SVG.note.replace('<svg', '<svg class="row-icon"')}</span>
          </button>
          <button type="button" class="list-row" data-open-overlay="hide">
            <div class="row-main">
              <div class="row-title">隐藏 / 恢复指定楼层</div>
              <div class="row-desc">${meta.hiddenCount ? `当前已隐藏 ${meta.hiddenCount} 楼` : '按楼层范围批量隐藏节省上下文'}</div>
            </div>
            <span class="row-right">${SVG.eyeOff.replace('<svg', '<svg class="row-icon"')}</span>
          </button>
          <button type="button" class="list-row" data-act="go_home">
            <div class="row-main"><div class="row-title">返回酒馆首页</div></div>
            <span class="row-right">${SVG.home.replace('<svg', '<svg class="row-icon"')}</span>
          </button>
        </div>
      `;
    }

    function buildGreetingSectionHtml() {
      const gr = getGreetingState();
      if (!gr.available) return '';
      const preview = greetingExpanded ? gr.text : extractGreetingSnippet(gr.text);
      return `
        <div class="sec-label">
          <span>开场白切换</span>
          <span class="sec-sub">${gr.index + 1} / ${gr.count}${gr.canSwitch ? '' : '（仅首楼可切换）'}</span>
        </div>
        <div class="greet-card">
          <div class="greet-bar">
            <div class="greet-nav">
              <button type="button" class="mini-btn" data-greet-step="-1" ${gr.canSwitch ? '' : 'disabled'}>‹ 上一条</button>
              <button type="button" class="mini-btn" data-greet-step="1" ${gr.canSwitch ? '' : 'disabled'}>下一条 ›</button>
              ${gr.count > 2 ? `<button type="button" class="mini-btn accent-ghost" id="btn-greet-dir">目录跳选 (${gr.count})</button>` : ''}
            </div>
            <div class="greet-nav">
              <button type="button" class="sec-link" id="btn-greet-copy">复制</button>
              <button type="button" class="sec-link" id="btn-greet-exp">${greetingExpanded ? '收起' : '展开原文'}</button>
            </div>
          </div>
          <div class="greet-text ${greetingExpanded ? '' : 'clamped'}">${escHtml(preview)}</div>
        </div>
      `;
    }

    function buildWorldListHtml() {
      const wi = getWorldInfoList();
      const activeCount = wi.items.filter((x) => x.active).length;
      const inactiveCount = wi.items.length - activeCount;
      const kw = wiSearch.trim().toLowerCase();

      let filtered = wi.items.slice();
      if (kw) {
        filtered = filtered.filter((x) => x.name.toLowerCase().includes(kw));
      } else if (wiFilter === 'active') {
        filtered = filtered.filter((x) => x.active);
      } else if (wiFilter === 'inactive') {
        filtered = filtered.filter((x) => !x.active);
      }
      filtered.sort((a, b) => Number(b.active) - Number(a.active));

      const limit = wiShowAll || kw ? filtered.length : 10;
      const shown = filtered.slice(0, limit);
      const hasMore = filtered.length > limit;

      const countEl = shadow && shadow.querySelector('#wi-sec-count');
      if (countEl) countEl.textContent = `世界书 (${activeCount}/${wi.items.length})`;
      const pAct = shadow && shadow.querySelector('[data-wi-filter="active"]');
      if (pAct) pAct.textContent = `已启用 (${activeCount})`;
      const pAll = shadow && shadow.querySelector('[data-wi-filter="all"]');
      if (pAll) pAll.textContent = `全部 (${wi.items.length})`;
      const pOff = shadow && shadow.querySelector('[data-wi-filter="inactive"]');
      if (pOff) pOff.textContent = `未启用 (${inactiveCount})`;

      let html = '';
      if (wi.charWorld && !kw && wiFilter !== 'inactive') {
        html += `
          <div class="card-list" style="margin-bottom:8px;">
            <div class="list-row static-row">
              <div class="row-click-area" data-wi-inspect="${escHtml(wi.charWorld)}">
                <div class="row-title">${escHtml(wi.charWorld)}</div>
                <div class="row-desc">角色绑定世界书 · 点击查看并开关内部条目 ›</div>
              </div>
              <span class="scope-pill char">角色绑定</span>
            </div>
          </div>
        `;
      }

      html += '<div class="card-list">';
      if (shown.length) {
        html += shown.map((b) => `
          <div class="list-row static-row">
            <div class="row-click-area" data-wi-inspect="${escHtml(b.name)}">
              <div class="row-title">${escHtml(b.name)}</div>
              <div class="row-desc">点击查看 / 开关条目 ›</div>
            </div>
            <button type="button" class="switch ${b.active ? 'on' : ''}" data-wi-val="${escHtml(b.value)}" aria-label="开关世界书"></button>
          </div>
        `).join('');
        if (hasMore) {
          html += `<button type="button" class="list-more-btn" id="wi-expand-all">展开全部 ${filtered.length} 本世界书 ▾</button>`;
        } else if (wiShowAll && filtered.length > 10 && !kw) {
          html += `<button type="button" class="list-more-btn" id="wi-collapse-all">收起列表 ▴</button>`;
        }
      } else {
        html += `<div class="empty-box">${kw ? '没有匹配的世界书' : (wiFilter === 'active' ? '当前没有启用的全局世界书，可切到「全部」开启' : '未检测到世界书')}</div>`;
      }
      html += '</div>';
      return html;
    }

    function buildRegexListHtml() {
      const list = getRegexScripts();
      const enabledCnt = list.filter((r) => r.enabled).length;
      const disabledCnt = list.length - enabledCnt;
      const charCnt = list.filter((r) => r.scope === '角色').length;
      const kw = rxSearch.trim().toLowerCase();

      let filtered = list.slice();
      if (kw) {
        filtered = filtered.filter((r) => r.name.toLowerCase().includes(kw));
      } else if (rxFilter === 'enabled') {
        filtered = filtered.filter((r) => r.enabled);
      } else if (rxFilter === 'disabled') {
        filtered = filtered.filter((r) => !r.enabled);
      } else if (rxFilter === 'char') {
        filtered = filtered.filter((r) => r.scope === '角色');
      } else if (rxFilter === 'global') {
        filtered = filtered.filter((r) => r.scope === '全局');
      }

      const limit = rxShowAll || kw ? filtered.length : 10;
      const shown = filtered.slice(0, limit);
      const hasMore = filtered.length > limit;

      const countEl = shadow && shadow.querySelector('#rx-sec-count');
      if (countEl) countEl.textContent = `正则设置 (${enabledCnt}/${list.length})`;
      const setPill = (f, txt) => {
        const el = shadow && shadow.querySelector(`[data-rx-filter="${f}"]`);
        if (el) el.textContent = txt;
      };
      setPill('all', `全部 (${list.length})`);
      setPill('enabled', `已启用 (${enabledCnt})`);
      setPill('disabled', `已停用 (${disabledCnt})`);
      setPill('char', `角色 (${charCnt})`);

      let html = '<div class="card-list">';
      if (shown.length) {
        html += shown.map((r) => `
          <div class="list-row static-row">
            <div class="row-click-area" data-rx-inspect="${escHtml(r.uid)}">
              <div class="row-title">${escHtml(r.name)}</div>
              ${r.findRegex ? `<div class="row-desc">${escHtml(r.findRegex.slice(0, 42))}</div>` : ''}
            </div>
            <div class="row-right">
              <span class="scope-pill ${r.scope === '角色' ? 'char' : ''}">${r.scope}</span>
              <button type="button" class="switch ${r.enabled ? 'on' : ''}" data-rx-box="${escHtml(r.containerId)}" data-rx-idx="${r.idx}" aria-label="开关正则"></button>
            </div>
          </div>
        `).join('');
        if (hasMore) {
          html += `<button type="button" class="list-more-btn" id="rx-expand-all">展开全部 ${filtered.length} 条正则 ▾</button>`;
        } else if (rxShowAll && filtered.length > 10 && !kw) {
          html += `<button type="button" class="list-more-btn" id="rx-collapse-all">收起列表 ▴</button>`;
        }
      } else {
        html += `<div class="empty-box">${kw ? '没有匹配的正则脚本' : '该分类下暂无正则脚本'}</div>`;
      }
      html += '</div>';
      return html;
    }

    function buildWorldTabHtml() {
      const wi = getWorldInfoList();
      const activeWi = wi.items.filter((x) => x.active).length;
      const rxList = getRegexScripts();
      const activeRx = rxList.filter((x) => x.enabled).length;
      const charRx = rxList.filter((x) => x.scope === '角色').length;

      return `
        <div id="greet-section-mount">${buildGreetingSectionHtml()}</div>

        <div class="sec-label">
          <span id="wi-sec-count">世界书 (${activeWi}/${wi.items.length})</span>
          <button type="button" class="sec-link" data-native="wi">完整管理 ›</button>
        </div>
        <div class="filter-row">
          <button type="button" class="fpill ${wiFilter === 'active' ? 'active' : ''}" data-wi-filter="active">已启用 (${activeWi})</button>
          <button type="button" class="fpill ${wiFilter === 'all' ? 'active' : ''}" data-wi-filter="all">全部 (${wi.items.length})</button>
          <button type="button" class="fpill ${wiFilter === 'inactive' ? 'active' : ''}" data-wi-filter="inactive">未启用 (${wi.items.length - activeWi})</button>
        </div>
        <div class="search-wrap">
          ${SVG.search.replace('<svg', '<svg class="search-ico"')}
          <input class="search-inp" id="wi-search" type="text" placeholder="搜索全部 ${wi.items.length} 本世界书…" value="${escHtml(wiSearch)}">
        </div>
        <div id="wi-list-mount">${buildWorldListHtml()}</div>

        <div class="sec-label">
          <span id="rx-sec-count">正则设置 (${activeRx}/${rxList.length})</span>
          <button type="button" class="sec-link" data-act="open_regex">完整管理 ›</button>
        </div>
        <div class="filter-row">
          <button type="button" class="fpill ${rxFilter === 'all' ? 'active' : ''}" data-rx-filter="all">全部 (${rxList.length})</button>
          <button type="button" class="fpill ${rxFilter === 'enabled' ? 'active' : ''}" data-rx-filter="enabled">已启用 (${activeRx})</button>
          <button type="button" class="fpill ${rxFilter === 'disabled' ? 'active' : ''}" data-rx-filter="disabled">已停用 (${rxList.length - activeRx})</button>
          <button type="button" class="fpill ${rxFilter === 'char' ? 'active' : ''}" data-rx-filter="char">角色 (${charRx})</button>
          <button type="button" class="fpill ${rxFilter === 'global' ? 'active' : ''}" data-rx-filter="global">全局</button>
        </div>
        <div class="search-wrap">
          ${SVG.search.replace('<svg', '<svg class="search-ico"')}
          <input class="search-inp" id="rx-search" type="text" placeholder="搜索正则脚本名称…" value="${escHtml(rxSearch)}">
        </div>
        <div id="rx-list-mount">${buildRegexListHtml()}</div>

        <div class="sec-label"><span>快捷指令</span><span class="sec-sub">一键执行</span></div>
        <div class="cmd-grid">
          <button type="button" class="cmd-btn" data-cmd="regen">重说本楼</button>
          <button type="button" class="cmd-btn" data-cmd="continue">继续生成</button>
          <button type="button" class="cmd-btn" data-cmd="stop">停止生成</button>
          <button type="button" class="cmd-btn" data-cmd="copy_last">复制末楼</button>
          <button type="button" class="cmd-btn" data-cmd="scroll_bottom">回到底部</button>
          <button type="button" class="cmd-btn" data-cmd="hide_all_unhide">取消全隐藏</button>
        </div>
        <div class="cmd-runner">
          <input class="search-inp" id="slash-inp" type="text" placeholder="输入酒馆斜杠指令（如 /echo hello）">
          <button type="button" class="mini-btn primary" id="slash-run" style="height:36px;flex-shrink:0;">执行</button>
        </div>
      `;
    }

    function buildSettingsTabHtml() {
      const pState = getPersonaState();
      const cur = pState.current;
      const lockStatus = pState.lockedChat ? '已绑定对话' : (pState.lockedChar ? '已绑定角色' : (cur.isDefault ? '全局默认' : '当前生效'));

      return `
        <div class="sec-label">
          <span>人设面具</span>
          <button type="button" class="sec-link" data-native="persona">原生人设页 ›</button>
        </div>
        <div class="mask-card" id="open-persona-card" role="button" tabindex="0">
          <div class="mask-head">
            <div class="mask-name">
              <span>${escHtml(cur.name)}</span>
              ${cur.title ? `<span class="mask-remark">${escHtml(cur.title)}</span>` : ''}
              <span class="mask-tag">${escHtml(lockStatus)}</span>
            </div>
            ${SVG.chevron.replace('<svg', '<svg class="row-icon"')}
          </div>
          <div class="mask-kv">
            <div class="mask-k">描述</div>
            <div class="mask-v">${escHtml(cur.descOnly || (cur.directive ? '（仅填写了指令区）' : '未填写人设描述，点击展开面具库切换或编辑…'))}</div>
            ${cur.directive ? `<div class="mask-k">指令</div><div class="mask-v is-directive">${escHtml(cur.directive)}</div>` : ''}
            <div class="mask-k">位置</div>
            <div class="mask-v">${escHtml(positionLabel(cur.position))}${Number(cur.position) === 4 ? `（深度 ${cur.depth}）` : ''}</div>
          </div>
          <div class="mask-foot">
            <span>面具库 · 共 ${Math.max(1, pState.list.length)} 个</span>
            <span>点击展开面具库 ›</span>
          </div>
        </div>

        <div class="sec-label"><span>面具绑定快捷操作</span></div>
        <div class="card-list">
          <button type="button" class="list-row" data-act="lock_chat">
            <div class="row-main">
              <div class="row-title">${pState.lockedChat ? '取消绑定当前对话' : '将当前面具绑定到此对话'}</div>
              <div class="row-desc">切换其他对话时不会串人设</div>
            </div>
            <span class="scope-pill ${pState.lockedChat ? 'char' : ''}">${pState.lockedChat ? '已锁定' : '未锁定'}</span>
          </button>
          <button type="button" class="list-row" data-act="lock_char">
            <div class="row-main">
              <div class="row-title">${pState.lockedChar ? '取消绑定当前角色' : '将当前面具绑定到此角色'}</div>
              <div class="row-desc">每次打开该角色自动切换此面具</div>
            </div>
            <span class="scope-pill ${pState.lockedChar ? 'char' : ''}">${pState.lockedChar ? '已锁定' : '未锁定'}</span>
          </button>
        </div>

        <div class="sec-label"><span>透镜联动与显示偏好</span></div>
        <div class="card-list">
          <button type="button" class="list-row" data-act="open_studio">
            <div class="row-main">
              <div class="row-title">打开「✦ 透镜」样式美化面板</div>
              <div class="row-desc">调整底图、气泡、对话特效、字体与排版</div>
            </div>
            <span class="row-right">${SVG.chevron.replace('<svg', '<svg class="row-icon"')}</span>
          </button>
          <button type="button" class="list-row" data-act="open_visual">
            <div class="row-main">
              <div class="row-title">快捷亮度 / 清晰度浮卡</div>
              <div class="row-desc">快速微调聊天底图明暗与模糊度</div>
            </div>
            <span class="row-right">${SVG.chevron.replace('<svg', '<svg class="row-icon"')}</span>
          </button>
          <div class="list-row static-row">
            <div class="row-main">
              <div class="row-title">中控台真纯黑 OLED 模式</div>
              <div class="row-desc">切换为 #000000 极简纯黑背景</div>
            </div>
            <button type="button" class="switch ${prefs.oledMode ? 'on' : ''}" data-pref="oledMode" aria-label="纯黑模式"></button>
          </div>
          <div class="list-row static-row">
            <div class="row-main">
              <div class="row-title">自动折叠新回复思维链</div>
              <div class="row-desc">保持阅读区清爽，点击胶囊再展开</div>
            </div>
            <button type="button" class="switch ${prefs.autoCollapseCot ? 'on' : ''}" data-pref="autoCollapseCot" aria-label="默认折叠思维链"></button>
          </div>
        </div>
      `;
    }

    function updateGreetingSectionOnly() {
      if (!shadow || prefs.activeTab !== 'world') return;
      const mount = shadow.querySelector('#greet-section-mount');
      if (!mount) return;
      mount.innerHTML = buildGreetingSectionHtml();
      bindGreetingEvents(mount);
    }

    function updateWorldListOnly() {
      if (!shadow || prefs.activeTab !== 'world') return;
      const mount = shadow.querySelector('#wi-list-mount');
      if (!mount) return;
      mount.innerHTML = buildWorldListHtml();
      bindWorldListEvents(mount);
    }

    function updateRegexListOnly() {
      if (!shadow || prefs.activeTab !== 'world') return;
      const mount = shadow.querySelector('#rx-list-mount');
      if (!mount) return;
      mount.innerHTML = buildRegexListHtml();
      bindRegexListEvents(mount);
    }

    function bindGreetingEvents(scope) {
      scope.querySelectorAll('[data-greet-step]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const st = getGreetingState();
          jumpToGreeting(st.index + Number(btn.getAttribute('data-greet-step')));
        });
      });
      const dirBtn = scope.querySelector('#btn-greet-dir');
      if (dirBtn) {
        dirBtn.addEventListener('click', () => {
          activeOverlay = 'greetings_modal';
          overlaySearch = '';
          renderOverlay();
        });
      }
      const copyBtn = scope.querySelector('#btn-greet-copy');
      if (copyBtn) {
        copyBtn.addEventListener('click', () => {
          const st = getGreetingState();
          copyText(st.text, '已复制当前开场白');
        });
      }
      const expBtn = scope.querySelector('#btn-greet-exp');
      if (expBtn) {
        expBtn.addEventListener('click', () => {
          greetingExpanded = !greetingExpanded;
          updateGreetingSectionOnly();
        });
      }
    }

    function bindWorldListEvents(scope) {
      scope.querySelectorAll('[data-wi-val]').forEach((sw) => {
        sw.addEventListener('click', (e) => {
          e.stopPropagation();
          toggleWorldInfoBook(sw.getAttribute('data-wi-val'));
        });
      });
      scope.querySelectorAll('[data-wi-inspect]').forEach((el) => {
        el.addEventListener('click', () => {
          openWorldEntriesModal(el.getAttribute('data-wi-inspect'));
        });
      });
      const exp = scope.querySelector('#wi-expand-all');
      if (exp) exp.addEventListener('click', () => { wiShowAll = true; updateWorldListOnly(); });
      const col = scope.querySelector('#wi-collapse-all');
      if (col) col.addEventListener('click', () => { wiShowAll = false; updateWorldListOnly(); });
    }

    function bindRegexListEvents(scope) {
      scope.querySelectorAll('[data-rx-box]').forEach((sw) => {
        sw.addEventListener('click', (e) => {
          e.stopPropagation();
          toggleRegexScript(sw.getAttribute('data-rx-box'), Number(sw.getAttribute('data-rx-idx')));
        });
      });
      scope.querySelectorAll('[data-rx-inspect]').forEach((el) => {
        el.addEventListener('click', () => {
          const uid = el.getAttribute('data-rx-inspect');
          const found = getRegexScripts().find((r) => r.uid === uid);
          if (found) {
            rxDetailItem = found;
            activeOverlay = 'rx_detail';
            renderOverlay();
          }
        });
      });
      const exp = scope.querySelector('#rx-expand-all');
      if (exp) exp.addEventListener('click', () => { rxShowAll = true; updateRegexListOnly(); });
      const col = scope.querySelector('#rx-collapse-all');
      if (col) col.addEventListener('click', () => { rxShowAll = false; updateRegexListOnly(); });
    }

    function renderTabContent(resetScroll) {
      if (!shadow || !isOpen) return;
      const inner = shadow.querySelector('#cc-content-inner');
      const scroller = shadow.querySelector('#cc-content');
      if (!inner) return;

      if (prefs.activeTab === 'control') inner.innerHTML = buildControlTabHtml();
      else if (prefs.activeTab === 'world') inner.innerHTML = buildWorldTabHtml();
      else inner.innerHTML = buildSettingsTabHtml();

      if (resetScroll && scroller) scroller.scrollTop = 0;

      inner.querySelectorAll('[data-native]').forEach((btn) => {
        btn.addEventListener('click', () => openNativeDrawer(btn.getAttribute('data-native')));
      });
      inner.querySelectorAll('[data-open-overlay]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const ov = btn.getAttribute('data-open-overlay');
          if (ov === 'preset' && P.__lensPresetFloatV1 && typeof P.__lensPresetFloatV1.open === 'function') {
            closePanel();
            P.setTimeout(() => P.__lensPresetFloatV1.open('quick'), 30);
            return;
          }
          activeOverlay = ov;
          overlaySearch = '';
          renderOverlay();
        });
      });
      const swTop = inner.querySelector('#sw-topbar');
      if (swTop) swTop.addEventListener('click', toggleNativeTopbar);

      const personaCard = inner.querySelector('#open-persona-card');
      if (personaCard) personaCard.addEventListener('click', openPersonaModal);

      inner.querySelectorAll('[data-act]').forEach((btn) => {
        btn.addEventListener('click', () => handleAction(btn.getAttribute('data-act')));
      });

      inner.querySelectorAll('[data-pref]').forEach((sw) => {
        sw.addEventListener('click', () => {
          const k = sw.getAttribute('data-pref');
          prefs[k] = !prefs[k];
          savePrefs();
          sw.classList.toggle('on', !!prefs[k]);
          if (k === 'oledMode') {
            const rootEl = shadow.querySelector('#cc-root');
            if (rootEl) rootEl.classList.toggle('oled', !!prefs.oledMode);
          } else if (k === 'autoCollapseCot' && prefs.autoCollapseCot) {
            applyAutoCollapseCot();
          }
        });
      });

      if (prefs.activeTab === 'world') {
        const gm = inner.querySelector('#greet-section-mount');
        if (gm) bindGreetingEvents(gm);
        const wm = inner.querySelector('#wi-list-mount');
        if (wm) bindWorldListEvents(wm);
        const rm = inner.querySelector('#rx-list-mount');
        if (rm) bindRegexListEvents(rm);

        inner.querySelectorAll('[data-wi-filter]').forEach((btn) => {
          btn.addEventListener('click', () => {
            wiFilter = btn.getAttribute('data-wi-filter');
            wiShowAll = false;
            inner.querySelectorAll('[data-wi-filter]').forEach((b) => {
              b.classList.toggle('active', b.getAttribute('data-wi-filter') === wiFilter);
            });
            updateWorldListOnly();
          });
        });
        const wiInp = inner.querySelector('#wi-search');
        if (wiInp) {
          wiInp.addEventListener('input', () => {
            wiSearch = wiInp.value;
            updateWorldListOnly();
          });
        }

        inner.querySelectorAll('[data-rx-filter]').forEach((btn) => {
          btn.addEventListener('click', () => {
            rxFilter = btn.getAttribute('data-rx-filter');
            rxShowAll = false;
            inner.querySelectorAll('[data-rx-filter]').forEach((b) => {
              b.classList.toggle('active', b.getAttribute('data-rx-filter') === rxFilter);
            });
            updateRegexListOnly();
          });
        });
        const rxInp = inner.querySelector('#rx-search');
        if (rxInp) {
          rxInp.addEventListener('input', () => {
            rxSearch = rxInp.value;
            updateRegexListOnly();
          });
        }

        inner.querySelectorAll('[data-cmd]').forEach((btn) => {
          btn.addEventListener('click', () => handleQuickCommand(btn.getAttribute('data-cmd')));
        });
        const slashRun = inner.querySelector('#slash-run');
        const slashInp = inner.querySelector('#slash-inp');
        if (slashRun && slashInp) {
          const execCustom = () => {
            const val = slashInp.value.trim();
            if (!val) return;
            runSlashCommand(val).then((ok) => {
              if (ok) { slashInp.value = ''; showToast('指令已执行'); }
              else showToast('执行失败，请检查指令语法', true);
            });
          };
          slashRun.addEventListener('click', execCustom);
          slashInp.addEventListener('keydown', (e) => { if (e.key === 'Enter') execCustom(); });
        }
      }
    }

    function switchTab(nextTab) {
      if (prefs.activeTab === nextTab) return;
      prefs.activeTab = nextTab;
      savePrefs();
      if (!shadow) return;
      shadow.querySelectorAll('.seg-btn[data-tab]').forEach((b) => {
        b.classList.toggle('active', b.getAttribute('data-tab') === nextTab);
      });
      renderTabContent(true);
    }

    function handleAction(act) {
      if (act === 'open_inspector') {
            closePanel();
            if (P.__lensOS && typeof P.__lensOS.openPromptInspector === 'function') {
              P.setTimeout(() => P.__lensOS.openPromptInspector({ subTab: 'prompt' }), 30);
            }
            return;
          }
          if (act === 'new_chat') {
        activeOverlay = 'confirm_new';
        renderOverlay();
      } else if (act === 'history') {
        closePanel();
        P.setTimeout(() => {
          if (P.__mufyStudioV42 && typeof P.__mufyStudioV42.toggleHistoryMenu === 'function') {
            P.__mufyStudioV42.toggleHistoryMenu();
            return;
          }
          const el = D.getElementById('option_select_chat');
          if (el) el.click();
        }, 40);
      } else if (act === 'branch') {
        closePanel();
        P.setTimeout(() => {
          const branchBtn = D.getElementById('option_create_branch');
          if (branchBtn) branchBtn.click();
          else runSlashCommand('/branch-create').then((ok) => {
            notifyST(ok ? '已创建新分支' : '未找到分支入口，可在楼层菜单创建', ok ? 'success' : 'info');
          });
        }, 40);
      } else if (act === 'go_home') {
        closePanel();
        P.setTimeout(() => {
          const closeChat = D.getElementById('option_close_chat');
          if (closeChat) { closeChat.click(); return; }
          const ctx = getSTContext();
          if (ctx && typeof ctx.closeCurrentChat === 'function') ctx.closeCurrentChat();
          else runSlashCommand('/closechat');
        }, 40);
      } else if (act === 'open_regex') {
        closePanel();
        P.setTimeout(() => {
          const extIcon = D.querySelector('#extensions-settings-button .drawer-icon');
          if (extIcon) extIcon.click();
          P.setTimeout(() => {
            const rxDrawer = D.querySelector('#regex_container .inline-drawer-toggle');
            const rxContent = D.querySelector('#regex_container .inline-drawer-content');
            if (rxDrawer && rxContent && P.getComputedStyle(rxContent).display === 'none') rxDrawer.click();
            const rxBox = D.getElementById('regex_container');
            if (rxBox && rxBox.scrollIntoView) rxBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 160);
        }, 40);
      } else if (act === 'lock_chat') {
        toggleBindPersonaToChat();
      } else if (act === 'lock_char') {
        const pState = getPersonaState();
        if (pState.current) toggleBindPersonaToChar(pState.current.id);
      } else if (act === 'open_studio') {
        openLensStyleStudio();
      } else if (act === 'open_visual') {
        openLensQuickVisual();
      }
    }

    function handleQuickCommand(cmd) {
      if (cmd === 'regen') {
        closePanel();
        const b = D.getElementById('option_regenerate');
        if (b) b.click();
      } else if (cmd === 'continue') {
        closePanel();
        const b = D.getElementById('option_continue');
        if (b) b.click();
      } else if (cmd === 'stop') {
        const b = D.getElementById('mes_stop');
        if (b) { b.click(); showToast('已发送停止指令'); }
      } else if (cmd === 'copy_last') {
        const ctx = getSTContext();
        let txt = '';
        if (ctx && Array.isArray(ctx.chat)) {
          for (let i = ctx.chat.length - 1; i >= 0; i--) {
            if (ctx.chat[i] && !ctx.chat[i].is_user && !ctx.chat[i].is_system) {
              txt = ctx.chat[i].mes || '';
              break;
            }
          }
        }
        copyText(txt, '已复制最新 AI 回复');
      } else if (cmd === 'scroll_bottom') {
        closePanel();
        const chat = D.getElementById('chat');
        if (chat) chat.scrollTop = chat.scrollHeight;
      } else if (cmd === 'hide_all_unhide') {
        runSlashCommand('/unhide 0-99999').then(() => {
          P.setTimeout(() => { showToast('已恢复全部隐藏楼层'); updateHeaderBadges(); }, 150);
        });
      }
    }

    // ---------- 13. Mufy 风格「人设面具」大弹窗 & 其他弹层 ----------
    function openPersonaModal() {
      activeOverlay = 'persona_modal';
      personaMode = 'list';
      personaEditId = null;
      personaMenuId = null;
      overlaySearch = '';
      personaOrderSnapshot = getPersonaState().list.map((p) => p.id);
      renderOverlay();
    }

    function buildPersonaBindBoxHtml() {
      const pState = getPersonaState();
      const meta = getCharMeta();
      if (meta.onWelcome || meta.isGroup) return '';
      const boundChar = pState.boundCharPersona;
      return `
        <div class="mm-sec">绑定面具至角色 ${escHtml(meta.name)}</div>
        ${boundChar ? `
          <div class="mm-bind-filled">
            <span>已绑定：<strong>${escHtml(boundChar.name)}</strong>${boundChar.title ? ` (${escHtml(boundChar.title)})` : ''}</span>
            <button type="button" class="mini-btn" id="unbind-char-btn">解绑</button>
          </div>
        ` : `
          <button type="button" class="mm-bind-empty" id="bind-cur-char-btn">该角色暂无绑定面具（点击绑定当前面具）</button>
        `}
      `;
    }

    function buildPersonaCardsHtml() {
      const pState = getPersonaState({ preserveOrder: true });
      const kw = overlaySearch.trim().toLowerCase();
      const filtered = kw
        ? pState.list.filter((p) => (p.name + ' ' + p.title + ' ' + p.description).toLowerCase().includes(kw))
        : pState.list;

      if (!filtered.length) {
        return '<div class="empty-box">没有找到匹配的面具</div>';
      }

      return filtered.map((p) => {
        const menuOpen = personaMenuId === p.id;
        return `
          <div class="mm-card ${p.isCurrent ? 'active' : ''}" data-pick-persona="${escHtml(p.id)}">
            <div class="mm-card-top">
              <div class="mm-card-left">
                <span class="mm-radio"><span class="mm-radio-dot"></span></span>
                <span class="mm-card-headtxt">${escHtml(p.name)}</span>
                ${p.title ? `<span class="mm-card-remark">${escHtml(p.title)}</span>` : ''}
                ${p.isCurrent ? '<span class="scope-pill char">使用中</span>' : ''}
                ${p.isDefault ? '<span class="scope-pill">默认</span>' : ''}
                ${p.isCharBound ? '<span class="scope-pill blue">绑角色</span>' : ''}
              </div>
              <button type="button" class="mm-more-btn" data-pmenu="${escHtml(p.id)}" title="更多操作" aria-label="更多操作">${SVG.dotsV}</button>
            </div>
            <div class="mm-kv">
              <div class="mm-k">描述</div>
              <div class="mm-v">${escHtml(p.descOnly || (p.directive ? '（仅填写了指令区）' : '（未填写描述）'))}</div>
              ${p.directive ? `<div class="mm-k">指令</div><div class="mm-v is-directive">${escHtml(p.directive)}</div>` : ''}
              <div class="mm-k">位置</div>
              <div class="mm-v">${escHtml(positionLabel(p.position))}${Number(p.position) === 4 ? ` · 深度 ${p.depth}` : ''}</div>
            </div>
            ${menuOpen ? `
              <div class="mm-inline-menu" data-stop-card="1">
                <button type="button" class="mini-btn accent-ghost" data-pedit="${escHtml(p.id)}">编辑面具</button>
                <button type="button" class="mini-btn" data-pbindchar="${escHtml(p.id)}">${p.isCharBound ? '解绑当前角色' : '绑定当前角色'}</button>
                <button type="button" class="mini-btn" data-pdefault="${escHtml(p.id)}">设为默认</button>
              </div>
            ` : ''}
          </div>
        `;
      }).join('');
    }

    function bindPersonaBindBoxEvents(scope) {
      const pState = getPersonaState();
      const bindCur = scope.querySelector('#bind-cur-char-btn');
      if (bindCur) bindCur.addEventListener('click', () => toggleBindPersonaToChar(pState.current.id));
      const unbindCur = scope.querySelector('#unbind-char-btn');
      if (unbindCur && pState.boundCharPersona) {
        unbindCur.addEventListener('click', () => toggleBindPersonaToChar(pState.boundCharPersona.id));
      }
    }

    function updatePersonaCardsOnly() {
      const mount = shadow && shadow.querySelector('#persona-cards-mount');
      if (!mount) return;
      mount.innerHTML = buildPersonaCardsHtml();
      bindPersonaCardsEvents(mount);
    }

    // 局部原地刷新人设弹窗（零闪烁、保留滚动位置）
    function updatePersonaModalInPlace() {
      if (!shadow) return;
      const pState = getPersonaState();
      const cap = shadow.querySelector('#persona-cap');
      if (cap) cap.textContent = `共 ${pState.list.length} 个`;
      const bm = shadow.querySelector('#persona-bind-mount');
      if (bm) {
        bm.innerHTML = buildPersonaBindBoxHtml();
        bindPersonaBindBoxEvents(bm);
      }
      updatePersonaCardsOnly();
    }

    function bindPersonaCardsEvents(scope) {
      scope.querySelectorAll('[data-stop-card]').forEach((el) => {
        el.addEventListener('click', (e) => e.stopPropagation());
      });
      scope.querySelectorAll('[data-pmenu]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const id = btn.getAttribute('data-pmenu');
          personaMenuId = personaMenuId === id ? null : id;
          updatePersonaCardsOnly();
        });
      });
      scope.querySelectorAll('[data-pedit]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          personaEditId = btn.getAttribute('data-pedit');
          personaMode = 'edit';
          renderOverlay();
        });
      });
      scope.querySelectorAll('[data-pbindchar]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          toggleBindPersonaToChar(btn.getAttribute('data-pbindchar'));
        });
      });
      scope.querySelectorAll('[data-pdefault]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const id = btn.getAttribute('data-pdefault');
          const p = getPersonaState().list.find((x) => x.id === id);
          if (p) setPersonaDefault(p.id, p.name);
        });
      });
      scope.querySelectorAll('[data-pick-persona]').forEach((card) => {
        card.addEventListener('click', () => {
          const id = card.getAttribute('data-pick-persona');
          const p = getPersonaState().list.find((x) => x.id === id);
          if (p) switchPersona(p);
        });
      });
    }

    function buildWiEntriesListHtml() {
      if (wiEntriesLoading) return '<div class="empty-box">正在加载世界书条目…</div>';
      if (wiEntriesError) return `<div class="empty-box" style="color:#fca5a5;">${escHtml(wiEntriesError)}</div>`;
      if (!wiEntriesData || !wiEntriesData.entries) return '<div class="empty-box">该世界书暂无条目</div>';

      const entriesObj = wiEntriesData.entries;
      const keys = Object.keys(entriesObj);
      const kw = wiEntriesSearch.trim().toLowerCase();
      const rows = keys.map((k) => ({ key: k, e: entriesObj[k] }))
        .filter(({ e }) => {
          if (!e) return false;
          if (!kw) return true;
          const hay = [
            e.comment || '',
            Array.isArray(e.key) ? e.key.join(' ') : '',
            e.content || ''
          ].join(' ').toLowerCase();
          return hay.includes(kw);
        })
        .sort((a, b) => Number(!!a.e.disable) - Number(!!b.e.disable));

      if (!rows.length) return '<div class="empty-box">没有匹配的条目</div>';

      return rows.map(({ key, e }) => {
        const title = e.comment || (Array.isArray(e.key) && e.key.length ? e.key.slice(0, 3).join(', ') : `条目 #${key}`);
        const kwText = Array.isArray(e.key) && e.key.length ? e.key.join(' / ') : '无触发词';
        const isOpenBody = wiExpandedEntryUid === key;
        const charLen = String(e.content || '').length;
        return `
          <div class="entry-card">
            <div class="entry-top">
              <div class="row-click-area" data-toggle-ebody="${escHtml(key)}">
                <div class="entry-name">${escHtml(title)}</div>
                <div class="entry-keys">${escHtml(kwText)} · ~${Math.round(charLen * 0.65)} tok</div>
              </div>
              <div class="row-right">
                <button type="button" class="scope-pill ${e.constant ? 'blue' : 'green'}" data-toggle-const="${escHtml(key)}" title="点击切换蓝灯/绿灯">${e.constant ? '蓝灯' : '绿灯'}</button>
                <button type="button" class="switch ${!e.disable ? 'on' : ''}" data-toggle-entry="${escHtml(key)}" aria-label="开关条目"></button>
              </div>
            </div>
            ${isOpenBody ? `<div class="entry-body">${escHtml(e.content || '（空内容）')}</div>` : ''}
          </div>
        `;
      }).join('');
    }

    function updateWiEntriesListOnly() {
      const mount = shadow && shadow.querySelector('#wi-entries-mount');
      if (!mount) return;
      mount.innerHTML = buildWiEntriesListHtml();
      mount.querySelectorAll('[data-toggle-entry]').forEach((sw) => {
        sw.addEventListener('click', (e) => {
          e.stopPropagation();
          toggleWorldEntry(sw.getAttribute('data-toggle-entry'));
        });
      });
      mount.querySelectorAll('[data-toggle-const]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          toggleWorldEntryConstant(btn.getAttribute('data-toggle-const'));
        });
      });
      mount.querySelectorAll('[data-toggle-ebody]').forEach((el) => {
        el.addEventListener('click', () => {
          const k = el.getAttribute('data-toggle-ebody');
          wiExpandedEntryUid = wiExpandedEntryUid === k ? null : k;
          updateWiEntriesListOnly();
        });
      });
    }

    function buildGreetingsModalListHtml() {
      const st = getGreetingState();
      const kw = overlaySearch.trim().toLowerCase();
      const items = st.list.map((txt, idx) => ({ idx, txt, snip: extractGreetingSnippet(txt) }))
        .filter((x) => !kw || x.txt.toLowerCase().includes(kw) || String(x.idx + 1).includes(kw));

      if (!items.length) return '<div class="empty-box">没有匹配的开场白</div>';
      return items.map((x) => `
        <button type="button" class="gr-item ${x.idx === st.index ? 'active' : ''}" data-jump-greet="${x.idx}">
          <div class="gr-item-head">
            <span>开场白 #${x.idx + 1}${x.idx === st.index ? ' · 当前' : ''}</span>
            <span style="color:var(--dim);font-weight:400;">${x.txt.length} 字</span>
          </div>
          <div class="gr-item-txt">${escHtml(x.snip)}</div>
        </button>
      `).join('');
    }

    function updateGreetingsModalListOnly() {
      const mount = shadow && shadow.querySelector('#greetings-list-mount');
      if (!mount) return;
      mount.innerHTML = buildGreetingsModalListHtml();
      mount.querySelectorAll('[data-jump-greet]').forEach((btn) => {
        btn.addEventListener('click', () => {
          jumpToGreeting(Number(btn.getAttribute('data-jump-greet')));
        });
      });
    }

    function renderOverlay() {
      if (!shadow) return;
      const mount = shadow.querySelector('#cc-overlay-mount');
      if (!mount) return;
      if (!activeOverlay) { mount.innerHTML = ''; return; }
      fitViewport();

      // A. Mufy 居中「人设面具」大弹窗
      if (activeOverlay === 'persona_modal') {
        const pState = getPersonaState();
        if (personaMode === 'list') {
          mount.innerHTML = `
            <div class="modal-veil" data-close-overlay="1">
              <div class="mufy-modal" role="dialog" aria-label="人设面具">
                <div class="mm-head">
                  <div class="mm-title-group">
                    <span class="mm-title">人设面具</span>
                    <span class="mm-cap" id="persona-cap">共 ${pState.list.length} 个</span>
                  </div>
                  <button type="button" class="mm-x" data-close-overlay="1" aria-label="关闭">${SVG.close}</button>
                </div>
                <div class="mm-toolbar">
                  <div class="search-wrap">
                    ${SVG.search.replace('<svg', '<svg class="search-ico"')}
                    <input class="search-inp" id="persona-search-inp" type="text" placeholder="搜索面具" value="${escHtml(overlaySearch)}">
                  </div>
                  <button type="button" class="mm-new-btn" id="persona-new-btn">+ 新建面具</button>
                </div>
                <div class="mm-scroll">
                  <div class="mm-stack">
                    <div class="mm-stack" id="persona-bind-mount">${buildPersonaBindBoxHtml()}</div>
                    <div class="mm-sec">我的面具库</div>
                    <div class="mm-stack" id="persona-cards-mount">${buildPersonaCardsHtml()}</div>
                  </div>
                </div>
                <div class="mm-tip">
                  ${SVG.info}
                  <span>点击卡片切换面具，点右上角 ⋮ 编辑或绑定</span>
                </div>
              </div>
            </div>
          `;

          mount.querySelectorAll('[data-close-overlay]').forEach((el) => {
            el.addEventListener('click', (e) => {
              if (el.classList.contains('modal-veil') && e.target !== el) return;
              activeOverlay = null;
              renderOverlay();
            });
          });
          const sInp = mount.querySelector('#persona-search-inp');
          if (sInp) {
            sInp.addEventListener('input', () => {
              overlaySearch = sInp.value;
              updatePersonaCardsOnly();
            });
          }
          const newBtn = mount.querySelector('#persona-new-btn');
          if (newBtn) {
            newBtn.addEventListener('click', () => {
              personaMode = 'create';
              personaEditId = null;
              renderOverlay();
            });
          }
          const bm = mount.querySelector('#persona-bind-mount');
          if (bm) bindPersonaBindBoxEvents(bm);
          const cm = mount.querySelector('#persona-cards-mount');
          if (cm) bindPersonaCardsEvents(cm);
          return;
        } else {
          const isCreate = personaMode === 'create';
          const target = isCreate
            ? { id: '', name: '', title: '', descOnly: '', directive: '', description: '', position: 0, depth: 2 }
            : (pState.list.find((p) => p.id === personaEditId) || pState.current);
          mount.innerHTML = `
            <div class="modal-veil" data-close-overlay="1">
              <div class="mufy-modal form-mode" role="dialog" aria-label="${isCreate ? '新建面具' : '编辑面具'}">
                <div class="mm-head">
                  <div class="mm-title-group">
                    <span class="mm-title">${isCreate ? '新建面具' : '编辑面具'}</span>
                  </div>
                  <button type="button" class="mini-btn" id="persona-back-list">返回面具库</button>
                </div>
                <div class="mm-scroll">
                  <div class="mm-stack">
                    <div class="field-grid">
                      <div class="field-row">
                        <span class="field-label">角色名字</span>
                        <input class="search-inp" id="pf-name" type="text" placeholder="如：周令竹 / 邵言" value="${escHtml(target.name)}">
                      </div>
                      <div class="field-row">
                        <span class="field-label">备注小字（可选）</span>
                        <input class="search-inp" id="pf-title" type="text" placeholder="如：港风明星 / 老钱" value="${escHtml(target.title)}">
                      </div>
                    </div>
                    <div class="field-row">
                      <span class="field-label">人设描述</span>
                      <textarea class="textarea" id="pf-desc" style="min-height:112px;" placeholder="输入性别、年龄、外貌、性格、身份与关系…">${escHtml(target.descOnly !== undefined ? target.descOnly : target.description)}</textarea>
                    </div>
                    <div class="pf-dir-box">
                      <div class="pf-dir-head">
                        <span class="field-label" style="color:#e6deff;font-weight:600;">✦ 指令区（分区管理）</span>
                        <span class="pf-dir-badge">保存时合并写入人设</span>
                      </div>
                      <textarea class="textarea" id="pf-directive" style="min-height:84px;background:rgba(12,12,18,0.72);" placeholder="写给 AI 的专属指令（如人称、称呼偏好、互动雷点、节奏要求等），实际会以 [人设指令] 自动附在人设末尾一同注入…">${escHtml(target.directive || '')}</textarea>
                    </div>
                    <div class="field-grid">
                      <div class="field-row">
                        <span class="field-label">注入位置</span>
                        <select class="sel" id="pf-pos">
                          <option value="0" ${Number(target.position) === 0 ? 'selected' : ''}>在角色提示词中</option>
                          <option value="2" ${Number(target.position) === 2 ? 'selected' : ''}>在提示词顶部</option>
                          <option value="3" ${Number(target.position) === 3 ? 'selected' : ''}>在提示词底部</option>
                          <option value="4" ${Number(target.position) === 4 ? 'selected' : ''}>按深度插入对话</option>
                          <option value="9" ${Number(target.position) === 9 ? 'selected' : ''}>不注入</option>
                        </select>
                      </div>
                      <div class="field-row">
                        <span class="field-label">插入深度 (Depth)</span>
                        <input class="search-inp" id="pf-depth" type="number" min="0" max="999" value="${escHtml(target.depth)}">
                      </div>
                    </div>
                    <div class="sheet-actions" style="margin-top:6px;">
                      <button type="button" class="mini-btn" id="pf-cancel">取消</button>
                      <button type="button" class="mini-btn primary" id="pf-save">${isCreate ? '创建面具' : '保存修改'}</button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          `;
          mount.querySelector('.modal-veil').addEventListener('click', (e) => {
            if (e.target.classList.contains('modal-veil')) { activeOverlay = null; renderOverlay(); }
          });
          const backFn = () => { personaMode = 'list'; renderOverlay(); };
          mount.querySelector('#persona-back-list').addEventListener('click', backFn);
          mount.querySelector('#pf-cancel').addEventListener('click', backFn);
          mount.querySelector('#pf-save').addEventListener('click', () => {
            savePersonaItem(isCreate ? 'create' : 'edit', target.id, {
              name: mount.querySelector('#pf-name').value,
              title: mount.querySelector('#pf-title').value,
              descOnly: mount.querySelector('#pf-desc').value,
              directive: mount.querySelector('#pf-directive').value,
              position: mount.querySelector('#pf-pos').value,
              depth: mount.querySelector('#pf-depth').value
            });
          });
          return;
        }
      }

      // B. 世界书内部条目管理弹窗
      if (activeOverlay === 'wi_entries') {
        const total = wiEntriesData && wiEntriesData.entries ? Object.keys(wiEntriesData.entries).length : 0;
        mount.innerHTML = `
          <div class="modal-veil" data-close-overlay="1">
            <div class="mufy-modal" role="dialog" aria-label="世界书条目">
              <div class="mm-head">
                <div class="mm-title-group">
                  <span class="mm-title" style="font-size:15.5px;">${escHtml(wiEntriesBook)}</span>
                  <span class="mm-cap" id="wi-modal-cap">${total ? `${total} 条` : ''}</span>
                </div>
                <button type="button" class="mm-x" data-close-overlay="1" aria-label="关闭">${SVG.close}</button>
              </div>
              <div class="mm-toolbar">
                <div class="search-wrap">
                  ${SVG.search.replace('<svg', '<svg class="search-ico"')}
                  <input class="search-inp" id="wi-entry-search" type="text" placeholder="搜索条目名、关键词或内容…" value="${escHtml(wiEntriesSearch)}">
                </div>
              </div>
              <div class="mm-scroll">
                <div class="mm-stack" id="wi-entries-mount">${buildWiEntriesListHtml()}</div>
              </div>
              <div class="mm-tip">
                ${SVG.info}
                <span>点条目展开正文，点蓝/绿灯切常驻，开关实时保存</span>
              </div>
            </div>
          </div>
        `;
        mount.querySelectorAll('[data-close-overlay]').forEach((el) => {
          el.addEventListener('click', (e) => {
            if (el.classList.contains('modal-veil') && e.target !== el) return;
            activeOverlay = null;
            renderOverlay();
          });
        });
        const inp = mount.querySelector('#wi-entry-search');
        if (inp) {
          inp.addEventListener('input', () => {
            wiEntriesSearch = inp.value;
            updateWiEntriesListOnly();
          });
        }
        updateWiEntriesListOnly();
        return;
      }

      // C. 开场白全目录跳选弹窗
      if (activeOverlay === 'greetings_modal') {
        const st = getGreetingState();
        mount.innerHTML = `
          <div class="modal-veil" data-close-overlay="1">
            <div class="mufy-modal" role="dialog" aria-label="开场白目录">
              <div class="mm-head">
                <div class="mm-title-group">
                  <span class="mm-title">开场白目录</span>
                  <span class="mm-cap">${st.index + 1} / ${st.count}</span>
                </div>
                <button type="button" class="mm-x" data-close-overlay="1" aria-label="关闭">${SVG.close}</button>
              </div>
              <div class="mm-toolbar">
                <div class="search-wrap">
                  ${SVG.search.replace('<svg', '<svg class="search-ico"')}
                  <input class="search-inp" id="greet-dir-search" type="text" placeholder="搜索序号或开场白关键词…" value="${escHtml(overlaySearch)}">
                </div>
              </div>
              <div class="mm-scroll">
                <div class="mm-stack" id="greetings-list-mount">${buildGreetingsModalListHtml()}</div>
              </div>
              <div class="mm-tip">
                ${SVG.info}
                <span>${st.canSwitch ? '点击任意一条立即切换开场白' : '当前已有后续楼层，开启新对话后可直跳'}</span>
              </div>
            </div>
          </div>
        `;
        mount.querySelectorAll('[data-close-overlay]').forEach((el) => {
          el.addEventListener('click', (e) => {
            if (el.classList.contains('modal-veil') && e.target !== el) return;
            activeOverlay = null;
            renderOverlay();
          });
        });
        const inp = mount.querySelector('#greet-dir-search');
        if (inp) {
          inp.addEventListener('input', () => {
            overlaySearch = inp.value;
            updateGreetingsModalListOnly();
          });
        }
        updateGreetingsModalListOnly();
        return;
      }


      // C2. 对话预设右侧滑出侧边栏（预设条目分组开关 + 快速切换预设）
      if (activeOverlay === 'preset') {
        const readPresetEntries = () => {
          const ctx = getSTContext();
          const ccs = (ctx && ctx.chatCompletionSettings) || {};
          const promptsArr = Array.isArray(ccs.prompts) ? ccs.prompts : [];
          const pMap = new Map(promptsArr.map((p) => [p && p.identifier, p]));

          // 读取分组映射（支持柏宝箱 baibaiToolkit.presetPromptGroups 与 entryGrouping）
          const groupMeta = [];
          const idToGroup = new Map();
          const ext = (ccs.extensions && typeof ccs.extensions === 'object') ? ccs.extensions : {};
          const bb = ext.baibaiToolkit && ext.baibaiToolkit.presetPromptGroups;
          if (bb && Array.isArray(bb.groups) && bb.groups.length && bb.prompts) {
            bb.groups.slice().sort((a, b) => (a.order || 0) - (b.order || 0)).forEach((g) => {
              groupMeta.push({ id: g.id, name: g.name || '未命名分组' });
            });
            Object.keys(bb.prompts).forEach((pid) => {
              if (bb.prompts[pid] && bb.prompts[pid].groupId) idToGroup.set(pid, bb.prompts[pid].groupId);
            });
          } else if (Array.isArray(ext.entryGrouping) && ext.entryGrouping.length) {
            ext.entryGrouping.forEach((g) => {
              groupMeta.push({ id: g.id, name: g.name || '未命名分组' });
              if (Array.isArray(g.memberIdentifiers)) {
                g.memberIdentifiers.forEach((pid) => idToGroup.set(pid, g.id));
              }
            });
          }

          // 优先读取 ST 原生 #completion_prompt_manager_list DOM（可 100% 同步点击开关）
          const domLis = Array.from(D.querySelectorAll('#completion_prompt_manager_list li.completion_prompt_manager_prompt'));
          const items = [];
          if (domLis.length) {
            domLis.forEach((li) => {
              const id = li.getAttribute('data-pm-identifier') || '';
              if (!id) return;
              const pObj = pMap.get(id);
              const nameEl = li.querySelector('.completion_prompt_manager_prompt_name a, .completion_prompt_manager_prompt_name');
              const tokEl = li.querySelector('.completion_prompt_manager_prompt_tokens');
              const togBtn = li.querySelector('.prompt-manager-toggle-action');
              const enabled = togBtn
                ? togBtn.classList.contains('fa-toggle-on')
                : !li.classList.contains('completion_prompt_manager_prompt_disabled');
              const name = (nameEl ? nameEl.textContent.trim() : '') || (pObj && pObj.name) || id;
              // 跳过纯装饰分割条
              if (/^[╭╰]──/.test(name)) return;
              items.push({
                id,
                name,
                tokens: tokEl ? tokEl.textContent.trim() : '',
                enabled,
                marker: Boolean(pObj && pObj.marker),
                groupId: idToGroup.get(id) || '__ungrouped__',
                domToggle: togBtn || null,
              });
            });
          } else {
            // 兜底：从 chatCompletionSettings.prompt_order 读取
            const orders = Array.isArray(ccs.prompt_order) ? ccs.prompt_order : [];
            const ordObj = orders.find((o) => o && o.character_id === 100001) || orders.find((o) => o && o.character_id === 100000) || orders[0];
            const ordList = (ordObj && Array.isArray(ordObj.order)) ? ordObj.order : [];
            ordList.forEach((entry) => {
              if (!entry || !entry.identifier) return;
              const pObj = pMap.get(entry.identifier);
              const name = (pObj && pObj.name) || entry.identifier;
              if (/^[╭╰]──/.test(name)) return;
              items.push({
                id: entry.identifier,
                name,
                tokens: '',
                enabled: entry.enabled !== false,
                marker: Boolean(pObj && pObj.marker),
                groupId: idToGroup.get(entry.identifier) || '__ungrouped__',
                domToggle: null,
              });
            });
          }

          return { items, groupMeta };
        };

        const togglePresetPromptItem = (item) => {
          if (item.domToggle) {
            item.domToggle.click();
            return true;
          }
          const ctx = getSTContext();
          const ccs = ctx && ctx.chatCompletionSettings;
          if (!ccs || !Array.isArray(ccs.prompt_order)) return false;
          let changed = false;
          ccs.prompt_order.forEach((ordObj) => {
            if (!ordObj || !Array.isArray(ordObj.order)) return;
            const found = ordObj.order.find((e) => e && e.identifier === item.id);
            if (found) { found.enabled = !item.enabled; changed = true; }
          });
          if (changed && typeof ctx.saveSettingsDebounced === 'function') ctx.saveSettingsDebounced();
          return changed;
        };

        const paintPresetSidebar = () => {
          const curPresetName = getCurrentPresetName();
          const sel = getPresetSelect();
          const presetOpts = sel ? Array.from(sel.options).filter((o) => o.value || o.textContent.trim()) : [];
          const { items, groupMeta } = readPresetEntries();
          const enabledCnt = items.filter((x) => x.enabled).length;
          const kw = overlaySearch.trim().toLowerCase();

          let listHtml = '';
          if (presetSideTab === 'switch') {
            const filtered = kw ? presetOpts.filter((o) => o.textContent.toLowerCase().includes(kw)) : presetOpts;
            listHtml = filtered.length
              ? filtered.map((o) => {
                  const on = sel.value === o.value;
                  return `<button type="button" class="opt-item ${on ? 'active' : ''}" data-pick-preset="${escHtml(o.value)}"><span>${escHtml(o.textContent.trim())}</span><span>${on ? '✓' : ''}</span></button>`;
                }).join('')
              : '<div class="empty-box">未找到匹配的对话预设</div>';
          } else {
            const filteredItems = kw ? items.filter((x) => x.name.toLowerCase().includes(kw)) : items;
            if (!filteredItems.length) {
              listHtml = `<div class="empty-box">${items.length ? '没有找到匹配的预设条目' : '未读取到当前预设条目<br><small style="opacity:0.75;">可点右上角「原生预设页」打开一次后自动同步</small>'}</div>`;
            } else if (groupMeta.length && !kw) {
              const byGroup = new Map();
              groupMeta.forEach((g) => byGroup.set(g.id, { id: g.id, name: g.name, items: [] }));
              byGroup.set('__ungrouped__', { id: '__ungrouped__', name: '其他条目', items: [] });
              filteredItems.forEach((it) => {
                const bucket = byGroup.get(it.groupId) || byGroup.get('__ungrouped__');
                bucket.items.push(it);
              });
              listHtml = Array.from(byGroup.values()).filter((g) => g.items.length > 0).map((g) => {
                const onCnt = g.items.filter((x) => x.enabled).length;
                const collapsed = presetCollapsedGroups.has(g.id);
                return `
                  <div class="ps-group">
                    <button type="button" class="ps-group-head" data-ps-grp="${escHtml(g.id)}">
                      <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${collapsed ? '▸' : '▾'} ${escHtml(g.name)}</span>
                      <span class="ps-group-cnt">${onCnt}/${g.items.length}</span>
                    </button>
                    ${collapsed ? '' : `
                      <div class="ps-group-body">
                        ${g.items.map((it) => `
                          <div class="ps-row ${it.enabled ? '' : 'off'}">
                            <div class="ps-row-main">
                              <div class="ps-row-name">${escHtml(it.name)}</div>
                              ${it.tokens || it.marker ? `<div class="ps-row-sub">${it.marker ? '系统槽位' : ''}${it.marker && it.tokens ? ' · ' : ''}${it.tokens ? escHtml(it.tokens) + ' tok' : ''}</div>` : ''}
                            </div>
                            <button type="button" class="switch ${it.enabled ? 'on' : ''}" data-ps-tog="${escHtml(it.id)}" aria-label="开关条目"></button>
                          </div>
                        `).join('')}
                      </div>
                    `}
                  </div>
                `;
              }).join('');
            } else {
              listHtml = `<div class="ps-group"><div class="ps-group-body">${filteredItems.map((it) => `
                <div class="ps-row ${it.enabled ? '' : 'off'}">
                  <div class="ps-row-main">
                    <div class="ps-row-name">${escHtml(it.name)}</div>
                    ${it.tokens || it.marker ? `<div class="ps-row-sub">${it.marker ? '系统槽位' : ''}${it.marker && it.tokens ? ' · ' : ''}${it.tokens ? escHtml(it.tokens) + ' tok' : ''}</div>` : ''}
                  </div>
                  <button type="button" class="switch ${it.enabled ? 'on' : ''}" data-ps-tog="${escHtml(it.id)}" aria-label="开关条目"></button>
                </div>
              `).join('')}</div></div>`;
            }
          }

          const prevScroll = mount.querySelector('.side-scroll') ? mount.querySelector('.side-scroll').scrollTop : 0;
          mount.innerHTML = `
            <div class="side-veil" data-close-overlay="1">
              <aside class="side-drawer" role="dialog" aria-label="对话预设侧边栏">
                <div class="side-head">
                  <div style="min-width:0;">
                    <div class="sheet-title">对话预设侧边栏</div>
                    <div style="font-size:11px;color:var(--dim);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">当前：${escHtml(curPresetName)} · 已开 ${enabledCnt}/${items.length}</div>
                  </div>
                  <div style="display:flex;align-items:center;gap:5px;flex-shrink:0;">
                    <button type="button" class="mini-btn" id="ps-open-native">原生页 ›</button>
                    <button type="button" class="mm-x" data-close-overlay="1" aria-label="关闭">${SVG.close}</button>
                  </div>
                </div>
                <div class="side-tabs">
                  <button type="button" class="side-tab-btn ${presetSideTab === 'entries' ? 'active' : ''}" data-pstab="entries">条目开关 (${enabledCnt})</button>
                  <button type="button" class="side-tab-btn ${presetSideTab === 'switch' ? 'active' : ''}" data-pstab="switch">切换预设 (${presetOpts.length})</button>
                </div>
                <div class="side-bar">
                  <div class="search-wrap">
                    ${SVG.search.replace('<svg', '<svg class="search-ico"')}
                    <input class="search-inp" id="ps-search" type="text" placeholder="${presetSideTab === 'switch' ? '搜索预设名称…' : '搜索预设条目（如：文风、亲密、小剧场）…'}" value="${escHtml(overlaySearch)}">
                  </div>
                </div>
                <div class="side-scroll">${listHtml}</div>
              </aside>
            </div>
          `;
          const newScroll = mount.querySelector('.side-scroll');
          if (newScroll && prevScroll) newScroll.scrollTop = prevScroll;

          mount.querySelectorAll('[data-close-overlay]').forEach((el) => {
            el.addEventListener('click', (e) => {
              if (el.classList.contains('side-veil') && e.target !== el) return;
              activeOverlay = null;
              renderOverlay();
            });
          });
          mount.querySelector('#ps-open-native').addEventListener('click', () => openNativeDrawer('ai'));
          mount.querySelectorAll('[data-pstab]').forEach((b) => {
            b.addEventListener('click', () => {
              presetSideTab = b.getAttribute('data-pstab');
              overlaySearch = '';
              paintPresetSidebar();
            });
          });
          const sInp = mount.querySelector('#ps-search');
          if (sInp) {
            sInp.addEventListener('input', () => {
              overlaySearch = sInp.value;
              const pos = sInp.selectionStart;
              paintPresetSidebar();
              const nxt = mount.querySelector('#ps-search');
              if (nxt) { nxt.focus(); try { nxt.setSelectionRange(pos, pos); } catch (_) {} }
            });
          }
          mount.querySelectorAll('[data-ps-grp]').forEach((b) => {
            b.addEventListener('click', () => {
              const gid = b.getAttribute('data-ps-grp');
              if (presetCollapsedGroups.has(gid)) presetCollapsedGroups.delete(gid);
              else presetCollapsedGroups.add(gid);
              paintPresetSidebar();
            });
          });
          mount.querySelectorAll('[data-ps-tog]').forEach((sw) => {
            sw.addEventListener('click', () => {
              const pid = sw.getAttribute('data-ps-tog');
              const found = items.find((x) => x.id === pid);
              if (!found) return;
              if (togglePresetPromptItem(found)) {
                P.setTimeout(() => paintPresetSidebar(), 60);
              }
            });
          });
          mount.querySelectorAll('[data-pick-preset]').forEach((btn) => {
            btn.addEventListener('click', () => {
              triggerSTInput(sel, btn.getAttribute('data-pick-preset'));
              showToast('已切换预设');
              P.setTimeout(() => {
                if (prefs.activeTab === 'control') renderTabContent(false);
                paintPresetSidebar();
              }, 220);
            });
          });
        };

        paintPresetSidebar();
        return;
      }

      // D. 底部 Sheet 弹层（模型 / 预设 / 作者注释 / 隐藏楼层 / 新对话确认 / 正则详情）
      let title = '';
      let bodyHtml = '';
      let isTallList = false;

      if (activeOverlay === 'model') {
        title = '切换 API / 模型';
        isTallList = true;
        const profileSel = D.getElementById('connection_profiles');
        const { el: modelSel, src } = getActiveModelSelect();
        const customInp = D.getElementById('custom_model_id');
        const profiles = profileSel ? Array.from(profileSel.options).filter((o) => o.value && o.textContent.trim()) : [];
        const models = modelSel ? Array.from(modelSel.options).filter((o) => o.value || o.textContent.trim()) : [];

        if (profiles.length) {
          bodyHtml += '<div class="field-label">连接配置 (Connection Profiles)</div>';
          profiles.forEach((o) => {
            const on = profileSel.value === o.value;
            bodyHtml += `<button type="button" class="opt-item ${on ? 'active' : ''}" data-pick-profile="${escHtml(o.value)}"><span>${escHtml(o.textContent.trim())}</span><span>${on ? '✓' : ''}</span></button>`;
          });
        }
        if (src === 'custom' && customInp) {
          bodyHtml += `
            <div class="field-label">自定义模型 ID</div>
            <div class="cmd-runner">
              <input class="search-inp" id="sheet-custom-model" type="text" value="${escHtml(customInp.value)}" placeholder="输入模型名">
              <button type="button" class="mini-btn primary" id="sheet-apply-custom" style="height:36px;">应用</button>
            </div>
          `;
        }
        if (models.length) {
          bodyHtml += '<div class="field-label">当前渠道模型列表</div>';
          if (models.length > 8) {
            bodyHtml += `<div class="search-wrap">${SVG.search.replace('<svg', '<svg class="search-ico"')}<input class="search-inp" id="sheet-model-search" type="text" placeholder="搜索模型名称…" value="${escHtml(overlaySearch)}"></div>`;
          }
          bodyHtml += '<div class="sheet-stack" id="sheet-models-mount"></div>';
        }
        bodyHtml += '<button type="button" class="mini-btn" id="sheet-open-api" style="height:38px;">打开完整 API 连接设置 ›</button>';
      } else if (activeOverlay === 'preset') {
        title = '切换对话预设';
        isTallList = true;
        const sel = getPresetSelect();
        const opts = sel ? Array.from(sel.options).filter((o) => o.value || o.textContent.trim()) : [];
        if (opts.length > 8) {
          bodyHtml += `<div class="search-wrap">${SVG.search.replace('<svg', '<svg class="search-ico"')}<input class="search-inp" id="sheet-preset-search" type="text" placeholder="搜索预设…" value="${escHtml(overlaySearch)}"></div>`;
        }
        bodyHtml += '<div class="sheet-stack" id="sheet-presets-mount"></div>';
      } else if (activeOverlay === 'an') {
        title = "作者注释 (Author's Note)";
        const an = getAuthorNoteState();
        bodyHtml = `
          <div class="field-row">
            <span class="field-label">注释内容（自动随对话注入）</span>
            <textarea class="textarea" id="an-prompt-inp" placeholder="输入剧情走向、文风提醒或临时设定…">${escHtml(an.prompt)}</textarea>
          </div>
          <div class="field-grid">
            <div class="field-row">
              <span class="field-label">注入深度 (Depth)</span>
              <input class="search-inp" id="an-depth-inp" type="number" min="0" max="999" value="${escHtml(an.depth)}">
            </div>
            <div class="field-row">
              <span class="field-label">注入频率 (Freq)</span>
              <input class="search-inp" id="an-freq-inp" type="number" min="0" max="99" value="${escHtml(an.freq)}">
            </div>
          </div>
          <div class="sheet-actions">
            <button type="button" class="mini-btn" data-close-overlay="1">取消</button>
            <button type="button" class="mini-btn primary" id="an-save-btn">保存注释</button>
          </div>
        `;
      } else if (activeOverlay === 'hide') {
        const meta = getCharMeta();
        const maxFloor = Math.max(0, meta.mesCount - 1);
        title = '批量隐藏 / 恢复楼层';
        bodyHtml = `
          <div class="field-label">当前共 ${meta.mesCount} 楼（索引 0 ~ ${maxFloor}），已隐藏 ${meta.hiddenCount} 楼</div>
          <div class="field-row">
            <span class="field-label">楼层范围（如 0-10 或 5）</span>
            <input class="search-inp" id="hide-range-inp" type="text" placeholder="例如：0-${Math.max(0, maxFloor - 5)}" value="${maxFloor > 6 ? `0-${maxFloor - 5}` : ''}">
          </div>
          <div class="sheet-actions">
            <button type="button" class="mini-btn primary" id="do-hide-range">隐藏该范围</button>
            <button type="button" class="mini-btn" id="do-unhide-range">恢复该范围</button>
          </div>
          <button type="button" class="mini-btn" id="do-unhide-all" style="height:38px;">恢复全部已隐藏楼层</button>
        `;
      } else if (activeOverlay === 'confirm_new') {
        title = '开启新对话';
        bodyHtml = `
          <div class="field-label" style="line-height:1.6;">当前聊天会自动保存在历史记录中，确定要开启一段全新对话吗？</div>
          <div class="sheet-actions">
            <button type="button" class="mini-btn" data-close-overlay="1">取消</button>
            <button type="button" class="mini-btn primary" id="confirm-new-chat-btn">确认开启</button>
          </div>
        `;
      } else if (activeOverlay === 'rx_detail' && rxDetailItem) {
        const r = rxDetailItem;
        title = r.name;
        bodyHtml = `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <span class="scope-pill ${r.scope === '角色' ? 'char' : ''}">${r.scope}正则${r.markdownOnly ? ' · 仅显示层' : ''}${r.promptOnly ? ' · 仅提示词' : ''}</span>
            <button type="button" class="mini-btn ${r.enabled ? 'primary' : ''}" id="rx-detail-toggle">${r.enabled ? '当前：已启用（点击停用）' : '当前：已停用（点击启用）'}</button>
          </div>
          <div class="field-row">
            <span class="field-label">查找正则 (Find Regex)</span>
            <div class="code-box">${escHtml(r.findRegex || '（未能读取规则源码，可前往酒馆扩展页查看）')}</div>
          </div>
          <div class="field-row">
            <span class="field-label">替换为 (Replace With)</span>
            <div class="code-box">${escHtml(r.replaceString || '（空 / 删除匹配内容）')}</div>
          </div>
          <button type="button" class="mini-btn" id="rx-detail-open-native" style="height:38px;">前往酒馆完整正则编辑器 ›</button>
        `;
      }

      mount.innerHTML = `
        <div class="sheet-veil" data-close-overlay="1">
          <div class="sheet ${isTallList ? 'tall-list' : ''}" role="dialog" aria-label="${escHtml(title)}">
            <div class="sheet-head">
              <div class="sheet-title">${escHtml(title)}</div>
              <button type="button" class="mini-btn" data-close-overlay="1">关闭</button>
            </div>
            <div class="sheet-body">
              <div class="sheet-stack">${bodyHtml}</div>
            </div>
          </div>
        </div>
      `;

      mount.querySelectorAll('[data-close-overlay]').forEach((el) => {
        el.addEventListener('click', (e) => {
          if (el.classList.contains('sheet-veil') && e.target !== el) return;
          activeOverlay = null;
          renderOverlay();
        });
      });

      if (activeOverlay === 'model') {
        const paintModels = () => {
          const mm = mount.querySelector('#sheet-models-mount');
          if (!mm) return;
          const { el: modelSel, src } = getActiveModelSelect();
          const models = modelSel ? Array.from(modelSel.options).filter((o) => o.value || o.textContent.trim()) : [];
          const kw = overlaySearch.trim().toLowerCase();
          const filtered = kw ? models.filter((o) => (o.textContent + ' ' + o.value).toLowerCase().includes(kw)) : models;
          mm.innerHTML = filtered.length
            ? filtered.slice(0, 100).map((o) => {
                const on = modelSel.value === o.value;
                const clean = (o.textContent.trim() || o.value).replace(/^models\//i, '');
                return `<button type="button" class="opt-item ${on ? 'active' : ''}" data-pick-model="${escHtml(o.value)}"><span>${escHtml(clean)}</span><span>${on ? '✓' : ''}</span></button>`;
              }).join('')
            : '<div class="empty-box">未找到匹配模型</div>';
          mm.querySelectorAll('[data-pick-model]').forEach((btn) => {
            btn.addEventListener('click', () => {
              const v = btn.getAttribute('data-pick-model');
              triggerSTInput(modelSel, v);
              if (src === 'custom') {
                const c = D.getElementById('custom_model_id');
                if (c) triggerSTInput(c, v);
              }
              activeOverlay = null;
              renderOverlay();
              P.setTimeout(() => { if (prefs.activeTab === 'control') renderTabContent(false); showToast('已切换模型'); }, 160);
            });
          });
        };
        paintModels();
        const ms = mount.querySelector('#sheet-model-search');
        if (ms) ms.addEventListener('input', () => { overlaySearch = ms.value; paintModels(); });

        mount.querySelectorAll('[data-pick-profile]').forEach((btn) => {
          btn.addEventListener('click', () => {
            triggerSTInput(D.getElementById('connection_profiles'), btn.getAttribute('data-pick-profile'));
            activeOverlay = null;
            renderOverlay();
            P.setTimeout(() => { if (prefs.activeTab === 'control') renderTabContent(false); showToast('已切换连接配置'); }, 180);
          });
        });
        const applyCustom = mount.querySelector('#sheet-apply-custom');
        if (applyCustom) {
          applyCustom.addEventListener('click', () => {
            const inp = mount.querySelector('#sheet-custom-model');
            const c = D.getElementById('custom_model_id');
            if (inp && c) {
              triggerSTInput(c, inp.value.trim());
              activeOverlay = null;
              renderOverlay();
              P.setTimeout(() => { if (prefs.activeTab === 'control') renderTabContent(false); showToast('已应用自定义模型'); }, 140);
            }
          });
        }
        const openApi = mount.querySelector('#sheet-open-api');
        if (openApi) openApi.addEventListener('click', () => openNativeDrawer('api'));
      } else if (activeOverlay === 'preset') {
        const paintPresets = () => {
          const pm = mount.querySelector('#sheet-presets-mount');
          if (!pm) return;
          const sel = getPresetSelect();
          const opts = sel ? Array.from(sel.options).filter((o) => o.value || o.textContent.trim()) : [];
          const kw = overlaySearch.trim().toLowerCase();
          const filtered = kw ? opts.filter((o) => o.textContent.toLowerCase().includes(kw)) : opts;
          pm.innerHTML = filtered.length
            ? filtered.map((o) => {
                const on = sel.value === o.value;
                return `<button type="button" class="opt-item ${on ? 'active' : ''}" data-pick-preset="${escHtml(o.value)}"><span>${escHtml(o.textContent.trim())}</span><span>${on ? '✓' : ''}</span></button>`;
              }).join('')
            : '<div class="empty-box">未检测到可用预设</div>';
          pm.querySelectorAll('[data-pick-preset]').forEach((btn) => {
            btn.addEventListener('click', () => {
              triggerSTInput(sel, btn.getAttribute('data-pick-preset'));
              activeOverlay = null;
              renderOverlay();
              P.setTimeout(() => { if (prefs.activeTab === 'control') renderTabContent(false); showToast('已切换预设'); }, 160);
            });
          });
        };
        paintPresets();
        const ps = mount.querySelector('#sheet-preset-search');
        if (ps) ps.addEventListener('input', () => { overlaySearch = ps.value; paintPresets(); });
      } else if (activeOverlay === 'an') {
        mount.querySelector('#an-save-btn').addEventListener('click', () => {
          saveAuthorNote(
            mount.querySelector('#an-prompt-inp').value,
            mount.querySelector('#an-depth-inp').value,
            mount.querySelector('#an-freq-inp').value
          );
        });
      } else if (activeOverlay === 'hide') {
        mount.querySelector('#do-hide-range').addEventListener('click', () => {
          const val = mount.querySelector('#hide-range-inp').value.trim();
          if (!val) { showToast('请输入楼层范围，例如 0-10', true); return; }
          runSlashCommand(`/hide ${val}`).then(() => {
            activeOverlay = null; renderOverlay();
            P.setTimeout(() => { updateHeaderBadges(); if (prefs.activeTab === 'control') renderTabContent(false); showToast(`已隐藏楼层 ${val}`); }, 160);
          });
        });
        mount.querySelector('#do-unhide-range').addEventListener('click', () => {
          const val = mount.querySelector('#hide-range-inp').value.trim();
          if (!val) { showToast('请输入楼层范围，例如 0-10', true); return; }
          runSlashCommand(`/unhide ${val}`).then(() => {
            activeOverlay = null; renderOverlay();
            P.setTimeout(() => { updateHeaderBadges(); if (prefs.activeTab === 'control') renderTabContent(false); showToast(`已恢复楼层 ${val}`); }, 160);
          });
        });
        mount.querySelector('#do-unhide-all').addEventListener('click', () => {
          runSlashCommand('/unhide 0-99999').then(() => {
            activeOverlay = null; renderOverlay();
            P.setTimeout(() => { updateHeaderBadges(); if (prefs.activeTab === 'control') renderTabContent(false); showToast('已恢复全部楼层'); }, 160);
          });
        });
      } else if (activeOverlay === 'confirm_new') {
        mount.querySelector('#confirm-new-chat-btn').addEventListener('click', () => {
          activeOverlay = null;
          closePanel();
          P.setTimeout(() => {
            const btn = D.getElementById('option_start_new_chat');
            if (btn) btn.click();
            else runSlashCommand('/newchat');
          }, 40);
        });
      } else if (activeOverlay === 'rx_detail' && rxDetailItem) {
        mount.querySelector('#rx-detail-toggle').addEventListener('click', () => {
          toggleRegexScript(rxDetailItem.containerId, rxDetailItem.idx);
          rxDetailItem.enabled = !rxDetailItem.enabled;
          const btn = mount.querySelector('#rx-detail-toggle');
          if (btn) {
            btn.classList.toggle('primary', !!rxDetailItem.enabled);
            btn.textContent = rxDetailItem.enabled ? '当前：已启用（点击停用）' : '当前：已停用（点击启用）';
          }
        });
        mount.querySelector('#rx-detail-open-native').addEventListener('click', () => handleAction('open_regex'));
      }
    }

    // ---------- 14. 持久化骨架挂载 / 打开 / 关闭 ----------
    function syncTopbarBtnVisual() {
      const btn = D.getElementById('mufy-btn-topbar');
      if (!btn) return;
      btn.title = '打开透镜中控台';
      btn.setAttribute('aria-label', '打开透镜中控台');
      btn.classList.toggle('active', isOpen || isNativeTopbarOpen());
    }

    function openPanel() {
      if (dead || isOpen) return;

      ['mufy-bg-host-v43', 'mufy-api-host-v42', 'mufy-studio-host-v42'].forEach((id) => {
        const h = D.getElementById(id);
        if (h) {
          const closeTap = h.shadowRoot && h.shadowRoot.querySelector('[data-close]');
          if (closeTap) closeTap.click();
        }
      });

      isOpen = true;
      activeOverlay = null;
      hostEl = D.createElement('div');
      hostEl.id = HOST_ID;
      D.body.appendChild(hostEl);
      shadow = hostEl.attachShadow({ mode: 'open' });

      shadow.innerHTML = `
        <style>${SHADOW_CSS}</style>
        <div class="root ${prefs.oledMode ? 'oled' : ''}" id="cc-root">
          <div class="backdrop" id="cc-backdrop"></div>
          <section class="shell" id="cc-shell" role="dialog" aria-label="透镜中控台">
            <div class="toast-wrap" id="cc-toast-wrap"></div>
            <header class="header">
              <div class="head-top">
                <button type="button" class="back-btn" id="cc-back" title="返回聊天" aria-label="返回聊天">${SVG.back}</button>
                <div class="head-info">
                  <div class="char-title" id="cc-char-title"></div>
                  <div class="char-sub" id="cc-char-sub"></div>
                </div>
                <button type="button" class="style-pill" id="cc-open-style" title="打开透镜外观样式">${SVG.spark}<span>样式</span></button>
              </div>
              <div class="meta-badges" id="cc-header-badges"></div>
            </header>

            <div class="seg-wrap">
              <div class="seg" role="tablist">
                <button type="button" class="seg-btn ${prefs.activeTab === 'control' ? 'active' : ''}" data-tab="control" role="tab">总控</button>
                <button type="button" class="seg-btn ${prefs.activeTab === 'world' ? 'active' : ''}" data-tab="world" role="tab">世界与正则</button>
                <button type="button" class="seg-btn ${prefs.activeTab === 'settings' ? 'active' : ''}" data-tab="settings" role="tab">设置</button>
              </div>
            </div>

            <div class="content" id="cc-content">
              <div class="content-inner" id="cc-content-inner"></div>
            </div>
            <div id="cc-overlay-mount"></div>
          </section>
        </div>
      `;

      fitViewport();

      shadow.querySelector('#cc-backdrop').addEventListener('click', closePanel);
      shadow.querySelector('#cc-back').addEventListener('click', closePanel);
      shadow.querySelector('#cc-open-style').addEventListener('click', openLensStyleStudio);
      shadow.querySelectorAll('.seg-btn[data-tab]').forEach((btn) => {
        btn.addEventListener('click', () => switchTab(btn.getAttribute('data-tab')));
      });

      if (P.__lensOS && P.__lensOS.registerShadowRoot) P.__lensOS.registerShadowRoot(shadow);
      updateHeaderBadges();
      renderTabContent(true);
      syncTopbarBtnVisual();
    }

    function closePanel() {
      if (!isOpen) return;
      isOpen = false;
      activeOverlay = null;
      if (toastTimer) { P.clearTimeout(toastTimer); toastTimer = null; }
      toastMsg = '';
      if (hostEl) { hostEl.remove(); hostEl = null; shadow = null; }
      syncTopbarBtnVisual();
    }

    function togglePanel() {
      if (isOpen) closePanel();
      else openPanel();
    }

    // 捕获阶段无侵入接管「透镜」右上角三条杠 (#mufy-btn-topbar)
    bind(D, 'click', (e) => {
      if (dead) return;
      const target = e.target;
      if (!target || typeof target.closest !== 'function') return;
      if (!target.closest('#mufy-btn-topbar')) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      e.stopPropagation();
      togglePanel();
    }, true);

    bind(D, 'click', (e) => {
      const sum = e.target && e.target.closest && e.target.closest('#chat .mes_reasoning_summary');
      if (sum && sum.parentElement) sum.parentElement.dataset.lensUserOpened = '1';
    }, true);

    bind(D, 'keydown', (e) => {
      if (e.key !== 'Escape' || !isOpen) return;
      if (activeOverlay) {
        if (activeOverlay === 'persona_modal' && personaMode !== 'list') {
          personaMode = 'list';
          renderOverlay();
        } else {
          activeOverlay = null;
          renderOverlay();
        }
      } else {
        closePanel();
      }
    });

    let vpRaf = null;
    const onViewportChange = () => {
      if (dead || vpRaf !== null || !isOpen) return;
      vpRaf = P.requestAnimationFrame(() => {
        vpRaf = null;
        fitViewport();
      });
    };
    bind(P, 'resize', onViewportChange);
    bind(P, 'orientationchange', onViewportChange);
    if (P.visualViewport) {
      bind(P.visualViewport, 'resize', onViewportChange);
      bind(P.visualViewport, 'scroll', onViewportChange);
    }

    function mountExtensionsMenu() {
      if (dead || D.getElementById(EXT_BTN_ID)) return;
      const menu = D.querySelector('#extensionsMenu');
      if (!menu) return;
      const item = D.createElement('div');
      item.id = EXT_BTN_ID;
      item.className = 'list-group-item flex-container flexGap5';
      item.tabIndex = 0;
      item.setAttribute('role', 'button');
      item.innerHTML = '<span style="font-size:15px;width:20px;text-align:center;color:#b79eff;">☰</span><span>透镜中控台</span>';
      item.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (P.getComputedStyle(menu).display !== 'none') {
          const btn = D.querySelector('#extensionsMenuButton');
          if (btn) btn.click();
        }
        openPanel();
      });
      menu.appendChild(item);
    }

    const ctx = getSTContext();
    const boundEvents = [];
    if (ctx && ctx.eventSource && ctx.eventTypes) {
      const onSTEvent = () => {
        P.setTimeout(() => {
          if (dead) return;
          applyAutoCollapseCot();
          syncTopbarBtnVisual();
          if (isOpen && !activeOverlay) {
            updateHeaderBadges();
            if (prefs.activeTab === 'world') updateGreetingSectionOnly();
          }
        }, 120);
      };
      ['CHAT_CHANGED', 'MESSAGE_RECEIVED', 'MESSAGE_SWIPED', 'CHARACTER_EDITED', 'CONNECTION_PROFILE_LOADED'].forEach((evName) => {
        const ev = ctx.eventTypes[evName];
        if (ev) {
          ctx.eventSource.on(ev, onSTEvent);
          boundEvents.push([ev, onSTEvent]);
        }
      });
    }

    const timerId = P.setInterval(() => {
      if (dead || D.hidden) return;
      mountExtensionsMenu();
      syncTopbarBtnVisual();
      if (prefs.autoCollapseCot) applyAutoCollapseCot();
    }, 5000);

    function destroy() {
      if (dead) return;
      dead = true;
      P.clearInterval(timerId);
      if (vpRaf !== null) P.cancelAnimationFrame(vpRaf);
      closePanel();
      cleanupFns.forEach((fn) => { try { fn(); } catch (_) {} });
      if (ctx && ctx.eventSource) {
        boundEvents.forEach(([ev, fn]) => {
          try { ctx.eventSource.removeListener(ev, fn); } catch (_) {}
        });
      }
      const s = D.getElementById(HOST_STYLE_ID);
      if (s) s.remove();
      const eb = D.getElementById(EXT_BTN_ID);
      if (eb) eb.remove();
      const topBtn = D.getElementById('mufy-btn-topbar');
      if (topBtn) {
        topBtn.title = '展开/收起酒馆顶部菜单栏';
        topBtn.classList.toggle('active', isNativeTopbarOpen());
      }
      if (P[INSTANCE] && P[INSTANCE].destroy === destroy) delete P[INSTANCE];
    }

    P[INSTANCE] = { destroy, open: openPanel, close: closePanel, toggle: togglePanel };
    bind(window, 'pagehide', (e) => { if (!e.persisted) destroy(); });

    mountExtensionsMenu();
    syncTopbarBtnVisual();
    if (prefs.autoCollapseCot) applyAutoCollapseCot();
  }


  try {
    startLensControlCenter();
  } catch (err) {
    console.error('[Lens OS · ControlCenter] 启动失败:', err);
  }
}
