/* Lens OS Module: 03 便捷智能导入（PNG / JSON / ZIP 自动指纹识别 + 可选是否直接应用） */
import {
  getHostWindow,
  getSTContext,
  getRequestHeaders,
  escHtml,
  notify,
  triggerSTInput,
  openWorkshop,
} from './shared.js';

async function parsePngCharaCard(file) {
  const buf = await file.arrayBuffer();
  const bytes = new Uint8Array(buf);
  if (bytes.length < 33 || bytes[0] !== 0x89 || bytes[1] !== 0x50 || bytes[2] !== 0x4E || bytes[3] !== 0x47) {
    return null;
  }
  const view = new DataView(buf);
  const dec = new TextDecoder('utf-8');
  let offset = 8;
  let foundChara = null;
  let foundCcv3 = null;

  while (offset + 8 <= bytes.length) {
    const len = view.getUint32(offset, false);
    const type = String.fromCharCode(bytes[offset + 4], bytes[offset + 5], bytes[offset + 6], bytes[offset + 7]);
    const dataStart = offset + 8;
    const dataEnd = dataStart + len;
    if (dataEnd > bytes.length) break;

    if (type === 'tEXt' || type === 'iTXt') {
      let nul = dataStart;
      while (nul < dataEnd && bytes[nul] !== 0) nul++;
      const keyword = dec.decode(bytes.subarray(dataStart, nul)).toLowerCase();
      if (keyword === 'chara' || keyword === 'ccv3') {
        let textStart = nul + 1;
        if (type === 'iTXt') {
          textStart += 2;
          while (textStart < dataEnd && bytes[textStart] !== 0) textStart++;
          textStart++;
          while (textStart < dataEnd && bytes[textStart] !== 0) textStart++;
          textStart++;
        }
        const b64 = dec.decode(bytes.subarray(textStart, dataEnd)).trim();
        try {
          const binStr = atob(b64);
          const u8 = new Uint8Array(binStr.length);
          for (let i = 0; i < binStr.length; i++) u8[i] = binStr.charCodeAt(i);
          const parsed = JSON.parse(dec.decode(u8));
          if (keyword === 'ccv3') foundCcv3 = parsed;
          else foundChara = parsed;
        } catch (_) {}
      }
    }
    if (type === 'IEND') break;
    offset = dataEnd + 4;
  }
  return foundCcv3 || foundChara;
}

export async function extractFilesFromZip(zipFile) {
  const buf = await zipFile.arrayBuffer();
  const bytes = new Uint8Array(buf);
  const view = new DataView(buf);
  const dec = new TextDecoder('utf-8');
  const results = [];

  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65558); i--) {
    if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd === -1) return results;

  const cdCount = view.getUint16(eocd + 10, true);
  let cdOff = view.getUint32(eocd + 16, true);

  for (let i = 0; i < cdCount && cdOff + 46 <= bytes.length; i++) {
    if (view.getUint32(cdOff, true) !== 0x02014b50) break;
    const method = view.getUint16(cdOff + 10, true);
    const compSize = view.getUint32(cdOff + 20, true);
    const nameLen = view.getUint16(cdOff + 28, true);
    const extraLen = view.getUint16(cdOff + 30, true);
    const commentLen = view.getUint16(cdOff + 32, true);
    const localOff = view.getUint32(cdOff + 42, true);
    const fileName = dec.decode(bytes.subarray(cdOff + 46, cdOff + 46 + nameLen));
    cdOff += 46 + nameLen + extraLen + commentLen;

    if (fileName.endsWith('/') || fileName.includes('__MACOSX/')) continue;
    if (!/\.(png|json|webp)$/i.test(fileName)) continue;

    if (localOff + 30 > bytes.length || view.getUint32(localOff, true) !== 0x04034b50) continue;
    const lNameLen = view.getUint16(localOff + 26, true);
    const lExtraLen = view.getUint16(localOff + 28, true);
    const dataStart = localOff + 30 + lNameLen + lExtraLen;
    const compData = bytes.subarray(dataStart, dataStart + compSize);

    let outBytes = null;
    if (method === 0) {
      outBytes = compData;
    } else if (method === 8 && typeof DecompressionStream !== 'undefined') {
      try {
        const ds = new DecompressionStream('deflate-raw');
        const writer = ds.writable.getWriter();
        writer.write(compData);
        writer.close();
        const ab = await new Response(ds.readable).arrayBuffer();
        outBytes = new Uint8Array(ab);
      } catch (_) {}
    }
    if (outBytes) {
      const baseName = fileName.split('/').pop();
      const mime = /\.png$/i.test(baseName) ? 'image/png' : (/\.webp$/i.test(baseName) ? 'image/webp' : 'application/json');
      results.push(new File([outBytes], baseName, { type: mime }));
    }
  }
  return results;
}

