/* Lens OS Module: Home Hub (首页角色卡主视图 + 单行四等分导航 + 保留酒馆原生 9 图标顶栏与原背景) */
import {
  getHostWindow,
  getSTContext,
  getRequestHeaders,
  escHtml,
  notify,
  cleanSummaryText,
  openWorkshop,
  registerShadowRoot,
  unregisterShadowRoot,
} from './shared.js';

const STORAGE_KEY = 'lens_home_favorites_v1';
const PLAZA_PREF_KEY = 'lens_plaza_prefs_v1';

const SEARCH_SVG = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>';
const STAR_OUTLINE_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';
const STAR_FILLED_SVG = '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';
const PIN_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>';
const PIN_FILLED_SVG = '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>';
const UP_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>';
const DOWN_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>';

const DETAIL_MODAL_CSS = `
  :host {
    all: initial;
    display: block;
    width: 100%;
    height: 100%;
    color-scheme: dark;
    font-family: var(--lens-font, "PingFang SC", "Noto Sans SC", sans-serif);
    color: var(--lens-ink, #f4f4fa);
    font-size: 13px;
  }
  *, *::before, *::after { box-sizing: border-box; }
  button, input { font: inherit; }
  .veil {
    position: absolute;
    inset: 0;
    background: rgba(0, 0, 0, 0.7);
    backdrop-filter: blur(6px);
    -webkit-backdrop-filter: blur(6px);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: max(16px, env(safe-area-inset-top)) 14px max(16px, env(safe-area-inset-bottom));
    pointer-events: auto;
  }
  .card {
    width: min(410px, 100%);
    height: min(640px, 86%);
    max-height: 100%;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    border-radius: 20px;
    background: var(--lens-bg, #181722);
    border: 1px solid var(--lens-edge-strong, rgba(255,255,255,0.16));
    box-shadow: 0 22px 60px rgba(0, 0, 0, 0.82);
  }
  .hero {
    position: relative;
    height: 184px;
    flex: 0 0 auto;
    background: #111018;
  }
  .hero img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center 20%;
    display: block;
  }
  .hero-scrim {
    position: absolute;
    inset: 0;
    z-index: 1;
    pointer-events: none;
    background: linear-gradient(to bottom, rgba(16,16,24,0.15) 0%, rgba(24,23,34,0.98) 100%);
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    padding: 14px 16px 10px;
    gap: 4px;
  }
  .close-x {
    position: absolute;
    top: 10px;
    right: 10px;
    z-index: 5;
    width: 34px;
    height: 34px;
    border-radius: 50%;
    border: 1px solid rgba(255, 255, 255, 0.14);
    background: rgba(14, 14, 20, 0.76);
    color: #fff;
    font-size: 18px;
    line-height: 1;
    cursor: pointer;
    touch-action: manipulation;
    pointer-events: auto;
    display: grid;
    place-items: center;
  }
  .close-x:active {
    transform: scale(0.92);
    background: rgba(134, 104, 235, 0.45);
  }
  .title { font-size: 18px; font-weight: 700; color: #fff; }
  .author { font-size: 12px; color: var(--lens-accent-hi, #cbbdff); }
  .scroll-box {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    -webkit-overflow-scrolling: touch;
    padding: 8px 16px 16px;
  }
  .stack { display: flex; flex-direction: column; gap: 10px; }
  .tag-list { display: flex; flex-wrap: wrap; gap: 5px; }
  .tag {
    padding: 2px 9px;
    border-radius: 999px;
    background: rgba(255,255,255,0.08);
    color: rgba(228,230,246,0.88);
    font-size: 11px;
  }
  .sec-lbl { font-size: 11.5px; font-weight: 600; color: var(--lens-accent-hi, #c5b6ff); margin-bottom: 4px; }
  .text-box {
    font-size: 12.5px;
    line-height: 1.62;
    color: rgba(226,228,242,0.9);
    white-space: pre-wrap;
    background: rgba(255,255,255,0.04);
    padding: 10px 12px;
    border-radius: 12px;
  }
  .foot {
    flex: 0 0 auto;
    padding: 10px 14px calc(12px + env(safe-area-inset-bottom));
    display: flex;
    gap: 8px;
    border-top: 1px solid var(--lens-edge, rgba(255,255,255,0.09));
  }
  .btn-sec, .btn-del, .btn-pri {
    height: 40px;
    border-radius: 12px;
    font-size: 13px;
    cursor: pointer;
    touch-action: manipulation;
  }
  .btn-sec {
    padding: 0 12px;
    border: 1px solid rgba(255,255,255,0.14);
    background: rgba(255,255,255,0.07);
    color: #eef0fa;
  }
  .btn-del {
    padding: 0 11px;
    border: 1px solid rgba(248,113,113,0.38);
    background: rgba(239,68,68,0.14);
    color: #fca5a5;
  }
  .btn-pri {
    flex: 1 1 0;
    border: none;
    background: linear-gradient(135deg, var(--lens-accent, #8e70fa), #6e50de);
    color: #fff;
    font-weight: 600;
  }
  /* Picker */
  .p-head { display: flex; align-items: center; justify-content: space-between; padding: 13px 15px 10px; border-bottom: 1px solid rgba(255,255,255,0.08); flex: 0 0 auto; }
  .p-search { padding: 10px 14px 6px; flex: 0 0 auto; }
  .p-inp { width: 100%; padding: 8px 12px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.14); background: rgba(255,255,255,0.07); color: #fff; outline: none; }
  .p-row { display: flex; align-items: center; gap: 10px; padding: 8px 10px; border-radius: 12px; background: rgba(38,37,48,0.82); cursor: pointer; border: 1px solid transparent; }
  .p-row.on { background: rgba(138,118,236,0.22); border-color: rgba(183,158,255,0.44); }
  .p-av { width: 38px; height: 38px; border-radius: 50%; object-fit: cover; flex-shrink: 0; }
  .p-info { flex: 1 1 0; min-width: 0; }
  .p-name { font-size: 13.5px; font-weight: 600; color: #f6f6fc; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .p-tags { font-size: 11px; color: rgba(184,186,204,0.75); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .p-star { width: 18px; height: 18px; color: rgba(186,188,206,0.55); flex-shrink: 0; }
  .p-row.on .p-star { color: var(--lens-accent-hi, #b79eff); }
`;

