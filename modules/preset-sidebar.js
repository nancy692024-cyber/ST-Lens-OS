/* Lens OS Module: Preset Sidebar (全入口通用预设侧边栏：原生 AI 预设页右侧浮标 + 分组定位 + 条目实时开关 + 切预设) */
import {
  getHostWindow,
  getSTContext,
  escHtml,
  notify,
  registerShadowRoot,
  unregisterShadowRoot,
} from './shared.js';

const PRESET_SIDE_CSS = `
  :host {
    all: initial;
    color-scheme: dark;
    font-family: var(--lens-font, "PingFang SC", "Hiragino Sans GB", "Noto Sans SC", sans-serif);
    color: #f2f2fa;
    font-size: 13px;
    line-height: 1.42;
  }
  *, *::before, *::after { box-sizing: border-box; }
  button, input { font: inherit; color: inherit; -webkit-tap-highlight-color: transparent; }

  /* 原生 AI 预设页右侧贴边悬浮唤起标签（仅在打开原生预设抽屉且侧边栏未展开时显示） */
  .edge-tab {
    position: fixed;
    right: 0;
    top: 46%;
    transform: translateY(-50%);
    z-index: 2;
    pointer-events: auto;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    width: 30px;
    padding: 11px 4px;
    border-radius: 13px 0 0 13px;
    border: 1px solid rgba(183, 158, 255, 0.48);
    border-right: none;
    background: linear-gradient(180deg, rgba(134, 104, 235, 0.88), rgba(46, 36, 86, 0.94));
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    color: #ffffff;
    font-size: 11.5px;
    font-weight: 600;
    letter-spacing: 0.06em;
    writing-mode: vertical-rl;
    text-orientation: upright;
    box-shadow: -4px 4px 18px rgba(0, 0, 0, 0.55);
    cursor: pointer;
    touch-action: manipulation;
    transition: transform 0.14s ease, filter 0.14s ease;
  }
  .edge-tab:active { transform: translateY(-50%) scale(0.94); }

  @keyframes psSlideIn {
    from { transform: translateX(28px); opacity: 0.2; }
    to { transform: translateX(0); opacity: 1; }
  }
  .veil {
    position: fixed;
    inset: 0;
    pointer-events: auto;
    background: rgba(0, 0, 0, 0.54);
    backdrop-filter: blur(4px);
    -webkit-backdrop-filter: blur(4px);
    display: flex;
    justify-content: flex-end;
    align-items: stretch;
  }
  .drawer {
    position: relative;
    z-index: 3;
    width: min(352px, 88vw);
    height: 100%;
    background: rgba(11, 11, 16, 0.97);
    border-left: 1px solid rgba(255, 255, 255, 0.13);
    box-shadow: -18px 0 52px rgba(0, 0, 0, 0.84);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    padding-top: env(safe-area-inset-top);
    padding-bottom: env(safe-area-inset-bottom);
    animation: psSlideIn 0.2s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .head {
    flex: 0 0 auto;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 12px 13px 10px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.09);
  }
  .head-title { font-size: 14.5px; font-weight: 700; color: #ffffff; }
  .head-sub {
    font-size: 11px;
    color: rgba(176, 178, 202, 0.75);
    margin-top: 2px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .head-acts { display: flex; align-items: center; gap: 5px; flex-shrink: 0; }
  .pill-btn {
    height: 27px;
    padding: 0 9px;
    border-radius: 999px;
    border: 1px solid rgba(255, 255, 255, 0.14);
    background: rgba(255, 255, 255, 0.06);
    color: #eef0fa;
    font-size: 11px;
    cursor: pointer;
    white-space: nowrap;
    touch-action: manipulation;
  }
  .pill-btn:hover { background: rgba(134, 104, 235, 0.24); border-color: rgba(183, 158, 255, 0.45); color: #fff; }
  .close-btn {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    border: 1px solid rgba(255, 255, 255, 0.13);
    background: rgba(255, 255, 255, 0.06);
    color: #ffffff;
    font-size: 17px;
    line-height: 1;
    cursor: pointer;
    display: grid;
    place-items: center;
    touch-action: manipulation;
  }
  .tabs {
    flex: 0 0 auto;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 4px;
    margin: 9px 12px 6px;
    padding: 3px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 255, 255, 0.09);
  }
  .tab-btn {
    height: 30px;
    border: none;
    border-radius: 999px;
    background: transparent;
    color: rgba(196, 198, 220, 0.78);
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
  }
  .tab-btn.active {
    background: #8668eb;
    color: #ffffff;
    font-weight: 600;
  }
  .bar {
    flex: 0 0 auto;
    padding: 2px 12px 8px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .search-inp {
    width: 100%;
    height: 33px;
    padding: 0 11px;
    border-radius: 9px;
    border: 1px solid rgba(255, 255, 255, 0.12);
    background: rgba(255, 255, 255, 0.06);
    color: #ffffff;
    font-size: 12.5px;
    outline: none;
  }
  .search-inp:focus { border-color: rgba(183, 158, 255, 0.62); }
  .filter-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
  }
  .fchips { display: flex; gap: 5px; }
  .fchip {
    height: 24px;
    padding: 0 9px;
    border-radius: 999px;
    border: 1px solid rgba(255, 255, 255, 0.1);
    background: rgba(255, 255, 255, 0.05);
    color: rgba(204, 206, 226, 0.8);
    font-size: 11px;
    cursor: pointer;
  }
  .fchip.active {
    background: rgba(134, 104, 235, 0.28);
    border-color: rgba(183, 158, 255, 0.55);
    color: #ffffff;
    font-weight: 600;
  }
  .scroll {
    flex: 1 1 0;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    -webkit-overflow-scrolling: touch;
    padding: 2px 12px 18px;
    display: flex;
    flex-direction: column;
    gap: 7px;
  }
  .grp {
    border-radius: 12px;
    border: 1px solid rgba(255, 255, 255, 0.09);
    background: rgba(255, 255, 255, 0.03);
    overflow: hidden;
  }
  .grp-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    padding: 8px 10px;
    background: rgba(255, 255, 255, 0.045);
    cursor: pointer;
  }
  .grp-name {
    min-width: 0;
    flex: 1;
    font-size: 12.5px;
    font-weight: 600;
    color: #f0f0ff;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .grp-right { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
  .grp-cnt { font-size: 10.5px; color: rgba(176, 178, 200, 0.72); font-variant-numeric: tabular-nums; }
  .loc-btn {
    height: 21px;
    padding: 0 7px;
    border-radius: 999px;
    border: 1px solid rgba(183, 158, 255, 0.36);
    background: rgba(134, 104, 235, 0.16);
    color: #dfd4ff;
    font-size: 10px;
    cursor: pointer;
  }
  .loc-btn:hover { background: rgba(134, 104, 235, 0.34); color: #ffffff; }
  .grp-body {
    display: flex;
    flex-direction: column;
    border-top: 1px solid rgba(255, 255, 255, 0.06);
  }
  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 7px 10px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.05);
  }
  .row:last-child { border-bottom: none; }
  .row-main {
    min-width: 0;
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 2px;
    cursor: pointer;
  }
  .row-name {
    font-size: 12.5px;
    color: #f3f3fb;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .row.off .row-name { color: rgba(168, 170, 192, 0.56); }
  .row-sub { font-size: 10px; color: rgba(164, 166, 188, 0.62); font-variant-numeric: tabular-nums; }

  .sw {
    position: relative;
    width: 38px;
    height: 22px;
    flex: 0 0 38px;
    border-radius: 999px;
    border: 1px solid rgba(255, 255, 255, 0.16);
    background: rgba(255, 255, 255, 0.14);
    padding: 0;
    cursor: pointer;
    touch-action: manipulation;
    transition: background-color 0.15s ease;
  }
  .sw::after {
    content: "";
    position: absolute;
    top: 2px;
    left: 2px;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: #ffffff;
    transition: transform 0.15s ease;
  }
  .sw.on { background: #8668eb; border-color: rgba(183, 158, 255, 0.72); }
  .sw.on::after { transform: translateX(16px); }

  .opt-item {
    width: 100%;
    min-height: 38px;
    padding: 8px 11px;
    border-radius: 10px;
    border: 1px solid rgba(255, 255, 255, 0.08);
    background: rgba(255, 255, 255, 0.045);
    color: #eef0fa;
    font-size: 12.5px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    cursor: pointer;
    text-align: left;
  }
  .opt-item > span:first-child { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .opt-item.active {
    background: rgba(134, 104, 235, 0.24);
    border-color: rgba(183, 158, 255, 0.56);
    color: #ffffff;
    font-weight: 600;
  }
  .empty {
    padding: 28px 12px;
    text-align: center;
    color: rgba(176, 178, 202, 0.72);
    font-size: 12.5px;
    line-height: 1.6;
  }
`;

