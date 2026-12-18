/* =========================================================================
 * 透镜前端重构插件 (Lens OS) v2.3.0 — SillyTavern 原生扩展插件入口
 * 整合：沉浸暗幕主题 + 透镜全局脚本 + 原版 ☰ 中控台 + 楼层折叠胶囊 + 首页角色卡中心
 * 新增：①菜单自选 ②提示词来源透视 ③AI原始回复与原生思维链 ④插件美化与AI文档
 *       ⑤便捷智能导入 ⑥零基础保姆级指南 ⑦克克卡库 v4.1.6 深度联动
 * ========================================================================= */
import {
  getHostWindow,
  registerShadowRoot,
  notify,
} from './modules/shared.js';
import { initThemeStudio } from './modules/theme-studio.js';
import { initCoreLens } from './modules/core-lens.js';
import { initControlCenter } from './modules/control-center.js';
import { initActionDock } from './modules/action-dock.js';
import { initHomeHub } from './modules/home-hub.js';
import { initMenuCustomizer } from './modules/menu-customizer.js';
import { initPromptInspector } from './modules/prompt-inspector.js';
import { initSmartImporter } from './modules/smart-importer.js';
import { initKakuSync } from './modules/kaku-sync.js';
import { initNewbieGuide } from './modules/newbie-guide.js';
import { initWorkshop } from './modules/workshop.js';

function mountExtensionsSettingsCard(openWorkshop) {
  const P = getHostWindow();
  const D = P.document;
  const target = D.getElementById('extensions_settings2') || D.getElementById('extensions_settings');
  if (!target || D.getElementById('lens-os-settings-drawer')) return;

  const wrapper = D.createElement('div');
  wrapper.id = 'lens-os-settings-drawer';
  wrapper.className = 'inline-drawer';
  wrapper.innerHTML = `
    <div class="inline-drawer-toggle inline-drawer-header">
      <b>✦ 透镜前端重构插件 (Lens OS v2.3.0)</b>
      <div class="inline-drawer-icon fa-solid fa-circle-chevron-down down"></div>
    </div>
    <div class="inline-drawer-content" style="padding:8px 6px;">
      <p style="font-size:12px;opacity:0.82;margin:0 0 8px;">
        已整合沉浸暗幕主题、原版 ☰ 中控台、楼层折叠胶囊、首页角色卡中心，以及 7 项工坊增强功能。
      </p>
      <div style="display:flex;flex-wrap:wrap;gap:6px;">
        <button type="button" class="menu_button" id="lens-ext-open-ws">✦ 打开透镜工坊</button>
        <button type="button" class="menu_button" id="lens-ext-open-guide">📖 新手保姆教程</button>
        <button type="button" class="menu_button" id="lens-ext-open-theme">🎨 插件皮肤与AI文档</button>
        <button type="button" class="menu_button" id="lens-ext-open-imp">📥 便捷智能导入</button>
        <button type="button" class="menu_button" id="lens-ext-open-kaku">🗂️ 克克卡库联动</button>
      </div>
    </div>
  `;
  target.appendChild(wrapper);
  wrapper.querySelector('#lens-ext-open-ws').addEventListener('click', () => openWorkshop('home'));
  wrapper.querySelector('#lens-ext-open-guide').addEventListener('click', () => openWorkshop('guide'));
  wrapper.querySelector('#lens-ext-open-theme').addEventListener('click', () => openWorkshop('theme'));
  wrapper.querySelector('#lens-ext-open-imp').addEventListener('click', () => openWorkshop('importer'));
  wrapper.querySelector('#lens-ext-open-kaku').addEventListener('click', () => openWorkshop('kaku'));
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
      version: '2.3.0',
      themeStudio,
      getShadowThemeCss: () => themeStudio.getShadowThemeCss(),
      registerShadowRoot,
      openWorkshop: () => {},
      closeWorkshop: () => {},
    };

    // 2. Boot preserved core modules
    initCoreLens();
    initControlCenter();
    initActionDock();
    const homeHub = initHomeHub();

    // 3. Boot 7 new workshop modules
    const menuCustomizer = initMenuCustomizer();
    const promptInspector = initPromptInspector();
    const smartImporter = initSmartImporter();
    const kakuSync = initKakuSync();
    const newbieGuide = initNewbieGuide();

    const modules = {
      homeHub,
      menuCustomizer,
      promptInspector,
      smartImporter,
      kakuSync,
      newbieGuide,
      themeStudio,
    };

    // 4. Boot independent Workshop overlay
    const workshop = initWorkshop(modules);
    P.__lensOS.openWorkshop = workshop.openWorkshop;
    P.__lensOS.closeWorkshop = workshop.closeWorkshop;
    P.__lensOS.modules = modules;

    // 5. Mount entry inside native Extensions Settings drawer
    mountExtensionsSettingsCard(workshop.openWorkshop);
    P.setInterval(() => mountExtensionsSettingsCard(workshop.openWorkshop), 3000);

    console.log('[Lens OS v2.3.0] 透镜前端重构插件已全部加载完成。');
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
