/* =========================================================================
 * 透镜前端重构插件 (Lens OS) v2.7.4 — SillyTavern 原生扩展插件入口（极速懒加载架构）
 * 整合：沉浸暗幕主题 + 透镜全局脚本 + 原版 ☰ 中控台 + 预设悬浮窗 + 楼层折叠胶囊 + 纯净首页角色卡中心
 * 工坊 01~06（按需懒加载，不拖慢启动）：
 *   01 新手 & 平台迁移保姆指南 · 02 智能导入与内置预设 · 03 资产绑定与批量清理
 *   04 酒馆菜单自选 · 05 插件美化与 AI 文档 · 06 版本更新与一键升级
 *   （提示词透视与 Token 显示常驻聊天页楼层与 ☰ 中控台）
 * ========================================================================= */
import {
  getHostWindow,
  registerShadowRoot,
  notify,
} from './modules/shared.js';
import { initThemeStudio } from './modules/theme-studio.js';
import { initCoreLens } from './modules/core-lens.js';
import { initPresetFloat } from './modules/preset-float.js';
import { initHomeHub } from './modules/home-hub.js';

const CURRENT_VERSION = '2.7.4';

function scheduleIdle(P, fn, delayMs = 120) {
  P.setTimeout(() => {
    if (typeof P.requestIdleCallback === 'function') {
      P.requestIdleCallback(() => fn(), { timeout: 800 });
    } else {
      fn();
    }
  }, delayMs);
}

function mountExtensionsSettingsCard(openWorkshop, ensureUpdateChecker) {
  const P = getHostWindow();
  const D = P.document;
  const target = D.getElementById('extensions_settings2') || D.getElementById('extensions_settings');
  if (!target) return false;
  if (D.getElementById('lens-os-settings-drawer')) return true;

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
          <span class="lens-ext-tagline">沉浸暗幕 · ☰ 中控台 · 预设悬浮窗 · 纯净首页 · 工坊 01~06</span>
          <span class="lens-ext-ver">v${CURRENT_VERSION}</span>
        </div>
        <button type="button" class="lens-ext-btn lens-ext-btn-hero" id="lens-ext-open-ws">
          <span>✦ 打开透镜工坊 (Lens OS)</span>
          <span class="lens-ext-arrow">›</span>
        </button>
        <div class="lens-ext-grid">
          <button type="button" class="lens-ext-btn" id="lens-ext-open-guide">📖 新手与迁移指南</button>
          <button type="button" class="lens-ext-btn" id="lens-ext-open-imp">📥 导入 &amp; 内置预设</button>
          <button type="button" class="lens-ext-btn" id="lens-ext-open-assets">🗂️ 绑定与批量清理</button>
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
  wrapper.querySelector('#lens-ext-open-assets').addEventListener('click', () => openWorkshop('assets'));
  wrapper.querySelector('#lens-ext-open-theme').addEventListener('click', () => openWorkshop('theme'));
  wrapper.querySelector('#lens-ext-open-imp').addEventListener('click', () => openWorkshop('importer'));
  wrapper.querySelector('#lens-ext-open-upd').addEventListener('click', () => openWorkshop('updates'));

  const updNowBtn = wrapper.querySelector('#lens-ext-update-now');
  const statusBox = wrapper.querySelector('#lens-ext-upd-status');
  if (updNowBtn) {
    updNowBtn.addEventListener('click', async () => {
      const updateChecker = await ensureUpdateChecker();
      if (!updateChecker) return;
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
        if (st.updateReadyReload) {
          updNowBtn.dataset.readyReload = '1';
          updNowBtn.textContent = '🔄 刷新页面生效';
        } else {
          updNowBtn.textContent = '⚡ 一键更新插件';
        }
        statusBox.hidden = false;
        statusBox.className = 'lens-ext-upd-status ok';
        statusBox.textContent = st.updateNotice || '已是最新代码，无需重复更新。';
      } else {
        updNowBtn.textContent = '⚡ 重试一键更新';
        statusBox.hidden = false;
        statusBox.className = 'lens-ext-upd-status err';
        statusBox.textContent = st.lastError || '自动拉取失败，请检查网络连接后重试。';
      }
    });
  }
  return true;
}

