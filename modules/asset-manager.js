/* Lens OS Module: 04 资产绑定与批量清理中心
 * 覆盖：
 *  1. 预设 ↔ 正则脚本绑定（切预设联动 + 删除预设可一键同步删绑定正则）
 *  2. 角色卡 ↔ 世界书 ↔ 正则脚本绑定（删角色卡可一键同步删专属世界书与绑定正则）
 *  3. 一键智能匹配 + 一键扫描无主世界书
 *  4. 批量删除：对话预设 / 世界书 / 正则脚本 / 第三方插件
 */
import {
  getHostWindow,
  getSTContext,
  getRequestHeaders,
  escHtml,
  notify,
} from './shared.js';

const BIND_STORE_KEY = 'lens_os_asset_bindings_v1';

// 动态定位酒馆根脚本路径（兼容根目录或反代子路径部署）
function resolveSTScriptUrl(relPath) {
  try {
    const here = import.meta.url;
    if (/\/scripts\/extensions\//.test(here)) {
      return here.replace(/\/scripts\/extensions\/.*$/, relPath);
    }
  } catch (_) {}
  try {
    return new URL(relPath, getHostWindow().location.origin).href;
  } catch (_) {
    return relPath;
  }
}

let stWorldInfoModPromise = null;
function loadSTWorldInfoModule() {
  if (!stWorldInfoModPromise) {
    stWorldInfoModPromise = import(resolveSTScriptUrl('/scripts/world-info.js')).catch(() => null);
  }
  return stWorldInfoModPromise;
}

let stMainScriptModPromise = null;
function loadSTMainScriptModule() {
  if (!stMainScriptModPromise) {
    stMainScriptModPromise = import(resolveSTScriptUrl('/script.js')).catch(() => null);
  }
  return stMainScriptModPromise;
}

function getJsonHeaders() {
  const raw = getRequestHeaders();
  return Object.assign({ 'Content-Type': 'application/json' }, raw || {});
}

function normName(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/\.(json|png|webp|txt)$/i, '')
    .replace(/[\s_\-·•【】\[\]()（）《》「」『』.,，。!！?？:：/\\]+/g, '')
    .trim();
}

function isProtectedLensExtension(ext) {
  const n = String((ext && ext.name) || '').toLowerCase();
  const d = String((ext && ext.display_name) || '').toLowerCase();
  return n.includes('st-lens-os') || n.endsWith('/lens-os') || n === 'lens-os' || d.includes('lens os') || d.includes('透镜前端重构');
}

export function loadAssetBindings(P) {
  try {
    const raw = P.localStorage.getItem(BIND_STORE_KEY);
    if (!raw) return { autoSyncPresetRegex: true, presetRegex: {}, charRegex: {}, charWorlds: {} };
    const p = JSON.parse(raw);
    return {
      autoSyncPresetRegex: p.autoSyncPresetRegex !== false,
      presetRegex: (p.presetRegex && typeof p.presetRegex === 'object') ? p.presetRegex : {},
      charRegex: (p.charRegex && typeof p.charRegex === 'object') ? p.charRegex : {},
      charWorlds: (p.charWorlds && typeof p.charWorlds === 'object') ? p.charWorlds : {},
    };
  } catch (_) {
    return { autoSyncPresetRegex: true, presetRegex: {}, charRegex: {}, charWorlds: {} };
  }
}

export function saveAssetBindings(P, store) {
  try { P.localStorage.setItem(BIND_STORE_KEY, JSON.stringify(store)); } catch (_) {}
}

// 轻量预设切换联动：当切到某个绑定了正则的预设时，自动开启该预设绑定的正则并关闭其他预设专属绑定正则
export function applyPresetRegexBindingsNow(P, presetName, storeOverride = null) {
  if (!presetName) return { enabled: 0, disabled: 0 };
  const store = storeOverride || loadAssetBindings(P);
  const ctx = getSTContext();
  const scripts = ctx && ctx.extensionSettings && Array.isArray(ctx.extensionSettings.regex) ? ctx.extensionSettings.regex : null;
  if (!scripts || !scripts.length) return { enabled: 0, disabled: 0 };

  const targetIds = new Set(Array.isArray(store.presetRegex[presetName]) ? store.presetRegex[presetName] : []);
  const allManagedIds = new Set();
  Object.values(store.presetRegex).forEach((arr) => {
    if (Array.isArray(arr)) arr.forEach((id) => allManagedIds.add(id));
  });
  if (!allManagedIds.size) return { enabled: 0, disabled: 0 };

  let enabled = 0;
  let disabled = 0;
  for (const sc of scripts) {
    if (!sc || !sc.id || !allManagedIds.has(sc.id)) continue;
    const shouldEnable = targetIds.has(sc.id);
    const isEnabled = !sc.disabled;
    if (shouldEnable && !isEnabled) { sc.disabled = false; enabled++; }
    else if (!shouldEnable && isEnabled) { sc.disabled = true; disabled++; }
  }
  if ((enabled || disabled) && typeof ctx.saveSettingsDebounced === 'function') {
    ctx.saveSettingsDebounced();
  }
  return { enabled, disabled };
}

