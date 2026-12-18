/* Lens OS Module: 02 API 连接与对话预设快切中心（替代工坊首页原透视入口） */
import {
  getHostWindow,
  getSTContext,
  escHtml,
  notify,
  openWorkshop,
} from './shared.js';

const MODEL_SELECT_MAP = {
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
  pollinations: 'model_pollinations_select',
};

export function initApiPresetHub() {
  const P = getHostWindow();
  const D = P.document;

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

  function getActiveModelSelect() {
    const sourceSel = D.getElementById('chat_completion_source');
    const src = sourceSel ? sourceSel.value : '';
    if (src && MODEL_SELECT_MAP[src]) {
      const el = D.getElementById(MODEL_SELECT_MAP[src]);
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

  function getCurrentSummary() {
    const profileSel = D.getElementById('connection_profiles');
    const sourceSel = D.getElementById('chat_completion_source');
    const presetSel = D.getElementById('settings_preset_openai');
    const { el: modelSel, src } = getActiveModelSelect();

    let profileName = '未选连接配置';
    if (profileSel && profileSel.selectedIndex >= 0) {
      const o = profileSel.options[profileSel.selectedIndex];
      const t = o ? o.textContent.trim() : '';
      if (o && o.value && t && !/^<.*>$/.test(t)) profileName = t;
    }

    let sourceName = src || '未选择渠道';
    if (sourceSel && sourceSel.selectedIndex >= 0) {
      sourceName = sourceSel.options[sourceSel.selectedIndex].textContent.trim() || sourceName;
    }

    let modelName = '未选模型';
    if (src === 'custom') {
      const customInp = D.getElementById('custom_model_id');
      if (customInp && customInp.value && customInp.value.trim()) {
        modelName = customInp.value.trim().replace(/^models\//i, '');
      }
    }
    if (modelName === '未选模型' && modelSel && modelSel.selectedIndex >= 0) {
      const o = modelSel.options[modelSel.selectedIndex];
      const t = (o ? o.textContent.trim() : '') || modelSel.value || '';
      if (t && t !== 'None') modelName = t.replace(/^models\//i, '');
    }

    let presetName = '默认预设';
    if (presetSel && presetSel.selectedIndex >= 0) {
      presetName = presetSel.options[presetSel.selectedIndex].textContent.trim() || presetSel.value || presetName;
    }

    const guardCnt = (P.__lensPresetFloatV1 && P.__lensPresetFloatV1.guard)
      ? P.__lensPresetFloatV1.guard.countActiveFeatures()
      : 0;

    return { profileName, sourceName, modelName, presetName, guardCnt, src };
  }

  function renderPanel(container, state = {}) {
    const profileSelInit = D.getElementById('connection_profiles');
    const hasProfilesInit = Boolean(profileSelInit && Array.from(profileSelInit.options).some((o) => o.value && !/^<.*>$/.test(o.textContent.trim())));
    let subTab = ['profiles', 'models', 'presets'].includes(state.subTab)
      ? state.subTab
      : (hasProfilesInit ? 'profiles' : 'presets');
    let searchKw = '';

    const paint = () => {
      const sum = getCurrentSummary();
      const profileSel = D.getElementById('connection_profiles');
      const sourceSel = D.getElementById('chat_completion_source');
      const presetSel = D.getElementById('settings_preset_openai');
      const { el: modelSel, src } = getActiveModelSelect();
      const kw = searchKw.trim().toLowerCase();

      let tabBody = '';
      if (subTab === 'profiles') {
        const opts = profileSel
          ? Array.from(profileSel.options).filter((o) => o.value && !/^<.*>$/.test(o.textContent.trim()))
          : [];
        const filtered = kw ? opts.filter((o) => o.textContent.toLowerCase().includes(kw)) : opts;
        tabBody = `
          ${opts.length > 6 ? `<input class="ws-inp" id="ah-search" type="text" placeholder="搜索连接配置…" value="${escHtml(searchKw)}">` : ''}
          <div class="ws-card-list">
            ${filtered.length ? filtered.map((o) => {
              const on = profileSel && profileSel.value === o.value;
              return `
                <div class="ws-list-row" style="cursor:pointer;${on ? 'border-color:rgba(183,158,255,0.6);background:rgba(134,104,235,0.16);' : ''}" data-pick-prof="${escHtml(o.value)}">
                  <div class="ws-row-main">
                    <div class="ws-row-title">${escHtml(o.textContent.trim())}</div>
                  </div>
                  <span class="ws-badge" style="${on ? 'color:#fff;background:#8668eb;border-color:#b79eff;' : ''}">${on ? '✓ 当前' : '切换'}</span>
                </div>
              `;
            }).join('') : '<div class="ws-empty">暂无酒馆连接配置（可先在酒馆顶部插头图标里保存配置，或切到「渠道 / 模型」直选）</div>'}
          </div>
        `;
      } else if (subTab === 'models') {
        const srcOpts = sourceSel ? Array.from(sourceSel.options) : [];
        const modOpts = modelSel ? Array.from(modelSel.options).filter((o) => o.value || o.textContent.trim()) : [];
        const filteredMods = kw ? modOpts.filter((o) => (o.textContent + ' ' + o.value).toLowerCase().includes(kw)) : modOpts;
        const customInp = src === 'custom' ? D.getElementById('custom_model_id') : null;

        tabBody = `
          <div class="ws-card">
            <div class="ws-sub" style="margin-bottom:6px;">API 渠道 (Chat Completion Source)</div>
            <select class="ws-sel" id="ah-source-sel">
              ${srcOpts.map((o) => `<option value="${escHtml(o.value)}" ${sourceSel && sourceSel.value === o.value ? 'selected' : ''}>${escHtml(o.textContent.trim())}</option>`).join('')}
            </select>
            ${customInp ? `
              <div class="ws-sub" style="margin:10px 0 6px;">自定义模型 ID (custom_model_id)</div>
              <div class="ws-row-gap">
                <input class="ws-inp" id="ah-custom-mid" type="text" placeholder="输入模型 ID（如 gemini-2.5-pro）…" value="${escHtml(customInp.value || '')}">
                <button type="button" class="ws-btn primary" id="ah-custom-apply" style="flex-shrink:0;">应用</button>
              </div>
            ` : ''}
          </div>
          ${modOpts.length ? `
            <input class="ws-inp" id="ah-search" type="text" placeholder="搜索 ${modOpts.length} 个模型…" value="${escHtml(searchKw)}">
            <div class="ws-card-list">
              ${filteredMods.slice(0, 80).map((o) => {
                const on = modelSel && modelSel.value === o.value;
                return `
                  <div class="ws-list-row" style="cursor:pointer;${on ? 'border-color:rgba(183,158,255,0.6);background:rgba(134,104,235,0.16);' : ''}" data-pick-mod="${escHtml(o.value)}">
                    <div class="ws-row-main">
                      <div class="ws-row-title">${escHtml(o.textContent.trim() || o.value)}</div>
                    </div>
                    <span class="ws-badge" style="${on ? 'color:#fff;background:#8668eb;border-color:#b79eff;' : ''}">${on ? '✓ 当前' : '选用'}</span>
                  </div>
                `;
              }).join('')}
            </div>
          ` : ''}
        `;
      } else {
        const pOpts = presetSel ? Array.from(presetSel.options).filter((o) => o.value || o.textContent.trim()) : [];
        const filteredP = kw ? pOpts.filter((o) => o.textContent.toLowerCase().includes(kw)) : pOpts;
        tabBody = `
          <div class="ws-row-gap">
            <button type="button" class="ws-btn primary" id="ah-open-float-quick" style="flex:1;">🐾 预设快切悬浮窗</button>
            <button type="button" class="ws-btn" id="ah-open-float-guard" style="flex:1;">🛡️ 护航面板 (${sum.guardCnt}/4)</button>
          </div>
          <input class="ws-inp" id="ah-search" type="text" placeholder="搜索全部 ${pOpts.length} 个对话预设…" value="${escHtml(searchKw)}">
          <div class="ws-card-list">
            ${filteredP.length ? filteredP.map((o) => {
              const on = presetSel && presetSel.value === o.value;
              return `
                <div class="ws-list-row" style="cursor:pointer;${on ? 'border-color:rgba(183,158,255,0.6);background:rgba(134,104,235,0.16);' : ''}" data-pick-preset="${escHtml(o.value)}">
                  <div class="ws-row-main">
                    <div class="ws-row-title">${escHtml(o.textContent.trim())}</div>
                  </div>
                  <span class="ws-badge" style="${on ? 'color:#fff;background:#8668eb;border-color:#b79eff;' : ''}">${on ? '✓ 当前' : '切换'}</span>
                </div>
              `;
            }).join('') : '<div class="ws-empty">未找到匹配的对话预设</div>'}
          </div>
        `;
      }

      container.innerHTML = `
        <div class="ws-card">
          <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;">
            <div style="padding:8px 10px;border-radius:10px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.07);">
              <div class="ws-sub">当前模型 / 渠道</div>
              <div style="font-size:13px;font-weight:700;color:#fff;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escHtml(sum.modelName)}</div>
              <div class="ws-sub" style="margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escHtml(sum.profileName)} · ${escHtml(sum.sourceName)}</div>
            </div>
            <div style="padding:8px 10px;border-radius:10px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.07);">
              <div class="ws-sub">当前对话预设</div>
              <div style="font-size:13px;font-weight:700;color:#d8caff;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escHtml(sum.presetName)}</div>
              <div class="ws-sub" style="margin-top:1px;">传输护航：已开 ${sum.guardCnt}/4 项</div>
            </div>
          </div>
          <div class="ws-row-gap" style="margin-top:9px;">
            <button type="button" class="ws-mini-pill" id="ah-go-native-api" style="flex:1;height:28px;">打开酒馆原生 API 页 ›</button>
            <button type="button" class="ws-mini-pill" id="ah-go-importer" style="flex:1;height:28px;">📥 导入内置预设 ›</button>
          </div>
        </div>

        <div class="ws-seg-3">
          <button type="button" class="ws-seg-btn ${subTab === 'profiles' ? 'active' : ''}" data-ahtab="profiles">⚡ 连接配置</button>
          <button type="button" class="ws-seg-btn ${subTab === 'models' ? 'active' : ''}" data-ahtab="models">🔌 渠道 / 模型</button>
          <button type="button" class="ws-seg-btn ${subTab === 'presets' ? 'active' : ''}" data-ahtab="presets">📚 对话预设</button>
        </div>

        ${tabBody}
      `;

      container.querySelectorAll('[data-ahtab]').forEach((b) => {
        b.addEventListener('click', () => { subTab = b.getAttribute('data-ahtab'); searchKw = ''; paint(); });
      });

      const sInp = container.querySelector('#ah-search');
      if (sInp) {
        sInp.addEventListener('input', () => {
          searchKw = sInp.value;
          const pos = sInp.selectionStart;
          paint();
          const nxt = container.querySelector('#ah-search');
          if (nxt) { nxt.focus(); try { nxt.setSelectionRange(pos, pos); } catch (_) {} }
        });
      }

      container.querySelectorAll('[data-pick-prof]').forEach((row) => {
        row.addEventListener('click', () => {
          triggerSTSelect(profileSel, row.getAttribute('data-pick-prof'));
          notify('已切换 API 连接配置', 'success');
          P.setTimeout(() => paint(), 260);
        });
      });

      const srcSelEl = container.querySelector('#ah-source-sel');
      if (srcSelEl) {
        srcSelEl.addEventListener('change', () => {
          triggerSTSelect(sourceSel, srcSelEl.value);
          P.setTimeout(() => paint(), 200);
        });
      }

      const applyCustom = container.querySelector('#ah-custom-apply');
      if (applyCustom) {
        applyCustom.addEventListener('click', () => {
          const inp = container.querySelector('#ah-custom-mid');
          const stCustom = D.getElementById('custom_model_id');
          if (inp && stCustom) {
            triggerSTSelect(stCustom, inp.value.trim());
            notify(`已设置自定义模型：${inp.value.trim()}`, 'success');
            P.setTimeout(() => paint(), 180);
          }
        });
      }

      container.querySelectorAll('[data-pick-mod]').forEach((row) => {
        row.addEventListener('click', () => {
          triggerSTSelect(modelSel, row.getAttribute('data-pick-mod'));
          notify('已切换模型', 'success');
          P.setTimeout(() => paint(), 180);
        });
      });

      container.querySelectorAll('[data-pick-preset]').forEach((row) => {
        row.addEventListener('click', () => {
          triggerSTSelect(presetSel, row.getAttribute('data-pick-preset'));
          notify('已切换对话预设', 'success');
          P.setTimeout(() => paint(), 260);
        });
      });

      const fQuick = container.querySelector('#ah-open-float-quick');
      if (fQuick) {
        fQuick.addEventListener('click', () => {
          if (P.__lensOS && P.__lensOS.closeWorkshop) P.__lensOS.closeWorkshop();
          if (P.__lensPresetFloatV1) P.__lensPresetFloatV1.open('quick');
        });
      }
      const fGuard = container.querySelector('#ah-open-float-guard');
      if (fGuard) {
        fGuard.addEventListener('click', () => {
          if (P.__lensOS && P.__lensOS.closeWorkshop) P.__lensOS.closeWorkshop();
          if (P.__lensPresetFloatV1) P.__lensPresetFloatV1.open('guard');
        });
      }
      const nativeApi = container.querySelector('#ah-go-native-api');
      if (nativeApi) {
        nativeApi.addEventListener('click', () => {
          if (P.__lensOS && P.__lensOS.closeWorkshop) P.__lensOS.closeWorkshop();
          const btn = D.querySelector('#sys-settings-button .drawer-icon, #api_button .drawer-icon');
          if (btn) btn.click();
        });
      }
      const goImp = container.querySelector('#ah-go-importer');
      if (goImp) goImp.addEventListener('click', () => openWorkshop('importer'));
    };

    paint();
  }

  return { renderPanel, getCurrentSummary };
}