export function fingerprintJson(obj, filename) {
  if (!obj || typeof obj !== 'object') return null;

  if (Array.isArray(obj.cards) && (obj.version || obj.groups || obj.tabs || obj.meta || (obj.cards[0] && (obj.cards[0].rawData || obj.cards[0].fileType)))) {
    return {
      kind: 'kaku_backup',
      badge: '克克卡库备份',
      color: '#38bdf8',
      title: filename.replace(/\.json$/i, ''),
      summary: `检测到克克卡库备份包，包含 ${obj.cards.length} 条卡库记录`,
      applyLabel: '转至卡库联动批量同步',
      saveOnlyLabel: '忽略',
      data: obj,
    };
  }
  if (obj.spec === 'chara_card_v2' || obj.spec === 'chara_card_v3' || (obj.data && (obj.data.first_mes !== undefined || obj.data.description !== undefined)) || (obj.first_mes !== undefined && obj.name)) {
    const d = obj.data || obj;
    const name = d.name || obj.name || filename.replace(/\.json$/i, '');
    const tags = Array.isArray(d.tags) ? d.tags.slice(0, 4).join(' / ') : '';
    return {
      kind: 'character',
      badge: '角色卡 JSON',
      color: '#a78bfa',
      title: name,
      summary: `${d.creator ? '@' + d.creator + ' · ' : ''}${tags || (d.description || '').slice(0, 48) || '标准酒馆角色卡'}`,
      applyLabel: '导入并立即开聊',
      saveOnlyLabel: '仅导入角色库',
      data: obj,
    };
  }
  if (obj.entries && typeof obj.entries === 'object') {
    const cnt = Array.isArray(obj.entries) ? obj.entries.length : Object.keys(obj.entries).length;
    const name = obj.name || filename.replace(/\.json$/i, '');
    return {
      kind: 'worldinfo',
      badge: '世界书',
      color: '#4ade80',
      title: name,
      summary: `包含 ${cnt} 条世界书设定条目`,
      applyLabel: '导入并全局启用',
      saveOnlyLabel: '仅导入世界书库',
      data: obj,
    };
  }
  if ((obj.findRegex !== undefined && obj.replaceString !== undefined) || (Array.isArray(obj) && obj[0] && obj[0].findRegex !== undefined)) {
    const arr = Array.isArray(obj) ? obj : [obj];
    return {
      kind: 'regex',
      badge: '正则脚本',
      color: '#f472b6',
      title: arr.length === 1 ? (arr[0].scriptName || filename.replace(/\.json$/i, '')) : `${filename} (${arr.length} 条正则)`,
      summary: arr.length === 1 ? `匹配: ${(arr[0].findRegex || '').slice(0, 44)}` : `批量正则包，共 ${arr.length} 条规则`,
      applyLabel: '导入并立即启用',
      saveOnlyLabel: '导入但暂不启用',
      data: arr,
    };
  }
  if (Array.isArray(obj.prompts) || (obj.prompt_order && obj.temperature !== undefined)) {
    const cnt = Array.isArray(obj.prompts) ? obj.prompts.length : 0;
    const name = obj.name || filename.replace(/\.json$/i, '');
    return {
      kind: 'preset',
      badge: '对话预设',
      color: '#fbbf24',
      title: name,
      summary: `包含 ${cnt} 条提示词条目${obj.temperature != null ? ` · 温度 ${obj.temperature}` : ''}`,
      applyLabel: '导入并立即应用',
      saveOnlyLabel: '仅保存到预设库',
      data: obj,
    };
  }
  if (typeof obj.custom_css === 'string' && (obj.main_text_color || obj.blur_tint_color)) {
    return {
      kind: 'theme',
      badge: '酒馆主题美化',
      color: '#c084fc',
      title: obj.name || filename.replace(/\.json$/i, ''),
      summary: `包含 ${(obj.custom_css.length / 1024).toFixed(1)} KB 自定义 CSS 与配色方案`,
      applyLabel: '导入并立即应用',
      saveOnlyLabel: '仅保存到主题库',
      data: obj,
    };
  }
  if (obj.useCharBg !== undefined && obj.aiStyle !== undefined) {
    return {
      kind: 'lens_prefs',
      badge: '透镜样式配置',
      color: '#818cf8',
      title: filename.replace(/\.json$/i, ''),
      summary: `透镜底图/气泡/字体参数包（字体 ${obj.fontPreset || '默认'}）`,
      applyLabel: '立即应用透镜样式',
      saveOnlyLabel: '忽略',
      data: obj,
    };
  }
  if (obj.lensOsSkin || (obj.skinId && obj.accent)) {
    return {
      kind: 'lens_os_skin',
      badge: 'Lens OS 皮肤',
      color: '#a78bfa',
      title: obj.name || filename.replace(/\.json$/i, ''),
      summary: `插件外观皮肤包（强调色 ${obj.accent || ''}）`,
      applyLabel: '立即应用皮肤',
      saveOnlyLabel: '忽略',
      data: obj,
    };
  }
  if (obj.type === 'script' && typeof obj.content === 'string') {
    return {
      kind: 'tavern_helper_script',
      badge: '酒馆助手脚本',
      color: '#fb923c',
      title: obj.name || filename.replace(/\.json$/i, ''),
      summary: obj.info || '检测到酒馆助手脚本，需在酒馆助手扩展中导入',
      applyLabel: '忽略',
      saveOnlyLabel: '跳过',
      data: obj,
    };
  }
  return null;
}