export function initHomeHub() {
  const P = getHostWindow();
  const D = P.document;
  if (!P || !D || !D.body) return null;

  // Destroy legacy standalone scripts if still active
  ['__lensFavoritesV1', '__lensPlazaV1'].forEach((k) => {
    if (P[k] && typeof P[k].destroy === 'function') {
      try { P[k].destroy(); } catch (_) {}
    }
  });

  const INSTANCE = '__lensHomeHubV2';
  if (P[INSTANCE] && typeof P[INSTANCE].destroy === 'function') {
    try { P[INSTANCE].destroy(); } catch (_) {}
  }

  function loadStore() {
    const def = {
      activeTab: 'chars', // chars | recent | fav_chats | fav_chars
      favChats: [],
      localFavChars: [],
      hiddenNativeChars: [],
      pinnedChars: [],
      favCharOrder: [],
    };
    try {
      const raw = P.localStorage.getItem(STORAGE_KEY);
      if (!raw) return def;
      const p = JSON.parse(raw);
      return {
        activeTab: ['chars', 'recent', 'fav_chats', 'fav_chars'].includes(p.activeTab) ? p.activeTab : 'chars',
        favChats: Array.isArray(p.favChats) ? p.favChats : [],
        localFavChars: Array.isArray(p.localFavChars) ? p.localFavChars : [],
        hiddenNativeChars: Array.isArray(p.hiddenNativeChars) ? p.hiddenNativeChars : [],
        pinnedChars: Array.isArray(p.pinnedChars) ? p.pinnedChars : [],
        favCharOrder: Array.isArray(p.favCharOrder) ? p.favCharOrder : [],
      };
    } catch (_) {
      return def;
    }
  }

  const DEFAULT_PLAZA_PREFS = {
    sortBy: 'newest',
    cols: 0,           // 0=自动(手机2列/桌面3列), 1..5
    rows: 0,           // 0=不限(全显), 2|3|4|5|6|8
    ratio: '3 / 4.15', // '3 / 4.15' | '2 / 3' | '1 / 1' | '4 / 3'
    gap: 10,           // 6 | 10 | 14
    showCreator: true,
    showMeta: true,
  };

  function loadPlazaPrefs() {
    try {
      const raw = P.localStorage.getItem(PLAZA_PREF_KEY);
      if (!raw) return Object.assign({}, DEFAULT_PLAZA_PREFS);
      const p = JSON.parse(raw);
      return {
        sortBy: ['newest', 'fav', 'name', 'random'].includes(p.sortBy) ? p.sortBy : 'newest',
        cols: [0, 1, 2, 3, 4, 5].includes(Number(p.cols)) ? Number(p.cols) : 0,
        rows: [0, 2, 3, 4, 5, 6, 8].includes(Number(p.rows)) ? Number(p.rows) : 0,
        ratio: ['3 / 4.15', '2 / 3', '1 / 1', '4 / 3'].includes(p.ratio) ? p.ratio : '3 / 4.15',
        gap: [6, 10, 14].includes(Number(p.gap)) ? Number(p.gap) : 10,
        showCreator: p.showCreator !== false,
        showMeta: p.showMeta !== false,
      };
    } catch (_) {
      return Object.assign({}, DEFAULT_PLAZA_PREFS);
    }
  }

  let store = loadStore();
  let plazaPrefs = loadPlazaPrefs();
  let dead = false;
  let charViewMode = 'all'; // 'all' | 'creators'
  let charSearch = '';
  let selectedTag = 'ALL';
  let selectedCreator = '';
  let tagsExpanded = false;
  let layoutPanelOpen = false;
  let sortMenuOpen = false;
  let charPage = 1;
  let lastCharsSig = '';
  let avatarCacheVer = 0;
  const preferredRealAvatarByFp = new Map();
  const placeholderAvatarSet = new Set();
  let favSearch = '';
  let sortMode = false;
  let randomSeedMap = new Map();
  let modalHost = null;
  let modalShadow = null;
  let pickerKeyword = '';
  const cleanupFns = [];

  const bind = (el, ev, fn, opts) => {
    if (!el) return;
    el.addEventListener(ev, fn, opts);
    cleanupFns.push(() => { try { el.removeEventListener(ev, fn, opts); } catch (_) {} });
  };

  function saveStore() {
    try { P.localStorage.setItem(STORAGE_KEY, JSON.stringify(store)); } catch (_) {}
  }

  function savePlazaPrefs() {
    try { P.localStorage.setItem(PLAZA_PREF_KEY, JSON.stringify(plazaPrefs)); } catch (_) {}
  }

  function getAvatarThumb(avatarFile, verTag) {
    if (!avatarFile) return '';
    const v = verTag ? `&v=${encodeURIComponent(String(verTag))}` : '';
    try { return new URL('/thumbnail?type=avatar&file=' + encodeURIComponent(avatarFile) + v, P.location.href).href; }
    catch (_) { return '/thumbnail?type=avatar&file=' + encodeURIComponent(avatarFile) + v; }
  }

  function getFullCardUrl(avatarFile, verTag) {
    if (!avatarFile) return '';
    const v = verTag ? `?v=${encodeURIComponent(String(verTag))}` : '';
    try { return new URL('/characters/' + encodeURIComponent(avatarFile) + v, P.location.href).href; }
    catch (_) { return '/characters/' + encodeURIComponent(avatarFile) + v; }
  }

  function isLikelyPlaceholderImage(imgEl) {
    try {
      if (!imgEl || !imgEl.complete || !imgEl.naturalWidth || !imgEl.naturalHeight) return false;
      const cv = D.createElement('canvas');
      cv.width = 24;
      cv.height = 24;
      const c2d = cv.getContext('2d', { willReadFrequently: true });
      if (!c2d) return false;
      c2d.drawImage(imgEl, 0, 0, 24, 24);
      const px = c2d.getImageData(0, 0, 24, 24).data;
      let satCount = 0;
      const buckets = new Set();
      for (let k = 0; k < px.length; k += 4) {
        const r = px[k], g = px[k + 1], b = px[k + 2];
        const diff = Math.max(r, g, b) - Math.min(r, g, b);
        if (diff > 28) satCount++;
        buckets.add(((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5));
      }
      // ST 默认 ? 剪影图几乎无高饱和像素且色块极少
      return satCount <= 8 && buckets.size <= 14;
    } catch (_) {
      return false;
    }
  }

  function cleanFileName(f) {
    return String(f || '').trim().replace(/\.jsonl$/i, '');
  }

  function isNativeFav(ch) {
    if (!ch) return false;
    if (ch.fav === true || ch.fav === 'true') return true;
    if (ch.data && (ch.data.fav === true || ch.data.fav === 'true')) return true;
    return false;
  }

  function isCharFavorited(ch) {
    if (!ch || !ch.avatar) return false;
    const nativeStar = isNativeFav(ch);
    const localStar = store.localFavChars.includes(ch.avatar);
    const hiddenNative = store.hiddenNativeChars.includes(ch.avatar);
    return (nativeStar && !hiddenNative) || localStar;
  }

  function readTavernVersion() {
    const prefix = P.__TAURITAVERN__ ? 'TT' : 'ST';
    const el1 = D.querySelector('#chat > .welcomePanel .welcomeHeaderVersionDisplay');
    const el2 = D.getElementById('version_display');
    const raw = (el1 ? el1.textContent : '') || (el2 ? el2.textContent : '') || '';
    const m = raw.match(/\d+\.\d+\.\d+/);
    return m ? `${prefix} ${m[0]}` : prefix;
  }

  function getAllCharacterCards() {
    const ctx = getSTContext();
    const chars = ctx && Array.isArray(ctx.characters) ? ctx.characters : [];

    // 采集酒馆原列表当前存在的 chid，用于过滤掉内存里的过期幽灵项
    const domChidSet = new Set();
    D.querySelectorAll('#rm_print_characters_block .character_select[chid]').forEach((el) => {
      const idNum = Number(el.getAttribute('chid'));
      if (Number.isFinite(idNum)) domChidSet.add(idNum);
    });
    const hasDomIndex = domChidSet.size > 0;

    // Step 1: 构造基础列表并按 avatar 严格去重
    const byAvatar = new Map();
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      if (!ch || !ch.avatar || ch.avatar === 'none') continue;
      let tags = [];
      if (Array.isArray(ch.tags) && ch.tags.length) tags = ch.tags.slice();
      else if (ch.data && Array.isArray(ch.data.tags) && ch.data.tags.length) tags = ch.data.tags.slice();
      const rawCreator = (ch.creator || (ch.data && ch.data.creator) || '').trim();
      const creator = rawCreator || '本地角色';
      const notes = String((ch.data && ch.data.creator_notes) || '').trim();
      const desc = String(ch.description || (ch.data && ch.data.description) || '').trim();
      const firstMes = String(ch.first_mes || (ch.data && ch.data.first_mes) || '').trim();
      const summary = cleanSummaryText(notes || desc || firstMes) || '点击查看角色详情与开场白';
      const addedAt = Number(ch.date_added || ch.create_date || 0) || i;
      const editedAt = Number(ch.date_last_edit || ch.date_last_chat || 0) || 0;
      const verTag = avatarCacheVer ? `${editedAt || addedAt || 0}_${avatarCacheVer}` : (editedAt || addedAt ? String(editedAt || addedAt) : '');
      const inDom = !hasDomIndex || domChidSet.has(i);
      const isDefaultAv = /(?:^|\/)(?:ai4|default-user|unknown|placeholder)\.(?:png|webp|jpg)$/i.test(ch.avatar);

      // 内容指纹：仅当有实质正文（>=20字）时才用于合并「同一张卡因传图产生的无图/有图重复项」
      const contentBody = (notes + '|' + desc + '|' + firstMes).replace(/\s+/g, '');
      const contentFp = contentBody.length >= 20
        ? `${(ch.name || '').trim()}|${creator}|${tags.join(',')}|${contentBody.slice(0, 180)}|${contentBody.length}`
        : '';

      const item = {
        chid: i,
        raw: ch,
        avatar: ch.avatar,
        name: ch.name || '未命名角色',
        creator,
        tags,
        summary,
        firstMes,
        notes: notes || desc,
        starred: isCharFavorited(ch),
        addedAt,
        editedAt,
        inDom,
        isDefaultAv,
        contentFp,
        dupAvatars: [],
        fullUrl: getFullCardUrl(ch.avatar, verTag),
        thumbUrl: getAvatarThumb(ch.avatar, verTag),
      };

      const prev = byAvatar.get(ch.avatar);
      if (!prev || (item.inDom && !prev.inDom) || item.editedAt > prev.editedAt || item.chid > prev.chid) {
        byAvatar.set(ch.avatar, item);
      }
    }

    // Step 2: 合并「内容 100% 相同」的传图/无图重复副本（绝不误合并不同改版卡）
    const fpGroups = new Map();
    const singles = [];
    for (const item of byAvatar.values()) {
      if (!item.contentFp) {
        singles.push(item);
        continue;
      }
      if (!fpGroups.has(item.contentFp)) fpGroups.set(item.contentFp, []);
      fpGroups.get(item.contentFp).push(item);
    }

    const scoreCandidate = (c, preferredAv) => {
      let s = 0;
      if (preferredAv && c.avatar === preferredAv) s += 10000;
      if (!c.isDefaultAv && !placeholderAvatarSet.has(c.avatar)) s += 5000;
      if (c.inDom) s += 1000;
      if (c.starred) s += 300;
      if (c.editedAt > 0) s += 200;
      return s;
    };

    const result = singles.slice();
    for (const [fp, group] of fpGroups.entries()) {
      if (group.length === 1) {
        result.push(group[0]);
        continue;
      }
      const prefAv = preferredRealAvatarByFp.get(fp) || '';
      group.sort((a, b) => {
        const diff = scoreCandidate(b, prefAv) - scoreCandidate(a, prefAv);
        if (diff !== 0) return diff;
        if (b.editedAt !== a.editedAt) return b.editedAt - a.editedAt;
        if (b.addedAt !== a.addedAt) return b.addedAt - a.addedAt;
        return b.chid - a.chid;
      });
      const primary = group[0];
      primary.starred = group.some((x) => x.starred);
      primary.addedAt = Math.max(...group.map((x) => x.addedAt));
      primary.dupAvatars = group.slice(1).map((x) => ({
        chid: x.chid,
        avatar: x.avatar,
        name: x.name,
        fullUrl: x.fullUrl,
        thumbUrl: x.thumbUrl,
      }));
      result.push(primary);
    }

    return result;
  }

  function collectPopularTags(cards) {
    const counts = new Map();
    for (const c of cards) {
      for (const t of c.tags) {
        const s = String(t || '').trim();
        if (!s) continue;
        counts.set(s, (counts.get(s) || 0) + 1);
      }
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]).map((e) => e[0]);
  }

  function toggleFavChar(ch) {
    if (!ch || !ch.avatar) return false;
    const av = ch.avatar;
    const nativeStar = isNativeFav(ch);
    const cur = isCharFavorited(ch);
    if (cur) {
      store.localFavChars = store.localFavChars.filter((x) => x !== av);
      store.pinnedChars = store.pinnedChars.filter((x) => x !== av);
      store.favCharOrder = store.favCharOrder.filter((x) => x !== av);
      if (nativeStar && !store.hiddenNativeChars.includes(av)) store.hiddenNativeChars.push(av);
      saveStore();
      notify(`已取消收藏角色「${ch.name}」`, 'info');
      return false;
    } else {
      store.hiddenNativeChars = store.hiddenNativeChars.filter((x) => x !== av);
      if (!nativeStar && !store.localFavChars.includes(av)) store.localFavChars.unshift(av);
      store.favCharOrder = [av].concat(store.favCharOrder.filter((x) => x !== av));
      saveStore();
      notify(`已收藏角色「${ch.name}」`, 'success');
      return true;
    }
  }

  function getFavoriteCharacters() {
    const cards = getAllCharacterCards();
    const map = new Map();
    for (const c of cards) {
      if (!c.starred || map.has(c.avatar)) continue;
      map.set(c.avatar, {
        chid: c.chid,
        avatar: c.avatar,
        name: c.name,
        tags: c.tags.slice(0, 3).join('/'),
        preview: c.summary.slice(0, 90),
        thumb: c.thumbUrl,
        pinned: store.pinnedChars.includes(c.avatar),
      });
    }
    const activeAvs = Array.from(map.keys());
    let changed = false;
    const cleanOrder = store.favCharOrder.filter((av) => map.has(av));
    if (cleanOrder.length !== store.favCharOrder.length) changed = true;
    for (const av of activeAvs) {
      if (!cleanOrder.includes(av)) { cleanOrder.push(av); changed = true; }
    }
    if (changed) { store.favCharOrder = cleanOrder; saveStore(); }
    const pinned = [], normal = [];
    for (const av of store.favCharOrder) {
      const it = map.get(av);
      if (!it) continue;
      if (it.pinned) pinned.push(it); else normal.push(it);
    }
    return pinned.concat(normal);
  }

  function togglePinFavChar(avatar) {
    const list = getFavoriteCharacters();
    if (!list.some((c) => c.avatar === avatar)) return;
    const wasPinned = store.pinnedChars.includes(avatar);
    const pinnedAvs = list.filter((c) => c.pinned && c.avatar !== avatar).map((c) => c.avatar);
    const normalAvs = list.filter((c) => !c.pinned && c.avatar !== avatar).map((c) => c.avatar);
    if (wasPinned) {
      store.pinnedChars = store.pinnedChars.filter((x) => x !== avatar);
      store.favCharOrder = pinnedAvs.concat([avatar], normalAvs);
    } else {
      store.pinnedChars.unshift(avatar);
      store.favCharOrder = [avatar].concat(pinnedAvs, normalAvs);
    }
    saveStore();
  }

  function moveFavChar(avatar, delta) {
    const list = getFavoriteCharacters();
    const idx = list.findIndex((c) => c.avatar === avatar);
    const targetIdx = idx + delta;
    if (idx === -1 || targetIdx < 0 || targetIdx >= list.length) return;
    if (Boolean(list[targetIdx].pinned) !== Boolean(list[idx].pinned)) return;
    const avs = list.map((c) => c.avatar);
    [avs[idx], avs[targetIdx]] = [avs[targetIdx], avs[idx]];
    store.favCharOrder = avs;
    saveStore();
  }

  function normalizeFavChatsOrder() {
    store.favChats = store.favChats.filter(Boolean);
    store.favChats = store.favChats.filter((x) => x.pinned).concat(store.favChats.filter((x) => !x.pinned));
  }

  function isChatFavorited(key) {
    return store.favChats.some((c) => c && c.key === key);
  }

  function toggleFavChat(info) {
    const idx = store.favChats.findIndex((c) => c && c.key === info.key);
    if (idx !== -1) {
      store.favChats.splice(idx, 1);
      saveStore();
      notify(`已取消收藏「${info.chatName}」`, 'info');
      return false;
    }
    store.favChats.unshift(Object.assign({}, info, { savedAt: Date.now(), pinned: false }));
    normalizeFavChatsOrder();
    saveStore();
    notify(`已收藏对话「${info.chatName}」`, 'success');
    return true;
  }

  function togglePinFavChat(key) {
    const idx = store.favChats.findIndex((c) => c && c.key === key);
    if (idx === -1) return;
    const item = store.favChats.splice(idx, 1)[0];
    item.pinned = !item.pinned;
    if (item.pinned) store.favChats.unshift(item);
    else {
      const i = store.favChats.findIndex((c) => c && !c.pinned);
      if (i === -1) store.favChats.push(item); else store.favChats.splice(i, 0, item);
    }
    normalizeFavChatsOrder();
    saveStore();
  }

  function moveFavChat(key, delta) {
    normalizeFavChatsOrder();
    const idx = store.favChats.findIndex((c) => c && c.key === key);
    const targetIdx = idx + delta;
    if (idx === -1 || targetIdx < 0 || targetIdx >= store.favChats.length) return;
    if (Boolean(store.favChats[targetIdx].pinned) !== Boolean(store.favChats[idx].pinned)) return;
    [store.favChats[idx], store.favChats[targetIdx]] = [store.favChats[targetIdx], store.favChats[idx]];
    saveStore();
  }

  function parseRecentCard(card) {
    const ds = card.dataset || {};
    let avatar = ds.avatar || card.getAttribute('data-avatar') || card.getAttribute('avatar') || '';
    const groupId = ds.group || ds.groupId || card.getAttribute('data-group') || card.getAttribute('group') || '';
    const file = ds.file || ds.chat || ds.fileName || card.getAttribute('data-file') || card.getAttribute('file_name') || card.getAttribute('data-chat') || '';
    const img = card.querySelector('.avatar img, img');
    const thumb = img && img.src ? img.src : '';
    if (!avatar && thumb) {
      try {
        const f = new URL(thumb, P.location.href).searchParams.get('file');
        if (f) avatar = f;
      } catch (_) {}
    }
    const nameEl = card.querySelector('.chatName, .characterName, .recentChatName, .name');
    const msgEl = card.querySelector('.chatMessage, .mesPreview, .recentChatMessage, .message');
    const dateEl = card.querySelector('.chatDate, .recentChatDate, .date');
    const rawTitle = nameEl ? nameEl.textContent.trim() : '';
    const preview = msgEl ? msgEl.textContent.trim().replace(/\s+/g, ' ') : '';
    const date = dateEl ? dateEl.textContent.trim() : '';
    let charName = rawTitle;
    const ctx = getSTContext();
    if (!groupId && avatar && ctx && Array.isArray(ctx.characters)) {
      const ch = ctx.characters.find((c) => c && c.avatar === avatar);
      if (ch && ch.name) charName = ch.name;
    }
    const cleanFile = cleanFileName(file);
    const type = groupId ? 'group' : 'char';
    const key = type === 'group'
      ? `group:${groupId}|${cleanFile || rawTitle}`
      : `char:${avatar || charName}|${cleanFile || rawTitle}`;
    return {
      key, type, avatar, groupId,
      charName: charName || rawTitle || '未命名会话',
      chatName: rawTitle || cleanFile || charName || '未命名会话',
      file: cleanFile, preview, date,
      thumb: thumb || (avatar ? getAvatarThumb(avatar) : ''),
    };
  }

  function openCharacterInST(chid, avatar, name, editAfterOpen = false) {
    closeModal();
    const ctx = getSTContext();
    if (!ctx || !Array.isArray(ctx.characters)) return;
    let idx = typeof chid === 'number' && ctx.characters[chid] && ctx.characters[chid].avatar === avatar
      ? chid
      : ctx.characters.findIndex((c) => c && c.avatar === avatar);
    if (idx === -1 && name) idx = ctx.characters.findIndex((c) => c && c.name === name);
    if (idx === -1) { notify(`未找到角色「${name}」`, 'error'); return; }

    const afterSelect = () => {
      if (!editAfterOpen) return;
      P.setTimeout(() => {
        const rightIcon = D.getElementById('rightNavDrawerIcon');
        const rightPanel = D.getElementById('right-nav-panel');
        if (rightIcon && rightPanel && !rightPanel.classList.contains('openDrawer')) rightIcon.click();
      }, 160);
    };

    if (typeof ctx.selectCharacterById === 'function') {
      Promise.resolve(ctx.selectCharacterById(String(idx))).then(afterSelect).catch((e) => console.error('[Lens HomeHub]', e));
      return;
    }
    const cardEl = D.querySelector(`#rm_print_characters_block .character_select[chid="${idx}"]`);
    if (cardEl) { cardEl.click(); afterSelect(); }
  }

  async function deleteCharacterInST(chid, avatar, name) {
    const ctx = getSTContext();
    if (!ctx || !Array.isArray(ctx.characters)) return;
    let idx = ctx.characters.findIndex((c) => c && c.avatar === avatar);
    if (idx === -1 && typeof chid === 'number' && ctx.characters[chid]) idx = chid;
    if (idx === -1) { notify(`未找到角色「${name}」`, 'error'); return; }
    const ch = ctx.characters[idx];
    const displayName = (ch && ch.name) || name || '该角色';
    if (!P.confirm(`确定要删除角色卡「${displayName}」吗？此操作将从酒馆中移除该角色。`)) return;
    try {
      const resp = await P.fetch('/api/characters/delete', {
        method: 'POST',
        headers: getRequestHeaders(),
        body: JSON.stringify({ avatar_url: ch.avatar || avatar, delete_chats: false }),
      });
      if (resp && resp.ok) {
        ctx.characters.splice(idx, 1);
        closeModal();
        notify(`已删除角色「${displayName}」`, 'success');
        renderHomeHub();
        return;
      }
      notify('删除请求失败，请到酒馆角色抽屉中操作', 'error');
    } catch (err) {
      notify('删除出错：' + (err && err.message ? err.message : String(err)), 'error');
    }
  }

  function openFavChat(item) {
    const wp = D.querySelector('#chat > .welcomePanel');
    if (wp) {
      const cards = wp.querySelectorAll('.recentChatList .recentChat');
      for (const card of cards) {
        if (parseRecentCard(card).key === item.key) { card.click(); return; }
      }
    }
    const ctx = getSTContext();
    if (!ctx) return;
    if (item.type === 'group' && item.groupId && typeof ctx.openGroupById === 'function') {
      Promise.resolve(ctx.openGroupById(item.groupId)).then(() => {
        if (item.file && typeof ctx.openGroupChat === 'function') return ctx.openGroupChat(item.groupId, item.file);
      });
      return;
    }
    const chars = Array.isArray(ctx.characters) ? ctx.characters : [];
    let idx = chars.findIndex((c) => c && c.avatar === item.avatar);
    if (idx === -1 && item.charName) idx = chars.findIndex((c) => c && c.name === item.charName);
    if (idx === -1) { notify(`未找到对应角色「${item.charName}」`, 'error'); return; }
    if (typeof ctx.selectCharacterById === 'function') {
      Promise.resolve(ctx.selectCharacterById(String(idx))).then(() => {
        if (item.file && typeof ctx.openCharacterChat === 'function') return ctx.openCharacterChat(item.file);
      });
    }
  }

  function bookmarkCurrentChat() {
    const ctx = getSTContext();
    if (!ctx) return;
    const chatId = typeof ctx.getCurrentChatId === 'function' ? ctx.getCurrentChatId() : '';
    if (!chatId && !ctx.groupId && (ctx.characterId === undefined || ctx.characterId === null)) {
      notify('请先进入一个角色聊天再收藏当前会话', 'info');
      return;
    }
    const lastMes = D.querySelector('#chat > .mes:not(.smallSysMes):last-of-type .mes_text');
    const preview = lastMes ? lastMes.textContent.trim().replace(/\s+/g, ' ').slice(0, 80) : '';
    const d = new Date();
    const dateStr = `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`;
    let info = null;
    if (ctx.groupId && Array.isArray(ctx.groups)) {
      const grp = ctx.groups.find((g) => g && g.id === ctx.groupId);
      const file = cleanFileName(chatId);
      info = { key: `group:${ctx.groupId}|${file || (grp ? grp.name : '群聊')}`, type: 'group', avatar: '', groupId: ctx.groupId, charName: grp ? grp.name : '群聊', chatName: file || (grp ? grp.name : '群聊'), file, preview, date: dateStr, thumb: '' };
    } else if (ctx.characters && ctx.characterId != null && ctx.characters[ctx.characterId]) {
      const ch = ctx.characters[ctx.characterId];
      const file = cleanFileName(chatId || ch.chat || '');
      info = { key: `char:${ch.avatar}|${file || ch.name}`, type: 'char', avatar: ch.avatar, groupId: '', charName: ch.name || '未命名', chatName: file || ch.name || '当前会话', file, preview, date: dateStr, thumb: getAvatarThumb(ch.avatar) };
    }
    if (info) { toggleFavChat(info); renderHomeHub(); }
  }

  // ---------- 详情弹窗 / 收藏角色选择弹窗 (Shadow DOM) ----------
  function closeModal() {
    if (modalShadow) unregisterShadowRoot(modalShadow);
    if (modalHost) { modalHost.remove(); modalHost = null; modalShadow = null; }
  }

  function createModalHost() {
    closeModal();
    modalHost = D.createElement('div');
    modalHost.id = 'lens-home-modal-host';
    modalHost.style.cssText = 'position:fixed!important;inset:0!important;width:100vw!important;height:100dvh!important;z-index:2147483060!important;isolation:isolate!important;pointer-events:none!important;';
    D.body.appendChild(modalHost);
    modalShadow = modalHost.attachShadow({ mode: 'open' });
    registerShadowRoot(modalShadow);
    return modalShadow;
  }

  function openCharDetailModal(avatar) {
    const cards = getAllCharacterCards();
    const card = cards.find((c) => c.avatar === avatar);
    if (!card) return;
    const sr = createModalHost();
    const paint = () => {
      const starred = isCharFavorited(card.raw);
      sr.innerHTML = `
        <style>${DETAIL_MODAL_CSS}</style>
        <div class="veil" data-close="1">
          <div class="card" role="dialog" aria-label="${escHtml(card.name)}">
            <div class="hero">
              <img src="${escHtml(card.fullUrl)}" data-fb="${escHtml(card.thumbUrl)}" alt="" decoding="async">
              <div class="hero-scrim">
                <div class="title">${escHtml(card.name)}</div>
                <div class="author">@${escHtml(card.creator)}</div>
              </div>
              <button type="button" class="close-x" id="d-close" aria-label="关闭">×</button>
            </div>
            <div class="scroll-box">
              <div class="stack">
                ${card.tags.length ? `<div class="tag-list">${card.tags.map((t) => `<span class="tag">${escHtml(t)}</span>`).join('')}</div>` : ''}
                ${card.dupAvatars && card.dupAvatars.length ? `
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 11px;border-radius:11px;background:rgba(134,104,235,0.14);border:1px solid rgba(183,158,255,0.3);font-size:11.5px;color:#e6ddff;">
                    <span>已自动合并 ${card.dupAvatars.length} 张无图/同内容重复副本</span>
                    <button type="button" id="d-clean-dups" style="height:26px;padding:0 10px;border-radius:999px;border:1px solid rgba(248,113,113,0.45);background:rgba(239,68,68,0.18);color:#fecaca;font-size:11px;cursor:pointer;white-space:nowrap;">清理旧副本</button>
                  </div>
                ` : ''}
                ${card.notes ? `<div><div class="sec-lbl">角色简介 / 作者附注</div><div class="text-box">${escHtml(card.notes.slice(0, 600))}</div></div>` : ''}
                ${card.firstMes ? `<div><div class="sec-lbl">开场白预览</div><div class="text-box">${escHtml(cleanSummaryText(card.firstMes).slice(0, 500))}</div></div>` : ''}
              </div>
            </div>
            <div class="foot">
              <button type="button" class="btn-sec" id="d-star">${starred ? '★ 已收藏' : '☆ 收藏'}</button>
              <button type="button" class="btn-sec" id="d-edit">编辑</button>
              <button type="button" class="btn-del" id="d-del">删除</button>
              <button type="button" class="btn-pri" id="d-chat">开始对话</button>
            </div>
          </div>
        </div>
      `;
      registerShadowRoot(sr);
      const img = sr.querySelector('img[data-fb]');
      if (img) img.addEventListener('error', () => { const fb = img.getAttribute('data-fb'); if (fb && img.src !== fb) img.src = fb; });
      sr.querySelector('.veil').addEventListener('click', (e) => { if (e.target.getAttribute('data-close') === '1') closeModal(); });
      sr.querySelector('#d-close').addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); closeModal(); });
      sr.querySelector('#d-star').addEventListener('click', () => { toggleFavChar(card.raw); paint(); renderHomeHub(); });
      sr.querySelector('#d-edit').addEventListener('click', () => openCharacterInST(card.chid, card.avatar, card.name, true));
      sr.querySelector('#d-del').addEventListener('click', () => deleteCharacterInST(card.chid, card.avatar, card.name));
      const cleanDupBtn = sr.querySelector('#d-clean-dups');
      if (cleanDupBtn && card.dupAvatars && card.dupAvatars.length) {
        cleanDupBtn.addEventListener('click', async () => {
          if (!P.confirm(`确定要从酒馆删除「${card.name}」的 ${card.dupAvatars.length} 张旧无图/重复副本吗？（当前这张带图的完整角色卡会安全保留）`)) return;
          const ctx = getSTContext();
          let okCnt = 0;
          for (const dup of card.dupAvatars) {
            try {
              const resp = await P.fetch('/api/characters/delete', {
                method: 'POST',
                headers: getRequestHeaders(),
                body: JSON.stringify({ avatar_url: dup.avatar, delete_chats: false }),
              });
              if (resp && resp.ok) {
                okCnt++;
                if (ctx && Array.isArray(ctx.characters)) {
                  const di = ctx.characters.findIndex((x) => x && x.avatar === dup.avatar);
                  if (di !== -1) ctx.characters.splice(di, 1);
                }
              }
            } catch (_) {}
          }
          if (ctx && typeof ctx.getCharacters === 'function') {
            try { await ctx.getCharacters(); } catch (_) {}
          }
          card.dupAvatars = [];
          notify(okCnt ? `已清理 ${okCnt} 张重复旧副本` : '清理未能完成，请刷新后重试', okCnt ? 'success' : 'warning');
          paint();
          renderHomeHub(true);
        });
      }
      sr.querySelector('#d-chat').addEventListener('click', () => openCharacterInST(card.chid, card.avatar, card.name, false));
    };
    paint();
  }

  function openCharPickerModal() {
    pickerKeyword = '';
    const sr = createModalHost();
    const paint = () => {
      const ctx = getSTContext();
      const chars = ctx && Array.isArray(ctx.characters) ? ctx.characters : [];
      const kw = pickerKeyword.trim().toLowerCase();
      const list = chars.filter((c) => {
        if (!c || !c.avatar) return false;
        if (!kw) return true;
        const tags = (Array.isArray(c.tags) ? c.tags : (c.data && Array.isArray(c.data.tags) ? c.data.tags : [])).join(' ');
        return (String(c.name || '') + ' ' + tags).toLowerCase().includes(kw);
      }).sort((a, b) => Number(isCharFavorited(b)) - Number(isCharFavorited(a)));

      sr.innerHTML = `
        <style>${DETAIL_MODAL_CSS}</style>
        <div class="veil" data-close="1">
          <div class="card" role="dialog" aria-label="管理收藏角色">
            <div class="p-head">
              <div style="font-size:15px;font-weight:700;color:#fff;">✦ 管理收藏角色</div>
              <button type="button" class="btn-sec" id="p-done" style="height:30px;border-radius:999px;">完成</button>
            </div>
            <div class="p-search">
              <input class="p-inp" id="p-search" type="text" placeholder="搜索角色名或标签…" value="${escHtml(pickerKeyword)}">
            </div>
            <div class="scroll-box">
              <div class="stack">
                ${list.length ? list.slice(0, 150).map((c) => {
                  const on = isCharFavorited(c);
                  const tags = (Array.isArray(c.tags) ? c.tags : (c.data && Array.isArray(c.data.tags) ? c.data.tags : [])).slice(0, 3).join(' / ');
                  return `<div class="p-row ${on ? 'on' : ''}" data-av="${escHtml(c.avatar)}">
                    <img class="p-av" src="${escHtml(getAvatarThumb(c.avatar))}" alt="" loading="lazy">
                    <div class="p-info"><div class="p-name">${escHtml(c.name || '未命名')}</div><div class="p-tags">${escHtml(tags || '点击收藏或取消')}</div></div>
                    <span class="p-star">${on ? STAR_FILLED_SVG : STAR_OUTLINE_SVG}</span>
                  </div>`;
                }).join('') : '<div style="padding:26px;text-align:center;color:rgba(186,188,206,0.7);">未找到匹配角色卡</div>'}
              </div>
            </div>
          </div>
        </div>
      `;
      registerShadowRoot(sr);
      sr.querySelector('.veil').addEventListener('click', (e) => { if (e.target.getAttribute('data-close') === '1') closeModal(); });
      sr.querySelector('#p-done').addEventListener('click', closeModal);
      const inp = sr.querySelector('#p-search');
      if (inp) {
        inp.addEventListener('input', () => {
          pickerKeyword = inp.value;
          const pos = inp.selectionStart;
          paint();
          const nxt = sr.querySelector('#p-search');
          if (nxt) { nxt.focus(); try { nxt.setSelectionRange(pos, pos); } catch (_) {} }
        });
      }
      sr.querySelectorAll('[data-av]').forEach((row) => {
        row.addEventListener('click', () => {
          const av = row.getAttribute('data-av');
          const ch = chars.find((c) => c && c.avatar === av);
          if (!ch) return;
          toggleFavChar(ch);
          paint();
          renderHomeHub();
        });
      });
    };
    paint();
  }

  // ---------- 隐藏冗余首页元素（绝不隐藏原生顶栏和原背景） ----------
  const EXPAND_BTN_SEL = '.showAllRecentChats, .recentChatsToggle, .showMoreChatsButton, .recentChatExpandButton';
  const CHEV_DOWN = '.fa-chevron-down, .fa-angle-down, .fa-caret-down';
  const CHEV_UP = '.fa-chevron-up, .fa-angle-up, .fa-caret-up';

  function isExpandMoreNode(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.matches(EXPAND_BTN_SEL) || el.querySelector(EXPAND_BTN_SEL)) return true;
    const hasChev = el.matches(CHEV_DOWN + ',' + CHEV_UP) || !!el.querySelector(CHEV_DOWN + ',' + CHEV_UP);
    return hasChev && (el.textContent || '').trim().length <= 14;
  }

  function hideWelcomeClutter(wp, recentList) {
    const keepIds = new Set(['lens-home-head', 'lens-update-banner', 'lens-home-tabs', 'lens-home-body']);
    const listHost = recentList.parentElement;
    if (listHost) {
      for (const el of Array.from(listHost.children)) {
        if (el === recentList || keepIds.has(el.id)) continue;
        if (isExpandMoreNode(el)) { el.classList.add('lens-recent-more-btn'); el.classList.remove('lens-welcome-hidden'); continue; }
        el.classList.add('lens-welcome-hidden');
      }
    }
    let keepBranch = listHost;
    while (keepBranch && keepBranch.parentElement && keepBranch.parentElement !== wp) keepBranch = keepBranch.parentElement;
    for (const el of Array.from(wp.children)) {
      if (el === recentList || el === keepBranch || keepIds.has(el.id)) continue;
      if (isExpandMoreNode(el)) { el.classList.add('lens-recent-more-btn'); el.classList.remove('lens-welcome-hidden'); continue; }
      el.classList.add('lens-welcome-hidden');
    }
    const chatEl = D.getElementById('chat');
    if (chatEl) {
      for (const el of Array.from(chatEl.children)) {
        if (el !== wp) el.classList.add('lens-welcome-hidden');
      }
    }
  }

  function autoExpandRecentChats(wp) {
    if (dead || !wp || store.activeTab !== 'recent' || wp.dataset.lensAutoExpanded === '1') return;
    const cards = wp.querySelectorAll('.recentChatList .recentChat');
    if (!cards.length) return;
    const cand = wp.querySelector(EXPAND_BTN_SEL + ', .lens-recent-more-btn');
    if (!cand || cand.matches(CHEV_UP) || cand.querySelector(CHEV_UP)) return;
    wp.dataset.lensAutoExpanded = '1';
    const btn = cand.matches('button,[role="button"],.menu_button') ? cand : (cand.querySelector('button,[role="button"],.menu_button,' + CHEV_DOWN) || cand);
    P.setTimeout(() => {
      if (!dead && btn && btn.isConnected && store.activeTab === 'recent') {
        btn.click();
        P.setTimeout(() => { decorateRecentCards(wp); updateTabCounts(wp); }, 180);
      }
    }, 60);
  }

  function decorateRecentCards(wp) {
    const cards = wp.querySelectorAll('.recentChatList .recentChat');
    for (const card of cards) {
      const info = parseRecentCard(card);
      const starred = isChatFavorited(info.key);
      let btn = card.querySelector('button.lens-chat-star-btn');
      if (!btn) {
        btn = D.createElement('button');
        btn.type = 'button';
        btn.className = 'lens-chat-star-btn';
        btn.setAttribute('aria-label', '收藏此对话');
        const pinBtn = card.querySelector('.pinChat, [class*="pin"], .fa-thumbtack, .renameChat, .deleteChat');
        const target = pinBtn && pinBtn.closest ? (pinBtn.closest('button,.menu_button,.recentChatButton') || pinBtn) : null;
        if (target && target.parentElement) target.parentElement.insertBefore(btn, target);
        else card.appendChild(btn);
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          const nowOn = toggleFavChat(parseRecentCard(card));
          btn.classList.toggle('starred', nowOn);
          btn.innerHTML = nowOn ? STAR_FILLED_SVG : STAR_OUTLINE_SVG;
          updateTabCounts(wp);
        });
      }
      btn.classList.toggle('starred', starred);
      btn.innerHTML = starred ? STAR_FILLED_SVG : STAR_OUTLINE_SVG;
    }
  }

  function updateTabCounts(wp) {
    const tabs = wp.querySelector('#lens-home-tabs');
    if (!tabs) return;
    const allChars = getAllCharacterCards();
    const favChars = getFavoriteCharacters();
    const setC = (k, n) => {
      const el = tabs.querySelector(`[data-cnt="${k}"]`);
      if (el) el.textContent = n ? String(n) : '';
    };
    setC('chars', allChars.length);
    setC('fav_chats', store.favChats.length);
    setC('fav_chars', favChars.length);
  }

  // ---------- 渲染 4 个首页视图 ----------
  function renderHomeBody(wp) {
    const body = wp.querySelector('#lens-home-body');
    if (!body) return;
    const chatScroller = D.getElementById('chat');
    const savedScroll = chatScroller ? chatScroller.scrollTop : 0;

    const isRecent = store.activeTab === 'recent';
    wp.classList.toggle('lens-hide-recent', !isRecent);
    body.hidden = isRecent;
    if (isRecent) { sortMode = false; return; }

    // 视图 1：角色卡主视图（分类逻辑清晰 + 自由行列/比例/间距布局与分页）
    if (store.activeTab === 'chars') {
      const allCards = getAllCharacterCards();
      const allTags = collectPopularTags(allCards);
      const visibleTags = tagsExpanded ? allTags : allTags.slice(0, 7);
      const kw = charSearch.trim().toLowerCase();

      const effCols = plazaPrefs.cols > 0 ? plazaPrefs.cols : ((P.innerWidth || 390) >= 640 ? 3 : 2);
      const layoutCustom = plazaPrefs.cols !== 0 || plazaPrefs.rows !== 0 || plazaPrefs.ratio !== '3 / 4.15' || plazaPrefs.gap !== 10 || !plazaPrefs.showCreator || !plazaPrefs.showMeta;
      const layoutBtnText = plazaPrefs.cols > 0 || plazaPrefs.rows > 0
        ? `⊞ ${plazaPrefs.cols > 0 ? plazaPrefs.cols + '列' : '自动'}${plazaPrefs.rows > 0 ? '×' + plazaPrefs.rows + '行' : ''}`
        : '⊞ 布局';

      const layoutPanelHtml = (charViewMode === 'all' && layoutPanelOpen) ? `
        <div id="lens-layout-panel">
          <div class="lens-lp-head">
            <span>⊞ 首页角色卡布局设置</span>
            <button type="button" class="lens-lp-pill" id="lens-lp-reset">恢复默认</button>
          </div>
          <div class="lens-lp-group">
            <div class="lens-lp-lbl"><span>每行列数</span><span>当前：${plazaPrefs.cols === 0 ? `自动 (${effCols}列)` : `${plazaPrefs.cols} 列`}</span></div>
            <div class="lens-lp-pills">
              ${[0, 1, 2, 3, 4, 5].map((n) => `<button type="button" class="lens-lp-pill ${plazaPrefs.cols === n ? 'active' : ''}" data-lp-cols="${n}">${n === 0 ? '自动' : n + '列'}</button>`).join('')}
            </div>
          </div>
          <div class="lens-lp-group">
            <div class="lens-lp-lbl"><span>每页显示行数（自动分页）</span><span>${plazaPrefs.rows === 0 ? '不限（全部展开）' : `每页 ${plazaPrefs.rows} 行 · ${effCols * plazaPrefs.rows} 张`}</span></div>
            <div class="lens-lp-pills">
              ${[0, 2, 3, 4, 5, 6, 8].map((r) => `<button type="button" class="lens-lp-pill ${plazaPrefs.rows === r ? 'active' : ''}" data-lp-rows="${r}">${r === 0 ? '不限' : r + '行'}</button>`).join('')}
            </div>
          </div>
          <div class="lens-lp-group">
            <div class="lens-lp-lbl"><span>卡片比例 & 间距</span></div>
            <div class="lens-lp-pills">
              ${[['3 / 4.15', '竖版 3:4'], ['2 / 3', '修长 2:3'], ['1 / 1', '方形 1:1'], ['4 / 3', '横版 4:3']].map(([val, lbl]) => `<button type="button" class="lens-lp-pill ${plazaPrefs.ratio === val ? 'active' : ''}" data-lp-ratio="${val}">${lbl}</button>`).join('')}
              ${[[6, '紧凑'], [10, '标准'], [14, '宽松']].map(([g, lbl]) => `<button type="button" class="lens-lp-pill ${plazaPrefs.gap === g ? 'active' : ''}" data-lp-gap="${g}">${lbl}间距</button>`).join('')}
            </div>
          </div>
          <div class="lens-lp-toggles">
            <button type="button" class="lens-lp-pill ${plazaPrefs.showCreator ? 'active' : ''}" id="lens-lp-creator">${plazaPrefs.showCreator ? '✓ 显示 @作者' : '✕ 隐藏 @作者'}</button>
            <button type="button" class="lens-lp-pill ${plazaPrefs.showMeta ? 'active' : ''}" id="lens-lp-meta">${plazaPrefs.showMeta ? '✓ 显示标签与简介' : '✕ 仅显示立绘与名字'}</button>
          </div>
        </div>
      ` : '';

      let contentHtml = '';
      if (charViewMode === 'creators') {
        const cmap = new Map();
        for (const c of allCards) {
          if (kw && !c.creator.toLowerCase().includes(kw) && !c.name.toLowerCase().includes(kw)) continue;
          if (!cmap.has(c.creator)) cmap.set(c.creator, { name: c.creator, items: [], thumb: c.thumbUrl });
          cmap.get(c.creator).items.push(c);
        }
        const creators = Array.from(cmap.values()).sort((a, b) => b.items.length - a.items.length);
        contentHtml = creators.length
          ? `<div class="lens-creator-list">${creators.map((cr) => `
              <div class="lens-creator-row" data-pick-creator="${escHtml(cr.name)}">
                <img class="lens-creator-av" src="${escHtml(cr.thumb)}" alt="" loading="lazy">
                <div class="lens-creator-info">
                  <div class="lens-creator-name">@${escHtml(cr.name)}</div>
                  <div class="lens-creator-works">代表作：${escHtml(cr.items.slice(0, 4).map((x) => x.name).join(' · '))}</div>
                </div>
                <span class="lens-creator-cnt">${cr.items.length} 张</span>
              </div>
            `).join('')}</div>`
          : '<div class="lens-fav-empty">没有找到匹配的创作者</div>';
      } else {
        let filtered = allCards.filter((c) => {
          if (selectedCreator && c.creator !== selectedCreator) return false;
          if (selectedTag !== 'ALL' && !c.tags.includes(selectedTag)) return false;
          if (kw) {
            const hay = (c.name + ' ' + c.creator + ' ' + c.tags.join(' ') + ' ' + c.summary).toLowerCase();
            if (!hay.includes(kw)) return false;
          }
          return true;
        });
        if (plazaPrefs.sortBy === 'newest') filtered.sort((a, b) => b.addedAt - a.addedAt);
        else if (plazaPrefs.sortBy === 'name') filtered.sort((a, b) => a.name.localeCompare(b.name, 'zh-Hans-CN'));
        else if (plazaPrefs.sortBy === 'fav') filtered.sort((a, b) => Number(b.starred) - Number(a.starred) || (b.addedAt - a.addedAt));
        else if (plazaPrefs.sortBy === 'random') {
          filtered.sort((a, b) => {
            if (!randomSeedMap.has(a.avatar)) randomSeedMap.set(a.avatar, Math.random());
            if (!randomSeedMap.has(b.avatar)) randomSeedMap.set(b.avatar, Math.random());
            return randomSeedMap.get(a.avatar) - randomSeedMap.get(b.avatar);
          });
        }

        const usePaging = plazaPrefs.rows > 0;
        const pageSize = usePaging ? Math.max(1, effCols * plazaPrefs.rows) : filtered.length;
        const totalPages = usePaging ? Math.max(1, Math.ceil(filtered.length / pageSize)) : 1;
        if (charPage > totalPages) charPage = totalPages;
        if (charPage < 1) charPage = 1;
        const shownCards = usePaging ? filtered.slice((charPage - 1) * pageSize, charPage * pageSize) : filtered;

        const creatorBanner = selectedCreator
          ? `<div class="lens-creator-banner"><span>正在查看 <strong>@${escHtml(selectedCreator)}</strong> 的角色卡 (${filtered.length})</span><button type="button" class="lens-head-pill" id="lens-clear-creator">查看全部</button></div>`
          : '';

        const gridStyle = `--lens-grid-cols:${effCols};--lens-grid-gap:${plazaPrefs.gap}px;--lens-card-ratio:${plazaPrefs.ratio};`;
        const gridHtml = shownCards.length
          ? `<div class="lens-card-grid ${plazaPrefs.cols > 0 || plazaPrefs.gap !== 10 ? 'lens-custom-grid' : ''}" data-cols="${effCols}" style="${gridStyle}">${shownCards.map((c) => `
              <article class="lens-char-card" data-open-detail="${escHtml(c.avatar)}">
                <img class="lens-char-pic" src="${escHtml(c.fullUrl)}" data-fb="${escHtml(c.thumbUrl)}" data-av="${escHtml(c.avatar)}" data-fp="${escHtml(c.contentFp)}" data-has-dups="${c.dupAvatars && c.dupAvatars.length ? '1' : '0'}" alt="${escHtml(c.name)}" loading="lazy" decoding="async">
                ${plazaPrefs.showCreator ? `<div class="lens-char-creator">@${escHtml(c.creator)}</div>` : ''}
                <button type="button" class="lens-char-star ${c.starred ? 'on' : ''}" data-star-av="${escHtml(c.avatar)}" aria-label="收藏">${c.starred ? STAR_FILLED_SVG : STAR_OUTLINE_SVG}</button>
                <div class="lens-char-scrim">
                  <div class="lens-char-name">${escHtml(c.name)}</div>
                  ${plazaPrefs.showMeta ? `<div class="lens-char-tags">${escHtml(c.tags.length ? c.tags.slice(0, 3).join(' / ') : '未设置标签')}</div><div class="lens-char-desc">${escHtml(c.summary)}</div>` : ''}
                </div>
              </article>
            `).join('')}</div>`
          : `<div class="lens-fav-empty">没有符合条件的角色卡<small>点右上角「+ 导入」即可快速导入新角色卡</small></div>`;

        const pagerHtml = (usePaging && totalPages > 1) ? `
          <div class="lens-pager">
            <button type="button" class="lens-pager-btn" id="lens-page-prev" ${charPage <= 1 ? 'disabled' : ''}>‹ 上一页</button>
            <span class="lens-pager-info">第 ${charPage} / ${totalPages} 页 · 共 ${filtered.length} 张</span>
            <button type="button" class="lens-pager-btn" id="lens-page-next" ${charPage >= totalPages ? 'disabled' : ''}>下一页 ›</button>
          </div>
        ` : '';

        contentHtml = creatorBanner + gridHtml + pagerHtml;
      }

      body.innerHTML = `
        <div class="lens-chars-search-row">
          <div class="lens-chars-search-box">
            ${SEARCH_SVG}
            <input class="lens-chars-search-inp" id="lens-char-search" type="text" placeholder="搜索角色名 / @作者 / 标签…" value="${escHtml(charSearch)}">
          </div>
          <button type="button" class="lens-import-pill" id="lens-smart-import-btn">+ 导入</button>
        </div>
        <div class="lens-mode-row">
          <div class="lens-mode-seg" role="tablist">
            <button type="button" class="lens-mode-btn ${charViewMode === 'all' ? 'active' : ''}" data-cmode="all">全部角色</button>
            <button type="button" class="lens-mode-btn ${charViewMode === 'creators' ? 'active' : ''}" data-cmode="creators">按作者</button>
          </div>
          ${charViewMode === 'all' ? `
            <div class="lens-mode-right">
              <button type="button" class="lens-layout-btn ${layoutPanelOpen || layoutCustom ? 'active' : ''}" id="lens-layout-toggle-btn" title="自定义角色卡行列与比例">${escHtml(layoutBtnText)}</button>
              <div class="lens-sort-wrap">
                <button type="button" class="lens-sort-btn ${sortMenuOpen ? 'active' : ''}" id="lens-sort-toggle-btn" aria-haspopup="listbox" aria-expanded="${sortMenuOpen ? 'true' : 'false'}">
                  <span>${escHtml(({ newest: '最新添加', fav: '收藏优先', name: '按名称', random: '随机排序' })[plazaPrefs.sortBy] || '最新添加')}</span>
                  <span class="lens-sort-caret">${sortMenuOpen ? '▴' : '▾'}</span>
                </button>
                ${sortMenuOpen ? `
                  <div class="lens-sort-menu" id="lens-sort-menu" role="listbox">
                    ${[['newest', '最新添加'], ['fav', '收藏优先'], ['name', '按名称'], ['random', '随机排序']].map(([val, lbl]) => `
                      <button type="button" class="lens-sort-opt ${plazaPrefs.sortBy === val ? 'active' : ''}" data-sort-val="${val}">
                        <span>${lbl}</span>
                        <span class="lens-sort-chk">${plazaPrefs.sortBy === val ? '✓' : ''}</span>
                      </button>
                    `).join('')}
                  </div>
                ` : ''}
              </div>
            </div>
          ` : `<span style="font-size:11.5px;color:var(--lens-dim);">点击作者查看其全部作品</span>`}
        </div>
        ${layoutPanelHtml}
        ${charViewMode === 'all' && allTags.length ? `
          <div class="lens-tags-row ${tagsExpanded ? 'expanded' : ''}">
            <button type="button" class="lens-tag-chip ${selectedTag === 'ALL' ? 'active' : ''}" data-tag="ALL">全部</button>
            ${visibleTags.map((t) => `<button type="button" class="lens-tag-chip ${selectedTag === t ? 'active' : ''}" data-tag="${escHtml(t)}">${escHtml(t)}</button>`).join('')}
            ${allTags.length > 7 ? `<button type="button" class="lens-tag-more" id="lens-tags-toggle">${tagsExpanded ? '收起 ▴' : '展开全部 ▾'}</button>` : ''}
          </div>
        ` : ''}
        ${contentHtml}
      `;

      // Bind Character Hub events
      body.querySelectorAll('img[data-fb]').forEach((img) => {
        img.addEventListener('error', () => {
          const fb = img.getAttribute('data-fb');
          if (fb && img.src !== fb) { img.removeAttribute('data-fb'); img.src = fb; }
        });
        if (img.getAttribute('data-has-dups') === '1') {
          const av = img.getAttribute('data-av') || '';
          const fp = img.getAttribute('data-fp') || '';
          const checkPlaceholder = () => {
            if (!av || !fp || placeholderAvatarSet.has(av)) return;
            if (isLikelyPlaceholderImage(img)) {
              placeholderAvatarSet.add(av);
              const found = allCards.find((x) => x.avatar === av);
              if (found && found.dupAvatars && found.dupAvatars.length) {
                const alt = found.dupAvatars.find((d) => !placeholderAvatarSet.has(d.avatar));
                if (alt) {
                  preferredRealAvatarByFp.set(fp, alt.avatar);
                  renderHomeBody(wp);
                }
              }
            }
          };
          if (img.complete && img.naturalWidth > 0) checkPlaceholder();
          else img.addEventListener('load', checkPlaceholder, { once: true });
        }
      });
      const sInp = body.querySelector('#lens-char-search');
      if (sInp) {
        sInp.addEventListener('input', () => {
          charSearch = sInp.value;
          charPage = 1;
          const pos = sInp.selectionStart;
          renderHomeBody(wp);
          const nxt = body.querySelector('#lens-char-search');
          if (nxt) { nxt.focus(); try { nxt.setSelectionRange(pos, pos); } catch (_) {} }
        });
      }
      const impBtn = body.querySelector('#lens-smart-import-btn');
      if (impBtn) impBtn.addEventListener('click', () => openWorkshop('importer'));
      body.querySelectorAll('[data-cmode]').forEach((b) => {
        b.addEventListener('click', () => {
          charViewMode = b.getAttribute('data-cmode');
          charPage = 1;
          if (charViewMode === 'creators') { selectedCreator = ''; selectedTag = 'ALL'; layoutPanelOpen = false; sortMenuOpen = false; }
          renderHomeBody(wp);
        });
      });
      const lpToggle = body.querySelector('#lens-layout-toggle-btn');
      if (lpToggle) lpToggle.addEventListener('click', (e) => { e.stopPropagation(); layoutPanelOpen = !layoutPanelOpen; if (layoutPanelOpen) sortMenuOpen = false; renderHomeBody(wp); });

      body.querySelectorAll('[data-lp-cols]').forEach((b) => {
        b.addEventListener('click', () => { plazaPrefs.cols = Number(b.getAttribute('data-lp-cols')); charPage = 1; savePlazaPrefs(); renderHomeBody(wp); });
      });
      body.querySelectorAll('[data-lp-rows]').forEach((b) => {
        b.addEventListener('click', () => { plazaPrefs.rows = Number(b.getAttribute('data-lp-rows')); charPage = 1; savePlazaPrefs(); renderHomeBody(wp); });
      });
      body.querySelectorAll('[data-lp-ratio]').forEach((b) => {
        b.addEventListener('click', () => { plazaPrefs.ratio = b.getAttribute('data-lp-ratio'); savePlazaPrefs(); renderHomeBody(wp); });
      });
      body.querySelectorAll('[data-lp-gap]').forEach((b) => {
        b.addEventListener('click', () => { plazaPrefs.gap = Number(b.getAttribute('data-lp-gap')); savePlazaPrefs(); renderHomeBody(wp); });
      });
      const lpCr = body.querySelector('#lens-lp-creator');
      if (lpCr) lpCr.addEventListener('click', () => { plazaPrefs.showCreator = !plazaPrefs.showCreator; savePlazaPrefs(); renderHomeBody(wp); });
      const lpMeta = body.querySelector('#lens-lp-meta');
      if (lpMeta) lpMeta.addEventListener('click', () => { plazaPrefs.showMeta = !plazaPrefs.showMeta; savePlazaPrefs(); renderHomeBody(wp); });
      const lpReset = body.querySelector('#lens-lp-reset');
      if (lpReset) lpReset.addEventListener('click', () => { plazaPrefs = Object.assign({}, DEFAULT_PLAZA_PREFS, { sortBy: plazaPrefs.sortBy }); charPage = 1; savePlazaPrefs(); renderHomeBody(wp); notify('已恢复默认角色卡布局', 'info'); });

      const sortToggle = body.querySelector('#lens-sort-toggle-btn');
      if (sortToggle) {
        sortToggle.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          sortMenuOpen = !sortMenuOpen;
          if (sortMenuOpen) layoutPanelOpen = false;
          renderHomeBody(wp);
        });
      }
      body.querySelectorAll('[data-sort-val]').forEach((optBtn) => {
        optBtn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          plazaPrefs.sortBy = optBtn.getAttribute('data-sort-val');
          sortMenuOpen = false;
          charPage = 1;
          if (plazaPrefs.sortBy === 'random') randomSeedMap.clear();
          savePlazaPrefs();
          renderHomeBody(wp);
        });
      });
      body.querySelectorAll('[data-tag]').forEach((b) => {
        b.addEventListener('click', () => { selectedTag = b.getAttribute('data-tag'); charPage = 1; renderHomeBody(wp); });
      });
      const tExp = body.querySelector('#lens-tags-toggle');
      if (tExp) tExp.addEventListener('click', () => { tagsExpanded = !tagsExpanded; renderHomeBody(wp); });
      body.querySelectorAll('[data-pick-creator]').forEach((r) => {
        r.addEventListener('click', () => {
          selectedCreator = r.getAttribute('data-pick-creator');
          charViewMode = 'all';
          charPage = 1;
          renderHomeBody(wp);
        });
      });
      const clrCr = body.querySelector('#lens-clear-creator');
      if (clrCr) clrCr.addEventListener('click', () => { selectedCreator = ''; charPage = 1; renderHomeBody(wp); });
      const prevBtn = body.querySelector('#lens-page-prev');
      if (prevBtn) prevBtn.addEventListener('click', () => { if (charPage > 1) { charPage--; renderHomeBody(wp); if (chatScroller) chatScroller.scrollTop = 0; } });
      const nextBtn = body.querySelector('#lens-page-next');
      if (nextBtn) nextBtn.addEventListener('click', () => { charPage++; renderHomeBody(wp); if (chatScroller) chatScroller.scrollTop = 0; });

      body.querySelectorAll('[data-star-av]').forEach((b) => {
        b.addEventListener('click', (e) => {
          e.preventDefault(); e.stopPropagation();
          const av = b.getAttribute('data-star-av');
          const found = allCards.find((x) => x.avatar === av);
          if (found) { toggleFavChar(found.raw); updateTabCounts(wp); renderHomeBody(wp); }
        });
      });
      body.querySelectorAll('[data-open-detail]').forEach((cardEl) => {
        cardEl.addEventListener('click', (e) => {
          if (e.target && e.target.closest && e.target.closest('[data-star-av]')) return;
          openCharDetailModal(cardEl.getAttribute('data-open-detail'));
        });
      });
    } else if (store.activeTab === 'fav_chats') {
      normalizeFavChatsOrder();
      const kw = sortMode ? '' : favSearch.trim().toLowerCase();
      const all = store.favChats;
      const filtered = kw ? all.filter((c) => (c.chatName + ' ' + c.charName + ' ' + c.preview).toLowerCase().includes(kw)) : all;

      body.innerHTML = `
        <div class="lens-fav-toolbar">
          <span style="font-size:12px;color:var(--lens-muted);">已收藏 ${all.length} 段对话存档</span>
          <button type="button" class="lens-head-pill ${sortMode ? 'accent' : ''}" id="lens-fav-sort-btn">${sortMode ? '完成排序' : '排序 / 置顶'}</button>
        </div>
        ${!sortMode && all.length > 4 ? `<div class="lens-chars-search-box">${SEARCH_SVG}<input class="lens-chars-search-inp" id="lens-fav-search" type="text" placeholder="搜索收藏的对话…" value="${escHtml(favSearch)}"></div>` : ''}
        ${filtered.length ? filtered.map((item, idx) => {
          const canUp = idx > 0 && Boolean(filtered[idx - 1].pinned) === Boolean(item.pinned);
          const canDown = idx < filtered.length - 1 && Boolean(filtered[idx + 1].pinned) === Boolean(item.pinned);
          return `<div class="lens-fav-card ${item.pinned ? 'pinned' : ''} ${sortMode ? 'sorting' : ''}" data-open-chat="${escHtml(item.key)}">
            <img class="lens-card-av" src="${escHtml(item.thumb || getAvatarThumb(item.avatar))}" alt="" loading="lazy">
            <div class="lens-card-main">
              <div class="lens-card-top">
                <div class="lens-card-title-wrap">
                  ${item.pinned ? '<span class="lens-pin-tag">顶</span>' : ''}
                  <span class="lens-card-title">${escHtml(item.chatName || item.charName)}</span>
                </div>
                <div class="lens-card-right">
                  ${sortMode ? `
                    <button type="button" class="lens-card-btn ${item.pinned ? 'on' : ''}" data-pin-chat="${escHtml(item.key)}">${item.pinned ? PIN_FILLED_SVG : PIN_SVG}</button>
                    <button type="button" class="lens-card-btn" data-mv-chat="${escHtml(item.key)}" data-dir="-1" ${canUp ? '' : 'disabled style="opacity:0.25"'}>${UP_SVG}</button>
                    <button type="button" class="lens-card-btn" data-mv-chat="${escHtml(item.key)}" data-dir="1" ${canDown ? '' : 'disabled style="opacity:0.25"'}>${DOWN_SVG}</button>
                  ` : `
                    ${item.date ? `<span class="lens-card-meta">${escHtml(item.date)}</span>` : ''}
                    <button type="button" class="lens-card-btn ${item.pinned ? 'on' : ''}" data-pin-chat="${escHtml(item.key)}">${item.pinned ? PIN_FILLED_SVG : PIN_SVG}</button>
                    <button type="button" class="lens-card-btn on" data-unstar-chat="${escHtml(item.key)}">${STAR_FILLED_SVG}</button>
                  `}
                </div>
              </div>
              <div class="lens-card-sub">${escHtml(item.preview || '点击继续这段对话')}</div>
            </div>
          </div>`;
        }).join('') : '<div class="lens-fav-empty">还没有收藏的对话存档<small>在「最近会话」卡片点 ☆，或在聊天页魔棒菜单点「收藏当前会话」即可加入</small></div>'}
      `;

      body.querySelector('#lens-fav-sort-btn').addEventListener('click', () => { sortMode = !sortMode; renderHomeBody(wp); });
      const fs = body.querySelector('#lens-fav-search');
      if (fs) fs.addEventListener('input', () => { favSearch = fs.value; renderHomeBody(wp); });
      body.querySelectorAll('[data-open-chat]').forEach((el) => {
        el.addEventListener('click', (e) => {
          if (sortMode || (e.target && e.target.closest('button'))) return;
          const it = store.favChats.find((x) => x && x.key === el.getAttribute('data-open-chat'));
          if (it) openFavChat(it);
        });
      });
      body.querySelectorAll('[data-pin-chat]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); togglePinFavChat(b.getAttribute('data-pin-chat')); renderHomeBody(wp); }));
      body.querySelectorAll('[data-mv-chat]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); moveFavChat(b.getAttribute('data-mv-chat'), Number(b.getAttribute('data-dir'))); renderHomeBody(wp); }));
      body.querySelectorAll('[data-unstar-chat]').forEach((b) => b.addEventListener('click', (e) => {
        e.stopPropagation();
        const it = store.favChats.find((x) => x && x.key === b.getAttribute('data-unstar-chat'));
        if (it) { toggleFavChat(it); decorateRecentCards(wp); updateTabCounts(wp); renderHomeBody(wp); }
      }));
    } else if (store.activeTab === 'fav_chars') {
      const allChars = getFavoriteCharacters();
      const kw = sortMode ? '' : favSearch.trim().toLowerCase();
      const filtered = kw ? allChars.filter((c) => (c.name + ' ' + c.tags + ' ' + c.preview).toLowerCase().includes(kw)) : allChars;

      body.innerHTML = `
        <div class="lens-fav-toolbar">
          <span style="font-size:12px;color:var(--lens-muted);">已收藏 ${allChars.length} 位角色</span>
          <div style="display:flex;gap:6px;">
            <button type="button" class="lens-head-pill ${sortMode ? 'accent' : ''}" id="lens-fav-sort-btn">${sortMode ? '完成排序' : '排序'}</button>
            <button type="button" class="lens-head-pill accent" id="lens-fav-add-btn">+ 挑选角色</button>
          </div>
        </div>
        ${!sortMode && allChars.length > 4 ? `<div class="lens-chars-search-box">${SEARCH_SVG}<input class="lens-chars-search-inp" id="lens-fav-search" type="text" placeholder="搜索收藏的角色…" value="${escHtml(favSearch)}"></div>` : ''}
        ${filtered.length ? filtered.map((ch, idx) => {
          const canUp = idx > 0 && Boolean(filtered[idx - 1].pinned) === Boolean(ch.pinned);
          const canDown = idx < filtered.length - 1 && Boolean(filtered[idx + 1].pinned) === Boolean(ch.pinned);
          return `<div class="lens-fav-card ${ch.pinned ? 'pinned' : ''} ${sortMode ? 'sorting' : ''}" data-open-char="${escHtml(ch.avatar)}" data-open-name="${escHtml(ch.name)}">
            <img class="lens-card-av" src="${escHtml(ch.thumb)}" alt="" loading="lazy">
            <div class="lens-card-main">
              <div class="lens-card-top">
                <div class="lens-card-title-wrap">
                  ${ch.pinned ? '<span class="lens-pin-tag">顶</span>' : ''}
                  <span class="lens-card-title">${escHtml(ch.name)}</span>
                </div>
                <div class="lens-card-right">
                  ${sortMode ? `
                    <button type="button" class="lens-card-btn ${ch.pinned ? 'on' : ''}" data-pin-char="${escHtml(ch.avatar)}">${ch.pinned ? PIN_FILLED_SVG : PIN_SVG}</button>
                    <button type="button" class="lens-card-btn" data-mv-char="${escHtml(ch.avatar)}" data-dir="-1" ${canUp ? '' : 'disabled style="opacity:0.25"'}>${UP_SVG}</button>
                    <button type="button" class="lens-card-btn" data-mv-char="${escHtml(ch.avatar)}" data-dir="1" ${canDown ? '' : 'disabled style="opacity:0.25"'}>${DOWN_SVG}</button>
                  ` : `
                    ${ch.tags ? `<span class="lens-card-meta">${escHtml(ch.tags)}</span>` : ''}
                    <button type="button" class="lens-card-btn ${ch.pinned ? 'on' : ''}" data-pin-char="${escHtml(ch.avatar)}">${ch.pinned ? PIN_FILLED_SVG : PIN_SVG}</button>
                    <button type="button" class="lens-card-btn on" data-unstar-char="${escHtml(ch.avatar)}">${STAR_FILLED_SVG}</button>
                  `}
                </div>
              </div>
              <div class="lens-card-sub">${escHtml(ch.preview)}</div>
            </div>
          </div>`;
        }).join('') : '<div class="lens-fav-empty">还没有收藏的角色<small>在「角色卡」封面右上角点 ☆，或点右上角「+ 挑选角色」添加</small></div>'}
      `;

      body.querySelector('#lens-fav-sort-btn').addEventListener('click', () => { sortMode = !sortMode; renderHomeBody(wp); });
      body.querySelector('#lens-fav-add-btn').addEventListener('click', openCharPickerModal);
      const fs = body.querySelector('#lens-fav-search');
      if (fs) fs.addEventListener('input', () => { favSearch = fs.value; renderHomeBody(wp); });
      body.querySelectorAll('[data-open-char]').forEach((el) => {
        el.addEventListener('click', (e) => {
          if (sortMode || (e.target && e.target.closest('button'))) return;
          openCharacterInST(-1, el.getAttribute('data-open-char'), el.getAttribute('data-open-name'), false);
        });
      });
      body.querySelectorAll('[data-pin-char]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); togglePinFavChar(b.getAttribute('data-pin-char')); renderHomeBody(wp); }));
      body.querySelectorAll('[data-mv-char]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); moveFavChar(b.getAttribute('data-mv-char'), Number(b.getAttribute('data-dir'))); renderHomeBody(wp); }));
      body.querySelectorAll('[data-unstar-char]').forEach((b) => b.addEventListener('click', (e) => {
        e.stopPropagation();
        const av = b.getAttribute('data-unstar-char');
        const ctx = getSTContext();
        const ch = ctx && Array.isArray(ctx.characters) ? ctx.characters.find((c) => c && c.avatar === av) : null;
        if (ch) { toggleFavChar(ch); updateTabCounts(wp); renderHomeBody(wp); }
      }));
    }

    if (chatScroller) chatScroller.scrollTop = savedScroll;
  }

  function renderHomeHub(forceBody = true) {
    if (dead) return;
    const wp = D.querySelector('#chat > .welcomePanel');
    if (!wp) {
      D.body.classList.remove('lens-home-mounted');
      return;
    }
    const recentList = wp.querySelector('.recentChatList');
    if (!recentList) return;
    D.body.classList.add('lens-home-mounted');

    // 1. Top brand bar (keeps ST's native 9-icon topbar untouched above!)
    let head = wp.querySelector('#lens-home-head');
    if (!head) {
      head = D.createElement('div');
      head.id = 'lens-home-head';
      head.innerHTML = `
        <div class="lens-home-brand">
          <span class="lens-home-logo">✦ 透镜</span>
          <span class="lens-home-ver" id="lens-home-ver"></span>
        </div>
        <div class="lens-home-head-acts">
          <button type="button" class="lens-head-pill accent" id="lens-open-ws-btn">✦ 工坊</button>
        </div>
      `;
      recentList.parentElement.insertBefore(head, recentList);
      head.querySelector('#lens-open-ws-btn').addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); openWorkshop('home'); });
    }
    const verEl = head.querySelector('#lens-home-ver');
    if (verEl) verEl.textContent = readTavernVersion();

    // 2. Single-row 4-column equal-width tabs (ZERO horizontal scroll!)
    let tabs = wp.querySelector('#lens-home-tabs');
    if (!tabs) {
      tabs = D.createElement('div');
      tabs.id = 'lens-home-tabs';
      tabs.setAttribute('role', 'tablist');
      tabs.innerHTML = `
        <button type="button" class="lens-htab" data-htab="chars">角色卡<span class="lens-htab-cnt" data-cnt="chars"></span></button>
        <button type="button" class="lens-htab" data-htab="recent">最近会话</button>
        <button type="button" class="lens-htab" data-htab="fav_chats">收藏对话<span class="lens-htab-cnt" data-cnt="fav_chats"></span></button>
        <button type="button" class="lens-htab" data-htab="fav_chars">收藏角色<span class="lens-htab-cnt" data-cnt="fav_chars"></span></button>
      `;
      recentList.parentElement.insertBefore(tabs, recentList);
      tabs.querySelectorAll('[data-htab]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.preventDefault(); e.stopPropagation();
          store.activeTab = btn.getAttribute('data-htab');
          sortMode = false;
          favSearch = '';
          saveStore();
          tabs.querySelectorAll('[data-htab]').forEach((b) => b.classList.toggle('active', b.getAttribute('data-htab') === store.activeTab));
          renderHomeBody(wp);
          if (store.activeTab === 'recent') autoExpandRecentChats(wp);
        });
      });
    }

    let body = wp.querySelector('#lens-home-body');
    if (!body) {
      body = D.createElement('div');
      body.id = 'lens-home-body';
      recentList.parentElement.insertBefore(body, recentList);
    }

    hideWelcomeClutter(wp, recentList);
    tabs.querySelectorAll('[data-htab]').forEach((b) => b.classList.toggle('active', b.getAttribute('data-htab') === store.activeTab));
    decorateRecentCards(wp);
    updateTabCounts(wp);
    const activeEl = D.activeElement;
    const userBusyInBody = Boolean(
      sortMenuOpen
      || layoutPanelOpen
      || (activeEl && body.contains(activeEl) && /^(INPUT|TEXTAREA|SELECT)$/i.test(activeEl.tagName))
    );
    const isRecentTab = store.activeTab === 'recent';
    wp.classList.toggle('lens-hide-recent', !isRecentTab);
    body.hidden = isRecentTab;

    const favCharLen = getFavoriteCharacters().length;
    const curCharsSig = store.activeTab === 'chars'
      ? `${getAllCharacterCards().length}|${favCharLen}|${charViewMode}|${selectedCreator}|${selectedTag}`
      : store.activeTab;
    const bodyAlreadyMounted = body.childElementCount > 0;
    const shouldRedrawBody = forceBody
      || (!isRecentTab && !bodyAlreadyMounted)
      || (store.activeTab !== 'chars' && !userBusyInBody)
      || (store.activeTab === 'chars' && !userBusyInBody && curCharsSig !== lastCharsSig);
    if (shouldRedrawBody) {
      lastCharsSig = curCharsSig;
      renderHomeBody(wp);
    }
    autoExpandRecentChats(wp);
    if (P.__lensOS && P.__lensOS.updateChecker && typeof P.__lensOS.updateChecker.syncHomeBanner === 'function') {
      P.__lensOS.updateChecker.syncHomeBanner();
    }
  }

  function mountExtensionsBookmarkBtn() {
    if (dead || D.getElementById('lens-fav-ext-btn')) return;
    const menu = D.querySelector('#extensionsMenu');
    if (!menu) return;
    const item = D.createElement('div');
    item.id = 'lens-fav-ext-btn';
    item.className = 'list-group-item flex-container flexGap5';
    item.tabIndex = 0;
    item.setAttribute('role', 'button');
    item.innerHTML = '<span style="font-size:15px;width:20px;text-align:center;color:#b79eff;">★</span><span>收藏 / 取消当前会话</span>';
    item.addEventListener('click', (e) => {
      e.preventDefault(); e.stopPropagation();
      if (P.getComputedStyle(menu).display !== 'none') {
        const b = D.querySelector('#extensionsMenuButton');
        if (b) b.click();
      }
      bookmarkCurrentChat();
    });
    menu.appendChild(item);
  }

  let obsTimer = null;
  const scheduleSync = () => {
    if (dead || obsTimer !== null) return;
    obsTimer = P.setTimeout(() => {
      obsTimer = null;
      if (dead) return;
      mountExtensionsBookmarkBtn();
      renderHomeHub(false);
    }, 120);
  };

  const isOwnLensNode = (node) => {
    if (!node || node.nodeType !== 1) return false;
    const id = node.id || '';
    if (id.startsWith('lens-')) return true;
    const cls = typeof node.className === 'string' ? node.className : '';
    return /\blens-/.test(cls);
  };
  let observedWp = null;
  const wpObserver = new P.MutationObserver((recs) => {
    if (dead) return;
    for (const r of recs) {
      const t = r.target;
      if (t && t.closest && (t.closest('#lens-home-head') || t.closest('#lens-update-banner') || t.closest('#lens-home-tabs') || t.closest('#lens-home-body') || t.closest('#lens-home-modal-host'))) continue;
      const changed = [...(r.addedNodes || []), ...(r.removedNodes || [])];
      if (changed.length > 0 && changed.every(isOwnLensNode)) continue;
      scheduleSync();
      break;
    }
  });
  const syncWpObserver = () => {
    const wp = D.querySelector('#chat > .welcomePanel');
    if (wp === observedWp) return;
    try { wpObserver.disconnect(); } catch (_) {}
    observedWp = wp || null;
    if (observedWp) wpObserver.observe(observedWp, { childList: true, subtree: true });
  };
  const observer = new P.MutationObserver((recs) => {
    if (dead) return;
    for (const r of recs) {
      const changed = [...(r.addedNodes || []), ...(r.removedNodes || [])];
      const touchedWelcome = changed.some((n) => n && n.nodeType === 1 && n.classList && n.classList.contains('welcomePanel'));
      if (touchedWelcome || D.querySelector('#chat > .welcomePanel')) {
        syncWpObserver();
        scheduleSync();
        break;
      }
    }
  });
  const chatEl = D.getElementById('chat');
  // 仅监听 #chat 直接子节点（绝不使用 subtree:true），聊天流式吐字期间 0 触发
  if (chatEl) observer.observe(chatEl, { childList: true });
  syncWpObserver();

  const ctx = getSTContext();
  const boundEvents = [];
  if (ctx && ctx.eventSource && ctx.eventTypes) {
    const onCharEdited = () => {
      avatarCacheVer = Date.now();
      placeholderAvatarSet.clear();
      preferredRealAvatarByFp.clear();
      lastCharsSig = '';
      if (dead) return;
      P.setTimeout(() => { if (!dead) renderHomeHub(true); }, 180);
    };
    ['CHAT_CHANGED', 'APP_READY', 'CHARACTER_EDITED', 'CHARACTER_PAGE_LOADED', 'CHARACTER_DELETED'].forEach((evName) => {
      const ev = ctx.eventTypes[evName];
      if (ev) {
        const handler = evName === 'CHARACTER_EDITED' ? onCharEdited : scheduleSync;
        ctx.eventSource.on(ev, handler);
        boundEvents.push([ev, handler]);
      }
    });
  }

  bind(D, 'keydown', (e) => {
    if (e.key === 'Escape') {
      closeModal();
      if (sortMenuOpen) {
        sortMenuOpen = false;
        const wp = D.querySelector('#chat > .welcomePanel');
        if (wp) renderHomeBody(wp);
      }
    }
  });
  bind(D, 'click', (e) => {
    if (!sortMenuOpen) return;
    const t = e.target;
    if (t && t.closest && t.closest('.lens-sort-wrap')) return;
    sortMenuOpen = false;
    const wp = D.querySelector('#chat > .welcomePanel');
    if (wp) renderHomeBody(wp);
  });

  const timerId = P.setInterval(() => {
    if (dead || D.hidden) return;
    mountExtensionsBookmarkBtn();
    syncWpObserver();
    const wp = D.querySelector('#chat > .welcomePanel');
    if (wp && !wp.querySelector('#lens-home-tabs')) renderHomeHub();
  }, 5000);

  function destroy() {
    if (dead) return;
    dead = true;
    P.clearInterval(timerId);
    if (obsTimer) P.clearTimeout(obsTimer);
    try { observer.disconnect(); wpObserver.disconnect(); } catch (_) {}
    closeModal();
    cleanupFns.forEach((fn) => { try { fn(); } catch (_) {} });
    if (ctx && ctx.eventSource) {
      boundEvents.forEach(([ev, fn]) => { try { ctx.eventSource.removeListener(ev, fn); } catch (_) {} });
    }
    D.body.classList.remove('lens-home-mounted');
    D.querySelectorAll('#lens-home-head, #lens-update-banner, #lens-home-tabs, #lens-home-body, #lens-fav-ext-btn, .lens-chat-star-btn').forEach((el) => el.remove());
    if (P[INSTANCE] && P[INSTANCE].destroy === destroy) delete P[INSTANCE];
  }

  const api = { destroy, refresh: renderHomeHub, bookmarkCurrentChat, toggleFavChatItem: (info) => { const on = toggleFavChat(info); renderHomeHub(true); return on; }, openCharDetailModal };
  P[INSTANCE] = api;
  mountExtensionsBookmarkBtn();
  renderHomeHub();
  return api;
}
