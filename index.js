/* =========================================================================
 * 透镜前端重构插件 (Lens OS) v2.5.8 — SillyTavern 原生扩展插件入口
 * 整合：沉浸暗幕主题 + 透镜全局脚本 + 原版 ☰ 中控台 + 楼层折叠胶囊 + 纯净首页角色卡中心（自定义行列布局）
 * 工坊 01~07：
 *   01 新手 & 平台迁移保姆指南 · 02 提示词透视与 AI 原始回复 · 03 智能导入与内置预设
 *   04 克克卡库 v4.1.6 深度联动 · 05 酒馆菜单自选 · 06 插件美化与 AI 文档 · 07 版本更新与一键升级
 * ========================================================================= */
import {
  getHostWindow,
  registerShadowRoot,
  notify,
} from './modules/shared.js';
import { initThemeStudio } from './modules/theme-studio.js';
import { initCoreLens } from './modules/core-lens.js';
import { initControlCenter } from './modules/control-center.js';
import { initPresetFloat } from './modules/preset-float.js';
import { initActionDock } from './modules/action-dock.js';
import { initHomeHub } from './modules/home-hub.js';
import { initMenuCustomizer } from './modules/menu-customizer.js';
import { initPromptInspector } from './modules/prompt-inspector.js';
import { initSmartImporter } from './modules/smart-importer.js';
import { initKakuSync } from './modules/kaku-sync.js';
import { initNewbieGuide } from './modules/newbie-guide.js';
import { initUpdateChecker, CURRENT_VERSION } from './modules/update-checker.js';
import { initWorkshop } from './modules/workshop.js';

function mountExtensionsSettingsCard(openWorkshop, updateChecker) {
  const P = getHostWindow();
  const D = P.document;
  const target = D.getElementById('extensions_settings2') || D.getElementById('extensions_settings');
  if (!target || D.getElementById('lens-os-settings-drawer')) return;

  const wrapper = D.createElement('div');
  wrapper.id = 'lens-os-settings-drawer';
  wrapper.className = 'inline-drawer';
  wrapper.innerHTML = `
    <div class="inline-drawer-toggle inline-drawer-header">
      <b>✦ 透镜前端重构 (Lens OS v${CURRENT_VERSION})</b>
      <div class="inline-drawer-icon fa-solid fa-circle-chevron-down down"></div>
    </div>
    <div class="inline-drawer-content">
      <div class="lens-ext-panel">
        <div class="lens-ext-meta">
          <span class="lens-ext-tagline">沉浸暗幕 · ☰ 中控台 · 纯净首页 · 工坊 01~07</span>
          <span class="lens-ext-ver">v${CURRENT_VERSION}</span>
        </div>
        <button type="button" class="lens-ext-btn lens-ext-btn-hero" id="lens-ext-open-ws">
          <span>✦ 打开透镜工坊 (Lens OS)</span>
          <span class="lens-ext-arrow">›</span>
        </button>
        <div class="lens-ext-grid">
          <button type="button" class="lens-ext-btn" id="lens-ext-open-guide">📖 新手与迁移指南</button>
          <button type="button" class="lens-ext-btn" id="lens-ext-open-imp">📥 导入 &amp; 内置预设</button>
          <button type="button" class="lens-ext-btn" id="lens-ext-open-kaku">🗂️ 克克卡库联动</button>
          <button type="button" class="lens-ext-btn" id="lens-ext-open-theme">🎨 插件皮肤与文档</button>
          <button type="button" class="lens-ext-btn" id="lens-ext-open-upd">📋 更新日志与设置</button>
          <button type="button" class="lens-ext-btn lens-ext-btn-accent" id="lens-ext-update-now">⚡ 一键更新插件</button>
        </div>
        <div class="lens-ext-upd-status" id="lens-ext-upd-status" hidden></div>
      </div>
    </div>
  `;
  target.appendChild(wrapper);

  wrapper.querySelector('#lens-ext-open-ws').addEventListener('click', () => openWorkshop('home'));
  wrapper.querySelector('#lens-ext-open-guide').addEventListener('click', () => openWorkshop('guide'));
  wrapper.querySelector('#lens-ext-open-theme').addEventListener('click', () => openWorkshop('theme'));
  wrapper.querySelector('#lens-ext-open-imp').addEventListener('click', () => openWorkshop('importer'));
  wrapper.querySelector('#lens-ext-open-kaku').addEventListener('click', () => openWorkshop('kaku'));
  wrapper.querySelector('#lens-ext-open-upd').addEventListener('click', () => openWorkshop('updates'));

  const updNowBtn = wrapper.querySelector('#lens-ext-update-now');
  const statusBox = wrapper.querySelector('#lens-ext-upd-status');
  if (updNowBtn && updateChecker) {
    updNowBtn.addEventListener('click', async () => {
      if (updNowBtn.dataset.readyReload === '1') {
        updateChecker.reloadNow();
        return;
      }
      updNowBtn.disabled = true;
      updNowBtn.textContent = '⏳ 正在更新…';
      statusBox.hidden = true;
      const res = await updateChecker.triggerOneClickUpdate();
      updNowBtn.disabled = false;
      const st = updateChecker.getState();
      if (res && res.ok) {
        updNowBtn.dataset.readyReload = '1';
        updNowBtn.textContent = '🔄 刷新页面生效';
        statusBox.hidden = false;
        statusBox.className = 'lens-ext-upd-status ok';
        statusBox.textContent = st.updateNotice || '更新已拉取完成，点击上方按钮刷新页面即可生效。';
      } else {
        updNowBtn.textContent = '⚡ 重试一键更新';
        statusBox.hidden = false;
        statusBox.className = 'lens-ext-upd-status err';
        statusBox.textContent = st.lastError || '自动拉取失败，请检查网络连接后重试。';
      }
    });
  }
}