export async function analyzeDroppedFiles(fileList) {
  const flatFiles = [];
  for (const f of Array.from(fileList || [])) {
    if (/\.zip$/i.test(f.name)) {
      const inner = await extractFilesFromZip(f);
      if (inner.length) flatFiles.push(...inner);
      else flatFiles.push(f);
    } else {
      flatFiles.push(f);
    }
  }

  const items = [];
  for (const f of flatFiles) {
    const id = `imp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    if (/\.png$/i.test(f.name)) {
      const meta = await parsePngCharaCard(f);
      if (meta) {
        const d = meta.data || meta;
        const name = d.name || meta.name || f.name.replace(/\.png$/i, '');
        const tags = Array.isArray(d.tags) ? d.tags.slice(0, 4).join(' / ') : '';
        items.push({
          id, file: f, filename: f.name, kind: 'character',
          badge: '角色卡 PNG', color: '#a78bfa',
          title: name,
          summary: `${d.creator ? '@' + d.creator + ' · ' : ''}${tags || '含完整角色卡元数据与立绘'}`,
          applyLabel: '导入并立即开聊', saveOnlyLabel: '仅导入角色库',
          applyNow: true, status: 'ready', data: meta,
        });
      } else {
        items.push({
          id, file: f, filename: f.name, kind: 'unknown',
          badge: '普通图片', color: '#94a3b8',
          title: f.name, summary: '未检测到角色卡元数据（chara/ccv3），可能是普通壁纸图片',
          applyLabel: '无法自动导入', saveOnlyLabel: '跳过',
          applyNow: false, status: 'unsupported', data: null,
        });
      }
    } else if (/\.json$/i.test(f.name)) {
      try {
        const text = await f.text();
        const obj = JSON.parse(text);
        const fp = fingerprintJson(obj, f.name);
        if (fp) {
          items.push(Object.assign({ id, file: f, filename: f.name, applyNow: true, status: 'ready' }, fp));
        } else {
          items.push({
            id, file: f, filename: f.name, kind: 'unknown',
            badge: '未知 JSON', color: '#94a3b8',
            title: f.name, summary: '未匹配到已知酒馆资源格式',
            applyLabel: '无法识别', saveOnlyLabel: '跳过',
            applyNow: false, status: 'unsupported', data: obj,
          });
        }
      } catch (e) {
        items.push({
          id, file: f, filename: f.name, kind: 'unknown',
          badge: 'JSON 解析失败', color: '#f87171',
          title: f.name, summary: '文件不是合法的 JSON 格式',
          applyLabel: '错误', saveOnlyLabel: '跳过',
          applyNow: false, status: 'unsupported', data: null,
        });
      }
    }
  }
  return items;
}

export async function executeImportItem(item, { applyNow = true } = {}) {
  const P = getHostWindow();
  const D = P.document;
  const ctx = getSTContext();
  const headers = getRequestHeaders();

  if (item.kind === 'character') {
    const fd = new FormData();
    fd.append('avatar', item.file, item.filename);
    const ext = item.filename.split('.').pop().toLowerCase();
    fd.append('file_type', ext === 'json' ? 'json' : 'png');
    const hdrs = Object.assign({}, headers);
    delete hdrs['Content-Type'];
    const resp = await P.fetch('/api/characters/import', { method: 'POST', headers: hdrs, body: fd });
    if (!resp.ok) throw new Error('角色卡导入接口返回 HTTP ' + resp.status);
    const resData = await resp.json().catch(() => ({}));
    if (ctx && typeof ctx.getCharacters === 'function') await ctx.getCharacters();
    if (P.__lensHomeHubV2 && P.__lensHomeHubV2.refresh) P.__lensHomeHubV2.refresh();
    if (applyNow && ctx && Array.isArray(ctx.characters)) {
      const avFile = resData.file_name ? (resData.file_name.endsWith('.png') ? resData.file_name : resData.file_name + '.png') : '';
      let idx = avFile ? ctx.characters.findIndex((c) => c && c.avatar === avFile) : -1;
      if (idx === -1) idx = ctx.characters.findIndex((c) => c && c.name === item.title);
      if (idx !== -1 && typeof ctx.selectCharacterById === 'function') {
        await ctx.selectCharacterById(String(idx));
      }
    }
    return applyNow ? `已导入角色「${item.title}」并切换对话` : `已导入角色「${item.title}」到角色库`;
  }

  if (item.kind === 'worldinfo') {
    const name = item.title;
    const resp = await P.fetch('/api/worldinfo/edit', {
      method: 'POST',
      headers,
      body: JSON.stringify({ name, data: item.data }),
    });
    if (!resp.ok) throw new Error('世界书写入失败 HTTP ' + resp.status);
    if (applyNow) {
      const wiSel = D.getElementById('world_info');
      if (wiSel) {
        let opt = Array.from(wiSel.options).find((o) => o.value === name || o.textContent.trim() === name);
        if (!opt) {
          opt = D.createElement('option');
          opt.value = name;
          opt.textContent = name;
          wiSel.appendChild(opt);
        }
        opt.selected = true;
        const jq = P.$ || P.jQuery;
        if (jq) jq(wiSel).trigger('change');
        else wiSel.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }
    return applyNow ? `已导入世界书「${name}」并全局启用` : `已导入世界书「${name}」`;
  }

  if (item.kind === 'preset') {
    const name = item.title;
    const resp = await P.fetch('/api/presets/save', {
      method: 'POST',
      headers,
      body: JSON.stringify({ apiId: 'openai', name, preset: item.data }),
    });
    if (!resp.ok) throw new Error('预设保存失败 HTTP ' + resp.status);
    if (applyNow) {
      const sel = D.getElementById('settings_preset_openai');
      if (sel) {
        let opt = Array.from(sel.options).find((o) => o.value === name || o.textContent.trim() === name);
        if (!opt) {
          opt = D.createElement('option');
          opt.value = name;
          opt.textContent = name;
          sel.appendChild(opt);
        }
        triggerSTInput(sel, opt.value);
      }
    }
    return applyNow ? `已导入并切换到预设「${name}」` : `已保存预设「${name}」`;
  }

  if (item.kind === 'regex') {
    if (!ctx || !ctx.extensionSettings) throw new Error('未获取到酒馆扩展配置对象');
    if (!Array.isArray(ctx.extensionSettings.regex)) ctx.extensionSettings.regex = [];
    for (const r of item.data) {
      const copy = Object.assign({}, r, {
        id: r.id || `lens_rx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        disabled: !applyNow,
      });
      const existIdx = ctx.extensionSettings.regex.findIndex((x) => x && x.id === copy.id);
      if (existIdx !== -1) ctx.extensionSettings.regex[existIdx] = copy;
      else ctx.extensionSettings.regex.push(copy);
    }
    if (typeof ctx.saveSettingsDebounced === 'function') ctx.saveSettingsDebounced();
    return applyNow ? `已导入并启用 ${item.data.length} 条正则脚本（刷新页面后正则列表完全同步）` : `已导入 ${item.data.length} 条正则脚本（暂未启用）`;
  }

  if (item.kind === 'theme') {
    const resp = await P.fetch('/api/themes/save', {
      method: 'POST',
      headers,
      body: JSON.stringify(item.data),
    });
    if (!resp.ok) throw new Error('主题保存失败 HTTP ' + resp.status);
    if (applyNow) {
      const sel = D.getElementById('themes');
      if (sel) {
        const name = item.data.name || item.title;
        let opt = Array.from(sel.options).find((o) => o.value === name || o.textContent.trim() === name);
        if (!opt) { opt = D.createElement('option'); opt.value = name; opt.textContent = name; sel.appendChild(opt); }
        triggerSTInput(sel, opt.value);
      }
    }
    return applyNow ? `已导入并应用主题「${item.title}」` : `已保存主题「${item.title}」`;
  }

  if (item.kind === 'lens_prefs') {
    P.localStorage.setItem('mufy_immersive_v4_prefs', JSON.stringify(item.data));
    notify('已写入透镜样式配置，刷新页面或打开样式面板即生效', 'success');
    return '已应用透镜外观配置';
  }

  if (item.kind === 'lens_os_skin') {
    if (P.__lensOS && P.__lensOS.themeStudio) {
      P.__lensOS.themeStudio.importSkin(item.data);
      return `已应用 Lens OS 皮肤「${item.title}」`;
    }
  }

  if (item.kind === 'kaku_backup') {
    openWorkshop('kaku', { backupFile: item.file, backupData: item.data });
    return '已转交克克卡库联动模块解析';
  }

  throw new Error('该文件类型暂不支持自动写入酒馆');
}


