/* Lens OS Module: 05 自选酒馆菜单选项 (#options ≡ 与 #extensionsMenu 🪄) */
import { getHostWindow, escHtml, notify, openWorkshop } from './shared.js';

const STORAGE_KEY = 'lens_os_menu_customizer_v1';

// 极简常用保留项关键词（中英文兼容）
const MINIMAL_KEEP_OPTIONS = [
  'option_start_new_chat', 'option_select_chat', 'option_close_chat',
  'option_regenerate', 'option_continue', 'option_delete_mes',
  'option_toggle_AN', 'option_impersonate',
];
const MINIMAL_KEEP_EXT_KEYWORDS = [
  'lens-workshop-ext-btn', 'lens-cc-ext-btn', 'lens-fav-ext-btn', 'mufy-ext-menu-v42',
  '附件', '附加文件', 'attach', 'token', '数据库', '变量', '透镜', '千千结',
];

export function initMenuCustomizer() {
  const P = getHostWindow();
  const D = P.document;
  if (!P || !D || !D.body) return null;

  function loadCfg() {
    const def = {
      options: { hidden: [], pinned: [] },
      extensions: { hidden: [], pinned: ['lens-workshop-ext-btn'] },
    };
    try {
      const raw = P.localStorage.getItem(STORAGE_KEY);
      if (!raw) return def;
      const p = JSON.parse(raw);
      return {
        options: {
          hidden: Array.isArray(p?.options?.hidden) ? p.options.hidden : [],
          pinned: Array.isArray(p?.options?.pinned) ? p.options.pinned : [],
        },
        extensions: {
          hidden: Array.isArray(p?.extensions?.hidden) ? p.extensions.hidden : [],
          pinned: Array.isArray(p?.extensions?.pinned) ? p.extensions.pinned : ['lens-workshop-ext-btn'],
        },
      };
    } catch (_) {
      return def;
    }
  }

  let cfg = loadCfg();
  let dead = false;

  function saveCfg() {
    try { P.localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg)); } catch (_) {}
  }

  function getStableKey(el, prefix, idx) {
    if (el.id) return el.id;
    const i18n = el.getAttribute('data-i18n') || (el.querySelector('[data-i18n]') && el.querySelector('[data-i18n]').getAttribute('data-i18n'));
    if (i18n) return `${prefix}:i18n:${i18n}`;
    const txt = (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40);
    return `${prefix}:txt:${txt || idx}`;
  }

  function getLabel(el) {
    const cloned = el.cloneNode(true);
    cloned.querySelectorAll('i, svg, .fa, [class*="fa-"]').forEach((n) => n.remove());
    const txt = (cloned.textContent || el.textContent || '').replace(/\s+/g, ' ').trim();
    return txt || el.id || '未命名选项';
  }

  function scanMenu(menuType) {
    const container = menuType === 'options'
      ? D.querySelector('#options .options-content')
      : D.querySelector('#extensionsMenu');
    if (!container) return [];
    const selector = menuType === 'options' ? ':scope > a, :scope > div:not(.lens-menu-cfg-bar)' : ':scope > .list-group-item, :scope > div:not(.lens-menu-cfg-bar)';
    const els = Array.from(container.querySelectorAll(selector)).filter((el) => {
      if (el.classList.contains('lens-menu-cfg-bar')) return false;
      if (el.tagName === 'HR') return false;
      const txt = (el.textContent || '').trim();
      return !!txt || !!el.id;
    });

    const bucket = cfg[menuType];
    return els.map((el, idx) => {
      const key = getStableKey(el, menuType, idx);
      el.dataset.lensMenuKey = key;
      return {
        key,
        label: getLabel(el),
        el,
        hidden: bucket.hidden.includes(key),
        pinned: bucket.pinned.includes(key),
      };
    });
  }

  function injectWorkshopExtItem() {
    const menu = D.querySelector('#extensionsMenu');
    if (!menu || D.getElementById('lens-workshop-ext-btn')) return;
    const item = D.createElement('div');
    item.id = 'lens-workshop-ext-btn';
    item.className = 'list-group-item flex-container flexGap5';
    item.tabIndex = 0;
    item.setAttribute('role', 'button');
    item.innerHTML = '<span style="font-size:15px;width:20px;text-align:center;color:#b79eff;">✦</span><span>透镜工坊（指南 / 导入 / 清理 / 皮肤）</span>';
    item.addEventListener('click', (e) => {
      e.preventDefault(); e.stopPropagation();
      if (P.getComputedStyle(menu).display !== 'none') {
        const b = D.querySelector('#extensionsMenuButton');
        if (b) b.click();
      }
      openWorkshop('home');
    });
    menu.insertBefore(item, menu.firstChild);
  }

  function injectHeaderBar(menuType) {
    const container = menuType === 'options'
      ? D.querySelector('#options .options-content')
      : D.querySelector('#extensionsMenu');
    if (!container) return;
    const barId = `lens-menu-cfg-bar-${menuType}`;
    if (container.querySelector(`#${barId}`)) return;
    const bar = D.createElement('div');
    bar.id = barId;
    bar.className = 'lens-menu-cfg-bar';
    bar.innerHTML = `
      <span class="lens-menu-cfg-title">${menuType === 'options' ? '≡ 对话选项' : '🪄 扩展功能'}</span>
      <button type="button" class="lens-menu-cfg-btn">⚙ 自选显示项</button>
    `;
    bar.querySelector('button').addEventListener('click', (e) => {
      e.preventDefault(); e.stopPropagation();
      // Close menu first
      if (menuType === 'options') {
        const ob = D.getElementById('options_button');
        if (ob) ob.click();
      } else {
        const eb = D.getElementById('extensionsMenuButton');
        if (eb) eb.click();
      }
      openWorkshop('menus', { menuTab: menuType });
    });
    container.insertBefore(bar, container.firstChild);
  }

  function applyAll() {
    if (dead) return;
    injectWorkshopExtItem();
    injectHeaderBar('options');
    injectHeaderBar('extensions');
    ['options', 'extensions'].forEach((type) => {
      const items = scanMenu(type);
      const bucket = cfg[type];
      for (const it of items) {
        if (bucket.hidden.includes(it.key)) it.el.setAttribute('data-lens-menu-hidden', '1');
        else it.el.removeAttribute('data-lens-menu-hidden');
        if (bucket.pinned.includes(it.key)) it.el.setAttribute('data-lens-menu-pinned', '1');
        else it.el.removeAttribute('data-lens-menu-pinned');
      }
    });
  }

  function toggleHidden(menuType, key) {
    const b = cfg[menuType];
    if (b.hidden.includes(key)) b.hidden = b.hidden.filter((x) => x !== key);
    else b.hidden.push(key);
    saveCfg();
    applyAll();
  }

  function togglePinned(menuType, key) {
    const b = cfg[menuType];
    if (b.pinned.includes(key)) b.pinned = b.pinned.filter((x) => x !== key);
    else b.pinned.push(key);
    saveCfg();
    applyAll();
  }

  function applyMinimalPreset(menuType) {
    const items = scanMenu(menuType);
    const hidden = [];
    for (const it of items) {
      if (menuType === 'options') {
        const keep = MINIMAL_KEEP_OPTIONS.some((k) => it.key.includes(k)) || /新聊天|关闭聊天|管理聊天|删除消息|重新生成|续写|作者注释/.test(it.label);
        if (!keep) hidden.push(it.key);
      } else {
        const keep = MINIMAL_KEEP_EXT_KEYWORDS.some((kw) => it.key.toLowerCase().includes(kw.toLowerCase()) || it.label.toLowerCase().includes(kw.toLowerCase()));
        if (!keep) hidden.push(it.key);
      }
    }
    cfg[menuType].hidden = hidden;
    saveCfg();
    applyAll();
    notify('已套用极简模式预设', 'success');
  }

  function showAll(menuType) {
    cfg[menuType].hidden = [];
    saveCfg();
    applyAll();
    notify('已恢复显示全部菜单项', 'success');
  }

  // Observe menus for dynamically added third-party plugin buttons
  let mcDebounce = null;
  const scheduleApply = () => {
    if (dead || mcDebounce !== null) return;
    mcDebounce = P.setTimeout(() => {
      mcDebounce = null;
      if (!dead) applyAll();
    }, 80);
  };
  const obs = new P.MutationObserver(scheduleApply);
  const optEl = D.querySelector('#options');
  const extEl = D.querySelector('#extensionsMenu');
  if (optEl) obs.observe(optEl, { childList: true, subtree: true });
  if (extEl) obs.observe(extEl, { childList: true, subtree: true });

  const timer = P.setInterval(() => { if (!dead && !D.hidden) applyAll(); }, 6000);
  applyAll();

  function renderPanel(container, state = {}) {
    let activeMenu = state.menuTab === 'options' ? 'options' : 'extensions';
    let search = '';

    const paint = () => {
      const items = scanMenu(activeMenu);
      const kw = search.trim().toLowerCase();
      const filtered = kw ? items.filter((it) => it.label.toLowerCase().includes(kw) || it.key.toLowerCase().includes(kw)) : items;
      const shownCount = items.filter((x) => !x.hidden).length;

      container.innerHTML = `
        <div class="ws-sec-head">
          <span>选择要定制的菜单</span>
          <span class="ws-sub">实时同步酒馆原菜单</span>
        </div>
        <div class="ws-seg-2">
          <button type="button" class="ws-seg-btn ${activeMenu === 'extensions' ? 'active' : ''}" data-mt="extensions">🪄 魔棒菜单 (${scanMenu('extensions').filter(x=>!x.hidden).length}/${scanMenu('extensions').length})</button>
          <button type="button" class="ws-seg-btn ${activeMenu === 'options' ? 'active' : ''}" data-mt="options">≡ 选项菜单 (${scanMenu('options').filter(x=>!x.hidden).length}/${scanMenu('options').length})</button>
        </div>
        <div class="ws-row-gap">
          <input class="ws-inp" id="mc-search" type="text" placeholder="搜索菜单项或插件名…" value="${escHtml(search)}">
        </div>
        <div class="ws-row-gap">
          <button type="button" class="ws-btn" id="mc-minimal" style="flex:1;">套用极简常用预设</button>
          <button type="button" class="ws-btn" id="mc-all" style="flex:1;">全部恢复显示</button>
        </div>
        <div class="ws-sec-head">
          <span>菜单项列表（已显示 ${shownCount} / ${items.length}）</span>
          <span class="ws-sub">可置顶或隐藏</span>
        </div>
        <div class="ws-card-list">
          ${filtered.length ? filtered.map((it) => `
            <div class="ws-list-row">
              <div class="ws-row-main">
                <div class="ws-row-title">${escHtml(it.label)}</div>
                <div class="ws-row-desc">${escHtml(it.key)}</div>
              </div>
              <div class="ws-row-right">
                <button type="button" class="ws-mini-pill ${it.pinned ? 'active' : ''}" data-pin="${escHtml(it.key)}">${it.pinned ? '已置顶' : '置顶'}</button>
                <button type="button" class="ws-switch ${!it.hidden ? 'on' : ''}" data-hid="${escHtml(it.key)}" aria-label="显示开关"></button>
              </div>
            </div>
          `).join('') : '<div class="ws-empty">暂无检测到的菜单项（可先在聊天页点开一次 ≡ 或 🪄 菜单）</div>'}
        </div>
      `;

      container.querySelectorAll('[data-mt]').forEach((b) => b.addEventListener('click', () => { activeMenu = b.getAttribute('data-mt'); paint(); }));
      const inp = container.querySelector('#mc-search');
      if (inp) {
        inp.addEventListener('input', () => {
          search = inp.value;
          const pos = inp.selectionStart;
          paint();
          const nxt = container.querySelector('#mc-search');
          if (nxt) { nxt.focus(); try { nxt.setSelectionRange(pos, pos); } catch (_) {} }
        });
      }
      container.querySelector('#mc-minimal').addEventListener('click', () => { applyMinimalPreset(activeMenu); paint(); });
      container.querySelector('#mc-all').addEventListener('click', () => { showAll(activeMenu); paint(); });
      container.querySelectorAll('[data-pin]').forEach((b) => b.addEventListener('click', () => { togglePinned(activeMenu, b.getAttribute('data-pin')); paint(); }));
      container.querySelectorAll('[data-hid]').forEach((b) => b.addEventListener('click', () => { toggleHidden(activeMenu, b.getAttribute('data-hid')); paint(); }));
    };

    paint();
  }

  function destroy() {
    dead = true;
    P.clearInterval(timer);
    try { obs.disconnect(); } catch (_) {}
    D.querySelectorAll('.lens-menu-cfg-bar, #lens-workshop-ext-btn').forEach((el) => el.remove());
    D.querySelectorAll('[data-lens-menu-hidden]').forEach((el) => el.removeAttribute('data-lens-menu-hidden'));
    D.querySelectorAll('[data-lens-menu-pinned]').forEach((el) => el.removeAttribute('data-lens-menu-pinned'));
  }

  return { destroy, applyAll, scanMenu, renderPanel };
}