export function initPresetSidebar() {
  const P = getHostWindow();
  const D = P.document;
  if (!P || !D || !D.body) return null;

  const INSTANCE = '__lensPresetSidebarV1';
  if (P[INSTANCE] && typeof P[INSTANCE].destroy === 'function') {
    try { P[INSTANCE].destroy(); } catch (_) {}
  }

  let dead = false;
  let open = false;
  let activeTab = 'entries'; // 'entries' | 'switch'
  let entryFilter = 'all';   // 'all' | 'on'
  let searchKw = '';
  let collapsed = new Set();

  const host = D.createElement('div');
  host.id = 'lens-preset-sidebar-host';
  host.style.cssText = 'position:fixed!important;inset:0!important;z-index:2147483090!important;pointer-events:none!important;isolation:isolate!important;';
  D.body.appendChild(host);
  const sr = host.attachShadow({ mode: 'open' });
  registerShadowRoot(sr);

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

  function triggerSTSelect(el, val) {
    if (!el) return;
    el.value = val;
    const jq = P.$ || P.jQuery;
    if (jq) jq(el).val(val).trigger('input').trigger('change');
    else {
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }

  function isNativePresetDrawerOpen() {
    const leftPanel = D.getElementById('left-nav-panel');
    if (leftPanel && leftPanel.classList.contains('openDrawer')) return true;
    const aiIcon = D.querySelector('#ai-config-button .drawer-icon.openIcon');
    return Boolean(aiIcon);
  }

  function cleanDividerTitle(name) {
    return String(name || '')
      .replace(/^[╭╰┌└═─━┄┈✧✦★☆■□◆◇•·\s]+/, '')
      .replace(/[╮╯┐┘═─━┄┈✧✦★☆■□◆◇•·\s]+$/, '')
      .trim();
  }

  function readPresetData() {
    const ctx = getSTContext();
    const ccs = (ctx && ctx.chatCompletionSettings) || {};
    const promptsArr = Array.isArray(ccs.prompts) ? ccs.prompts : [];
    const pMap = new Map(promptsArr.map((p) => [p && p.identifier, p]));

    // 1. 识别扩展分组元数据（柏宝箱 / Entry Grouping）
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

    // 2. 读取当前有序条目（优先读 DOM，保证实时同步与支持滚动定位）
    const rawItems = [];
    const domLis = Array.from(D.querySelectorAll('#completion_prompt_manager_list li.completion_prompt_manager_prompt'));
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
        rawItems.push({
          id,
          name,
          tokens: tokEl ? tokEl.textContent.trim() : '',
          enabled,
          marker: Boolean(pObj && pObj.marker),
          domLi: li,
          domToggle: togBtn || null,
        });
      });
    } else {
      const orders = Array.isArray(ccs.prompt_order) ? ccs.prompt_order : [];
      const ordObj = orders.find((o) => o && o.character_id === 100001) || orders.find((o) => o && o.character_id === 100000) || orders[0];
      const ordList = (ordObj && Array.isArray(ordObj.order)) ? ordObj.order : [];
      ordList.forEach((entry) => {
        if (!entry || !entry.identifier) return;
        const pObj = pMap.get(entry.identifier);
        const name = (pObj && pObj.name) || entry.identifier;
        rawItems.push({
          id: entry.identifier,
          name,
          tokens: '',
          enabled: entry.enabled !== false,
          marker: Boolean(pObj && pObj.marker),
          domLi: null,
          domToggle: null,
        });
      });
    }

    // 3. 若无扩展分组，自动按预设里的 `╭── ... ──╮` / `=== ... ===` 分割条生成分组目录！
    const hasExtGroups = groupMeta.length > 0;
    const autoGroups = [];
    const items = [];
    let curAutoGrpId = '__top__';
    let autoIdx = 0;

    for (const it of rawItems) {
      const isCloseDiv = /^[╰└]──/.test(it.name);
      const isOpenDiv = /^[╭┌]──/.test(it.name) || /^={3,}.+={3,}$/.test(it.name) || /^─{3,}.+─{3,}$/.test(it.name);
      if (isCloseDiv) continue;
      if (isOpenDiv) {
        if (!hasExtGroups) {
          const title = cleanDividerTitle(it.name) || `分组 ${++autoIdx}`;
          curAutoGrpId = `auto_${++autoIdx}`;
          autoGroups.push({ id: curAutoGrpId, name: title, anchorLi: it.domLi });
        }
        continue;
      }
      it.groupId = hasExtGroups ? (idToGroup.get(it.id) || '__ungrouped__') : curAutoGrpId;
      items.push(it);
    }

    const finalGroups = hasExtGroups
      ? groupMeta.concat([{ id: '__ungrouped__', name: '其他条目' }])
      : (autoGroups.length ? [{ id: '__top__', name: '置顶 / 基础条目' }].concat(autoGroups) : []);

    return { items, groups: finalGroups };
  }

  function togglePromptItem(it) {
    if (it.domToggle) {
      it.domToggle.click();
      return true;
    }
    const ctx = getSTContext();
    const ccs = ctx && ctx.chatCompletionSettings;
    if (!ccs || !Array.isArray(ccs.prompt_order)) return false;
    let changed = false;
    ccs.prompt_order.forEach((ordObj) => {
      if (!ordObj || !Array.isArray(ordObj.order)) return;
      const found = ordObj.order.find((e) => e && e.identifier === it.id);
      if (found) { found.enabled = !it.enabled; changed = true; }
    });
    if (changed && typeof ctx.saveSettingsDebounced === 'function') ctx.saveSettingsDebounced();
    return changed;
  }

  function scrollNativeToElement(liEl) {
    if (!liEl) return;
    if (!isNativePresetDrawerOpen()) {
      const aiIcon = D.querySelector('#ai-config-button .drawer-icon, #leftNavDrawerIcon');
      if (aiIcon) aiIcon.click();
    }
    open = false;
    paint();
    P.setTimeout(() => {
      try {
        liEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        const prevOutline = liEl.style.outline;
        liEl.style.outline = '1.5px solid #b79eff';
        P.setTimeout(() => { liEl.style.outline = prevOutline || ''; }, 1400);
      } catch (_) {}
    }, 120);
  }

  function paint() {
    if (dead) return;
    const nativeOpen = isNativePresetDrawerOpen();
    if (!open) {
      if (!nativeOpen) {
        sr.innerHTML = '';
        return;
      }
      sr.innerHTML = `
        <style>${PRESET_SIDE_CSS}</style>
        <button type="button" class="edge-tab" id="ps-edge-open" title="打开预设侧边栏">预设目录</button>
      `;
      sr.querySelector('#ps-edge-open').addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        openSidebar('entries');
      });
      return;
    }

    const prevScroll = sr.querySelector('.scroll') ? sr.querySelector('.scroll').scrollTop : 0;
    const curPresetName = getCurrentPresetName();
    const sel = getPresetSelect();
    const presetOpts = sel ? Array.from(sel.options).filter((o) => o.value || o.textContent.trim()) : [];
    const { items, groups } = readPresetData();
    const enabledCnt = items.filter((x) => x.enabled).length;
    const kw = searchKw.trim().toLowerCase();

    let bodyHtml = '';
    if (activeTab === 'switch') {
      const filtered = kw ? presetOpts.filter((o) => o.textContent.toLowerCase().includes(kw)) : presetOpts;
      bodyHtml = filtered.length
        ? filtered.map((o) => {
            const on = sel.value === o.value;
            return `<button type="button" class="opt-item ${on ? 'active' : ''}" data-pick-preset="${escHtml(o.value)}"><span>${escHtml(o.textContent.trim())}</span><span>${on ? '✓' : ''}</span></button>`;
          }).join('')
        : '<div class="empty">未找到匹配的对话预设</div>';
    } else {
      let filtered = items;
      if (entryFilter === 'on') filtered = filtered.filter((x) => x.enabled);
      if (kw) filtered = filtered.filter((x) => x.name.toLowerCase().includes(kw));

      if (!filtered.length) {
        bodyHtml = `<div class="empty">${items.length ? '没有匹配的预设条目' : '未读取到预设条目，请先点右上角「原生页」加载一次'}</div>`;
      } else if (groups.length && !kw) {
        const map = new Map();
        groups.forEach((g) => map.set(g.id, { id: g.id, name: g.name, anchorLi: g.anchorLi || null, list: [] }));
        filtered.forEach((it) => {
          const b = map.get(it.groupId) || map.get('__ungrouped__') || map.values().next().value;
          if (b) b.list.push(it);
        });
        bodyHtml = Array.from(map.values()).filter((g) => g.list.length > 0).map((g) => {
          const onCnt = g.list.filter((x) => x.enabled).length;
          const isCol = collapsed.has(g.id);
          const firstDomId = g.list[0] ? g.list[0].id : '';
          return `
            <div class="grp">
              <div class="grp-head" data-grp="${escHtml(g.id)}">
                <span class="grp-name">${isCol ? '▸' : '▾'} ${escHtml(g.name)}</span>
                <div class="grp-right">
                  <span class="grp-cnt">${onCnt}/${g.list.length}</span>
                  ${nativeOpen && firstDomId ? `<button type="button" class="loc-btn" data-loc-id="${escHtml(firstDomId)}">定位</button>` : ''}
                </div>
              </div>
              ${isCol ? '' : `
                <div class="grp-body">
                  ${g.list.map((it) => `
                    <div class="row ${it.enabled ? '' : 'off'}">
                      <div class="row-main" data-loc-id="${escHtml(it.id)}">
                        <div class="row-name">${escHtml(it.name)}</div>
                        ${it.tokens || it.marker ? `<div class="row-sub">${it.marker ? '系统槽位' : ''}${it.marker && it.tokens ? ' · ' : ''}${it.tokens ? escHtml(it.tokens) + ' tok' : ''}</div>` : ''}
                      </div>
                      <button type="button" class="sw ${it.enabled ? 'on' : ''}" data-tog="${escHtml(it.id)}" aria-label="开关条目"></button>
                    </div>
                  `).join('')}
                </div>
              `}
            </div>
          `;
        }).join('');
      } else {
        bodyHtml = `<div class="grp"><div class="grp-body">${filtered.map((it) => `
          <div class="row ${it.enabled ? '' : 'off'}">
            <div class="row-main" data-loc-id="${escHtml(it.id)}">
              <div class="row-name">${escHtml(it.name)}</div>
              ${it.tokens || it.marker ? `<div class="row-sub">${it.marker ? '系统槽位' : ''}${it.marker && it.tokens ? ' · ' : ''}${it.tokens ? escHtml(it.tokens) + ' tok' : ''}</div>` : ''}
            </div>
            <button type="button" class="sw ${it.enabled ? 'on' : ''}" data-tog="${escHtml(it.id)}" aria-label="开关条目"></button>
          </div>
        `).join('')}</div></div>`;
      }
    }

    sr.innerHTML = `
      <style>${PRESET_SIDE_CSS}</style>
      <div class="veil" id="ps-veil">
        <aside class="drawer" role="dialog" aria-label="预设侧边栏">
          <div class="head">
            <div style="min-width:0;">
              <div class="head-title">预设侧边栏</div>
              <div class="head-sub">${escHtml(curPresetName)} · 已开 ${enabledCnt}/${items.length}</div>
            </div>
            <div class="head-acts">
              ${!nativeOpen ? '<button type="button" class="pill-btn" id="ps-native">原生页 ›</button>' : ''}
              <button type="button" class="close-btn" id="ps-close" aria-label="关闭">×</button>
            </div>
          </div>
          <div class="tabs">
            <button type="button" class="tab-btn ${activeTab === 'entries' ? 'active' : ''}" data-tab="entries">条目开关 (${enabledCnt})</button>
            <button type="button" class="tab-btn ${activeTab === 'switch' ? 'active' : ''}" data-tab="switch">切换预设 (${presetOpts.length})</button>
          </div>
          <div class="bar">
            <input class="search-inp" id="ps-search" type="text" placeholder="${activeTab === 'switch' ? '搜索预设名称…' : '搜索条目名（如：文风、亲密、小剧场）…'}" value="${escHtml(searchKw)}">
            ${activeTab === 'entries' ? `
              <div class="filter-row">
                <div class="fchips">
                  <button type="button" class="fchip ${entryFilter === 'all' ? 'active' : ''}" data-ef="all">全部 (${items.length})</button>
                  <button type="button" class="fchip ${entryFilter === 'on' ? 'active' : ''}" data-ef="on">已启用 (${enabledCnt})</button>
                </div>
                ${groups.length ? `<button type="button" class="fchip" id="ps-fold-all">${collapsed.size ? '全部展开' : '全部折叠'}</button>` : ''}
              </div>
            ` : ''}
          </div>
          <div class="scroll">${bodyHtml}</div>
        </aside>
      </div>
    `;

    const newScroll = sr.querySelector('.scroll');
    if (newScroll && prevScroll) newScroll.scrollTop = prevScroll;

    sr.querySelector('#ps-veil').addEventListener('click', (e) => {
      if (e.target && e.target.id === 'ps-veil') closeSidebar();
    });
    sr.querySelector('#ps-close').addEventListener('click', closeSidebar);
    const natBtn = sr.querySelector('#ps-native');
    if (natBtn) {
      natBtn.addEventListener('click', () => {
        closeSidebar();
        const aiIcon = D.querySelector('#ai-config-button .drawer-icon, #leftNavDrawerIcon');
        if (aiIcon) aiIcon.click();
      });
    }
    sr.querySelectorAll('[data-tab]').forEach((b) => {
      b.addEventListener('click', () => {
        activeTab = b.getAttribute('data-tab');
        searchKw = '';
        paint();
      });
    });
    sr.querySelectorAll('[data-ef]').forEach((b) => {
      b.addEventListener('click', () => {
        entryFilter = b.getAttribute('data-ef');
        paint();
      });
    });
    const foldAll = sr.querySelector('#ps-fold-all');
    if (foldAll) {
      foldAll.addEventListener('click', () => {
        if (collapsed.size) collapsed.clear();
        else groups.forEach((g) => collapsed.add(g.id));
        paint();
      });
    }
    const sInp = sr.querySelector('#ps-search');
    if (sInp) {
      sInp.addEventListener('input', () => {
        searchKw = sInp.value;
        const pos = sInp.selectionStart;
        paint();
        const nxt = sr.querySelector('#ps-search');
        if (nxt) { nxt.focus(); try { nxt.setSelectionRange(pos, pos); } catch (_) {} }
      });
    }
    sr.querySelectorAll('[data-grp]').forEach((el) => {
      el.addEventListener('click', (e) => {
        if (e.target && e.target.closest && e.target.closest('[data-loc-id]')) return;
        const gid = el.getAttribute('data-grp');
        if (collapsed.has(gid)) collapsed.delete(gid);
        else collapsed.add(gid);
        paint();
      });
    });
    sr.querySelectorAll('[data-loc-id]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const pid = el.getAttribute('data-loc-id');
        const found = items.find((x) => x.id === pid);
        if (found && found.domLi) scrollNativeToElement(found.domLi);
      });
    });
    sr.querySelectorAll('[data-tog]').forEach((sw) => {
      sw.addEventListener('click', (e) => {
        e.stopPropagation();
        const pid = sw.getAttribute('data-tog');
        const found = items.find((x) => x.id === pid);
        if (found && togglePromptItem(found)) {
          P.setTimeout(() => paint(), 60);
        }
      });
    });
    sr.querySelectorAll('[data-pick-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        triggerSTSelect(sel, btn.getAttribute('data-pick-preset'));
        notify('已切换对话预设', 'success');
        P.setTimeout(() => paint(), 260);
      });
    });
  }

  function openSidebar(tab = 'entries') {
    activeTab = tab === 'switch' ? 'switch' : 'entries';
    searchKw = '';
    open = true;
    paint();
  }

  function closeSidebar() {
    if (!open) return;
    open = false;
    paint();
  }

  // 监听原生 AI 预设抽屉（#left-nav-panel / #ai-config-button）的开关状态，自动显示右侧贴边「预设目录」浮标
  let lastNativeOpen = false;
  const syncEdgeTab = () => {
    if (dead || open) return;
    const now = isNativePresetDrawerOpen();
    if (now !== lastNativeOpen) {
      lastNativeOpen = now;
      paint();
    }
  };

  const obs = new P.MutationObserver(syncEdgeTab);
  const leftPanel = D.getElementById('left-nav-panel');
  if (leftPanel) obs.observe(leftPanel, { attributes: true, attributeFilter: ['class'] });
  const topHolder = D.getElementById('top-settings-holder');
  if (topHolder) obs.observe(topHolder, { subtree: true, attributes: true, attributeFilter: ['class'] });

  const onKeyDown = (e) => { if (e.key === 'Escape' && open) closeSidebar(); };
  D.addEventListener('keydown', onKeyDown);

  const timerId = P.setInterval(syncEdgeTab, 900);

  function destroy() {
    if (dead) return;
    dead = true;
    P.clearInterval(timerId);
    try { obs.disconnect(); } catch (_) {}
    D.removeEventListener('keydown', onKeyDown);
    unregisterShadowRoot(sr);
    host.remove();
    if (P[INSTANCE] && P[INSTANCE].destroy === destroy) delete P[INSTANCE];
  }

  const api = { destroy, open: openSidebar, close: closeSidebar };
  P[INSTANCE] = api;
  syncEdgeTab();
  return api;
}