export const BUILTIN_PRESETS = [
  {
    id: 'builtin_maocat',
    presetName: '某猫预设（原味直导版）',
    file: '某猫预设_原味直导版.json',
    badge: '原味轻盈',
    color: '#fbbf24',
    desc: '保留经典网页端原味叙事节奏与 8 大分组结构，防抢话与有限视角严格，直接支持 $指令 场外控制，省 Token 开箱即用。',
    tip: '适合喜欢清爽简洁、原汁原味叙事手感的玩家。',
  },
  {
    id: 'builtin_miao_v10',
    presetName: '喵-v10（自改进阶版）',
    file: '喵-v10.json',
    badge: '自改全能',
    color: '#c084fc',
    desc: '整合小说流转述与双边对手戏引擎、15 套可选文风库、4C/太子/Neon 多模型专治肘击、亲密控速与 30+ 趣味附栏/番外小剧场（内含 49 条配套正则绑定）。',
    tip: '适合想自由切换文风、玩附栏/状态栏/小剧场与按模型微调的玩家（搭配 SPreset 可自动启用绑定正则）。',
  },
];

export async function installBuiltinPreset(presetId, { applyNow = true } = {}) {
  const P = getHostWindow();
  const meta = BUILTIN_PRESETS.find((x) => x.id === presetId);
  if (!meta) throw new Error('未找到对应的内置预设');
  const url = new URL('../presets/' + encodeURIComponent(meta.file), import.meta.url).href;
  const resp = await P.fetch(url, { cache: 'no-store' });
  if (!resp.ok) throw new Error(`读取插件内置预设失败 (HTTP ${resp.status})，请确认已上传 presets/ 文件夹`);
  const data = await resp.json();
  return await executeImportItem({
    kind: 'preset',
    title: meta.presetName,
    filename: meta.file,
    data,
  }, { applyNow });
}