function bootLensOS() {
  const P = getHostWindow();
  if (P.__lensOSBooted) return;
  P.__lensOSBooted = true;

  try {
    // 1. Initialize Theme Engine first so all Shadow DOMs inherit custom CSS immediately
    const themeStudio = initThemeStudio();

    // Pre-register global LensOS namespace so modules can call openWorkshop & registerShadowRoot
    P.__lensOS = {
      version: CURRENT_VERSION,
      themeStudio,
      getShadowThemeCss: () => themeStudio.getShadowThemeCss(),
      registerShadowRoot,
      openWorkshop: () => {},
      closeWorkshop: () => {},
      updateChecker: null,
    };

    // 2. Boot preserved core modules
    initCoreLens();
    initControlCenter();
    const presetFloat = initPresetFloat();
    initActionDock();
    const homeHub = initHomeHub();

    // 3. Boot workshop modules
    const menuCustomizer = initMenuCustomizer();
    const promptInspector = initPromptInspector();
    const smartImporter = initSmartImporter();
    const kakuSync = initKakuSync();
    const newbieGuide = initNewbieGuide();
    const updateChecker = initUpdateChecker();
    P.__lensOS.updateChecker = updateChecker;

    const modules = {
      homeHub,
      presetFloat,
      menuCustomizer,
      promptInspector,
      smartImporter,
      kakuSync,
      newbieGuide,
      themeStudio,
      updateChecker,
    };

    // 4. Boot independent Workshop overlay
    const workshop = initWorkshop(modules);
    P.__lensOS.openWorkshop = workshop.openWorkshop;
    P.__lensOS.closeWorkshop = workshop.closeWorkshop;
    P.__lensOS.modules = modules;

    // 5. Mount entry inside native Extensions Settings drawer
    mountExtensionsSettingsCard(workshop.openWorkshop, updateChecker);
    P.setInterval(() => mountExtensionsSettingsCard(workshop.openWorkshop, updateChecker), 3000);

    console.log(`[Lens OS v${CURRENT_VERSION}] 透镜前端重构插件已全部加载完成。`);
  } catch (err) {
    console.error('[Lens OS] 启动异常:', err);
    notify('透镜插件启动出现异常，请打开控制台查看详情', 'error');
  }
}

if (typeof window.jQuery === 'function') {
  window.jQuery(bootLensOS);
} else if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootLensOS);
} else {
  bootLensOS();
}
