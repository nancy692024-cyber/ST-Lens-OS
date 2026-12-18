/* Lens OS — Shared Utilities & Theme Bridge */

export function getHostWindow() {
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

export function getSTContext() {
  const P = getHostWindow();
  try {
    const st = P.SillyTavern || window.SillyTavern;
    return st && typeof st.getContext === 'function' ? st.getContext() : null;
  } catch (_) {
    return null;
  }
}

export function getRequestHeaders() {
  const ctx = getSTContext();
  const P = getHostWindow();
  try {
    if (ctx && typeof ctx.getRequestHeaders === 'function') return ctx.getRequestHeaders();
    if (typeof P.getRequestHeaders === 'function') return P.getRequestHeaders();
  } catch (_) {}
  return { 'Content-Type': 'application/json' };
}

export function escHtml(str) {
  return String(str == null ? '' : str).replace(/[&<>"']/g, (s) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[s]));
}

export function notify(msg, type = 'info', title = '透镜 Lens OS') {
  const P = getHostWindow();
  try {
    const t = P.toastr || window.toastr;
    if (!t) return;
    if (type === 'error' && t.error) t.error(msg, title);
    else if (type === 'success' && t.success) t.success(msg, title);
    else if (type === 'warning' && t.warning) t.warning(msg, title);
    else if (t.info) t.info(msg, title);
  } catch (_) {}
}

export function copyText(text, okMsg = '已复制到剪贴板') {
  const P = getHostWindow();
  const D = P.document;
  if (!text) {
    notify('没有可复制的内容', 'warning');
    return Promise.resolve(false);
  }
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
    notify(ok ? okMsg : '复制失败，请手动复制', ok ? 'success' : 'error');
    return ok;
  };
  if (P.navigator && P.navigator.clipboard && typeof P.navigator.clipboard.writeText === 'function') {
    return P.navigator.clipboard.writeText(text)
      .then(() => { notify(okMsg, 'success'); return true; })
      .catch(() => fallback());
  }
  return Promise.resolve(fallback());
}

export function downloadTextFile(filename, content, mime = 'text/markdown;charset=utf-8') {
  const P = getHostWindow();
  const D = P.document;
  try {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = D.createElement('a');
    a.href = url;
    a.download = filename;
    D.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    notify(`已下载 ${filename}`, 'success');
    return true;
  } catch (e) {
    notify('下载失败：' + (e && e.message ? e.message : String(e)), 'error');
    return false;
  }
}

export function estimateTokens(text) {
  if (!text) return 0;
  const s = String(text);
  const cjk = (s.match(/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/g) || []).length;
  const rest = s.length - cjk;
  return Math.max(1, Math.round(cjk * 0.72 + rest * 0.28));
}

export function cleanSummaryText(raw) {
  return String(raw || '')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\{\{[^}]+\}\}/g, '')
    .replace(/[*#_~`>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function triggerSTInput(el, val) {
  const P = getHostWindow();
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

export function getCustomShadowCss() {
  const P = getHostWindow();
  try {
    return (P.__lensOS && typeof P.__lensOS.getShadowThemeCss === 'function')
      ? P.__lensOS.getShadowThemeCss()
      : '';
  } catch (_) {
    return '';
  }
}

export function applyShadowTheme(shadowRoot) {
  if (!shadowRoot) return;
  let styleEl = shadowRoot.getElementById ? shadowRoot.getElementById('lens-os-dynamic-theme') : shadowRoot.querySelector('#lens-os-dynamic-theme');
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = 'lens-os-dynamic-theme';
    shadowRoot.appendChild(styleEl);
  }
  styleEl.textContent = getCustomShadowCss();
}

export function registerShadowRoot(shadowRoot) {
  const P = getHostWindow();
  if (!shadowRoot) return;
  if (!P.__lensOSShadows) P.__lensOSShadows = new Set();
  P.__lensOSShadows.add(shadowRoot);
  applyShadowTheme(shadowRoot);
}

export function unregisterShadowRoot(shadowRoot) {
  const P = getHostWindow();
  if (P.__lensOSShadows && shadowRoot) {
    P.__lensOSShadows.delete(shadowRoot);
  }
}

export function broadcastShadowTheme() {
  const P = getHostWindow();
  if (!P.__lensOSShadows) return;
  for (const sr of Array.from(P.__lensOSShadows)) {
    if (!sr || !sr.host || !sr.host.isConnected) {
      P.__lensOSShadows.delete(sr);
      continue;
    }
    applyShadowTheme(sr);
  }
}

export function openWorkshop(page = 'home', payload = null) {
  const P = getHostWindow();
  if (P.__lensOS && typeof P.__lensOS.openWorkshop === 'function') {
    P.__lensOS.openWorkshop(page, payload);
  } else {
    notify('透镜工坊尚未初始化，请稍候重试', 'warning');
  }
}