export async function downloadBuiltinPreset(presetId) {
  const P = getHostWindow();
  const D = P.document;
  const meta = BUILTIN_PRESETS.find((x) => x.id === presetId);
  if (!meta) return;
  try {
    const url = new URL('../presets/' + encodeURIComponent(meta.file), import.meta.url).href;
    const resp = await P.fetch(url, { cache: 'no-store' });
    if (!resp.ok) throw new Error('HTTP ' + resp.status);
    const text = await resp.text();
    const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
    const blobUrl = URL.createObjectURL(blob);
    const a = D.createElement('a');
    a.href = blobUrl;
    a.download = meta.file;
    D.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
    notify(`已下载 ${meta.file}`, 'success');
  } catch (err) {
    notify('下载失败：' + (err && err.message ? err.message : String(err)), 'error');
  }
}

export function initSmartImporter() {
  let queue = [];

  function renderPanel(container) {
    const P = getHostWindow();
    const D = P.document;
    let busyPresetId = '';

    const getInstalledPresetNames = () => {
      const sel = D.getElementById('settings_preset_openai');
      if (!sel || !sel.options) return { names: new Set(), current: '' };
      const names = new Set();
      for (const o of sel.options) {
        names.add((o.textContent || '').trim());
        names.add((o.value || '').trim());
      }
      const curOpt = sel.selectedIndex >= 0 ? sel.options[sel.selectedIndex] : null;
      const current = curOpt ? (curOpt.textContent || curOpt.value || '').trim() : '';
      return { names, current };
    };

    const paint = () => {
      const readyItems = queue.filter((x) => x.status === 'ready');
      const { names: installedNames, current: curPreset } = getInstalledPresetNames();
      const builtinHtml = `
        <div class="ws-sec-head" style="margin-top:4px;">
          <span>🎁 内置可选对话预设（按需自选安装）</span>
          <span class="ws-sub">一键导入到酒馆</span>
        </div>
        <div class="ws-stack">
          ${BUILTIN_PRESETS.map((bp) => {
            const isActive = curPreset === bp.presetName;
            const isInstalled = installedNames.has(bp.presetName);
            const isBusy = busyPresetId === bp.id;
            return `
              <div class="ws-card">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:5px;flex-wrap:wrap;">
                  <div style="display:flex;align-items:center;gap:6px;min-width:0;">
                    <span class="ws-badge" style="border-color:${bp.color}66;color:${bp.color};background:${bp.color}1a;">${escHtml(bp.badge)}</span>
                    <span style="font-size:13.5px;font-weight:700;color:#fff;">${escHtml(bp.presetName)}</span>
                  </div>
                  ${isActive
                    ? '<span class="ws-badge" style="color:#86efac;border-color:rgba(134,239,172,0.45);background:rgba(34,197,94,0.16);">✓ 当前使用中</span>'
                    : (isInstalled ? '<span class="ws-sub" style="color:#c4b0ff;">已导入库中</span>' : '<span class="ws-sub">未安装</span>')}
                </div>
                <div style="font-size:12px;color:var(--lens-muted);line-height:1.55;">${escHtml(bp.desc)}</div>
                <div style="font-size:11px;color:var(--lens-dim);margin-top:4px;">💡 ${escHtml(bp.tip)}</div>
                <div class="ws-row-gap" style="margin-top:10px;">
                  <button type="button" class="ws-btn primary" data-bp-apply="${bp.id}" style="flex:1;" ${isBusy ? 'disabled' : ''}>${isBusy ? '导入中…' : (isInstalled ? '覆盖并立即应用' : '一键导入并应用')}</button>
                  <button type="button" class="ws-btn" data-bp-save="${bp.id}" style="flex:0 0 auto;" ${isBusy ? 'disabled' : ''}>仅导入</button>
                  <button type="button" class="ws-btn" data-bp-dl="${bp.id}" style="flex:0 0 auto;" title="下载到本地">⬇</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;

      container.innerHTML = `
        <div class="ws-dropzone" id="si-drop">
          <div style="font-size:26px;margin-bottom:6px;">📥</div>
          <div style="font-size:14px;font-weight:600;color:#fff;">点击选择或拖入任意酒馆文件</div>
          <div style="font-size:11.5px;color:var(--lens-muted);margin-top:4px;line-height:1.5;">
            自动识别：角色卡 PNG/JSON · 世界书 · 对话预设 · 正则 · 主题 · 透镜配置 · 克克卡库备份 · ZIP 压缩包
          </div>
          <input type="file" id="si-file" multiple accept=".png,.json,.zip,.webp" style="display:none;">
        </div>

        ${queue.length ? `
          <div class="ws-sec-head">
            <span>识别结果队列 (${queue.length})</span>
            <div style="display:flex;gap:6px;">
              ${readyItems.length > 1 ? '<button type="button" class="ws-mini-pill active" id="si-run-all">一键导入全部</button>' : ''}
              <button type="button" class="ws-mini-pill" id="si-clear">清空</button>
            </div>
          </div>
          <div class="ws-stack">
            ${queue.map((it) => `
              <div class="ws-card">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:5px;">
                  <span class="ws-badge" style="border-color:${it.color}66;color:${it.color};background:${it.color}1a;">${escHtml(it.badge)}</span>
                  <span class="ws-sub">${escHtml(it.filename)}</span>
                </div>
                <div style="font-size:14px;font-weight:600;color:#fff;">${escHtml(it.title)}</div>
                <div style="font-size:12px;color:var(--lens-muted);margin-top:3px;line-height:1.45;">${escHtml(it.summary)}</div>
                ${it.status === 'done' ? `
                  <div style="margin-top:8px;font-size:12px;color:#86efac;">✓ ${escHtml(it.resultMsg || '导入成功')}</div>
                ` : it.status === 'error' ? `
                  <div style="margin-top:8px;font-size:12px;color:#fca5a5;">✕ ${escHtml(it.resultMsg || '导入失败')}</div>
                ` : it.status === 'ready' ? `
                  <div class="ws-row-gap" style="margin-top:10px;">
                    <button type="button" class="ws-btn primary" data-do-apply="${it.id}" style="flex:1;">${escHtml(it.applyLabel)}</button>
                    <button type="button" class="ws-btn" data-do-save="${it.id}" style="flex:1;">${escHtml(it.saveOnlyLabel)}</button>
                  </div>
                ` : ''}
              </div>
            `).join('')}
          </div>
        ` : `
          <div class="ws-card">
            <div style="font-size:13px;font-weight:600;color:#fff;margin-bottom:6px;">为什么比原生导入更省心？</div>
            <div style="font-size:12px;color:var(--lens-muted);line-height:1.65;">
              新手常常分不清手里的 <code>.json</code> 是世界书、预设、正则还是角色卡，导入错位置就会报错。<br>
              在这里只需直接把文件丢进来，透镜会自动读取文件内部指纹，告诉您它是什么，并让您自主选择<b>「导入并立即生效」</b>还是<b>「仅存入库中备用」</b>。
            </div>
          </div>
        `}
        ${builtinHtml}
      `;

      const drop = container.querySelector('#si-drop');
      const inp = container.querySelector('#si-file');
      const handleFiles = async (files) => {
        if (!files || !files.length) return;
        notify('正在扫描识别文件类型…', 'info');
        const analyzed = await analyzeDroppedFiles(files);
        queue = analyzed.concat(queue);
        paint();
      };
      drop.addEventListener('click', () => inp.click());
      inp.addEventListener('change', () => handleFiles(inp.files));
      drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('drag'); });
      drop.addEventListener('dragleave', () => drop.classList.remove('drag'));
      drop.addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('drag'); handleFiles(e.dataTransfer.files); });

      const clr = container.querySelector('#si-clear');
      if (clr) clr.addEventListener('click', () => { queue = []; paint(); });

      const runOne = async (id, applyNow) => {
        const it = queue.find((x) => x.id === id);
        if (!it) return;
        try {
          const msg = await executeImportItem(it, { applyNow });
          it.status = 'done';
          it.resultMsg = msg;
          notify(msg, 'success');
        } catch (err) {
          it.status = 'error';
          it.resultMsg = err && err.message ? err.message : String(err);
          notify('导入失败：' + it.resultMsg, 'error');
        }
        paint();
      };

      container.querySelectorAll('[data-do-apply]').forEach((b) => b.addEventListener('click', () => runOne(b.getAttribute('data-do-apply'), true)));
      container.querySelectorAll('[data-do-save]').forEach((b) => b.addEventListener('click', () => runOne(b.getAttribute('data-do-save'), false)));

      const runAll = container.querySelector('#si-run-all');
      if (runAll) {
        runAll.addEventListener('click', async () => {
          for (const it of queue.filter((x) => x.status === 'ready')) {
            await runOne(it.id, true);
          }
        });
      }

      const handleBuiltin = async (pid, applyNow) => {
        if (busyPresetId) return;
        busyPresetId = pid;
        paint();
        try {
          const msg = await installBuiltinPreset(pid, { applyNow });
          notify(msg, 'success');
        } catch (err) {
          notify('安装内置预设失败：' + (err && err.message ? err.message : String(err)), 'error');
        } finally {
          busyPresetId = '';
          paint();
        }
      };
      container.querySelectorAll('[data-bp-apply]').forEach((b) => b.addEventListener('click', () => handleBuiltin(b.getAttribute('data-bp-apply'), true)));
      container.querySelectorAll('[data-bp-save]').forEach((b) => b.addEventListener('click', () => handleBuiltin(b.getAttribute('data-bp-save'), false)));
      container.querySelectorAll('[data-bp-dl]').forEach((b) => b.addEventListener('click', () => downloadBuiltinPreset(b.getAttribute('data-bp-dl'))));
    };
    paint();
  }

  return { renderPanel, analyzeDroppedFiles, executeImportItem, installBuiltinPreset, BUILTIN_PRESETS };
}
