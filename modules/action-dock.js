/* Lens OS Module: Action Dock (100% preserved from 透镜·楼层折叠操作胶囊_v1.3 + 透视直达) */
export function initActionDock() {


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

  function startLensActionDock() {
    const P = findHostWindow();
    const D = P.document;
    if (!P || !D || !D.body) return;

    const INSTANCE = '__lensActionDockV1';
    if (P[INSTANCE] && typeof P[INSTANCE].destroy === 'function') {
      try { P[INSTANCE].destroy(); } catch (_) {}
    }

    const BODY_ACTIVE_CLASS = 'mufy-dock-active';
    const DOCK_CLASS = 'mufy-action-dock';
    const OPEN_CLASS = 'is-open';

    const ICON_DELETE = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>';
    const ICON_EDIT = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>';
    const ICON_CONTINUE = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>';
    const ICON_COPY = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
    const ICON_DOTS = '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>';

    let dead = false;
    let currentOpenDock = null;
    const cleanupFns = [];

    const bind = (el, ev, fn, opts) => {
      if (!el) return;
      el.addEventListener(ev, fn, opts);
      cleanupFns.push(() => {
        try { el.removeEventListener(ev, fn, opts); } catch (_) {}
      });
    };

    function getSTContext() {
      try {
        const st = P.SillyTavern || window.SillyTavern;
        return st && typeof st.getContext === 'function' ? st.getContext() : null;
      } catch (_) {
        return null;
      }
    }

    function notify(msg, type) {
      try {
        const t = P.toastr || window.toastr;
        if (!t) return;
        if (type === 'error' && t.error) t.error(msg, '楼层操作');
        else if (type === 'success' && t.success) t.success(msg, '楼层操作');
        else if (t.info) t.info(msg, '楼层操作');
      } catch (_) {}
    }

    function setDockState(dock, open) {
      if (!dock) return;
      const trig = dock.querySelector('.mufy-dock-trigger');
      if (open) {
        dock.classList.add(OPEN_CLASS);
        if (trig) trig.classList.add('is-toggled');
        currentOpenDock = dock;
      } else {
        dock.classList.remove(OPEN_CLASS);
        if (trig) trig.classList.remove('is-toggled');
        if (currentOpenDock === dock) currentOpenDock = null;
      }
    }

    function closeAllDocks(exceptDock) {
      if (currentOpenDock && currentOpenDock !== exceptDock) {
        setDockState(currentOpenDock, false);
      }
      D.querySelectorAll(`#chat > .mes .${DOCK_CLASS}.${OPEN_CLASS}`).forEach((el) => {
        if (el !== exceptDock) setDockState(el, false);
      });
    }

    function getMesId(mesEl) {
      if (!mesEl) return -1;
      const raw = mesEl.getAttribute('mesid');
      if (raw === null || raw === '') return -1;
      const n = Number(raw);
      return Number.isInteger(n) && n >= 0 ? n : -1;
    }

    function isLastAiMessage(mesEl) {
      if (!mesEl) return false;
      const chat = D.getElementById('chat');
      if (!chat) return false;
      const aiList = chat.querySelectorAll(':scope > .mes[is_user="false"]:not(.smallSysMes):not([type="welcome_prompt"])');
      if (!aiList.length) return false;
      return aiList[aiList.length - 1] === mesEl;
    }

    function triggerDelete(mesEl) {
      closeAllDocks();
      if (!mesEl) return;
      // 优先点击楼层内原生删除按钮
      const nativeDel = mesEl.querySelector('.mes_del, .del_mes, .extraMesButtons .mes_del');
      if (nativeDel) {
        nativeDel.click();
        return;
      }
      // 兜底：进入编辑态后点击原生删除按钮
      const editBtn = mesEl.querySelector('.mes_edit');
      if (editBtn) {
        editBtn.click();
        P.setTimeout(() => {
          const delInEdit = mesEl.querySelector('.mes_edit_delete, .mes_del, .del_mes');
          if (delInEdit) delInEdit.click();
          else notify('未能找到该楼层的删除按钮', 'error');
        }, 80);
        return;
      }
      notify('当前楼层不支持直接删除', 'info');
    }

    function triggerEdit(mesEl) {
      closeAllDocks();
      if (!mesEl) return;
      const editBtn = mesEl.querySelector('.mes_edit');
      if (editBtn) {
        editBtn.click();
        return;
      }
      notify('未能找到编辑按钮', 'info');
    }

    function triggerContinue(mesEl) {
      closeAllDocks();
      if (!mesEl) return;
      if (!isLastAiMessage(mesEl)) {
        notify('续写仅支持最新一条 AI 回复', 'info');
        return;
      }
      const optContinue = D.getElementById('option_continue');
      if (optContinue) {
        optContinue.click();
        return;
      }
      const ctx = getSTContext();
      if (ctx && typeof ctx.generate === 'function') {
        try { ctx.generate('continue'); return; } catch (_) {}
      }
      notify('未找到续写入口', 'error');
    }

    function copyTextFallback(text) {
      const ta = D.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', 'readonly');
      ta.style.position = 'fixed';
      ta.style.top = '-9999px';
      ta.style.left = '-9999px';
      D.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      let ok = false;
      try { ok = D.execCommand('copy'); } catch (_) {}
      ta.remove();
      return ok;
    }

    function triggerCopy(mesEl) {
      closeAllDocks();
      if (!mesEl) return;
      const mesId = getMesId(mesEl);
      const ctx = getSTContext();
      let text = '';
      if (mesId >= 0 && ctx && Array.isArray(ctx.chat) && ctx.chat[mesId] && typeof ctx.chat[mesId].mes === 'string') {
        text = ctx.chat[mesId].mes;
      }
      if (!text) {
        const textEl = mesEl.querySelector('.mes_text');
        if (textEl) text = textEl.innerText || textEl.textContent || '';
      }
      if (!text) {
        notify('该楼层没有可复制的内容', 'info');
        return;
      }
      const done = () => notify('已复制本楼内容', 'success');
      if (P.navigator && P.navigator.clipboard && typeof P.navigator.clipboard.writeText === 'function') {
        P.navigator.clipboard.writeText(text).then(done).catch(() => {
          if (copyTextFallback(text)) done();
          else notify('复制失败，请手动长按选择', 'error');
        });
        return;
      }
      if (copyTextFallback(text)) done();
      else notify('复制失败，请手动长按选择', 'error');
    }

    function mountDockOnMessage(mesEl) {
      if (D.querySelector('#chat > .welcomePanel')) return;
      if (!mesEl || mesEl.classList.contains('smallSysMes')) return;
      if (mesEl.getAttribute('type') === 'welcome_prompt') return;
      if (mesEl.getAttribute('is_user') === 'true') {
        const stale = mesEl.querySelector(':scope > .' + DOCK_CLASS);
        if (stale) stale.remove();
        return;
      }

      const isEditing = !!mesEl.querySelector('.edit_textarea');
      let dock = mesEl.querySelector(`:scope > .${DOCK_CLASS}`);

      if (isEditing) {
        if (dock) {
          dock.classList.remove(OPEN_CLASS);
          dock.style.display = 'none';
        }
        return;
      } else if (dock) {
        dock.style.display = '';
        syncFloorTokenPill(mesEl);
        return;
      }

      const isUser = mesEl.getAttribute('is_user') === 'true';

      dock = D.createElement('div');
      dock.className = DOCK_CLASS;
      dock.setAttribute('role', 'toolbar');
      dock.setAttribute('aria-label', '楼层快捷操作');

      const trigger = D.createElement('button');
      trigger.type = 'button';
      trigger.className = 'mufy-dock-trigger';
      trigger.title = '展开操作';
      trigger.setAttribute('aria-label', '展开楼层操作');
      trigger.innerHTML = ICON_DOTS;

      const drawer = D.createElement('div');
      drawer.className = 'mufy-dock-drawer';

      const items = D.createElement('div');
      items.className = 'mufy-dock-items';

      const makeBtn = (label, iconSvg, extraClass, onClick) => {
        const b = D.createElement('button');
        b.type = 'button';
        b.className = 'mufy-dock-btn' + (extraClass ? ' ' + extraClass : '');
        b.innerHTML = iconSvg + `<span>${label}</span>`;
        b.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          onClick();
        });
        return b;
      };

      const makeSep = () => {
        const s = D.createElement('span');
        s.className = 'mufy-dock-sep';
        s.setAttribute('aria-hidden', 'true');
        return s;
      };

      items.appendChild(makeBtn('删除', ICON_DELETE, 'is-danger', () => triggerDelete(mesEl)));
      items.appendChild(makeSep());
      items.appendChild(makeBtn('修改', ICON_EDIT, '', () => triggerEdit(mesEl)));
      if (!isUser) {
        items.appendChild(makeSep());
        items.appendChild(makeBtn('续写', ICON_CONTINUE, 'is-accent', () => triggerContinue(mesEl)));
      }
      items.appendChild(makeSep());
      items.appendChild(makeBtn('复制', ICON_COPY, '', () => triggerCopy(mesEl)));

      trigger.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const willOpen = !trigger.classList.contains('is-toggled');
        closeAllDocks(dock);
        setDockState(dock, willOpen);
      });

      drawer.appendChild(items);
      dock.appendChild(trigger);
      dock.appendChild(drawer);
      mesEl.appendChild(dock);
      syncFloorTokenPill(mesEl);
    }

    function fmtTotalTok(n) {
      const v = Math.max(0, Math.round(Number(n) || 0));
      if (v >= 100000) return `${(v / 1000).toFixed(1)}k`;
      return v.toLocaleString('en-US');
    }

    function fmtDuration(ms) {
      if (ms == null || !Number.isFinite(ms) || ms <= 0) return '';
      return `${(ms / 1000).toFixed(1)}s`;
    }

    function parseStGenDurationMs(m) {
      if (!m || typeof m !== 'object') return null;
      const sRaw = m.gen_started || (m.extra && m.extra.gen_started);
      const eRaw = m.gen_finished || (m.extra && m.extra.gen_finished);
      if (!sRaw || !eRaw) return null;
      const s = typeof sRaw === 'number' ? sRaw : Date.parse(sRaw);
      const e = typeof eRaw === 'number' ? eRaw : Date.parse(eRaw);
      if (Number.isFinite(s) && Number.isFinite(e) && e > s && (e - s) < 3600000) {
        return e - s;
      }
      return null;
    }

    function estMsgTokens(text) {
      if (!text) return 0;
      const s = String(text);
      const cjk = (s.match(/[\u4e00-\u9fff]/g) || []).length;
      return Math.max(1, Math.round(cjk * 0.72 + (s.length - cjk) * 0.28));
    }

    function syncFloorTokenPill(mesEl) {
      if (!mesEl || mesEl.getAttribute('is_user') === 'true' || mesEl.classList.contains('smallSysMes') || mesEl.getAttribute('type') === 'welcome_prompt') return;
      const mid = getMesId(mesEl);
      const isEditing = !!mesEl.querySelector('.edit_textarea');
      let pill = mesEl.querySelector(':scope > .lens-floor-tok-pill');
      if (isEditing) {
        if (pill) pill.style.display = 'none';
        return;
      }

      const live = (P.__lensOS && typeof P.__lensOS.getFloorTokenInfo === 'function')
        ? P.__lensOS.getFloorTokenInfo(mid)
        : null;
      const ctx = getSTContext();
      const m = (mid >= 0 && ctx && Array.isArray(ctx.chat)) ? ctx.chat[mid] : null;

      let durMs = (live && live.totalMs != null && live.totalMs > 0) ? live.totalMs : parseStGenDurationMs(m);
      let totalTok = 0;
      let isEst = false;

      if (live && live.total > 0) {
        totalTok = live.total;
        isEst = Boolean(live.estimated);
      } else if (m) {
        const nativeTok = Number(m.extra && (m.extra.token_count || (m.extra.api_usage && m.extra.api_usage.total_tokens))) || 0;
        if (nativeTok > 0) {
          totalTok = nativeTok;
          isEst = false;
        } else {
          const mesText = typeof m.mes === 'string' ? m.mes : '';
          const cotText = (m.extra && typeof m.extra.reasoning === 'string') ? m.extra.reasoning : '';
          totalTok = (mesText ? estMsgTokens(mesText) : 0) + (cotText ? estMsgTokens(cotText) : 0);
          isEst = true;
        }
      }

      const parts = [];
      const durStr = fmtDuration(durMs);
      if (durStr) parts.push(durStr);
      if (totalTok > 0) parts.push(`${isEst ? '~' : ''}${fmtTotalTok(totalTok)} tok`);

      if (!parts.length) {
        if (pill) pill.style.display = 'none';
        return;
      }

      if (!pill) {
        pill = D.createElement('button');
        pill.type = 'button';
        pill.className = 'lens-floor-tok-pill';
        pill.title = '点击查看本楼提示词、思维链与 Token 明细';
        pill.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          closeAllDocks();
          const curMid = getMesId(mesEl);
          if (P.__lensOS && typeof P.__lensOS.openPromptInspector === 'function') {
            P.__lensOS.openPromptInspector({ mesId: curMid, subTab: 'response' });
          }
        });
        mesEl.appendChild(pill);
      }

      pill.style.display = '';
      pill.classList.toggle('is-live', Boolean(live && live.total > 0));
      const label = parts.join(' · ');
      if (pill.textContent !== label) pill.textContent = label;
    }

    function scanAllMessages() {
      if (dead) return;
      const chat = D.getElementById('chat');
      if (!chat) return;
      if (chat.querySelector(':scope > .welcomePanel')) {
        chat.querySelectorAll('.' + DOCK_CLASS + ', .lens-floor-tok-pill').forEach((el) => el.remove());
        return;
      }
      chat.querySelectorAll(':scope > .mes[is_user="false"]:not(.smallSysMes)').forEach(mountDockOnMessage);
    }

    // 激活主题 v4.5 中预留的 .mufy-dock-active 样式
    D.body.classList.add(BODY_ACTIVE_CLASS);

    // 点击空白处收起
    bind(D, 'click', (e) => {
      if (!currentOpenDock) return;
      if (e.target && e.target.closest && e.target.closest('.' + DOCK_CLASS)) return;
      closeAllDocks();
    });

    bind(D, 'keydown', (e) => {
      if (e.key === 'Escape' && currentOpenDock) {
        closeAllDocks();
      }
    });

    let rafId = null;
    const scheduleScan = () => {
      if (dead || rafId !== null) return;
      rafId = P.requestAnimationFrame(() => {
        rafId = null;
        scanAllMessages();
      });
    };

    const observer = new P.MutationObserver(scheduleScan);
    const chatEl = D.getElementById('chat');
    if (chatEl) {
      observer.observe(chatEl, { childList: true });
    }

    const timerId = P.setInterval(() => { if (!dead && !D.hidden) scanAllMessages(); }, 6000);

    function destroy() {
      if (dead) return;
      dead = true;
      P.clearInterval(timerId);
      if (rafId !== null) P.cancelAnimationFrame(rafId);
      try { observer.disconnect(); } catch (_) {}
      closeAllDocks();
      D.body.classList.remove(BODY_ACTIVE_CLASS);
      D.querySelectorAll('.' + DOCK_CLASS + ', .lens-floor-tok-pill').forEach((el) => el.remove());
      cleanupFns.forEach((fn) => { try { fn(); } catch (_) {} });
      if (P[INSTANCE] && P[INSTANCE].destroy === destroy) delete P[INSTANCE];
    }

    P[INSTANCE] = { destroy, refresh: scanAllMessages };
    bind(window, 'pagehide', (e) => { if (!e.persisted) destroy(); });

    if (P.__lensOS && typeof P.__lensOS.ensurePromptInspector === 'function') {
      P.__lensOS.ensurePromptInspector().then((pi) => {
        if (!dead && pi && typeof pi.subscribe === 'function') {
          const unsub = pi.subscribe(scheduleScan);
          cleanupFns.push(unsub);
          scheduleScan();
        }
      });
    }
    scanAllMessages();
  }


  try {
    startLensActionDock();
  } catch (err) {
    console.error('[Lens OS · ActionDock] 启动失败:', err);
  }
}