function bootLensOS() {
  const P = getHostWindow();
  if (P.__lensOSBooted) return;
  P.__lensOSBooted = true;

  try {
    // 1. 仅同步启动首屏必需核心（皮肤引擎 + 透镜主层 + 预设/思考悬浮窗 + 首页角色卡中心）
    const themeStudio = initThemeStudio();

    const modules = {
      homeHub: null,
      presetFloat: null,
      menuCustomizer: null,
      promptInspector: null,
      smartImporter: null,
      assetManager: null,
      newbieGuide: null,
      themeStudio,
      updateChecker: null,
    };

    const loaders = {
      workshop: null,
      newbieGuide: null,
      smartImporter: null,
      assetManager: null,
      updateChecker: null,
      menuCustomizer: null,
      promptInspector: null,
    };

    const ensureModule = (key, importFn) => {
      if (modules[key]) return Promise.resolve(modules[key]);
      if (!loaders[key]) {
        loaders[key] = importFn()
          .then((inst) => {
            modules[key] = inst;
            if (key === 'updateChecker' && P.__lensOS) P.__lensOS.updateChecker = inst;
            return inst;
          })
          .catch((err) => {
            loaders[key] = null;
            console.error(`[Lens OS] 按需加载 ${key} 失败:`, err);
            return null;
          });
      }
      return loaders[key];
    };

    const ensureNewbieGuide = () => ensureModule('newbieGuide', async () => {
      const m = await import('./modules/newbie-guide.js');
      return m.initNewbieGuide();
    });
    const ensureSmartImporter = () => ensureModule('smartImporter', async () => {
      const m = await import('./modules/smart-importer.js');
      return m.initSmartImporter();
    });
    const ensureAssetManager = () => ensureModule('assetManager', async () => {
      const m = await import('./modules/asset-manager.js');
      return m.initAssetManager();
    });
    const ensureUpdateChecker = () => ensureModule('updateChecker', async () => {
      const m = await import('./modules/update-checker.js');
      return m.initUpdateChecker();
    });
    const ensureMenuCustomizer = () => ensureModule('menuCustomizer', async () => {
      const m = await import('./modules/menu-customizer.js');
      return m.initMenuCustomizer();
    });
    const ensurePromptInspector = () => ensureModule('promptInspector', async () => {
      const m = await import('./modules/prompt-inspector.js');
      return m.initPromptInspector();
    });

    modules.ensure = {
      guide: ensureNewbieGuide,
      importer: ensureSmartImporter,
      assets: ensureAssetManager,
      updates: ensureUpdateChecker,
      menus: ensureMenuCustomizer,
      inspector: ensurePromptInspector,
    };

    let workshopInst = null;
    async function ensureWorkshop() {
      if (workshopInst) return workshopInst;
      if (!loaders.workshop) {
        loaders.workshop = import('./modules/workshop.js')
          .then((m) => {
            workshopInst = m.initWorkshop(modules);
            return workshopInst;
          })
          .catch((err) => {
            loaders.workshop = null;
            console.error('[Lens OS] 加载工坊失败:', err);
            notify('加载透镜工坊失败，请刷新重试', 'error');
            return null;
          });
      }
      return loaders.workshop;
    }

    async function openPromptInspector(state = {}) {
      const pi = await ensurePromptInspector();
      if (pi && typeof pi.openModal === 'function') pi.openModal(state || {});
    }

    function getFloorTokenInfo(mesId) {
      if (modules.promptInspector && typeof modules.promptInspector.getFloorSummary === 'function') {
        return modules.promptInspector.getFloorSummary(mesId);
      }
      return null;
    }

    async function openWorkshop(page = 'home', state = {}) {
      if (page === 'inspector') {
        await openPromptInspector(state || {});
        return;
      }
      const ws = await ensureWorkshop();
      if (ws) ws.openWorkshop(page, state);
    }

    function closeWorkshop() {
      if (workshopInst) workshopInst.closeWorkshop();
    }

    P.__lensOS = {
      version: CURRENT_VERSION,
      themeStudio,
      getShadowThemeCss: () => themeStudio.getShadowThemeCss(),
      registerShadowRoot,
      openWorkshop,
      closeWorkshop,
      openPromptInspector,
      getFloorTokenInfo,
      ensurePromptInspector,
      updateChecker: null,
      modules,
    };

    initCoreLens();
    modules.presetFloat = initPresetFloat();
    modules.homeHub = initHomeHub();

    // 2. 错峰异步挂载次级交互模块（不阻塞酒馆首屏渲染与初始化）
    scheduleIdle(P, () => {
      import('./modules/control-center.js').then((m) => m.initControlCenter()).catch((e) => console.error('[Lens OS] ControlCenter:', e));
      import('./modules/action-dock.js').then((m) => m.initActionDock()).catch((e) => console.error('[Lens OS] ActionDock:', e));
    }, 80);

    scheduleIdle(P, () => {
      ensureMenuCustomizer();
      ensurePromptInspector();
    }, 260);

    // 3. 扩展设置抽屉入口：挂载成功后立即停止轮询（零后台空转）
    if (!mountExtensionsSettingsCard(openWorkshop, ensureUpdateChecker)) {
      let extTries = 0;
      const extMountTimer = P.setInterval(() => {
        extTries++;
        if (mountExtensionsSettingsCard(openWorkshop, ensureUpdateChecker) || extTries >= 20) {
          P.clearInterval(extMountTimer);
        }
      }, 1500);
    }

    // 4. 更新检测延后至页面稳定空闲后静默加载；若存在预设正则绑定则静默挂接自动联动
    scheduleIdle(P, () => {
      ensureUpdateChecker();
      try {
        const rawBind = P.localStorage.getItem('lens_os_asset_bindings_v1');
        if (rawBind && rawBind.includes('"presetRegex"')) ensureAssetManager();
      } catch (_) {}
    }, 4500);

    console.log(`[Lens OS v${CURRENT_VERSION}] 透镜前端重构插件已按极速懒加载架构启动。`);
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