export function initAssetManager() {
  const P = getHostWindow();
  const D = P.document;

  let store = loadAssetBindings(P);
  let activeSub = 'preset_bind'; // 'preset_bind' | 'char_bind' | 'smart_scan' | 'batch_del'
  let batchCat = 'presets';      // 'presets' | 'worlds' | 'regex' | 'plugins'
  let searchKw = '';
  let expandedKey = '';
  let editSearch = '';
  let selectedKeys = new Set();
  let batchDeleteLinkedRegex = true;
  let batchWorldOnlyOrphan = false;
  let batchRegexFilter = 'all';  // 'all' | 'disabled' | 'unbound'
  let cachedPlugins = null;      // null | array
  let loadingPlugins = false;
  let scanMatchResults = null;   // cached result of smart match
  let orphanScanDone = false;
  let busyMsg = '';
  let stWiModRef = null;

  // 预热酒馆原生 world-info 模块引用（用于精准获取 world_names 与删除后立刻刷新下拉框）
  loadSTWorldInfoModule().then((m) => { if (m) stWiModRef = m; });

  function persist() {
    saveAssetBindings(P, store);
  }

  // ---- 读取酒馆实时资产 ----
  function getPresetSelectInfo() {
    const map = [
      ['settings_preset_openai', 'openai'],
      ['settings_preset_textgenerationwebui', 'textgenerationwebui'],
      ['settings_preset_novel', 'novel'],
      ['settings_preset_kobold', 'kobold'],
    ];
    for (const [id, apiId] of map) {
      const el = D.getElementById(id);
      if (el && el.options && el.options.length) return { el, apiId };
    }
    return { el: D.getElementById('settings_preset_openai'), apiId: 'openai' };
  }

  function getPresetSelect() {
    return getPresetSelectInfo().el;
  }

  function listPresets() {
    const sel = getPresetSelect();
    if (!sel || !sel.options) return [];
    const seen = new Set();
    const out = [];
    Array.from(sel.options).forEach((o) => {
      const name = String(o.textContent || o.value || '');
      const clean = name.trim();
      if (!clean || seen.has(name)) return;
      seen.add(name);
      out.push({
        name,
        value: o.value,
        active: sel.value === o.value,
      });
    });
    return out;
  }

  function isWorldPlaceholder(name, val) {
    const t = String(name || '').trim();
    if (!t || t === 'None' || /^---\s*.*---\s*$/.test(t)) return true;
    if (val === '' && /选择以编辑|select/i.test(t)) return true;
    return false;
  }

  function listWorlds() {
    const seen = new Set();
    const out = [];
    const globalSelected = new Set();

    const addWorld = (raw) => {
      const name = String(raw == null ? '' : raw);
      if (!name.trim() || isWorldPlaceholder(name) || seen.has(name)) return;
      seen.add(name);
      out.push(name);
    };

    const ctx = getSTContext();

    // 1) 优先读取酒馆原生 world-info.js 导出的权威实时数组（保留精确文件名含空格）
    if (stWiModRef && Array.isArray(stWiModRef.world_names)) {
      stWiModRef.world_names.forEach(addWorld);
    }
    if (stWiModRef && Array.isArray(stWiModRef.selected_world_info)) {
      stWiModRef.selected_world_info.forEach((n) => globalSelected.add(String(n)));
    }
    if (Array.isArray(P.world_names)) P.world_names.forEach(addWorld);
    if (ctx && Array.isArray(ctx.world_names)) ctx.world_names.forEach(addWorld);
    if (ctx && ctx.worldInfo && Array.isArray(ctx.worldInfo.selected)) {
      ctx.worldInfo.selected.forEach((n) => globalSelected.add(String(n)));
    }

    // 2) 同步核对 DOM 下拉框（#world_info 与 #world_editor_select）
    const selGlobal = D.getElementById('world_info');
    if (selGlobal && selGlobal.options) {
      Array.from(selGlobal.options).forEach((o) => {
        const name = String(o.textContent || '');
        if (isWorldPlaceholder(name, o.value)) return;
        if (o.selected) globalSelected.add(name);
        if (!seen.size || !stWiModRef) addWorld(name);
      });
    }
    const selEditor = D.getElementById('world_editor_select');
    if (selEditor && selEditor.options && !stWiModRef) {
      Array.from(selEditor.options).forEach((o) => {
        const name = String(o.textContent || '');
        if (isWorldPlaceholder(name, o.value)) return;
        addWorld(name);
      });
    }

    return { names: out.sort((a, b) => a.localeCompare(b, 'zh-Hans-CN')), globalSelected };
  }

  function listRegexScripts() {
    const ctx = getSTContext();
    const arr = (ctx && ctx.extensionSettings && Array.isArray(ctx.extensionSettings.regex))
      ? ctx.extensionSettings.regex
      : [];
    return arr.filter((x) => x && (x.id || x.scriptName));
  }

  function listCharacters() {
    const ctx = getSTContext();
    const chars = (ctx && Array.isArray(ctx.characters)) ? ctx.characters : [];
    const wiSettings = (ctx && ctx.extensionSettings && ctx.extensionSettings.world_info)
      || P.world_info || {};
    const charLoreArr = Array.isArray(wiSettings.charLore) ? wiSettings.charLore : [];
    const extraLoreByKey = new Map();
    charLoreArr.forEach((item) => {
      if (!item || !item.name || !Array.isArray(item.extraBooks)) return;
      extraLoreByKey.set(String(item.name), item.extraBooks.slice());
    });

    const out = [];
    const seen = new Set();
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      if (!ch || !ch.avatar || ch.avatar === 'none' || seen.has(ch.avatar)) continue;
      seen.add(ch.avatar);
      const primaryWorld = String((ch.data && ch.data.extensions && ch.data.extensions.world) || '').trim();
      const baseKey = String(ch.avatar).replace(/\.[^.]+$/, '');
      const extraWorlds = extraLoreByKey.get(baseKey) || extraLoreByKey.get(ch.avatar) || extraLoreByKey.get(ch.name) || [];
      const lensWorlds = Array.isArray(store.charWorlds[ch.avatar]) ? store.charWorlds[ch.avatar] : [];
      const scopedRegex = (ch.data && ch.data.extensions && Array.isArray(ch.data.extensions.regex_scripts))
        ? ch.data.extensions.regex_scripts
        : [];
      const boundGlobalRegex = Array.isArray(store.charRegex[ch.avatar]) ? store.charRegex[ch.avatar] : [];
      const allWorlds = Array.from(new Set([primaryWorld, ...extraWorlds, ...lensWorlds].filter(Boolean)));
      out.push({
        index: i,
        avatar: ch.avatar,
        name: String(ch.name || ch.avatar).trim(),
        primaryWorld,
        extraWorlds,
        allWorlds,
        scopedRegex,
        boundGlobalRegex,
        raw: ch,
      });
    }
    return out;
  }

  // 分析世界书归属情况（无主世界书核心检测引擎）
  function analyzeWorldOwnership() {
    const { names, globalSelected } = listWorlds();
    const chars = listCharacters();
    const ctx = getSTContext();
    const ownersByWorld = new Map();
    names.forEach((w) => ownersByWorld.set(w, []));

    chars.forEach((c) => {
      c.allWorlds.forEach((w) => {
        if (!ownersByWorld.has(w)) ownersByWorld.set(w, []);
        ownersByWorld.get(w).push(c);
      });
    });

    const personaWorlds = new Set();
    try {
      const wi = (ctx && ctx.extensionSettings && ctx.extensionSettings.world_info) || P.world_info || {};
      if (Array.isArray(wi.personaLore)) {
        wi.personaLore.forEach((p) => {
          if (p && p.world) personaWorlds.add(String(p.world));
          if (p && Array.isArray(p.extraBooks)) p.extraBooks.forEach((b) => personaWorlds.add(String(b)));
        });
      }
      if (ctx && ctx.chatMetadata && ctx.chatMetadata.world_info) {
        personaWorlds.add(String(ctx.chatMetadata.world_info));
      }
    } catch (_) {}

    return names.map((w) => {
      const owners = ownersByWorld.get(w) || [];
      const isGlobal = globalSelected.has(w);
      const isPersonaOrChat = personaWorlds.has(w);
      const isOrphan = owners.length === 0 && !isGlobal && !isPersonaOrChat;
      return {
        name: w,
        owners,
        isGlobal,
        isPersonaOrChat,
        isOrphan,
      };
    });
  }

  function readActivePresetEmbeddedRegexes() {
    const ctx = getSTContext();
    const ccs = ctx && ctx.chatCompletionSettings;
    if (!ccs) return [];
    const found = [];
    if (Array.isArray(ccs.prompts)) {
      const sp = ccs.prompts.find((p) => p && (p.identifier === 'SPresetSettings' || p.name === 'SPreset配置') && typeof p.content === 'string');
      if (sp) {
        try {
          const parsed = JSON.parse(sp.content);
          if (parsed && parsed.RegexBinding && Array.isArray(parsed.RegexBinding.regexes)) {
            parsed.RegexBinding.regexes.forEach((r) => { if (r && (r.id || r.scriptName)) found.push(r); });
          }
        } catch (_) {}
      }
    }
    if (ccs.extensions && Array.isArray(ccs.extensions.regex_scripts)) {
      ccs.extensions.regex_scripts.forEach((r) => { if (r && (r.id || r.scriptName)) found.push(r); });
    }
    return found;
  }

  async function fetchPlugins(force = false) {
    if (loadingPlugins) return cachedPlugins || [];
    if (cachedPlugins && !force) return cachedPlugins;
    loadingPlugins = true;
    try {
      const resp = await P.fetch('/api/extensions/discover', {
        method: 'GET',
        headers: getRequestHeaders(),
      });
      if (resp.ok) {
        const list = await resp.json();
        cachedPlugins = Array.isArray(list)
          ? list.filter((x) => x && x.name && (x.type === 'local' || x.type === 'global' || String(x.name).startsWith('third-party/')))
          : [];
      } else {
        cachedPlugins = [];
      }
    } catch (_) {
      cachedPlugins = [];
    } finally {
      loadingPlugins = false;
    }
    return cachedPlugins;
  }

  // ---- 写入与删除底层 API（多路真删 + 强制刷新酒馆全部原生下拉框） ----
  async function bindCharacterPrimaryWorld(charObj, worldName) {
    const resp = await P.fetch('/api/characters/merge-attributes', {
      method: 'POST',
      headers: getJsonHeaders(),
      body: JSON.stringify({
        avatar: charObj.avatar,
        data: {
          extensions: {
            world: worldName || '',
          },
        },
      }),
    });
    if (!resp.ok) {
      const t = await resp.text().catch(() => '');
      throw new Error(`绑定世界书失败 (HTTP ${resp.status}) ${t.slice(0, 80)}`);
    }
    if (charObj.raw) {
      if (!charObj.raw.data) charObj.raw.data = {};
      if (!charObj.raw.data.extensions) charObj.raw.data.extensions = {};
      charObj.raw.data.extensions.world = worldName || '';
    }
    const ctx = getSTContext();
    if (ctx && typeof ctx.getCharacters === 'function') {
      try { await ctx.getCharacters(); } catch (_) {}
    }
  }

  async function deletePresetByName(presetName) {
    const { el: sel, apiId } = getPresetSelectInfo();
    const hdrs = getJsonHeaders();

    // 优先直调后端删除 API（明确返回 HTTP 状态，避免误删当前激活预设或假成功）
    let deleted = false;
    let lastErr = '';
    try {
      const resp = await P.fetch('/api/presets/delete', {
        method: 'POST',
        headers: hdrs,
        body: JSON.stringify({ name: presetName, apiId }),
      });
      if (resp.ok) {
        deleted = true;
      } else {
        const t = await resp.text().catch(() => '');
        lastErr = `HTTP ${resp.status} ${t.slice(0, 80)}`;
      }
    } catch (e) {
      lastErr = e && e.message ? e.message : String(e);
    }

    if (!deleted) {
      const ctx = getSTContext();
      if (ctx && typeof ctx.getPresetManager === 'function') {
        try {
          const pm = ctx.getPresetManager(apiId);
          if (pm && typeof pm.deletePreset === 'function') {
            const ok = await pm.deletePreset(presetName);
            if (ok) deleted = true;
          }
        } catch (e) {
          lastErr = e && e.message ? e.message : lastErr;
        }
      }
    }

    if (!deleted) {
      throw new Error(`删除预设「${presetName}」失败：${lastErr || '后端拒绝或未找到'}`);
    }

    // 同步清理原生下拉框和 jQuery/Select2 视图
    if (sel && sel.options) {
      Array.from(sel.options).forEach((o) => {
        if (o.textContent === presetName || (o.textContent || '').trim() === presetName.trim() || o.value === presetName) {
          o.remove();
        }
      });
      const jq = P.$ || P.jQuery;
      if (jq) {
        try { jq(sel).trigger('change.select2'); } catch (_) {}
      }
    }
    return true;
  }

  async function refreshSTWorldUI(deletedNames = []) {
    const delSet = new Set(deletedNames);
    const delTrimSet = new Set(deletedNames.map((n) => String(n).trim()));
    const jq = P.$ || P.jQuery;
    const ctx = getSTContext();
    const wiMod = stWiModRef || await loadSTWorldInfoModule();
    if (wiMod) stWiModRef = wiMod;

    // 1. 立刻从内存数组移除
    const purgeArr = (arr) => {
      if (!Array.isArray(arr)) return;
      for (let i = arr.length - 1; i >= 0; i--) {
        if (delSet.has(arr[i]) || delTrimSet.has(String(arr[i] || '').trim())) {
          arr.splice(i, 1);
        }
      }
    };
    if (wiMod) {
      purgeArr(wiMod.world_names);
      if (Array.isArray(wiMod.selected_world_info)) {
        const before = wiMod.selected_world_info.length;
        purgeArr(wiMod.selected_world_info);
        if (wiMod.selected_world_info.length !== before && ctx && typeof ctx.saveSettingsDebounced === 'function') {
          ctx.saveSettingsDebounced();
        }
      }
    }
    purgeArr(P.world_names);
    if (ctx) purgeArr(ctx.world_names);

    // 2. 同步移除 #world_info（全局启用）与 #world_editor_select（选择以编辑）里的 DOM 项并刷新 Select2
    ['world_info', 'world_editor_select'].forEach((selId) => {
      const sel = D.getElementById(selId);
      if (!sel || !sel.options) return;
      let touched = false;
      Array.from(sel.options).forEach((o) => {
        const txt = String(o.textContent || '');
        if (delSet.has(txt) || delTrimSet.has(txt.trim())) {
          o.remove();
          touched = true;
        }
      });
      if (touched && jq) {
        try { jq(sel).trigger('change.select2'); } catch (_) {}
      }
    });

    // 3. 调用酒馆原生 updateWorldInfoList() 向后端重新拉取权威世界书清单
    try {
      if (wiMod && typeof wiMod.updateWorldInfoList === 'function') {
        await wiMod.updateWorldInfoList();
      } else if (ctx && typeof ctx.updateWorldInfoList === 'function') {
        await ctx.updateWorldInfoList();
      } else if (typeof P.updateWorldInfoList === 'function') {
        await P.updateWorldInfoList();
      }
    } catch (_) {}
  }

  async function deleteWorldByName(worldName, { deferRefresh = false } = {}) {
    const wiMod = stWiModRef || await loadSTWorldInfoModule();
    if (wiMod) stWiModRef = wiMod;
    const hdrs = getJsonHeaders();

    let deleted = false;
    let lastErr = '';

    // 通道 1：优先调用酒馆原生 /scripts/world-info.js 的 deleteWorldInfo（含完整内部清理逻辑）
    if (wiMod && typeof wiMod.deleteWorldInfo === 'function') {
      try {
        const res = await wiMod.deleteWorldInfo(worldName);
        if (res !== false) deleted = true;
      } catch (e) {
        lastErr = e && e.message ? e.message : String(e);
      }
    }

    // 通道 2：直调后端 /api/worldinfo/delete（兼容各种版本与子路径）
    if (!deleted) {
      const endpoints = ['/api/worldinfo/delete', '/deleteworldinfo'];
      const nameCandidates = [worldName];
      if (worldName.trim() !== worldName) nameCandidates.push(worldName.trim());
      for (const ep of endpoints) {
        for (const cand of nameCandidates) {
          try {
            const resp = await P.fetch(ep, {
              method: 'POST',
              headers: hdrs,
              body: JSON.stringify({ name: cand }),
            });
            if (resp.ok) {
              deleted = true;
              break;
            }
            const t = await resp.text().catch(() => '');
            lastErr = `${ep} HTTP ${resp.status} ${t.slice(0, 80)}`;
          } catch (e) {
            lastErr = e && e.message ? e.message : String(e);
          }
        }
        if (deleted) break;
      }
    }

    // 通道 3：酒馆助手 TavernHelper 兜底
    if (!deleted && P.TavernHelper && typeof P.TavernHelper.deleteWorldbook === 'function') {
      try {
        const ok = await P.TavernHelper.deleteWorldbook(worldName);
        if (ok !== false) deleted = true;
      } catch (e) {
        lastErr = e && e.message ? e.message : lastErr;
      }
    }

    if (!deleted) {
      throw new Error(`删除世界书「${worldName}」失败：${lastErr || '后端未确认删除'}`);
    }

    // 清理本地绑定残余
    Object.keys(store.charWorlds).forEach((av) => {
      if (Array.isArray(store.charWorlds[av])) {
        store.charWorlds[av] = store.charWorlds[av].filter((w) => w !== worldName);
      }
    });
    persist();

    if (!deferRefresh) {
      await refreshSTWorldUI([worldName]);
    }
    return true;
  }

  async function deleteRegexScriptsByIds(idList) {
    const ctx = getSTContext();
    if (!ctx || !ctx.extensionSettings || !Array.isArray(ctx.extensionSettings.regex)) return 0;
    const delSet = new Set(idList || []);
    if (!delSet.size) return 0;

    // 原地 splice 修改，确保酒馆正则引擎持有同一数组引用时立刻同步生效
    const arr = ctx.extensionSettings.regex;
    let removed = 0;
    for (let i = arr.length - 1; i >= 0; i--) {
      if (!arr[i] || delSet.has(arr[i].id)) {
        arr.splice(i, 1);
        removed++;
      }
    }

    if (removed > 0) {
      // 同步清理绑定表里的过期 ID
      Object.keys(store.presetRegex).forEach((k) => {
        store.presetRegex[k] = (store.presetRegex[k] || []).filter((id) => !delSet.has(id));
      });
      Object.keys(store.charRegex).forEach((k) => {
        store.charRegex[k] = (store.charRegex[k] || []).filter((id) => !delSet.has(id));
      });
      persist();

      // 同步移除原生正则 DOM 项
      delSet.forEach((id) => {
        const el = D.querySelector(`#saved_regex_scripts .regex-script-label[id="${CSS.escape ? CSS.escape(id) : id}"]`);
        if (el) el.remove();
      });

      // 立即落盘保存设置（防止刷新页面后回滚）
      let savedNow = false;
      try {
        const mainMod = await loadSTMainScriptModule();
        if (mainMod && typeof mainMod.saveSettings === 'function') {
          await mainMod.saveSettings();
          savedNow = true;
        }
      } catch (_) {}
      if (!savedNow && typeof ctx.saveSettingsDebounced === 'function') {
        ctx.saveSettingsDebounced();
      }
    }
    return removed;
  }

  async function deleteCharacterWithLinks(charObj, { deleteWorlds = false, deleteRegex = false, deleteChats = false } = {}) {
    const ownership = analyzeWorldOwnership();
    const ownMap = new Map(ownership.map((x) => [x.name, x]));
    const summary = { worlds: 0, regex: 0, skippedShared: [] };

    const resp = await P.fetch('/api/characters/delete', {
      method: 'POST',
      headers: getJsonHeaders(),
      body: JSON.stringify({ avatar_url: charObj.avatar, delete_chats: Boolean(deleteChats) }),
    });
    if (!resp.ok) {
      const t = await resp.text().catch(() => '');
      throw new Error(`删除角色卡失败 (HTTP ${resp.status}) ${t.slice(0, 80)}`);
    }

    if (deleteWorlds && charObj.allWorlds.length) {
      const removedWorldNames = [];
      for (const w of charObj.allWorlds) {
        const info = ownMap.get(w);
        const otherOwners = info ? info.owners.filter((o) => o.avatar !== charObj.avatar) : [];
        if (otherOwners.length > 0 || (info && info.isGlobal)) {
          summary.skippedShared.push(w);
          continue;
        }
        try {
          await deleteWorldByName(w, { deferRefresh: true });
          removedWorldNames.push(w);
          summary.worlds++;
        } catch (_) {}
      }
      if (removedWorldNames.length) await refreshSTWorldUI(removedWorldNames);
    }

    if (deleteRegex && charObj.boundGlobalRegex.length) {
      summary.regex = await deleteRegexScriptsByIds(charObj.boundGlobalRegex);
    }

    delete store.charRegex[charObj.avatar];
    delete store.charWorlds[charObj.avatar];
    persist();

    const ctx = getSTContext();
    if (ctx && typeof ctx.getCharacters === 'function') {
      try { await ctx.getCharacters(); } catch (_) {}
    }
    if (P.__lensHomeHubV1 && typeof P.__lensHomeHubV1.refresh === 'function') {
      P.__lensHomeHubV1.refresh(true);
    }
    return summary;
  }

  async function uninstallPlugin(ext) {
    if (!ext || isProtectedLensExtension(ext)) throw new Error('不能卸载正在运行的 Lens OS 插件');
    const isGlobal = ext.type === 'global';
    const rawName = String(ext.name || '');
    const bare = rawName.replace(/^third-party\//i, '');
    const candidates = [
      { extensionName: rawName, global: isGlobal },
      { extensionName: bare, global: isGlobal },
    ];
    let lastErr = '';
    for (const payload of candidates) {
      const resp = await P.fetch('/api/extensions/delete', {
        method: 'POST',
        headers: getJsonHeaders(),
        body: JSON.stringify(payload),
      });
      if (resp.ok) return true;
      lastErr = `HTTP ${resp.status}`;
    }
    throw new Error(`卸载插件「${ext.display_name || bare}」失败 (${lastErr})`);
  }

  // ---- ✨ 一键智能匹配引擎 ----
  function runSmartMatchScan() {
    const presets = listPresets();
    const chars = listCharacters();
    const { names: worlds } = listWorlds();
    const regexes = listRegexScripts();
    const embeddedActiveRegex = readActivePresetEmbeddedRegexes();
    const activePreset = presets.find((p) => p.active);

    const suggestions = [];

    if (activePreset && embeddedActiveRegex.length) {
      const embIds = new Set(embeddedActiveRegex.map((r) => r.id).filter(Boolean));
      const embNames = new Set(embeddedActiveRegex.map((r) => normName(r.scriptName)).filter(Boolean));
      const matched = regexes.filter((r) => embIds.has(r.id) || embNames.has(normName(r.scriptName)));
      const existing = new Set(store.presetRegex[activePreset.name] || []);
      const fresh = matched.filter((r) => !existing.has(r.id));
      if (fresh.length) {
        suggestions.push({
          id: `sm_sp_${activePreset.name}`,
          type: 'preset_regex',
          checked: true,
          targetName: activePreset.name,
          label: `预设「${activePreset.name}」↔ ${fresh.length} 条内嵌同源正则`,
          detail: fresh.slice(0, 4).map((x) => x.scriptName).join('、') + (fresh.length > 4 ? ` 等 ${fresh.length} 条` : ''),
          regexIds: fresh.map((x) => x.id),
        });
      }
    }

    presets.forEach((pr) => {
      const pNorm = normName(pr.name);
      if (pNorm.length < 2) return;
      const existing = new Set(store.presetRegex[pr.name] || []);
      const matched = regexes.filter((r) => {
        if (existing.has(r.id)) return false;
        const rNorm = normName(r.scriptName);
        return rNorm.length >= 2 && (rNorm.includes(pNorm) || (pNorm.length >= 4 && pNorm.includes(rNorm)));
      });
      if (matched.length) {
        suggestions.push({
          id: `sm_pr_${pr.name}`,
          type: 'preset_regex',
          checked: true,
          targetName: pr.name,
          label: `预设「${pr.name}」↔ ${matched.length} 条同名正则`,
          detail: matched.slice(0, 4).map((x) => x.scriptName).join('、') + (matched.length > 4 ? ` 等 ${matched.length} 条` : ''),
          regexIds: matched.map((x) => x.id),
        });
      }
    });

    chars.forEach((c) => {
      const cNorm = normName(c.name);
      if (cNorm.length < 2) return;
      if (!c.primaryWorld) {
        const hitWorld = worlds.find((w) => {
          const wNorm = normName(w);
          return wNorm === cNorm || (cNorm.length >= 2 && wNorm.includes(cNorm)) || (wNorm.length >= 3 && cNorm.includes(wNorm));
        });
        if (hitWorld) {
          suggestions.push({
            id: `sm_cw_${c.avatar}`,
            type: 'char_world',
            checked: true,
            charObj: c,
            worldName: hitWorld,
            label: `角色「${c.name}」↔ 世界书「${hitWorld}」`,
            detail: '将自动写入角色卡主世界书绑定，后续删卡可一键连带清理',
          });
        }
      }
      const existingR = new Set(store.charRegex[c.avatar] || []);
      const hitRegexes = regexes.filter((r) => {
        if (existingR.has(r.id)) return false;
        const rNorm = normName(r.scriptName);
        return rNorm.length >= 2 && (rNorm === cNorm || (cNorm.length >= 2 && rNorm.includes(cNorm)));
      });
      if (hitRegexes.length) {
        suggestions.push({
          id: `sm_cr_${c.avatar}`,
          type: 'char_regex',
          checked: true,
          charObj: c,
          regexIds: hitRegexes.map((x) => x.id),
          label: `角色「${c.name}」↔ ${hitRegexes.length} 条同名正则`,
          detail: hitRegexes.slice(0, 3).map((x) => x.scriptName).join('、'),
        });
      }
    });

    scanMatchResults = suggestions;
    return suggestions;
  }

  function bindPresetAutoSync() {
    const sel = getPresetSelect();
    if (!sel || sel.dataset.lensBindHooked === '1') return;
    sel.dataset.lensBindHooked = '1';
    sel.addEventListener('change', () => {
      store = loadAssetBindings(P);
      if (!store.autoSyncPresetRegex) return;
      const opt = sel.options[sel.selectedIndex];
      const name = (opt && opt.textContent.trim()) || sel.value;
      if (!name) return;
      const res = applyPresetRegexBindingsNow(P, name, store);
      if (res.enabled || res.disabled) {
        notify(`预设「${name}」已自动联动正则（开 ${res.enabled} / 关 ${res.disabled}）`, 'info');
      }
    });
  }
  bindPresetAutoSync();

  // =========================================================================
  // UI 渲染（原地更新勾选状态 + 完整记忆外层/内层滚动位置，绝不跳顶）
  // =========================================================================
  function renderPanel(container) {
    const paint = (resetScroll = false) => {
      if (!container.isConnected) return;
      bindPresetAutoSync();

      // 保存当前滚动位置（外层 .scroll-box + 内层 [data-am-scroll]）
      const outerScroll = container.closest ? container.closest('.scroll-box') : null;
      const savedOuterTop = (!resetScroll && outerScroll) ? outerScroll.scrollTop : 0;
      const savedInnerTops = {};
      if (!resetScroll) {
        container.querySelectorAll('[data-am-scroll]').forEach((el) => {
          savedInnerTops[el.getAttribute('data-am-scroll')] = el.scrollTop;
        });
      }

      const presets = listPresets();
      const chars = listCharacters();
      const ownership = analyzeWorldOwnership();
      const orphanWorlds = ownership.filter((x) => x.isOrphan);
      const regexes = listRegexScripts();
      const regexById = new Map(regexes.map((r) => [r.id, r]));
      const kw = searchKw.trim().toLowerCase();

      let contentHtml = '';

      // -------- 子页 1：预设 ↔ 正则脚本绑定 --------
      if (activeSub === 'preset_bind') {
        const filtered = kw ? presets.filter((p) => p.name.toLowerCase().includes(kw)) : presets;
        contentHtml = `
          <div class="ws-card">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
              <div>
                <div style="font-size:13px;font-weight:700;color:#fff;">切换预设时自动联动绑定正则</div>
                <div class="ws-sub">自动启用当前预设绑定的正则，关闭其他已绑定预设的专属正则</div>
              </div>
              <button type="button" class="ws-switch ${store.autoSyncPresetRegex ? 'on' : ''}" id="am-sw-autosync"></button>
            </div>
          </div>

          <input class="ws-inp" id="am-search" type="text" placeholder="搜索 ${presets.length} 个对话预设…" value="${escHtml(searchKw)}">

          <div class="ws-stack">
            ${filtered.length ? filtered.map((pr) => {
              const boundIds = (store.presetRegex[pr.name] || []).filter((id) => regexById.has(id));
              const isExp = expandedKey === `pr::${pr.name}`;
              const editKw = editSearch.trim().toLowerCase();
              const editRegexes = isExp
                ? regexes.filter((r) => !editKw || String(r.scriptName || '').toLowerCase().includes(editKw))
                : [];
              return `
                <div class="ws-card" style="padding:10px 11px;">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                    <div style="min-width:0;flex:1;">
                      <div style="font-size:13px;font-weight:700;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                        ${pr.active ? '✦ ' : ''}${escHtml(pr.name)}
                      </div>
                      <div class="ws-sub" style="margin-top:2px;">
                        ${pr.active ? '当前使用中 · ' : ''}已绑定 <b style="color:var(--acc-hi);">${boundIds.length}</b> 条正则脚本
                      </div>
                    </div>
                    <div style="display:flex;gap:4px;flex-shrink:0;">
                      <button type="button" class="ws-mini-pill ${isExp ? 'active' : ''}" data-exp-pr="${escHtml(pr.name)}">${isExp ? '收起' : '绑定正则'}</button>
                      ${boundIds.length ? `<button type="button" class="ws-mini-pill" data-apply-pr="${escHtml(pr.name)}">应用</button>` : ''}
                      <button type="button" class="ws-mini-pill" style="color:#fca5a5;border-color:rgba(248,113,113,0.35);" data-del-pr="${escHtml(pr.name)}">删除</button>
                    </div>
                  </div>
                  ${isExp ? `
                    <div style="margin-top:9px;padding-top:9px;border-top:1px solid rgba(255,255,255,0.08);display:flex;flex-direction:column;gap:7px;">
                      <input class="ws-inp" id="am-edit-search" type="text" placeholder="筛选全局正则脚本 (${regexes.length} 条)…" value="${escHtml(editSearch)}" style="height:32px;font-size:12px;">
                      <div data-am-scroll="edit_rx" style="max-height:210px;overflow-y:auto;display:flex;flex-direction:column;gap:4px;">
                        ${editRegexes.length ? editRegexes.map((r) => {
                          const on = boundIds.includes(r.id);
                          return `
                            <label style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 8px;border-radius:8px;background:rgba(255,255,255,0.04);cursor:pointer;">
                              <span style="font-size:12px;color:${on ? '#fff' : 'var(--lens-muted)'};min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escHtml(r.scriptName || r.id)}</span>
                              <input type="checkbox" ${on ? 'checked' : ''} data-tog-pr-rx="${escHtml(r.id)}" data-pr-name="${escHtml(pr.name)}" style="accent-color:#8668eb;width:16px;height:16px;flex-shrink:0;">
                            </label>
                          `;
                        }).join('') : '<div class="ws-empty" style="padding:10px;">无匹配的全局正则脚本</div>'}
                      </div>
                    </div>
                  ` : ''}
                </div>
              `;
            }).join('') : '<div class="ws-empty">未读取到对话预设</div>'}
          </div>
        `;
      }

      // -------- 子页 2：角色卡 ↔ 世界书 ↔ 正则绑定 --------
      else if (activeSub === 'char_bind') {
        const filtered = kw ? chars.filter((c) => c.name.toLowerCase().includes(kw) || c.allWorlds.some((w) => w.toLowerCase().includes(kw))) : chars;
        const { names: allWorldNames } = listWorlds();

        contentHtml = `
          <div class="ws-tip">
            🪪 绑定后，删除角色卡时可<b>一键同步删除其专属世界书与绑定正则</b>（若世界书被其他角色共用，会自动保护跳过）。
          </div>
          <input class="ws-inp" id="am-search" type="text" placeholder="搜索 ${chars.length} 张角色卡或世界书名…" value="${escHtml(searchKw)}">

          <div class="ws-stack">
            ${filtered.length ? filtered.map((c) => {
              const isExp = expandedKey === `ch::${c.avatar}`;
              const boundRx = c.boundGlobalRegex.filter((id) => regexById.has(id));
              const editKw = editSearch.trim().toLowerCase();
              const editRegexes = isExp
                ? regexes.filter((r) => !editKw || String(r.scriptName || '').toLowerCase().includes(editKw))
                : [];
              return `
                <div class="ws-card" style="padding:10px 11px;">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                    <div style="min-width:0;flex:1;">
                      <div style="font-size:13px;font-weight:700;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escHtml(c.name)}</div>
                      <div class="ws-sub" style="margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                        世界书：${c.allWorlds.length ? `<b style="color:var(--acc-hi);">${escHtml(c.allWorlds.join('、'))}</b>` : '未绑定'}
                        · 正则：局部 ${c.scopedRegex.length} / 关联 ${boundRx.length}
                      </div>
                    </div>
                    <div style="display:flex;gap:4px;flex-shrink:0;">
                      <button type="button" class="ws-mini-pill ${isExp ? 'active' : ''}" data-exp-ch="${escHtml(c.avatar)}">${isExp ? '收起' : '管理绑定'}</button>
                      <button type="button" class="ws-mini-pill" style="color:#fca5a5;border-color:rgba(248,113,113,0.35);" data-del-ch="${escHtml(c.avatar)}">一键删</button>
                    </div>
                  </div>
                  ${isExp ? `
                    <div style="margin-top:9px;padding-top:9px;border-top:1px solid rgba(255,255,255,0.08);display:flex;flex-direction:column;gap:8px;">
                      <div>
                        <div class="ws-sub" style="margin-bottom:4px;">主世界书绑定（写入角色卡原生 extensions.world）</div>
                        <select class="ws-sel" data-set-ch-world="${escHtml(c.avatar)}">
                          <option value="">（不绑定主世界书）</option>
                          ${allWorldNames.map((w) => `<option value="${escHtml(w)}" ${c.primaryWorld === w ? 'selected' : ''}>${escHtml(w)}</option>`).join('')}
                        </select>
                      </div>
                      <div>
                        <div class="ws-sub" style="margin-bottom:4px;">关联全局正则脚本（删卡时可一键同步清理）</div>
                        <input class="ws-inp" id="am-edit-search" type="text" placeholder="搜索全局正则脚本…" value="${escHtml(editSearch)}" style="height:32px;font-size:12px;margin-bottom:6px;">
                        <div data-am-scroll="edit_rx" style="max-height:180px;overflow-y:auto;display:flex;flex-direction:column;gap:4px;">
                          ${editRegexes.length ? editRegexes.map((r) => {
                            const on = boundRx.includes(r.id);
                            return `
                              <label style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 8px;border-radius:8px;background:rgba(255,255,255,0.04);cursor:pointer;">
                                <span style="font-size:12px;color:${on ? '#fff' : 'var(--lens-muted)'};min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escHtml(r.scriptName || r.id)}</span>
                                <input type="checkbox" ${on ? 'checked' : ''} data-tog-ch-rx="${escHtml(r.id)}" data-ch-av="${escHtml(c.avatar)}" style="accent-color:#8668eb;width:16px;height:16px;flex-shrink:0;">
                              </label>
                            `;
                          }).join('') : '<div class="ws-empty" style="padding:10px;">无全局正则脚本</div>'}
                        </div>
                      </div>
                    </div>
                  ` : ''}
                </div>
              `;
            }).join('') : '<div class="ws-empty">没有匹配的角色卡</div>'}
          </div>
        `;
      }

      // -------- 子页 3：一键智能匹配 & 无主世界书扫描 --------
      else if (activeSub === 'smart_scan') {
        const matches = scanMatchResults || [];
        const checkedMatchCnt = matches.filter((m) => m.checked).length;
        const selOrphCnt = orphanWorlds.filter((o) => selectedKeys.has(`ow::${o.name}`)).length;

        contentHtml = `
          <div class="ws-card">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
              <div>
                <div style="font-size:13.5px;font-weight:700;color:#fff;">✨ 一键智能匹配绑定</div>
                <div class="ws-sub">自动扫描同名/同源的「预设↔正则」与「角色卡↔世界书/正则」</div>
              </div>
              <button type="button" class="ws-btn primary" id="am-run-match" style="flex-shrink:0;">开始匹配</button>
            </div>
            ${scanMatchResults !== null ? (
              matches.length ? `
                <div style="display:flex;flex-direction:column;gap:5px;margin-top:6px;">
                  ${matches.map((m, idx) => `
                    <label style="display:flex;align-items:flex-start;gap:8px;padding:7px 9px;border-radius:9px;background:rgba(255,255,255,0.045);cursor:pointer;">
                      <input type="checkbox" ${m.checked ? 'checked' : ''} data-sm-idx="${idx}" style="accent-color:#8668eb;width:16px;height:16px;margin-top:2px;flex-shrink:0;">
                      <div style="min-width:0;flex:1;">
                        <div style="font-size:12.5px;font-weight:600;color:#fff;">${escHtml(m.label)}</div>
                        <div class="ws-sub" style="margin-top:2px;">${escHtml(m.detail)}</div>
                      </div>
                    </label>
                  `).join('')}
                </div>
                <button type="button" class="ws-btn primary" id="am-apply-matches" style="width:100%;margin-top:8px;" ${checkedMatchCnt ? '' : 'disabled'}>
                  ⚡ 一键写入已勾选的 ${checkedMatchCnt} 项匹配绑定
                </button>
              ` : '<div class="ws-sub" style="padding:8px 0;">✅ 当前所有可自动匹配的预设、角色卡、世界书与正则均已绑定到位，无新增建议。</div>'
            ) : ''}
          </div>

          <div class="ws-card">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
              <div>
                <div style="font-size:13.5px;font-weight:700;color:#fff;">🔍 一键扫描无主世界书</div>
                <div class="ws-sub">共 ${ownership.length} 本世界书 · 未绑定任何角色且非全局/人设：<b style="color:${orphanWorlds.length ? '#fca5a5' : '#86efac'};">${orphanWorlds.length} 本</b></div>
              </div>
              <button type="button" class="ws-btn" id="am-scan-orphans" style="flex-shrink:0;">重新扫描</button>
            </div>
            ${orphanScanDone || orphanWorlds.length ? (
              orphanWorlds.length ? `
                <div style="display:flex;gap:6px;margin:6px 0;">
                  <button type="button" class="ws-mini-pill active" id="am-sel-all-orphans">全选无主 (${orphanWorlds.length})</button>
                  <button type="button" class="ws-mini-pill" id="am-clr-orphans">取消全选</button>
                </div>
                <div data-am-scroll="orphans" style="max-height:240px;overflow-y:auto;display:flex;flex-direction:column;gap:5px;">
                  ${orphanWorlds.map((o) => {
                    const key = `ow::${o.name}`;
                    const on = selectedKeys.has(key);
                    return `
                      <label style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 9px;border-radius:9px;background:rgba(255,255,255,0.045);cursor:pointer;">
                        <div style="min-width:0;flex:1;">
                          <div style="font-size:12.5px;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escHtml(o.name)}</div>
                          <div class="ws-sub">无角色绑定 · 非全局启用</div>
                        </div>
                        <input type="checkbox" ${on ? 'checked' : ''} data-sel-key="${escHtml(key)}" style="accent-color:#f43f5e;width:16px;height:16px;flex-shrink:0;">
                      </label>
                    `;
                  }).join('')}
                </div>
                <button type="button" class="ws-btn" id="am-del-orphans" style="width:100%;margin-top:8px;color:#fecaca;border-color:rgba(248,113,113,0.45);background:rgba(239,68,68,0.16);" ${selOrphCnt ? '' : 'disabled'}>
                  🗑️ 一键批量删除选中的无主世界书 (${selOrphCnt})
                </button>
              ` : '<div class="ws-sub" style="padding:8px 0;">✨ 非常干净！当前没有检测到任何无主世界书。</div>'
            ) : ''}
          </div>
        `;
      }

      // -------- 子页 4：批量删除（预设 / 世界书 / 正则脚本 / 插件） --------
      else if (activeSub === 'batch_del') {
        if (batchCat === 'plugins' && cachedPlugins === null && !loadingPlugins) {
          fetchPlugins(false).then(() => paint(false));
        }

        let rows = [];
        let extraToolbar = '';

        if (batchCat === 'presets') {
          rows = presets
            .filter((p) => !kw || p.name.toLowerCase().includes(kw))
            .map((p) => {
              const boundCnt = (store.presetRegex[p.name] || []).filter((id) => regexById.has(id)).length;
              return {
                key: `bp::${p.name}`,
                title: p.name,
                sub: `${p.active ? '当前使用中 · ' : ''}${boundCnt ? `已绑定 ${boundCnt} 条正则` : '未绑定正则'}`,
                locked: false,
                raw: p,
              };
            });
          extraToolbar = `
            <label style="display:flex;align-items:center;gap:7px;font-size:12px;color:var(--lens-muted);padding:4px 2px;cursor:pointer;">
              <input type="checkbox" id="am-chk-linked-rx" ${batchDeleteLinkedRegex ? 'checked' : ''} style="accent-color:#8668eb;width:15px;height:15px;">
              <span>删除预设时，同步一键删除其绑定的正则脚本</span>
            </label>
          `;
        } else if (batchCat === 'worlds') {
          rows = ownership
            .filter((w) => (!batchWorldOnlyOrphan || w.isOrphan) && (!kw || w.name.toLowerCase().includes(kw)))
            .map((w) => ({
              key: `bw::${w.name}`,
              title: w.name,
              sub: w.isOrphan
                ? '⚠️ 无主世界书'
                : [
                    w.owners.length ? `已绑角色：${w.owners.map((o) => o.name).slice(0, 2).join('、')}` : '',
                    w.isGlobal ? '全局启用中' : '',
                    w.isPersonaOrChat ? '人设/对话绑定' : '',
                  ].filter(Boolean).join(' · '),
              locked: false,
              raw: w,
            }));
          extraToolbar = `
            <div style="display:flex;gap:6px;">
              <button type="button" class="ws-mini-pill ${!batchWorldOnlyOrphan ? 'active' : ''}" id="am-w-all">全部 (${ownership.length})</button>
              <button type="button" class="ws-mini-pill ${batchWorldOnlyOrphan ? 'active' : ''}" id="am-w-orph">仅看无主 (${orphanWorlds.length})</button>
            </div>
          `;
        } else if (batchCat === 'regex') {
          const boundIdsAll = new Set();
          Object.values(store.presetRegex).forEach((arr) => (arr || []).forEach((id) => boundIdsAll.add(id)));
          Object.values(store.charRegex).forEach((arr) => (arr || []).forEach((id) => boundIdsAll.add(id)));
          rows = regexes
            .filter((r) => {
              if (kw && !String(r.scriptName || '').toLowerCase().includes(kw)) return false;
              if (batchRegexFilter === 'disabled') return Boolean(r.disabled);
              if (batchRegexFilter === 'unbound') return !boundIdsAll.has(r.id);
              return true;
            })
            .map((r) => ({
              key: `br::${r.id}`,
              title: r.scriptName || r.id,
              sub: `${r.disabled ? '已禁用' : '已启用'} · ${boundIdsAll.has(r.id) ? '已关联绑定' : '未关联'}`,
              locked: false,
              raw: r,
            }));
          extraToolbar = `
            <div style="display:flex;gap:6px;">
              <button type="button" class="ws-mini-pill ${batchRegexFilter === 'all' ? 'active' : ''}" data-rf="all">全部 (${regexes.length})</button>
              <button type="button" class="ws-mini-pill ${batchRegexFilter === 'disabled' ? 'active' : ''}" data-rf="disabled">已禁用</button>
              <button type="button" class="ws-mini-pill ${batchRegexFilter === 'unbound' ? 'active' : ''}" data-rf="unbound">未绑定</button>
            </div>
          `;
        } else if (batchCat === 'plugins') {
          const plist = cachedPlugins || [];
          rows = plist
            .filter((ext) => !kw || String(ext.display_name || ext.name || '').toLowerCase().includes(kw))
            .map((ext) => {
              const locked = isProtectedLensExtension(ext);
              return {
                key: `bx::${ext.type || 'local'}::${ext.name}`,
                title: ext.display_name || String(ext.name).replace(/^third-party\//i, ''),
                sub: `${ext.type === 'global' ? '全局插件' : '用户插件'} · ${ext.name}${locked ? '（受保护：当前插件）' : ''}`,
                locked,
                raw: ext,
              };
            });
          extraToolbar = `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
              <span class="ws-sub">已自动锁定 Lens OS 防止误删；卸载插件后需刷新页面</span>
              <button type="button" class="ws-mini-pill" id="am-reload-plugins">刷新列表</button>
            </div>
          `;
        }

        const selectableRows = rows.filter((r) => !r.locked);
        const selCount = selectableRows.filter((r) => selectedKeys.has(r.key)).length;

        contentHtml = `
          <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;">
            ${[
              ['presets', `预设(${presets.length})`],
              ['worlds', `世界书(${ownership.length})`],
              ['regex', `正则(${regexes.length})`],
              ['plugins', '插件'],
            ].map(([k, lbl]) => `
              <button type="button" class="ws-mini-pill ${batchCat === k ? 'active' : ''}" data-bcat="${k}" style="height:31px;text-align:center;">${lbl}</button>
            `).join('')}
          </div>

          <input class="ws-inp" id="am-search" type="text" placeholder="搜索要批量清理的项目…" value="${escHtml(searchKw)}">
          ${extraToolbar}

          <div style="position:sticky;top:0;z-index:5;display:flex;align-items:center;justify-content:space-between;gap:6px;padding:7px 8px;margin:0 -2px;border-radius:10px;background:rgba(16,16,24,0.95);border:1px solid rgba(255,255,255,0.08);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);">
            <div style="display:flex;gap:5px;">
              <button type="button" class="ws-mini-pill" id="am-sel-all">全选当前 (${selectableRows.length})</button>
              <button type="button" class="ws-mini-pill" id="am-sel-none">清空勾选</button>
            </div>
            <button type="button" class="ws-mini-pill" id="am-batch-exec" style="color:#fecaca;border-color:rgba(248,113,113,0.48);background:rgba(239,68,68,0.2);font-weight:600;" ${selCount ? '' : 'disabled'}>
              🗑️ 批量删除 (${selCount})
            </button>
          </div>

          <div class="ws-card-list">
            ${(batchCat === 'plugins' && loadingPlugins)
              ? '<div class="ws-empty">正在扫描已安装的第三方插件…</div>'
              : (rows.length ? rows.map((r) => {
                  const checked = !r.locked && selectedKeys.has(r.key);
                  return `
                    <label class="ws-list-row" style="cursor:${r.locked ? 'not-allowed' : 'pointer'};opacity:${r.locked ? '0.6' : '1'};">
                      <div class="ws-row-main">
                        <div class="ws-row-title">${escHtml(r.title)}</div>
                        <div class="ws-row-desc">${escHtml(r.sub)}</div>
                      </div>
                      <input type="checkbox" ${checked ? 'checked' : ''} ${r.locked ? 'disabled' : ''} data-sel-key="${escHtml(r.key)}" style="accent-color:#f43f5e;width:17px;height:17px;flex-shrink:0;">
                    </label>
                  `;
                }).join('') : '<div class="ws-empty">当前分类下没有可显示的项目</div>')}
          </div>
        `;
      }

      container.innerHTML = `
        <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;padding:3px;border-radius:12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.08);">
          ${[
            ['preset_bind', '🔗 预设绑定'],
            ['char_bind', '🪪 角色绑定'],
            ['smart_scan', '✨ 匹配/无主'],
            ['batch_del', '🗑️ 批量删除'],
          ].map(([k, lbl]) => `
            <button type="button" class="ws-seg-btn ${activeSub === k ? 'active' : ''}" data-amsub="${k}" style="font-size:11.5px;padding:6px 2px;">${lbl}</button>
          `).join('')}
        </div>
        ${busyMsg ? `<div class="ws-tip">⏳ ${escHtml(busyMsg)}</div>` : ''}
        ${contentHtml}
      `;

      // 原地同步勾选按钮计数（不重绘 DOM，杜绝向下滑动勾选时跳回顶部）
      const syncSelectionCounters = () => {
        const batchBtn = container.querySelector('#am-batch-exec');
        if (batchBtn) {
          let cnt = 0;
          container.querySelectorAll('[data-sel-key]:not(:disabled)').forEach((c) => {
            if (c.checked) cnt++;
          });
          batchBtn.disabled = cnt === 0;
          batchBtn.textContent = `🗑️ 批量删除 (${cnt})`;
        }
        const orphBtn = container.querySelector('#am-del-orphans');
        if (orphBtn) {
          let cnt = 0;
          container.querySelectorAll('[data-sel-key^="ow::"]').forEach((c) => {
            if (c.checked) cnt++;
          });
          orphBtn.disabled = cnt === 0;
          orphBtn.textContent = `🗑️ 一键批量删除选中的无主世界书 (${cnt})`;
        }
      };

      // ---- 事件绑定 ----
      container.querySelectorAll('[data-amsub]').forEach((b) => {
        b.addEventListener('click', () => {
          activeSub = b.getAttribute('data-amsub');
          searchKw = '';
          expandedKey = '';
          editSearch = '';
          paint(true);
        });
      });

      const sInp = container.querySelector('#am-search');
      if (sInp) {
        sInp.addEventListener('input', () => {
          searchKw = sInp.value;
          const pos = sInp.selectionStart;
          paint(false);
          const nxt = container.querySelector('#am-search');
          if (nxt) { nxt.focus(); try { nxt.setSelectionRange(pos, pos); } catch (_) {} }
        });
      }
      const esInp = container.querySelector('#am-edit-search');
      if (esInp) {
        esInp.addEventListener('input', () => {
          editSearch = esInp.value;
          const pos = esInp.selectionStart;
          paint(false);
          const nxt = container.querySelector('#am-edit-search');
          if (nxt) { nxt.focus(); try { nxt.setSelectionRange(pos, pos); } catch (_) {} }
        });
      }

      // 子页 1 事件
      const swAuto = container.querySelector('#am-sw-autosync');
      if (swAuto) {
        swAuto.addEventListener('click', () => {
          store.autoSyncPresetRegex = !store.autoSyncPresetRegex;
          persist();
          paint(false);
        });
      }
      container.querySelectorAll('[data-exp-pr]').forEach((b) => {
        b.addEventListener('click', () => {
          const key = `pr::${b.getAttribute('data-exp-pr')}`;
          expandedKey = expandedKey === key ? '' : key;
          editSearch = '';
          paint(false);
        });
      });
      container.querySelectorAll('[data-apply-pr]').forEach((b) => {
        b.addEventListener('click', () => {
          const name = b.getAttribute('data-apply-pr');
          const r = applyPresetRegexBindingsNow(P, name, store);
          notify(`已应用预设「${name}」绑定正则（启用 ${r.enabled} / 关闭 ${r.disabled}）`, 'success');
        });
      });
      container.querySelectorAll('[data-tog-pr-rx]').forEach((chk) => {
        chk.addEventListener('change', () => {
          const prName = chk.getAttribute('data-pr-name');
          const rxId = chk.getAttribute('data-tog-pr-rx');
          const arr = Array.isArray(store.presetRegex[prName]) ? store.presetRegex[prName].slice() : [];
          if (chk.checked && !arr.includes(rxId)) arr.push(rxId);
          else if (!chk.checked) {
            const i = arr.indexOf(rxId);
            if (i >= 0) arr.splice(i, 1);
          }
          store.presetRegex[prName] = arr;
          persist();
          paint(false);
        });
      });
      container.querySelectorAll('[data-del-pr]').forEach((b) => {
        b.addEventListener('click', async () => {
          const prName = b.getAttribute('data-del-pr');
          const boundIds = (store.presetRegex[prName] || []).filter((id) => regexById.has(id));
          let delRx = false;
          if (boundIds.length) {
            if (!P.confirm(`确定删除预设「${prName}」吗？\n\n该预设绑定了 ${boundIds.length} 条正则脚本，点「确定」后将询问是否一并删除正则。`)) return;
            delRx = P.confirm(`是否同步一键删除「${prName}」绑定的 ${boundIds.length} 条正则脚本？\n\n点「确定」= 预设 + 正则一起删\n点「取消」= 仅删除预设，保留正则`);
          } else {
            if (!P.confirm(`确定删除对话预设「${prName}」吗？此操作不可撤销。`)) return;
          }
          busyMsg = `正在删除预设「${prName}」…`;
          paint(false);
          try {
            await deletePresetByName(prName);
            let rxCnt = 0;
            if (delRx && boundIds.length) rxCnt = await deleteRegexScriptsByIds(boundIds);
            delete store.presetRegex[prName];
            persist();
            notify(`已删除预设「${prName}」${rxCnt ? ` 及 ${rxCnt} 条绑定正则` : ''}`, 'success');
          } catch (err) {
            notify(err.message || String(err), 'error');
          } finally {
            busyMsg = '';
            paint(false);
          }
        });
      });

      // 子页 2 事件
      container.querySelectorAll('[data-exp-ch]').forEach((b) => {
        b.addEventListener('click', () => {
          const key = `ch::${b.getAttribute('data-exp-ch')}`;
          expandedKey = expandedKey === key ? '' : key;
          editSearch = '';
          paint(false);
        });
      });
      container.querySelectorAll('[data-set-ch-world]').forEach((sel) => {
        sel.addEventListener('change', async () => {
          const av = sel.getAttribute('data-set-ch-world');
          const ch = chars.find((x) => x.avatar === av);
          if (!ch) return;
          busyMsg = `正在保存「${ch.name}」的世界书绑定…`;
          paint(false);
          try {
            await bindCharacterPrimaryWorld(ch, sel.value);
            notify(sel.value ? `已将世界书「${sel.value}」绑定到「${ch.name}」` : `已解除「${ch.name}」的主世界书绑定`, 'success');
          } catch (err) {
            notify(err.message || String(err), 'error');
          } finally {
            busyMsg = '';
            paint(false);
          }
        });
      });
      container.querySelectorAll('[data-tog-ch-rx]').forEach((chk) => {
        chk.addEventListener('change', () => {
          const av = chk.getAttribute('data-ch-av');
          const rxId = chk.getAttribute('data-tog-ch-rx');
          const arr = Array.isArray(store.charRegex[av]) ? store.charRegex[av].slice() : [];
          if (chk.checked && !arr.includes(rxId)) arr.push(rxId);
          else if (!chk.checked) {
            const i = arr.indexOf(rxId);
            if (i >= 0) arr.splice(i, 1);
          }
          store.charRegex[av] = arr;
          persist();
          paint(false);
        });
      });
      container.querySelectorAll('[data-del-ch]').forEach((b) => {
        b.addEventListener('click', async () => {
          const av = b.getAttribute('data-del-ch');
          const ch = chars.find((x) => x.avatar === av);
          if (!ch) return;
          const rxCnt = ch.boundGlobalRegex.filter((id) => regexById.has(id)).length;
          const wCnt = ch.allWorlds.length;
          const hasLinks = wCnt > 0 || rxCnt > 0;
          if (!P.confirm(`确定删除角色卡「${ch.name}」吗？\n\n已绑定：${wCnt} 本世界书 · ${rxCnt} 条全局正则`)) return;
          let delLinks = false;
          if (hasLinks) {
            delLinks = P.confirm(`是否一并同步删除「${ch.name}」绑定的专属世界书与正则脚本？\n（被其他角色共用的世界书会自动保护跳过）\n\n点「确定」= 一键连带删除\n点「取消」= 仅删除角色卡`);
          }
          busyMsg = `正在删除「${ch.name}」…`;
          paint(false);
          try {
            const res = await deleteCharacterWithLinks(ch, { deleteWorlds: delLinks, deleteRegex: delLinks, deleteChats: false });
            const extra = [];
            if (res.worlds) extra.push(`同步删 ${res.worlds} 本世界书`);
            if (res.regex) extra.push(`同步删 ${res.regex} 条正则`);
            if (res.skippedShared.length) extra.push(`保护跳过共用世界书：${res.skippedShared.join('、')}`);
            notify(`已删除角色「${ch.name}」${extra.length ? '（' + extra.join('；') + '）' : ''}`, 'success');
          } catch (err) {
            notify(err.message || String(err), 'error');
          } finally {
            busyMsg = '';
            paint(false);
          }
        });
      });

      // 子页 3 事件：一键匹配 & 无主世界书扫描
      const runMatchBtn = container.querySelector('#am-run-match');
      if (runMatchBtn) {
        runMatchBtn.addEventListener('click', () => {
          const res = runSmartMatchScan();
          notify(res.length ? `扫描完成，找到 ${res.length} 组可自动匹配的绑定` : '未发现新的未绑定同名资产', 'info');
          paint(false);
        });
      }
      container.querySelectorAll('[data-sm-idx]').forEach((chk) => {
        chk.addEventListener('change', () => {
          const i = Number(chk.getAttribute('data-sm-idx'));
          if (scanMatchResults && scanMatchResults[i]) scanMatchResults[i].checked = chk.checked;
          const applyBtn = container.querySelector('#am-apply-matches');
          if (applyBtn && scanMatchResults) {
            const cnt = scanMatchResults.filter((m) => m.checked).length;
            applyBtn.disabled = cnt === 0;
            applyBtn.textContent = `⚡ 一键写入已勾选的 ${cnt} 项匹配绑定`;
          }
        });
      });
      const applyMatchBtn = container.querySelector('#am-apply-matches');
      if (applyMatchBtn) {
        applyMatchBtn.addEventListener('click', async () => {
          const targets = (scanMatchResults || []).filter((m) => m.checked);
          if (!targets.length) return;
          busyMsg = `正在写入 ${targets.length} 项匹配绑定…`;
          paint(false);
          let ok = 0;
          for (const m of targets) {
            try {
              if (m.type === 'preset_regex') {
                const cur = new Set(store.presetRegex[m.targetName] || []);
                m.regexIds.forEach((id) => cur.add(id));
                store.presetRegex[m.targetName] = Array.from(cur);
                ok++;
              } else if (m.type === 'char_regex') {
                const cur = new Set(store.charRegex[m.charObj.avatar] || []);
                m.regexIds.forEach((id) => cur.add(id));
                store.charRegex[m.charObj.avatar] = Array.from(cur);
                ok++;
              } else if (m.type === 'char_world') {
                await bindCharacterPrimaryWorld(m.charObj, m.worldName);
                ok++;
              }
            } catch (_) {}
          }
          persist();
          scanMatchResults = null;
          busyMsg = '';
          notify(`一键匹配完成，已成功写入 ${ok} 项绑定`, 'success');
          paint(false);
        });
      }

      const scanOrphBtn = container.querySelector('#am-scan-orphans');
      if (scanOrphBtn) {
        scanOrphBtn.addEventListener('click', async () => {
          orphanScanDone = true;
          await refreshSTWorldUI([]);
          const cnt = analyzeWorldOwnership().filter((x) => x.isOrphan).length;
          notify(cnt ? `扫描完成，发现 ${cnt} 本无主世界书` : '扫描完成，暂无无主世界书', 'info');
          paint(false);
        });
      }
      const selAllOrph = container.querySelector('#am-sel-all-orphans');
      if (selAllOrph) {
        selAllOrph.addEventListener('click', () => {
          container.querySelectorAll('[data-sel-key^="ow::"]').forEach((c) => {
            c.checked = true;
            selectedKeys.add(c.getAttribute('data-sel-key'));
          });
          syncSelectionCounters();
        });
      }
      const clrOrph = container.querySelector('#am-clr-orphans');
      if (clrOrph) {
        clrOrph.addEventListener('click', () => {
          container.querySelectorAll('[data-sel-key^="ow::"]').forEach((c) => {
            c.checked = false;
            selectedKeys.delete(c.getAttribute('data-sel-key'));
          });
          syncSelectionCounters();
        });
      }
      const delOrphBtn = container.querySelector('#am-del-orphans');
      if (delOrphBtn) {
        delOrphBtn.addEventListener('click', async () => {
          const names = orphanWorlds.filter((o) => selectedKeys.has(`ow::${o.name}`)).map((o) => o.name);
          if (!names.length) return;
          if (!P.confirm(`确定一键删除选中的 ${names.length} 本无主世界书吗？此操作不可恢复：\n\n${names.slice(0, 10).join('、')}${names.length > 10 ? ' 等…' : ''}`)) return;
          busyMsg = `正在批量删除 ${names.length} 本无主世界书…`;
          paint(false);
          const deletedNames = [];
          const failMsgs = [];
          for (const n of names) {
            try {
              await deleteWorldByName(n, { deferRefresh: true });
              selectedKeys.delete(`ow::${n}`);
              deletedNames.push(n);
            } catch (err) {
              failMsgs.push(err && err.message ? err.message : n);
            }
          }
          if (deletedNames.length) await refreshSTWorldUI(deletedNames);
          busyMsg = '';
          if (failMsgs.length) {
            notify(`已清理 ${deletedNames.length} / ${names.length} 本（失败：${failMsgs[0]}）`, deletedNames.length ? 'warning' : 'error');
          } else {
            notify(`已彻底删除 ${deletedNames.length} 本无主世界书`, 'success');
          }
          paint(false);
        });
      }

      // 子页 4 事件：批量删除
      container.querySelectorAll('[data-bcat]').forEach((b) => {
        b.addEventListener('click', () => {
          batchCat = b.getAttribute('data-bcat');
          searchKw = '';
          selectedKeys.clear();
          paint(true);
        });
      });
      const chkLinkedRx = container.querySelector('#am-chk-linked-rx');
      if (chkLinkedRx) chkLinkedRx.addEventListener('change', () => { batchDeleteLinkedRegex = chkLinkedRx.checked; });
      const wAll = container.querySelector('#am-w-all');
      if (wAll) wAll.addEventListener('click', () => { batchWorldOnlyOrphan = false; paint(false); });
      const wOrph = container.querySelector('#am-w-orph');
      if (wOrph) wOrph.addEventListener('click', () => { batchWorldOnlyOrphan = true; paint(false); });
      container.querySelectorAll('[data-rf]').forEach((b) => {
        b.addEventListener('click', () => { batchRegexFilter = b.getAttribute('data-rf'); paint(false); });
      });
      const relPlug = container.querySelector('#am-reload-plugins');
      if (relPlug) {
        relPlug.addEventListener('click', () => {
          cachedPlugins = null;
          fetchPlugins(true).then(() => paint(false));
        });
      }

      // 关键修复：勾选任意复选框时原地更新计数器，不触发 container.innerHTML 重绘，滚动条 0 跳动！
      container.querySelectorAll('[data-sel-key]').forEach((chk) => {
        chk.addEventListener('change', () => {
          const k = chk.getAttribute('data-sel-key');
          if (chk.checked) selectedKeys.add(k);
          else selectedKeys.delete(k);
          syncSelectionCounters();
        });
      });

      const selAllBtn = container.querySelector('#am-sel-all');
      if (selAllBtn) {
        selAllBtn.addEventListener('click', () => {
          container.querySelectorAll('[data-sel-key]:not(:disabled)').forEach((chk) => {
            chk.checked = true;
            selectedKeys.add(chk.getAttribute('data-sel-key'));
          });
          syncSelectionCounters();
        });
      }
      const selNoneBtn = container.querySelector('#am-sel-none');
      if (selNoneBtn) {
        selNoneBtn.addEventListener('click', () => {
          container.querySelectorAll('[data-sel-key]:not(:disabled)').forEach((chk) => {
            chk.checked = false;
            selectedKeys.delete(chk.getAttribute('data-sel-key'));
          });
          selectedKeys.clear();
          syncSelectionCounters();
        });
      }

      const batchExecBtn = container.querySelector('#am-batch-exec');
      if (batchExecBtn) {
        batchExecBtn.addEventListener('click', async () => {
          const keys = Array.from(selectedKeys);
          if (!keys.length) return;

          if (batchCat === 'presets') {
            const names = keys.filter((k) => k.startsWith('bp::')).map((k) => k.slice(4));
            if (!names.length) return;
            if (!P.confirm(`确定批量删除 ${names.length} 个对话预设吗？${batchDeleteLinkedRegex ? '\n（将同步删除它们已绑定的正则脚本）' : ''}\n\n${names.slice(0, 8).join('、')}`)) return;
            busyMsg = `正在批量删除 ${names.length} 个预设…`;
            paint(false);
            let ok = 0; let rxTotal = 0; const failMsgs = [];
            for (const n of names) {
              try {
                await deletePresetByName(n);
                if (batchDeleteLinkedRegex && Array.isArray(store.presetRegex[n]) && store.presetRegex[n].length) {
                  rxTotal += await deleteRegexScriptsByIds(store.presetRegex[n]);
                }
                delete store.presetRegex[n];
                selectedKeys.delete(`bp::${n}`);
                ok++;
              } catch (err) {
                failMsgs.push(err && err.message ? err.message : n);
              }
            }
            persist();
            busyMsg = '';
            if (failMsgs.length) {
              notify(`已删除 ${ok}/${names.length} 个预设（失败：${failMsgs[0]}）`, ok ? 'warning' : 'error');
            } else {
              notify(`已彻底删除 ${ok} 个预设${rxTotal ? ` + ${rxTotal} 条绑定正则` : ''}`, 'success');
            }
            paint(false);
          } else if (batchCat === 'worlds') {
            const names = keys.filter((k) => k.startsWith('bw::')).map((k) => k.slice(4));
            if (!names.length) return;
            if (!P.confirm(`确定批量删除 ${names.length} 本世界书吗？此操作不可恢复：\n\n${names.slice(0, 10).join('、')}`)) return;
            busyMsg = `正在批量删除 ${names.length} 本世界书…`;
            paint(false);
            const deletedNames = [];
            const failMsgs = [];
            for (const n of names) {
              try {
                await deleteWorldByName(n, { deferRefresh: true });
                selectedKeys.delete(`bw::${n}`);
                deletedNames.push(n);
              } catch (err) {
                failMsgs.push(err && err.message ? err.message : n);
              }
            }
            if (deletedNames.length) await refreshSTWorldUI(deletedNames);
            busyMsg = '';
            if (failMsgs.length) {
              notify(`已删除 ${deletedNames.length}/${names.length} 本世界书（失败：${failMsgs[0]}）`, deletedNames.length ? 'warning' : 'error');
            } else {
              notify(`已彻底删除 ${deletedNames.length} 本世界书`, 'success');
            }
            paint(false);
          } else if (batchCat === 'regex') {
            const ids = keys.filter((k) => k.startsWith('br::')).map((k) => k.slice(4));
            if (!ids.length) return;
            if (!P.confirm(`确定批量删除选中的 ${ids.length} 条全局正则脚本吗？`)) return;
            const removed = await deleteRegexScriptsByIds(ids);
            selectedKeys.clear();
            notify(`已彻底删除 ${removed} 条正则脚本`, removed ? 'success' : 'warning');
            paint(false);
          } else if (batchCat === 'plugins') {
            const picked = (cachedPlugins || []).filter((ext) => !isProtectedLensExtension(ext) && selectedKeys.has(`bx::${ext.type || 'local'}::${ext.name}`));
            if (!picked.length) return;
            if (!P.confirm(`确定批量卸载以下 ${picked.length} 个扩展插件吗？卸载后需要刷新页面生效：\n\n${picked.map((x) => x.display_name || x.name).join('、')}`)) return;
            busyMsg = `正在卸载 ${picked.length} 个扩展插件…`;
            paint(false);
            let ok = 0; const failMsgs = [];
            for (const ext of picked) {
              try { await uninstallPlugin(ext); ok++; }
              catch (err) { failMsgs.push(err && err.message ? err.message : ext.name); }
            }
            selectedKeys.clear();
            cachedPlugins = null;
            await fetchPlugins(true);
            busyMsg = '';
            if (failMsgs.length) {
              notify(`已卸载 ${ok}/${picked.length} 个插件（失败：${failMsgs[0]}）`, ok ? 'warning' : 'error');
            } else {
              notify(`已卸载 ${ok} 个插件，刷新页面后完全生效`, 'success');
            }
            paint(false);
          }
        });
      }

      // 恢复外层 .scroll-box 与内层 [data-am-scroll] 滚动位置，删除后绝不跳回顶部
      if (outerScroll) {
        outerScroll.scrollTop = resetScroll ? 0 : savedOuterTop;
        P.requestAnimationFrame(() => {
          if (outerScroll.isConnected) outerScroll.scrollTop = resetScroll ? 0 : savedOuterTop;
        });
      }
      if (!resetScroll) {
        container.querySelectorAll('[data-am-scroll]').forEach((el) => {
          const k = el.getAttribute('data-am-scroll');
          if (typeof savedInnerTops[k] === 'number') el.scrollTop = savedInnerTops[k];
        });
      }
    };

    // 打开面板时先异步拿到酒馆原生 world-info 模块，拿到后静默对齐一次（不跳滚动）
    if (!stWiModRef) {
      loadSTWorldInfoModule().then((m) => {
        if (m) {
          stWiModRef = m;
          if (container.isConnected) paint(false);
        }
      });
    }

    paint(true);
  }

  return { renderPanel, applyPresetRegexBindingsNow: (name) => applyPresetRegexBindingsNow(P, name, store) };
}
