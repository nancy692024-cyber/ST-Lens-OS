/* Lens OS Module: Preset & Thinking Floating Console (悬浮球 + 悬浮窗：禁止原生思考 + 喵预设快速切换 + 自定义方案保存 + 条目开关) */
import {
  getHostWindow,
  getSTContext,
  escHtml,
  notify,
  registerShadowRoot,
  unregisterShadowRoot,
} from './shared.js';

const PREFS_KEY = 'lens_preset_float_prefs_v1';
const SCHEMES_KEY = 'lens_preset_custom_schemes_v1';
const FAB_POS_KEY = 'lens_preset_fab_pos_v1';
const FETCH_MARK = '__lensThinkGuardFetchV1__';
const CHAT_ENDPOINT_RX = /(?:\/api\/backends\/(?:chat-completions|text-completions)\/generate|\/chat\/completions|(?:\/api)?\/v1\/responses|:(?:streamG|g)enerateContent)(?:\?|$)/;
const NATIVE_THINK_FORBID_HEADER = 'SPECIAL INSTRUCTION: silently thinking token budget: NONE. SKIP silently thinking.';

// 喵预设核心条目定义（同时支持 UUID 精确匹配与名称关键词模糊兜底，兼容用户改名或复制的喵预设）
const MIAO_GROUPS = [
  {
    key: 'wordCount',
    label: '字数',
    exclusive: true,
    options: [
      { label: '短 800-1200', id: '25a4dac8-efbd-5c6a-97de-f2d15dd87a43', match: '选-字数·短' },
      { label: '中 1400-2000', id: '782016bc-779a-5a26-a8f3-a1251fbd2aa6', match: '选-字数·中' },
      { label: '长 2200-3200', id: '5a10a798-cdfe-5693-93b0-9ea3020a6941', match: '选-字数·长' },
    ],
  },
  {
    key: 'pace',
    label: '推进',
    exclusive: true,
    options: [
      { label: '慢速聚焦', id: '993b2877-0df2-50cc-b8db-26065db0e0bf', match: '选-推进·慢速聚焦' },
      { label: '动态张弛', id: '5860abc7-d5e6-567d-8416-fb2bcc358e65', match: '选-推进·动态张弛' },
      { label: '明快强推', id: '87e24c49-9092-58af-a63f-bd7dc16afc2d', match: '选-推进·明快强推' },
    ],
  },
  {
    key: 'pov',
    label: '人称',
    exclusive: true,
    options: [
      { label: '第三人称', id: '70b70790-2091-5236-854d-23551c12ef5b', match: '选-人称·第三人称' },
      { label: '第二人称', id: 'a3929f59-e97a-57f6-b8f3-304b1a49b320', match: '选-人称·第二人称' },
      { label: '第一人称', id: '40f893be-37d5-52fc-97b0-b2e510d5dd51', match: '选-人称·第一人称' },
    ],
  },
  {
    key: 'speak',
    label: '抢话',
    exclusive: true,
    options: [
      { label: '纯RP不抢话', id: '94a4bf1f-08e9-51eb-9fa0-073096608132', match: '选-抢话·绝对不抢话' },
      { label: '微幅顺延', id: '9235418b-7146-517d-b41b-ad88d07bb7d9', match: '选-抢话·微幅顺延' },
      { label: '小说流全演', id: '6ee3fe94-8dd3-570b-8c86-599c4f92f25a', match: '选-抢话·小说流梦境转述全演' },
      { label: '无纲自由', id: 'be3aedf4-77d6-585c-9655-aaf0987e2ae7', match: '选-抢话·小说流无纲自由全演' },
      { label: '无缝直续', id: 'aba32a80-ff82-5432-b724-4270e86869f5', match: '选-抢话·小说流无缝直续' },
    ],
  },
  {
    key: 'psych',
    label: '心理 & 推演',
    exclusive: false,
    subGroups: [
      [
        { label: '外显白描', id: '3bbf1ee0-6ce5-5ce4-9e73-d4d7a22fa93c', match: '选-心理·纯外显白描' },
        { label: '克制渗透', id: '8c132bb9-3468-5226-95d5-6e0cdde2476c', match: '选-心理·克制渗透' },
      ],
      [
        { label: '标准推演', id: 'a2bec3b3-30f5-53dc-aa8c-969a3a0d8149', match: '选-标准推演' },
        { label: '极简省Tok', id: '79f7805d-e32f-5ace-9354-376a1718f04e', match: '选-极简推演' },
      ],
    ],
  },
];

const MIAO_STYLES = [
  { label: '晋江风骨', id: '2ce82c0e-e3d3-520d-9131-5307294bc404', match: '文风·梦境·晋江风骨' },
  { label: '长佩质感', id: '03dd6f80-6400-54e3-abbf-3da4784e0f21', match: '文风·梦境·长佩质感' },
  { label: '番茄节奏', id: '79652803-f80f-51e9-9efc-389473614546', match: '文风·梦境·番茄节奏' },
  { label: '烟火轻喜', id: '9020f557-75c4-5906-8771-d52fdf5255fb', match: '文风·梦境·烟火轻喜' },
  { label: '清醒狗血', id: 'f9a7da4f-351a-5d98-9258-b9d64f5c344c', match: '文风·梦境·清醒狗血' },
  { label: '古风意气', id: '71f49d73-5f0c-5dd2-95d7-3dbe910ef1c8', match: '文风·梦境·古风意气' },
  { label: '古风少年', id: 'cc6a2bed-3a2c-5309-b194-f6dc781a0f9e', match: '文风·古风群像少年气' },
  { label: '问道仙侠', id: '0fcb60d3-0ee3-5fad-a1e3-4602c3d893ab', match: '文风·问道' },
  { label: '凝脂 2.0', id: '965e8b89-9eeb-580f-96c7-7f8e542a925c', match: '文风·凝脂' },
  { label: '格非白描', id: '8a1964c5-7f17-5840-8d77-6702bd26273d', match: '文风·格非' },
  { label: '冷峻悬疑', id: '7a900a47-2010-5a4f-b315-d2017a2749a0', match: '文风·梦境·冷峻悬疑' },
  { label: '诗性意识流', id: '68699319-525f-5d5e-80d7-033625924fe6', match: '文风·梦境·诗性意识流' },
  { label: '南洋微气候', id: 'c850d5ac-65e7-5959-bc74-97681e91604a', match: '文风·东南亚/南洋' },
  { label: '自由融汇', id: '510ffc21-02b5-59bf-8658-0158c5e2ea7a', match: '文风·梦境·自由融汇' },
];

const MIAO_MODEL_BOOSTS = [
  {
    key: 'neon',
    label: '⚡ Neon 4件',
    ids: [
      '4e43a32b-0c13-5126-81c4-3cfb2820cf84',
      'de97b5d8-ee20-560e-be75-13ff77179a47',
      'd824e863-02b5-54c2-9462-79aaf827feb8',
      '4001ad59-4e70-53fd-b529-8fe41e619d88',
    ],
    matches: ['Neon·反淡漠', 'Neon·去复读', 'Neon·亲密原设', 'Neon·结尾接球'],
  },
  {
    key: 'prince',
    label: '👑 太子 4件',
    ids: [
      '8f22656d-1d85-5024-b6b6-078c94c85d5c',
      'd93120f7-7dc9-52de-b9f1-f8c807ea1e55',
      'd9da3517-b8d1-5ae3-9457-bb1b84b5567b',
      '29b48620-d777-5f23-ad79-4cfa06dfb367',
    ],
    matches: ['太子·认知隔离', '太子·立体跌宕', '太子·人设锚定', '太子·细节补强'],
  },
  {
    key: 'claude',
    label: '❤️ 4C 3件',
    ids: [
      'c3a86b80-a94a-5d8f-8de9-b06a5081894f',
      '72168708-0b9c-5c94-982d-812f19e95bb7',
      '6797984f-ce39-5763-bce0-adf098a4696c',
    ],
    matches: ['4C·提高情感', '4C·情感深度', '4C·情绪零过载'],
  },
];

const MIAO_TOGGLES = [
  { label: '🔥 亲密总开关', id: 'e6244c5c-5ccb-543a-8199-dabd577aced0', match: '亲密总开关' },
  { label: '🔥 亲密体征栏', id: '299b4dea-6878-5823-82f9-59f9238e96c9', match: '亲密体征状态栏' },
  { label: '📖 章节头', id: '1d7508c8-3599-55d4-9279-b47bb5ec6471', match: '📖 章节头' },
  { label: '✨ 状态栏', id: 'd7cfe34c-6a84-5f2b-8a4c-136a0d43e4af', match: '✨ 角色状态栏' },
  { label: '🌟 行动选项', id: 'adc6beb4-4694-5666-a1c6-cbd39677618e', match: '🌟 行动选项' },
  { label: '🎲 附栏盲盒', id: 'ddb379ab-d09f-5c58-9762-ac4eb3eef005', match: '自动贴合当前题材盲盒' },
  { label: '🔒 喵禁思考锁', id: 'b19d0683-6686-5585-903a-946802548ec6', match: '卡原生思考·系统锁' },
  { label: '🛡️ 完整输出锁', id: 'd93fbf92-bc14-5b8b-a898-1ade403f7143', match: '防截断·完整输出锁' },
];

// 喵预设 4 套高频一键场景组合
const MIAO_BUILTIN_SCENES = [
  {
    id: 'miao_daily',
    name: '日常默认',
    desc: '中字数 · 动态张弛 · 小说流全演 · 标准推演 · 关亲密',
    enable: [
      '782016bc-779a-5a26-a8f3-a1251fbd2aa6', // 中字数
      '5860abc7-d5e6-567d-8416-fb2bcc358e65', // 动态张弛
      '6ee3fe94-8dd3-570b-8c86-599c4f92f25a', // 小说流全演
      '3bbf1ee0-6ce5-5ce4-9e73-d4d7a22fa93c', // 外显白描
      'a2bec3b3-30f5-53dc-aa8c-969a3a0d8149', // 标准推演
    ],
    disable: [
      '25a4dac8-efbd-5c6a-97de-f2d15dd87a43',
      '5a10a798-cdfe-5693-93b0-9ea3020a6941',
      '993b2877-0df2-50cc-b8db-26065db0e0bf',
      '87e24c49-9092-58af-a63f-bd7dc16afc2d',
      '94a4bf1f-08e9-51eb-9fa0-073096608132',
      '9235418b-7146-517d-b41b-ad88d07bb7d9',
      'be3aedf4-77d6-585c-9655-aaf0987e2ae7',
      'aba32a80-ff82-5432-b724-4270e86869f5',
      '8c132bb9-3468-5226-95d5-6e0cdde2476c',
      '79f7805d-e32f-5ace-9354-376a1718f04e',
      'e6244c5c-5ccb-543a-8199-dabd577aced0', // 亲密总开关
      '299b4dea-6878-5823-82f9-59f9238e96c9', // 亲密体征栏
    ],
  },
  {
    id: 'miao_slowburn',
    name: '慢热拉扯',
    desc: '中字数 · 慢速聚焦 · 克制渗透 · 开防快进/慢热/情感场域',
    enable: [
      '782016bc-779a-5a26-a8f3-a1251fbd2aa6', // 中字数
      '993b2877-0df2-50cc-b8db-26065db0e0bf', // 慢速聚焦
      '8c132bb9-3468-5226-95d5-6e0cdde2476c', // 克制渗透
      'a2bec3b3-30f5-53dc-aa8c-969a3a0d8149', // 标准推演
      'ffe2d0a9-9c90-5505-880f-d18f14756649', // 慢热好感（按名兜底）
      'ca9a8eaf-44eb-5140-8b2c-f13b93d2d34a', // 慢节奏防快进（按名兜底）
      '25d3b7d3-7194-5a82-9a91-647c7e2b92cf', // 情感场域保护（按名兜底）
    ],
    enableMatches: ['选-字数·中', '选-推进·慢速聚焦', '选-心理·克制渗透', '选-标准推演', '慢热好感', '慢节奏防快进', '情感场域保护'],
    disable: [
      '25a4dac8-efbd-5c6a-97de-f2d15dd87a43',
      '5a10a798-cdfe-5693-93b0-9ea3020a6941',
      '5860abc7-d5e6-567d-8416-fb2bcc358e65',
      '87e24c49-9092-58af-a63f-bd7dc16afc2d',
      '3bbf1ee0-6ce5-5ce4-9e73-d4d7a22fa93c',
      '79f7805d-e32f-5ace-9354-376a1718f04e',
      'e6244c5c-5ccb-543a-8199-dabd577aced0',
    ],
  },
  {
    id: 'miao_intimate',
    name: '🔥 亲密模式',
    desc: '开亲密总开关 + 3档清晰写实 + 慢速聚焦 + 亲密体征栏',
    enable: [
      '5a10a798-cdfe-5693-93b0-9ea3020a6941', // 长字数
      '993b2877-0df2-50cc-b8db-26065db0e0bf', // 慢速聚焦
      'e6244c5c-5ccb-543a-8199-dabd577aced0', // 亲密总开关
      '223e6c64-9c67-5661-a7ff-0b7ab70d90fb', // 3档清晰写实
      '403d9dd6-4546-51f5-9e52-eafea4f0dcfe', // 自然写实直给
      '299b4dea-6878-5823-82f9-59f9238e96c9', // 亲密体征状态栏
    ],
    disable: [
      '25a4dac8-efbd-5c6a-97de-f2d15dd87a43',
      '782016bc-779a-5a26-a8f3-a1251fbd2aa6',
      '5860abc7-d5e6-567d-8416-fb2bcc358e65',
      '87e24c49-9092-58af-a63f-bd7dc16afc2d',
      '4225942e-232d-5714-9221-b80779eb2b25',
      '00435d80-34ee-5086-b1e8-488f48e52bb1',
      '499ab900-ddff-5440-8a5a-745068e77186',
    ],
  },
  {
    id: 'miao_lite',
    name: '省流快推',
    desc: '短字数 · 明快强推 · 极简推演省Tok · 关亲密与部件',
    enable: [
      '25a4dac8-efbd-5c6a-97de-f2d15dd87a43', // 短字数
      '87e24c49-9092-58af-a63f-bd7dc16afc2d', // 明快强推
      '79f7805d-e32f-5ace-9354-376a1718f04e', // 极简推演
    ],
    disable: [
      '782016bc-779a-5a26-a8f3-a1251fbd2aa6',
      '5a10a798-cdfe-5693-93b0-9ea3020a6941',
      '993b2877-0df2-50cc-b8db-26065db0e0bf',
      '5860abc7-d5e6-567d-8416-fb2bcc358e65',
      'a2bec3b3-30f5-53dc-aa8c-969a3a0d8149',
      'e6244c5c-5ccb-543a-8199-dabd577aced0',
      '299b4dea-6878-5823-82f9-59f9238e96c9',
      '1d7508c8-3599-55d4-9279-b47bb5ec6471',
      'd7cfe34c-6a84-5f2b-8a4c-136a0d43e4af',
      'adc6beb4-4694-5666-a1c6-cbd39677618e',
    ],
  },
];

const FAB_HOST_CSS = `
  #lens-float-fab {
    position: fixed !important;
    z-index: 2147483640 !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    border-radius: 50% !important;
    border: 1.5px solid rgba(196, 178, 255, 0.52) !important;
    background: radial-gradient(circle at 35% 28%, rgba(44, 38, 66, 0.96), rgba(14, 14, 22, 0.96)) !important;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.62), inset 0 1px 0 rgba(255, 255, 255, 0.16) !important;
    color: #efe9ff !important;
    padding: 0 !important;
    margin: 0 !important;
    cursor: pointer !important;
    user-select: none !important;
    -webkit-user-select: none !important;
    touch-action: none !important;
    -webkit-tap-highlight-color: transparent !important;
    transition: transform 0.14s ease, box-shadow 0.18s ease, opacity 0.18s ease !important;
    overflow: visible !important;
  }
  #lens-float-fab[hidden] { display: none !important; }
  #lens-float-fab:active { transform: scale(0.92) !important; }
  #lens-float-fab .lff-glyph {
    font-size: 19px !important;
    line-height: 1 !important;
    pointer-events: none !important;
    color: #d8caff !important;
    text-shadow: 0 0 10px rgba(154, 128, 255, 0.72) !important;
  }
  #lens-float-fab .lff-dot {
    position: absolute !important;
    right: -2px !important;
    top: -2px !important;
    min-width: 15px !important;
    height: 15px !important;
    padding: 0 3px !important;
    border-radius: 999px !important;
    border: 1.5px solid #12121b !important;
    font-size: 9px !important;
    font-weight: 700 !important;
    line-height: 12px !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    pointer-events: none !important;
    box-sizing: border-box !important;
  }
  #lens-float-fab[data-think="forbid"] .lff-dot {
    background: #8668eb !important;
    color: #ffffff !important;
    box-shadow: 0 0 8px rgba(134, 104, 235, 0.75) !important;
  }
  #lens-float-fab[data-think="allow"] .lff-dot {
    background: #10b981 !important;
    color: #03221a !important;
  }
  #lens-float-fab[data-think="preset"] .lff-dot {
    display: none !important;
  }
`;

const PANEL_SHADOW_CSS = `
  :host {
    all: initial;
    color-scheme: dark;
    font-family: var(--lens-font, "PingFang SC", "Hiragino Sans GB", "Noto Sans SC", sans-serif);
    color: #f3f3fb;
    font-size: 13px;
    line-height: 1.44;
  }
  *, *::before, *::after { box-sizing: border-box; }
  button, input, select { font: inherit; color: inherit; -webkit-tap-highlight-color: transparent; }

  @keyframes pfPopIn {
    from { transform: scale(0.95) translateY(8px); opacity: 0.2; }
    to { transform: scale(1) translateY(0); opacity: 1; }
  }
  .veil {
    position: fixed;
    inset: 0;
    pointer-events: auto;
    background: rgba(0, 0, 0, 0.5);
    backdrop-filter: blur(4px);
    -webkit-backdrop-filter: blur(4px);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: max(14px, env(safe-area-inset-top)) 10px max(14px, env(safe-area-inset-bottom));
  }
  .win {
    position: fixed;
    z-index: 3;
    width: min(382px, 94vw);
    height: min(636px, 84dvh);
    max-height: calc(100dvh - 28px);
    border-radius: 20px;
    background: rgba(12, 12, 18, 0.97);
    border: 1px solid rgba(183, 158, 255, 0.26);
    box-shadow: 0 24px 68px rgba(0, 0, 0, 0.86), inset 0 1px 0 rgba(255, 255, 255, 0.08);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    animation: pfPopIn 0.18s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .head {
    flex: 0 0 auto;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 12px 13px 10px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    cursor: grab;
    touch-action: none;
    user-select: none;
  }
  .head:active { cursor: grabbing; }
  .head-l { min-width: 0; flex: 1; }
  .head-title {
    font-size: 14.5px;
    font-weight: 700;
    color: #ffffff;
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .head-sub {
    font-size: 11px;
    color: rgba(182, 184, 208, 0.75);
    margin-top: 2px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .head-r { display: flex; align-items: center; gap: 5px; flex-shrink: 0; }
  .hbtn {
    height: 27px;
    padding: 0 9px;
    border-radius: 999px;
    border: 1px solid rgba(255, 255, 255, 0.13);
    background: rgba(255, 255, 255, 0.06);
    color: #eef0fa;
    font-size: 11px;
    cursor: pointer;
    white-space: nowrap;
  }
  .hbtn:hover { background: rgba(134, 104, 235, 0.24); border-color: rgba(183, 158, 255, 0.44); color: #fff; }
  .xbtn {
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
  }

  .tabs {
    flex: 0 0 auto;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 4px;
    margin: 9px 12px 7px;
    padding: 3px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 255, 255, 0.08);
  }
  .tab {
    height: 30px;
    border: none;
    border-radius: 999px;
    background: transparent;
    color: rgba(196, 198, 220, 0.78);
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
    white-space: nowrap;
  }
  .tab.active {
    background: linear-gradient(95deg, #8668eb, #7357db);
    color: #ffffff;
    font-weight: 600;
  }

  .scroll {
    flex: 1 1 0;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    -webkit-overflow-scrolling: touch;
    padding: 2px 12px 16px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .card {
    border-radius: 14px;
    padding: 10px 11px;
    background: rgba(255, 255, 255, 0.038);
    border: 1px solid rgba(255, 255, 255, 0.08);
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .card.accent {
    background: linear-gradient(150deg, rgba(134, 104, 235, 0.13), rgba(20, 20, 30, 0.65));
    border-color: rgba(183, 158, 255, 0.3);
  }
  .sec-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .sec-title {
    font-size: 12.5px;
    font-weight: 700;
    color: #ffffff;
    display: flex;
    align-items: center;
    gap: 5px;
  }
  .sec-sub {
    font-size: 10.5px;
    color: rgba(176, 178, 204, 0.72);
  }

  .seg3 {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 5px;
  }
  .seg4 {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 5px;
  }
  .seg-btn {
    height: 31px;
    padding: 0 6px;
    border-radius: 9px;
    border: 1px solid rgba(255, 255, 255, 0.1);
    background: rgba(255, 255, 255, 0.05);
    color: rgba(220, 222, 240, 0.86);
    font-size: 11.5px;
    font-weight: 500;
    cursor: pointer;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .seg-btn.active {
    background: rgba(134, 104, 235, 0.34);
    border-color: rgba(183, 158, 255, 0.68);
    color: #ffffff;
    font-weight: 600;
  }
  .seg-btn.forbid-on {
    background: rgba(244, 63, 94, 0.24);
    border-color: rgba(251, 113, 133, 0.62);
    color: #ffe4e6;
    font-weight: 600;
  }
  .status-line {
    font-size: 11px;
    color: rgba(196, 198, 220, 0.78);
    padding: 5px 8px;
    border-radius: 8px;
    background: rgba(0, 0, 0, 0.28);
    line-height: 1.45;
  }

  /* 自定义方案区 */
  .scheme-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .scheme-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    padding: 7px 9px;
    border-radius: 10px;
    background: rgba(255, 255, 255, 0.045);
    border: 1px solid rgba(255, 255, 255, 0.08);
  }
  .scheme-main {
    min-width: 0;
    flex: 1;
    cursor: pointer;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .scheme-name {
    font-size: 12.5px;
    font-weight: 600;
    color: #f6f6fc;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .scheme-meta {
    font-size: 10.5px;
    color: rgba(176, 178, 202, 0.72);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .scheme-acts { display: flex; align-items: center; gap: 4px; flex-shrink: 0; }
  .mini-pill {
    height: 24px;
    padding: 0 8px;
    border-radius: 999px;
    border: 1px solid rgba(255, 255, 255, 0.13);
    background: rgba(255, 255, 255, 0.06);
    color: #eceef8;
    font-size: 10.5px;
    cursor: pointer;
    white-space: nowrap;
  }
  .mini-pill.pri {
    background: rgba(134, 104, 235, 0.3);
    border-color: rgba(183, 158, 255, 0.55);
    color: #ffffff;
    font-weight: 600;
  }
  .mini-pill.danger {
    color: #fca5a5;
    border-color: rgba(248, 113, 113, 0.35);
    background: rgba(239, 68, 68, 0.12);
  }
  .save-inline {
    display: flex;
    gap: 6px;
    align-items: center;
  }

  /* 喵预设场景卡片 2x2 */
  .scene-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 6px;
  }
  .scene-card {
    padding: 8px 9px;
    border-radius: 11px;
    border: 1px solid rgba(255, 255, 255, 0.1);
    background: rgba(255, 255, 255, 0.05);
    text-align: left;
    cursor: pointer;
    display: flex;
    flex-direction: column;
    gap: 3px;
  }
  .scene-card:hover { background: rgba(134, 104, 235, 0.18); border-color: rgba(183, 158, 255, 0.45); }
  .scene-card-t { font-size: 12.5px; font-weight: 600; color: #ffffff; }
  .scene-card-d { font-size: 10.5px; color: rgba(188, 190, 212, 0.76); line-height: 1.35; }

  /* 快捷标签组 */
  .qgroup { display: flex; flex-direction: column; gap: 5px; }
  .qlabel { font-size: 11px; color: rgba(182, 184, 208, 0.78); font-weight: 600; }
  .chips { display: flex; flex-wrap: wrap; gap: 5px; }
  .chip {
    height: 27px;
    padding: 0 9px;
    border-radius: 999px;
    border: 1px solid rgba(255, 255, 255, 0.11);
    background: rgba(255, 255, 255, 0.055);
    color: rgba(226, 228, 244, 0.88);
    font-size: 11.5px;
    cursor: pointer;
    white-space: nowrap;
  }
  .chip:hover { background: rgba(255, 255, 255, 0.11); }
  .chip.active {
    background: #8668eb;
    border-color: rgba(196, 178, 255, 0.78);
    color: #ffffff;
    font-weight: 600;
  }

  .inp {
    width: 100%;
    height: 33px;
    padding: 0 10px;
    border-radius: 9px;
    border: 1px solid rgba(255, 255, 255, 0.13);
    background: rgba(255, 255, 255, 0.06);
    color: #ffffff;
    font-size: 12.5px;
    outline: none;
  }
  .inp:focus { border-color: rgba(183, 158, 255, 0.65); }

  /* 条目分组折叠 */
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
    gap: 8px;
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
  .grp-cnt { font-size: 10.5px; color: rgba(176, 178, 200, 0.74); font-variant-numeric: tabular-nums; flex-shrink: 0; }
  .grp-body { display: flex; flex-direction: column; border-top: 1px solid rgba(255, 255, 255, 0.06); }
  .erow {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 7px 10px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.05);
  }
  .erow:last-child { border-bottom: none; }
  .erow-main { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 1px; }
  .erow-name { font-size: 12.5px; color: #f3f3fb; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .erow.off .erow-name { color: rgba(168, 170, 192, 0.56); }
  .erow-sub { font-size: 10px; color: rgba(164, 166, 188, 0.62); }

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
    min-height: 36px;
    padding: 7px 11px;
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
    padding: 22px 10px;
    text-align: center;
    color: rgba(176, 178, 202, 0.72);
    font-size: 12px;
    line-height: 1.55;
  }
`;

export function initPresetFloat() {
  const P = getHostWindow();
  const D = P.document;
  if (!P || !D || !D.body) return null;

  const INSTANCE = '__lensPresetFloatV1';
  if (P[INSTANCE] && typeof P[INSTANCE].destroy === 'function') {
    try { P[INSTANCE].destroy(); } catch (_) {}
  }

  const DEFAULT_PREFS = {
    nativeThinkingMode: 'forbid', // 'forbid' | 'preset' | 'allow'
    forbidEffort: 'auto',         // 'auto' | 'none' | 'minimal' | 'low'
    showFab: true,
    fabSize: 44,                  // 38 | 44 | 50
  };

  function loadPrefs() {
    try {
      const raw = P.localStorage.getItem(PREFS_KEY);
      if (!raw) return Object.assign({}, DEFAULT_PREFS);
      const p = JSON.parse(raw);
      return {
        nativeThinkingMode: ['forbid', 'preset', 'allow'].includes(p.nativeThinkingMode) ? p.nativeThinkingMode : 'forbid',
        forbidEffort: ['auto', 'none', 'minimal', 'low'].includes(p.forbidEffort) ? p.forbidEffort : 'auto',
        showFab: p.showFab !== false,
        fabSize: [38, 44, 50].includes(Number(p.fabSize)) ? Number(p.fabSize) : 44,
      };
    } catch (_) {
      return Object.assign({}, DEFAULT_PREFS);
    }
  }

  function loadSchemes() {
    try {
      const raw = P.localStorage.getItem(SCHEMES_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr.filter((x) => x && x.id && x.name) : [];
    } catch (_) {
      return [];
    }
  }

  function loadFabPos() {
    try {
      const raw = P.localStorage.getItem(FAB_POS_KEY);
      if (!raw) return { side: 'right', topPct: 36 };
      const p = JSON.parse(raw);
      return {
        side: p.side === 'left' ? 'left' : 'right',
        topPct: Math.max(8, Math.min(82, Number(p.topPct) || 36)),
      };
    } catch (_) {
      return { side: 'right', topPct: 36 };
    }
  }

  let prefs = loadPrefs();
  let customSchemes = loadSchemes();
  let fabPos = loadFabPos();
  let dead = false;
  let winOpen = false;
  let winTab = 'quick';       // 'quick' | 'entries' | 'presets'
  let entryFilter = 'all';    // 'all' | 'on'
  let searchKw = '';
  let collapsedGroups = new Set();
  let saveInputOpen = false;
  let saveNameDraft = '';
  let winPos = null;          // { left, top } once dragged
  let lastInterceptInfo = ''; // live diagnostic string
  let modalHost = null;
  let modalSr = null;

  function savePrefs() {
    try { P.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch (_) {}
    syncFabAppearance();
  }

  function saveSchemes() {
    try { P.localStorage.setItem(SCHEMES_KEY, JSON.stringify(customSchemes)); } catch (_) {}
  }

  function saveFabPos() {
    try { P.localStorage.setItem(FAB_POS_KEY, JSON.stringify(fabPos)); } catch (_) {}
  }

  // =========================================================================
  // 1. 禁止原生思考 Fetch 拦截器（缝合自 双马尾插件 v5.5.4）
  // =========================================================================
  function mergeForbidEffortIntoIncludeBody(raw, effort) {
    const eff = String(effort || 'minimal');
    const src = typeof raw === 'string' ? raw.trim() : '';
    if (!src) return JSON.stringify({ reasoning_effort: eff });
    if (src.startsWith('{')) {
      try {
        const obj = JSON.parse(src);
        if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
          obj.reasoning_effort = eff;
          return JSON.stringify(obj);
        }
      } catch (_) {}
    }
    if (src.startsWith('[')) return src;
    const kept = src.split(/\r?\n/).filter((line) => !/^reasoning_effort\s*:/i.test(line));
    kept.push(`reasoning_effort: ${eff}`);
    return kept.join('\n');
  }

  function patchHeaderLine(rawText, mode) {
    let text = String(rawText ?? '');
    const bareEffortRx = /^SPECIAL INSTRUCTION:\s*think silently if needed\.\s*(?:EFFORT LEVEL:\s*[0-9.]+\.\s*)?[^\r\n]*[ \t]*(?:\r?\n|$)/gmi;
    const skipThinkRx = /^SPECIAL INSTRUCTION:\s*silently thinking token budget:\s*NONE\.\s*SKIP silently thinking\.[ \t]*(?:\r?\n|$)/gmi;
    if (mode === 'forbid') {
      text = text.replace(bareEffortRx, '');
      if (!skipThinkRx.test(text)) {
        text = text ? `${NATIVE_THINK_FORBID_HEADER}\n${text.replace(/^\r?\n/, '')}` : NATIVE_THINK_FORBID_HEADER;
      }
      return text;
    }
    if (mode === 'allow') {
      text = text
        .replace(skipThinkRx, '')
        .replace(/(?:禁止|关闭|跳过|停止|不许|不要进行)原生思考/g, '保持简明前置构思');
      return text;
    }
    return text;
  }

  function patchFirstSystemMessage(messages, mode) {
    if (!Array.isArray(messages) || !messages.length) return;
    let target = messages.find((m) => m && String(m.role || '').toLowerCase() === 'system');
    if (!target && mode === 'forbid') {
      target = { role: 'system', content: NATIVE_THINK_FORBID_HEADER };
      messages.unshift(target);
      return;
    }
    if (!target) return;
    if (typeof target.content === 'string') {
      target.content = patchHeaderLine(target.content, mode);
    } else if (Array.isArray(target.content)) {
      const idx = target.content.findIndex((p) => typeof p === 'string' || (p && typeof p.text === 'string'));
      if (idx >= 0) {
        const p = target.content[idx];
        if (typeof p === 'string') target.content[idx] = patchHeaderLine(p, mode);
        else target.content[idx] = Object.assign({}, p, { text: patchHeaderLine(p.text, mode) });
      } else if (mode === 'forbid') {
        target.content = [{ type: 'text', text: NATIVE_THINK_FORBID_HEADER }, ...target.content];
      }
    }
  }

  function transformThinkingPayload(bodyObj) {
    if (!bodyObj || typeof bodyObj !== 'object' || Array.isArray(bodyObj)) return null;
    const mode = prefs.nativeThinkingMode;
    if (mode === 'preset') return null;

    const isGoogleNative = Array.isArray(bodyObj.contents) && bodyObj.contents.length > 0;
    const hasMessages = Array.isArray(bodyObj.messages) && bodyObj.messages.length > 0;
    if (!isGoogleNative && !hasMessages) return null;

    const modelName = String(
      bodyObj.model
      || bodyObj.custom_model_id
      || bodyObj.google_model
      || bodyObj.openai_model
      || ''
    ).toLowerCase();
    const srcLower = String(bodyObj.chat_completion_source || '').toLowerCase();
    const isStBackend = !isGoogleNative && srcLower !== '';
    const isGeminiModel = /gemini|argon|hydrogen|carbon|neon|3\.8f|g4|makersuite|vertex/.test(modelName + ' ' + srcLower);
    const effChoice = prefs.forbidEffort === 'auto' ? 'minimal' : prefs.forbidEffort;

    const cloned = Object.assign({}, bodyObj);

    if (mode === 'forbid') {
      if (isGoogleNative) {
        cloned.generationConfig = Object.assign({}, cloned.generationConfig || {});
        const prevTc = (cloned.generationConfig.thinkingConfig && typeof cloned.generationConfig.thinkingConfig === 'object')
          ? Object.assign({}, cloned.generationConfig.thinkingConfig)
          : {};
        delete prevTc.thinkingBudget;
        delete prevTc.thinking_budget;
        delete prevTc.thinkingLevel;
        delete prevTc.includeThoughts;
        const levelOnly = /gemini[-_.\s]*(?:[3-9])|argon|hydrogen|carbon|neon/.test(modelName);
        if (levelOnly) {
          const canMinimal = /flash/.test(modelName) && prefs.forbidEffort !== 'low';
          cloned.generationConfig.thinkingConfig = Object.assign(prevTc, {
            thinkingLevel: canMinimal ? 'minimal' : 'low',
            includeThoughts: false,
          });
        } else {
          cloned.generationConfig.thinkingConfig = Object.assign(prevTc, {
            thinkingBudget: /pro/.test(modelName) ? 128 : 0,
            includeThoughts: false,
          });
        }
        // 注入 Google systemInstruction 跳过思考头
        if (cloned.systemInstruction && Array.isArray(cloned.systemInstruction.parts) && cloned.systemInstruction.parts.length) {
          cloned.systemInstruction = Object.assign({}, cloned.systemInstruction, {
            parts: cloned.systemInstruction.parts.map((pt, i) => (
              i === 0 && pt && typeof pt.text === 'string'
                ? Object.assign({}, pt, { text: patchHeaderLine(pt.text, 'forbid') })
                : pt
            )),
          });
        } else {
          cloned.systemInstruction = { parts: [{ text: NATIVE_THINK_FORBID_HEADER }] };
        }
      } else {
        delete cloned.thinking;
        delete cloned.thinking_budget;
        delete cloned.thinkingBudget;
        delete cloned.thinkingConfig;
        if (isStBackend) {
          cloned.include_reasoning = false;
          cloned.request_thoughts = false;
          cloned.show_thoughts = false;
          if (isGeminiModel || prefs.forbidEffort !== 'auto') {
            cloned.reasoning_effort = 'min';
            if (srcLower === 'custom') {
              cloned.custom_include_body = mergeForbidEffortIntoIncludeBody(cloned.custom_include_body, effChoice);
            }
          }
        } else if (isGeminiModel || prefs.forbidEffort !== 'auto') {
          cloned.reasoning_effort = effChoice;
        }
        cloned.messages = cloned.messages.map((m) => (m && typeof m === 'object' ? Object.assign({}, m) : m));
        patchFirstSystemMessage(cloned.messages, 'forbid');
      }
      const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      lastInterceptInfo = `${nowStr} · ${modelName || srcLower || '对话请求'} · 已禁止原生思考 (${prefs.forbidEffort})`;
      return cloned;
    }

    if (mode === 'allow') {
      if (hasMessages) {
        cloned.messages = cloned.messages.map((m) => (m && typeof m === 'object' ? Object.assign({}, m) : m));
        patchFirstSystemMessage(cloned.messages, 'allow');
      }
      const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      lastInterceptInfo = `${nowStr} · ${modelName || srcLower || '对话请求'} · 已放行原生思考`;
      return cloned;
    }

    return null;
  }

  let origFetch = null;
  function installFetchInterceptor() {
    if (typeof P.fetch !== 'function') return;
    if (P.fetch[FETCH_MARK]) return;
    origFetch = P.fetch;
    const wrapped = async function lensThinkingWrappedFetch(input, init) {
      if (dead || prefs.nativeThinkingMode === 'preset') {
        return origFetch.apply(this, arguments);
      }
      try {
        const url = typeof input === 'string'
          ? input
          : (input && typeof input.url === 'string' ? input.url : '');
        if (!url || !CHAT_ENDPOINT_RX.test(url)) {
          return origFetch.apply(this, arguments);
        }
        let bodyStr = null;
        if (init && typeof init.body === 'string') bodyStr = init.body;
        else if (input && typeof input === 'object' && typeof input.clone === 'function' && (!init || init.body === undefined)) {
          try { bodyStr = await input.clone().text(); } catch (_) {}
        }
        if (!bodyStr || bodyStr.trim()[0] !== '{') {
          return origFetch.apply(this, arguments);
        }
        const parsed = JSON.parse(bodyStr);
        const nextObj = transformThinkingPayload(parsed);
        if (!nextObj) {
          return origFetch.apply(this, arguments);
        }
        const nextBody = JSON.stringify(nextObj);
        if (init && typeof init === 'object') {
          const nextInit = Object.assign({}, init, { body: nextBody });
          return origFetch.call(this, input, nextInit);
        }
        if (input && typeof input === 'object' && typeof input.url === 'string') {
          const hdrs = new Headers(input.headers || undefined);
          hdrs.delete('content-length');
          return origFetch.call(this, input.url, {
            method: input.method || 'POST',
            headers: hdrs,
            credentials: input.credentials || 'same-origin',
            mode: input.mode,
            signal: input.signal,
            body: nextBody,
          });
        }
        return origFetch.call(this, input, { method: 'POST', body: nextBody });
      } catch (err) {
        console.warn('[Lens PresetFloat] 思考拦截回退直通:', err);
        return origFetch.apply(this, arguments);
      }
    };
    wrapped[FETCH_MARK] = true;
    P.fetch = wrapped;
  }

  function uninstallFetchInterceptor() {
    if (origFetch && P.fetch && P.fetch[FETCH_MARK]) {
      P.fetch = origFetch;
      origFetch = null;
    }
  }

  // =========================================================================
  // 2. 酒馆预设读写与批量切换引擎
  // =========================================================================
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
          domToggle: null,
        });
      });
    }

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
          autoGroups.push({ id: curAutoGrpId, name: title });
        }
        continue;
      }
      it.groupId = hasExtGroups ? (idToGroup.get(it.id) || '__ungrouped__') : curAutoGrpId;
      items.push(it);
    }

    const finalGroups = hasExtGroups
      ? groupMeta.concat([{ id: '__ungrouped__', name: '其他条目' }])
      : (autoGroups.length ? [{ id: '__top__', name: '置顶 / 基础条目' }].concat(autoGroups) : []);

    // 判断是否为喵预设（名字含「喵」或条目中存在喵专属标识）
    const curPresetName = getCurrentPresetName();
    const isMiao = /喵/.test(curPresetName)
      || items.some((x) => x.id === 'e6244c5c-5ccb-543a-8199-dabd577aced0' || x.name.includes('选-字数·中') || x.name.includes('卡原生思考·系统锁'));

    return { items, groups: finalGroups, isMiao, curPresetName };
  }

  function findItem(items, id, matchStr) {
    if (id) {
      const byId = items.find((x) => x.id === id);
      if (byId) return byId;
    }
    if (matchStr) {
      const byName = items.find((x) => x.name && x.name.includes(matchStr));
      if (byName) return byName;
    }
    return null;
  }

  function setPromptItemEnabled(it, desired) {
    if (!it || Boolean(it.enabled) === Boolean(desired)) return false;
    if (it.domToggle) {
      it.domToggle.click();
      it.enabled = Boolean(desired);
      return true;
    }
    const ctx = getSTContext();
    const ccs = ctx && ctx.chatCompletionSettings;
    if (!ccs || !Array.isArray(ccs.prompt_order)) return false;
    let changed = false;
    ccs.prompt_order.forEach((ordObj) => {
      if (!ordObj || !Array.isArray(ordObj.order)) return;
      const found = ordObj.order.find((e) => e && e.identifier === it.id);
      if (found) { found.enabled = Boolean(desired); changed = true; }
    });
    if (changed) {
      it.enabled = Boolean(desired);
      if (typeof ctx.saveSettingsDebounced === 'function') ctx.saveSettingsDebounced();
    }
    return changed;
  }

  function applyBatchChanges(items, toEnableIds, toDisableIds, toEnableMatches = []) {
    let changed = 0;
    const enableSet = new Set(toEnableIds || []);
    const disableSet = new Set(toDisableIds || []);
    for (const it of items) {
      const hitEnable = enableSet.has(it.id) || toEnableMatches.some((m) => m && it.name.includes(m));
      const hitDisable = !hitEnable && disableSet.has(it.id);
      if (hitEnable && !it.enabled) {
        if (setPromptItemEnabled(it, true)) changed++;
      } else if (hitDisable && it.enabled) {
        if (setPromptItemEnabled(it, false)) changed++;
      }
    }
    return changed;
  }

  function applyExclusiveOption(items, optList, chosenOpt, allowToggleOff = false) {
    const target = findItem(items, chosenOpt.id, chosenOpt.match);
    if (!target) {
      notify(`当前预设未找到「${chosenOpt.label}」`, 'warning');
      return;
    }
    const willTurnOn = allowToggleOff ? !target.enabled : true;
    for (const opt of optList) {
      const it = findItem(items, opt.id, opt.match);
      if (!it) continue;
      if (it.id === target.id) setPromptItemEnabled(it, willTurnOn);
      else if (it.enabled) setPromptItemEnabled(it, false);
    }
  }

  // 自定义方案保存 / 载入
  function captureCurrentScheme(name, overwriteId = '') {
    const { items, curPresetName } = readPresetData();
    const enabledIds = items.filter((x) => x.enabled).map((x) => x.id);
    const allIds = items.map((x) => x.id);
    const now = Date.now();
    const entry = {
      id: overwriteId || `sch_${now}_${Math.random().toString(36).slice(2, 6)}`,
      name: String(name || '').trim() || `自定义方案 ${customSchemes.length + 1}`,
      presetName: curPresetName,
      enabledIds,
      trackedIds: allIds,
      nativeThinkingMode: prefs.nativeThinkingMode,
      forbidEffort: prefs.forbidEffort,
      savedAt: now,
    };
    const idx = customSchemes.findIndex((s) => s.id === entry.id);
    if (idx >= 0) customSchemes[idx] = entry;
    else customSchemes.unshift(entry);
    saveSchemes();
    notify(`已保存方案「${entry.name}」（${enabledIds.length} 条已启）`, 'success');
  }

  function applyCustomScheme(scheme) {
    if (!scheme) return;
    const { items } = readPresetData();
    const onSet = new Set(Array.isArray(scheme.enabledIds) ? scheme.enabledIds : []);
    const trackedSet = new Set(Array.isArray(scheme.trackedIds) && scheme.trackedIds.length ? scheme.trackedIds : items.map((x) => x.id));
    let changed = 0;
    for (const it of items) {
      if (!trackedSet.has(it.id)) continue;
      const want = onSet.has(it.id);
      if (Boolean(it.enabled) !== want) {
        if (setPromptItemEnabled(it, want)) changed++;
      }
    }
    if (['forbid', 'preset', 'allow'].includes(scheme.nativeThinkingMode)) {
      prefs.nativeThinkingMode = scheme.nativeThinkingMode;
    }
    if (['auto', 'none', 'minimal', 'low'].includes(scheme.forbidEffort)) {
      prefs.forbidEffort = scheme.forbidEffort;
    }
    savePrefs();
    notify(`已载入方案「${scheme.name}」（切换 ${changed} 项）`, 'success');
    P.setTimeout(() => paintModal(), 80);
  }

  // =========================================================================
  // 3. 挂载常驻可拖动悬浮球（直接挂在 body 上，与双马尾插件同等高可靠性）
  // =========================================================================
  const oldFabStyle = D.getElementById('lens-float-fab-style');
  if (oldFabStyle) oldFabStyle.remove();
  const fabStyleEl = D.createElement('style');
  fabStyleEl.id = 'lens-float-fab-style';
  fabStyleEl.textContent = FAB_HOST_CSS;
  D.head.appendChild(fabStyleEl);

  const oldFab = D.getElementById('lens-float-fab');
  if (oldFab) oldFab.remove();
  const fabBtn = D.createElement('button');
  fabBtn.id = 'lens-float-fab';
  fabBtn.type = 'button';
  fabBtn.title = '打开透镜预设与防思考悬浮窗（可拖动）';
  fabBtn.setAttribute('aria-label', '打开预设悬浮窗');
  fabBtn.innerHTML = '<span class="lff-glyph">✦</span><span class="lff-dot">禁</span>';
  D.body.appendChild(fabBtn);

  function syncFabAppearance() {
    if (!fabBtn) return;
    const sz = prefs.fabSize || 44;
    fabBtn.style.width = `${sz}px`;
    fabBtn.style.height = `${sz}px`;
    fabBtn.hidden = !prefs.showFab || winOpen;
    fabBtn.setAttribute('data-think', prefs.nativeThinkingMode);
    const dot = fabBtn.querySelector('.lff-dot');
    if (dot) {
      dot.textContent = prefs.nativeThinkingMode === 'forbid' ? '禁' : (prefs.nativeThinkingMode === 'allow' ? '思' : '');
    }
    const vh = P.innerHeight || 700;
    const topPx = Math.round(Math.max(52, Math.min(vh - sz - 78, (vh * fabPos.topPct) / 100)));
    fabBtn.style.top = `${topPx}px`;
    if (fabPos.side === 'left') {
      fabBtn.style.left = '8px';
      fabBtn.style.right = 'auto';
    } else {
      fabBtn.style.right = '8px';
      fabBtn.style.left = 'auto';
    }
  }

  // 悬浮球拖动 & 点击识别
  let fabDrag = null;
  fabBtn.addEventListener('pointerdown', (e) => {
    const rect = fabBtn.getBoundingClientRect();
    fabDrag = {
      pid: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origL: rect.left,
      origT: rect.top,
      moved: false,
    };
    try { fabBtn.setPointerCapture(e.pointerId); } catch (_) {}
  });
  fabBtn.addEventListener('pointermove', (e) => {
    if (!fabDrag || e.pointerId !== fabDrag.pid) return;
    const dx = e.clientX - fabDrag.startX;
    const dy = e.clientY - fabDrag.startY;
    if (!fabDrag.moved && Math.hypot(dx, dy) < 6) return;
    fabDrag.moved = true;
    const vw = P.innerWidth || 390;
    const vh = P.innerHeight || 700;
    const sz = prefs.fabSize || 44;
    const nl = Math.max(4, Math.min(vw - sz - 4, fabDrag.origL + dx));
    const nt = Math.max(46, Math.min(vh - sz - 18, fabDrag.origT + dy));
    fabBtn.style.left = `${Math.round(nl)}px`;
    fabBtn.style.right = 'auto';
    fabBtn.style.top = `${Math.round(nt)}px`;
  });
  const finishFabPointer = (e) => {
    if (!fabDrag || e.pointerId !== fabDrag.pid) return;
    const wasMoved = fabDrag.moved;
    fabDrag = null;
    try { fabBtn.releasePointerCapture(e.pointerId); } catch (_) {}
    if (wasMoved) {
      const rect = fabBtn.getBoundingClientRect();
      const vw = P.innerWidth || 390;
      const vh = P.innerHeight || 700;
      fabPos.side = (rect.left + rect.width / 2) < vw / 2 ? 'left' : 'right';
      fabPos.topPct = Math.max(8, Math.min(84, Math.round((rect.top / Math.max(1, vh)) * 100)));
      saveFabPos();
      syncFabAppearance();
    } else {
      openWindow('quick');
    }
  };
  fabBtn.addEventListener('pointerup', finishFabPointer);
  fabBtn.addEventListener('pointercancel', finishFabPointer);

  // =========================================================================
  // 4. 悬浮窗主体渲染（Shadow DOM 隔离）
  // =========================================================================
  function closeWindow() {
    winOpen = false;
    if (modalSr) unregisterShadowRoot(modalSr);
    if (modalHost) { modalHost.remove(); modalHost = null; modalSr = null; }
    syncFabAppearance();
  }

  function openWindow(tab) {
    if (tab && ['quick', 'entries', 'presets'].includes(tab)) winTab = tab;
    if (!modalHost) {
      modalHost = D.createElement('div');
      modalHost.id = 'lens-preset-float-win-host';
      modalHost.style.cssText = 'position:fixed!important;inset:0!important;z-index:2147483642!important;pointer-events:none!important;isolation:isolate!important;';
      D.body.appendChild(modalHost);
      modalSr = modalHost.attachShadow({ mode: 'open' });
      registerShadowRoot(modalSr);
    }
    winOpen = true;
    syncFabAppearance();
    paintModal();
  }

  function paintModal() {
    if (!winOpen || !modalSr || dead) return;
    const prevScroll = modalSr.querySelector('.scroll') ? modalSr.querySelector('.scroll').scrollTop : 0;

    const { items, groups, isMiao, curPresetName } = readPresetData();
    const enabledCnt = items.filter((x) => x.enabled).length;
    const sel = getPresetSelect();
    const presetOpts = sel ? Array.from(sel.options).filter((o) => o.value || o.textContent.trim()) : [];
    const thinkLabelMap = { forbid: '禁止原生思考', preset: '跟随预设', allow: '允许原生思考' };

    let bodyHtml = '';

    if (winTab === 'quick') {
      // 1) 原生思考总控卡片（缝合自双马尾插件）
      const thinkCard = `
        <div class="card accent">
          <div class="sec-row">
            <span class="sec-title">🧠 原生思考拦截控制</span>
            <span class="sec-sub">${escHtml(thinkLabelMap[prefs.nativeThinkingMode])}</span>
          </div>
          <div class="seg3">
            <button type="button" class="seg-btn ${prefs.nativeThinkingMode === 'forbid' ? 'forbid-on' : ''}" data-tmode="forbid">🚫 禁止思考</button>
            <button type="button" class="seg-btn ${prefs.nativeThinkingMode === 'preset' ? 'active' : ''}" data-tmode="preset">跟随预设</button>
            <button type="button" class="seg-btn ${prefs.nativeThinkingMode === 'allow' ? 'active' : ''}" data-tmode="allow">允许思考</button>
          </div>
          ${prefs.nativeThinkingMode === 'forbid' ? `
            <div class="sec-row" style="margin-top:1px;">
              <span class="sec-sub">禁止时强度参数 (reasoning_effort)</span>
            </div>
            <div class="seg4">
              ${[['auto', '自动(推荐)'], ['none', 'none'], ['minimal', 'minimal'], ['low', 'low']].map(([v, l]) => `
                <button type="button" class="seg-btn ${prefs.forbidEffort === v ? 'active' : ''}" data-teff="${v}">${l}</button>
              `).join('')}
            </div>
          ` : ''}
          <div class="status-line">
            ${lastInterceptInfo
              ? `✅ 最近生效：${escHtml(lastInterceptInfo)}`
              : (prefs.nativeThinkingMode === 'forbid'
                ? '已开启请求级禁止原生思考：自动下压 reasoning_effort / thinkingConfig 并注入 SKIP 思考指令，无需额外脚本。'
                : (prefs.nativeThinkingMode === 'allow'
                  ? '已开启允许原生思考：自动清理预设中的禁思考冲突语句。'
                  : '当前为「跟随预设」直通模式，不干预请求参数。'))}
          </div>
        </div>
      `;

      // 2) 我的自定义方案（支持保存当前条目开关 + 原生思考组合）
      const schemesCard = `
        <div class="card">
          <div class="sec-row">
            <span class="sec-title">💾 我的自定义方案 (${customSchemes.length})</span>
            <button type="button" class="mini-pill pri" id="pf-save-toggle">${saveInputOpen ? '收起' : '+ 保存当前设置'}</button>
          </div>
          ${saveInputOpen ? `
            <div class="save-inline">
              <input class="inp" id="pf-save-name" type="text" placeholder="方案名（如：长佩慢热 / 深夜亲密）…" value="${escHtml(saveNameDraft)}">
              <button type="button" class="mini-pill pri" id="pf-save-go" style="height:33px;padding:0 12px;">保存</button>
            </div>
          ` : ''}
          ${customSchemes.length ? `
            <div class="scheme-list">
              ${customSchemes.map((s) => `
                <div class="scheme-row">
                  <div class="scheme-main" data-load-scheme="${escHtml(s.id)}">
                    <div class="scheme-name">${escHtml(s.name)}</div>
                    <div class="scheme-meta">${escHtml(s.presetName || '当前预设')} · ${Array.isArray(s.enabledIds) ? s.enabledIds.length : 0} 条 · ${escHtml(thinkLabelMap[s.nativeThinkingMode] || '跟随预设')}</div>
                  </div>
                  <div class="scheme-acts">
                    <button type="button" class="mini-pill pri" data-load-scheme="${escHtml(s.id)}">切换</button>
                    <button type="button" class="mini-pill" data-ow-scheme="${escHtml(s.id)}" title="用当前设置覆盖此方案">覆盖</button>
                    <button type="button" class="mini-pill danger" data-del-scheme="${escHtml(s.id)}" title="删除">删</button>
                  </div>
                </div>
              `).join('')}
            </div>
          ` : '<div class="empty" style="padding:10px 6px;">调好下方开关与原生思考后，点右上角「+ 保存当前设置」即可随时一键切换。</div>'}
        </div>
      `;

      // 3) 喵预设专属快速切换（仅在当前预设含喵预设条目时展示）
      let miaoCard = '';
      if (isMiao) {
        const activeStyleIt = MIAO_STYLES.find((st) => {
          const it = findItem(items, st.id, st.match);
          return it && it.enabled;
        });

        miaoCard = `
          <div class="card">
            <div class="sec-row">
              <span class="sec-title">🐱 喵预设一键场景</span>
              <span class="sec-sub">点一下组合切换</span>
            </div>
            <div class="scene-grid">
              ${MIAO_BUILTIN_SCENES.map((sc) => `
                <button type="button" class="scene-card" data-miao-scene="${sc.id}">
                  <div class="scene-card-t">${escHtml(sc.name)}</div>
                  <div class="scene-card-d">${escHtml(sc.desc)}</div>
                </button>
              `).join('')}
            </div>
          </div>

          <div class="card">
            <div class="sec-row">
              <span class="sec-title">🎛️ 喵预设尺幅与模块快切</span>
              <span class="sec-sub">自动互斥</span>
            </div>
            ${MIAO_GROUPS.map((g) => {
              if (g.subGroups) {
                return `
                  <div class="qgroup">
                    <div class="qlabel">${escHtml(g.label)}</div>
                    <div class="chips">
                      ${g.subGroups.map((sg, sgi) => sg.map((opt, oi) => {
                        const it = findItem(items, opt.id, opt.match);
                        const on = Boolean(it && it.enabled);
                        return `<button type="button" class="chip ${on ? 'active' : ''}" data-mg="${g.key}" data-msg="${sgi}" data-mo="${oi}">${escHtml(opt.label)}</button>`;
                      }).join('')).join('')}
                    </div>
                  </div>
                `;
              }
              return `
                <div class="qgroup">
                  <div class="qlabel">${escHtml(g.label)}</div>
                  <div class="chips">
                    ${g.options.map((opt, oi) => {
                      const it = findItem(items, opt.id, opt.match);
                      const on = Boolean(it && it.enabled);
                      return `<button type="button" class="chip ${on ? 'active' : ''}" data-mg="${g.key}" data-mo="${oi}">${escHtml(opt.label)}</button>`;
                    }).join('')}
                  </div>
                </div>
              `;
            }).join('')}

            <div class="qgroup">
              <div class="qlabel">模型肘击套组</div>
              <div class="chips">
                ${MIAO_MODEL_BOOSTS.map((mb) => {
                  const onCnt = mb.ids.filter((id, i) => {
                    const it = findItem(items, id, mb.matches[i]);
                    return it && it.enabled;
                  }).length;
                  const allOn = onCnt === mb.ids.length;
                  return `<button type="button" class="chip ${allOn ? 'active' : ''}" data-mboost="${mb.key}">${escHtml(mb.label)}${onCnt > 0 && !allOn ? ` (${onCnt})` : ''}</button>`;
                }).join('')}
                <button type="button" class="chip" data-mboost="clear">关闭全部肘击</button>
              </div>
            </div>

            <div class="qgroup">
              <div class="qlabel">常用开关</div>
              <div class="chips">
                ${MIAO_TOGGLES.map((tg, ti) => {
                  const it = findItem(items, tg.id, tg.match);
                  const on = Boolean(it && it.enabled);
                  return `<button type="button" class="chip ${on ? 'active' : ''}" data-mtog="${ti}">${escHtml(tg.label)}</button>`;
                }).join('')}
              </div>
            </div>

            <div class="qgroup">
              <div class="qlabel">文风切换${activeStyleIt ? `（当前：${escHtml(activeStyleIt.label)}）` : '（当前：原味无文风）'}</div>
              <div class="chips">
                <button type="button" class="chip ${!activeStyleIt ? 'active' : ''}" data-mstyle="__none__">无文风</button>
                ${MIAO_STYLES.map((st, si) => {
                  const it = findItem(items, st.id, st.match);
                  const on = Boolean(it && it.enabled);
                  return `<button type="button" class="chip ${on ? 'active' : ''}" data-mstyle="${si}">${escHtml(st.label)}</button>`;
                }).join('')}
              </div>
            </div>
          </div>
        `;
      } else {
        miaoCard = `
          <div class="card">
            <div class="sec-title">🐱 喵预设快捷区</div>
            <div class="empty" style="padding:10px 6px;">当前预设为「${escHtml(curPresetName)}」。切到 <b>喵-v10</b> 预设后，此处会自动显示字数 / 推进 / 人称 / 抢话 / 肘击 / 亲密 / 文风等专属快切面板；其他预设可直接在上方「自定义方案」或「📋 条目开关」页自由管理。</div>
          </div>
        `;
      }

      bodyHtml = thinkCard + schemesCard + miaoCard;
    } else if (winTab === 'entries') {
      const kw = searchKw.trim().toLowerCase();
      let filtered = items;
      if (entryFilter === 'on') filtered = filtered.filter((x) => x.enabled);
      if (kw) filtered = filtered.filter((x) => x.name.toLowerCase().includes(kw));

      let listHtml = '';
      if (!filtered.length) {
        listHtml = `<div class="empty">${items.length ? '没有匹配的条目' : '未读取到预设条目，请先点右上角「原生页」加载一次'}</div>`;
      } else if (groups.length && !kw) {
        const map = new Map();
        groups.forEach((g) => map.set(g.id, { id: g.id, name: g.name, list: [] }));
        filtered.forEach((it) => {
          const b = map.get(it.groupId) || map.get('__ungrouped__') || map.values().next().value;
          if (b) b.list.push(it);
        });
        listHtml = Array.from(map.values()).filter((g) => g.list.length > 0).map((g) => {
          const onCnt = g.list.filter((x) => x.enabled).length;
          const isCol = collapsedGroups.has(g.id);
          return `
            <div class="grp">
              <div class="grp-head" data-grp="${escHtml(g.id)}">
                <span class="grp-name">${isCol ? '▸' : '▾'} ${escHtml(g.name)}</span>
                <span class="grp-cnt">${onCnt}/${g.list.length}</span>
              </div>
              ${isCol ? '' : `
                <div class="grp-body">
                  ${g.list.map((it) => `
                    <div class="erow ${it.enabled ? '' : 'off'}">
                      <div class="erow-main">
                        <div class="erow-name">${escHtml(it.name)}</div>
                        ${it.tokens || it.marker ? `<div class="erow-sub">${it.marker ? '系统槽位' : ''}${it.marker && it.tokens ? ' · ' : ''}${it.tokens ? escHtml(it.tokens) + ' tok' : ''}</div>` : ''}
                      </div>
                      <button type="button" class="sw ${it.enabled ? 'on' : ''}" data-etog="${escHtml(it.id)}" aria-label="开关条目"></button>
                    </div>
                  `).join('')}
                </div>
              `}
            </div>
          `;
        }).join('');
      } else {
        listHtml = `<div class="grp"><div class="grp-body">${filtered.map((it) => `
          <div class="erow ${it.enabled ? '' : 'off'}">
            <div class="erow-main">
              <div class="erow-name">${escHtml(it.name)}</div>
              ${it.tokens || it.marker ? `<div class="erow-sub">${it.marker ? '系统槽位' : ''}${it.marker && it.tokens ? ' · ' : ''}${it.tokens ? escHtml(it.tokens) + ' tok' : ''}</div>` : ''}
            </div>
            <button type="button" class="sw ${it.enabled ? 'on' : ''}" data-etog="${escHtml(it.id)}" aria-label="开关条目"></button>
          </div>
        `).join('')}</div></div>`;
      }

      bodyHtml = `
        <input class="inp" id="pf-search" type="text" placeholder="搜索全部 ${items.length} 条预设条目…" value="${escHtml(searchKw)}">
        <div class="sec-row">
          <div class="chips">
            <button type="button" class="chip ${entryFilter === 'all' ? 'active' : ''}" data-ef="all">全部 (${items.length})</button>
            <button type="button" class="chip ${entryFilter === 'on' ? 'active' : ''}" data-ef="on">已启用 (${enabledCnt})</button>
          </div>
          ${groups.length ? `<button type="button" class="mini-pill" id="pf-fold-all">${collapsedGroups.size ? '全部展开' : '全部折叠'}</button>` : ''}
        </div>
        ${listHtml}
      `;
    } else if (winTab === 'presets') {
      const kw = searchKw.trim().toLowerCase();
      const filtered = kw ? presetOpts.filter((o) => o.textContent.toLowerCase().includes(kw)) : presetOpts;
      bodyHtml = `
        <div class="card">
          <div class="sec-title">🔄 切换酒馆对话预设 (${presetOpts.length})</div>
          <input class="inp" id="pf-search" type="text" placeholder="搜索预设名称…" value="${escHtml(searchKw)}">
          <div style="display:flex;flex-direction:column;gap:6px;">
            ${filtered.length
              ? filtered.map((o) => {
                  const on = sel && sel.value === o.value;
                  return `<button type="button" class="opt-item ${on ? 'active' : ''}" data-pick-preset="${escHtml(o.value)}"><span>${escHtml(o.textContent.trim())}</span><span>${on ? '✓' : ''}</span></button>`;
                }).join('')
              : '<div class="empty">未找到匹配的对话预设</div>'}
          </div>
        </div>
        <div class="card">
          <div class="sec-title">⚙ 悬浮球显示设置</div>
          <div class="sec-row">
            <span style="font-size:12.5px;">显示可拖动悬浮球（关闭后仍可从 ☰ 中控台或 🪄 菜单打开）</span>
            <button type="button" class="sw ${prefs.showFab ? 'on' : ''}" id="pf-sw-fab"></button>
          </div>
          <div class="sec-row">
            <span class="sec-sub">悬浮球大小</span>
            <div class="chips">
              ${[[38, '小'], [44, '中'], [50, '大']].map(([sz, lbl]) => `
                <button type="button" class="chip ${prefs.fabSize === sz ? 'active' : ''}" data-fab-sz="${sz}">${lbl}</button>
              `).join('')}
            </div>
          </div>
        </div>
      `;
    }

    const posStyle = winPos ? `left:${winPos.left}px;top:${winPos.top}px;` : '';
    modalSr.innerHTML = `
      <style>${PANEL_SHADOW_CSS}</style>
      <div class="veil" id="pf-veil">
        <section class="win" id="pf-win" role="dialog" aria-label="透镜预设悬浮窗" style="${posStyle}">
          <div class="head" id="pf-drag">
            <div class="head-l">
              <div class="head-title"><span>✦ 预设与思考悬浮窗</span></div>
              <div class="head-sub">${escHtml(curPresetName)} · 已开 ${enabledCnt}/${items.length}</div>
            </div>
            <div class="head-r">
              <button type="button" class="hbtn" id="pf-native">原生页 ›</button>
              <button type="button" class="xbtn" id="pf-close" aria-label="关闭">×</button>
            </div>
          </div>
          <div class="tabs">
            <button type="button" class="tab ${winTab === 'quick' ? 'active' : ''}" data-tab="quick">⚡ 快捷切换</button>
            <button type="button" class="tab ${winTab === 'entries' ? 'active' : ''}" data-tab="entries">📋 条目 (${enabledCnt})</button>
            <button type="button" class="tab ${winTab === 'presets' ? 'active' : ''}" data-tab="presets">🔄 切预设</button>
          </div>
          <div class="scroll">${bodyHtml}</div>
        </section>
      </div>
    `;

    const newScroll = modalSr.querySelector('.scroll');
    if (newScroll && prevScroll) newScroll.scrollTop = prevScroll;

    // 窗口拖动
    const dragHandle = modalSr.querySelector('#pf-drag');
    const winEl = modalSr.querySelector('#pf-win');
    if (dragHandle && winEl) {
      dragHandle.addEventListener('pointerdown', (e) => {
        if (e.target && e.target.closest && e.target.closest('button')) return;
        const rect = winEl.getBoundingClientRect();
        const sx = e.clientX, sy = e.clientY, ol = rect.left, ot = rect.top;
        winEl.style.left = `${ol}px`;
        winEl.style.top = `${ot}px`;
        const onMove = (mv) => {
          const vw = P.innerWidth || 390, vh = P.innerHeight || 700;
          const nl = Math.max(6, Math.min(vw - rect.width - 6, ol + (mv.clientX - sx)));
          const nt = Math.max(6, Math.min(vh - 64, ot + (mv.clientY - sy)));
          winPos = { left: Math.round(nl), top: Math.round(nt) };
          winEl.style.left = `${winPos.left}px`;
          winEl.style.top = `${winPos.top}px`;
        };
        const onUp = () => {
          P.removeEventListener('pointermove', onMove);
          P.removeEventListener('pointerup', onUp);
          P.removeEventListener('pointercancel', onUp);
        };
        P.addEventListener('pointermove', onMove);
        P.addEventListener('pointerup', onUp);
        P.addEventListener('pointercancel', onUp);
      });
    }

    // 基础事件
    modalSr.querySelector('#pf-veil').addEventListener('click', (e) => {
      if (e.target && e.target.id === 'pf-veil') closeWindow();
    });
    modalSr.querySelector('#pf-close').addEventListener('click', closeWindow);
    modalSr.querySelector('#pf-native').addEventListener('click', () => {
      closeWindow();
      const aiIcon = D.querySelector('#ai-config-button .drawer-icon, #leftNavDrawerIcon');
      if (aiIcon) aiIcon.click();
    });
    modalSr.querySelectorAll('[data-tab]').forEach((b) => {
      b.addEventListener('click', () => {
        winTab = b.getAttribute('data-tab');
        searchKw = '';
        paintModal();
      });
    });

    // Tab 1: 原生思考 & 自定义方案 & 喵预设快切
    modalSr.querySelectorAll('[data-tmode]').forEach((b) => {
      b.addEventListener('click', () => {
        prefs.nativeThinkingMode = b.getAttribute('data-tmode');
        savePrefs();
        notify(`原生思考已切换为：${thinkLabelMap[prefs.nativeThinkingMode]}`, 'info');
        paintModal();
      });
    });
    modalSr.querySelectorAll('[data-teff]').forEach((b) => {
      b.addEventListener('click', () => {
        prefs.forbidEffort = b.getAttribute('data-teff');
        savePrefs();
        paintModal();
      });
    });

    const saveToggle = modalSr.querySelector('#pf-save-toggle');
    if (saveToggle) {
      saveToggle.addEventListener('click', () => {
        saveInputOpen = !saveInputOpen;
        paintModal();
        if (saveInputOpen) {
          const inp = modalSr.querySelector('#pf-save-name');
          if (inp) inp.focus();
        }
      });
    }
    const saveInp = modalSr.querySelector('#pf-save-name');
    if (saveInp) {
      saveInp.addEventListener('input', () => { saveNameDraft = saveInp.value; });
      saveInp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          captureCurrentScheme(saveNameDraft);
          saveNameDraft = '';
          saveInputOpen = false;
          paintModal();
        }
      });
    }
    const saveGo = modalSr.querySelector('#pf-save-go');
    if (saveGo) {
      saveGo.addEventListener('click', () => {
        captureCurrentScheme(saveNameDraft);
        saveNameDraft = '';
        saveInputOpen = false;
        paintModal();
      });
    }
    modalSr.querySelectorAll('[data-load-scheme]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const sc = customSchemes.find((x) => x.id === el.getAttribute('data-load-scheme'));
        if (sc) applyCustomScheme(sc);
      });
    });
    modalSr.querySelectorAll('[data-ow-scheme]').forEach((b) => {
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        const sc = customSchemes.find((x) => x.id === b.getAttribute('data-ow-scheme'));
        if (sc) {
          captureCurrentScheme(sc.name, sc.id);
          paintModal();
        }
      });
    });
    modalSr.querySelectorAll('[data-del-scheme]').forEach((b) => {
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = b.getAttribute('data-del-scheme');
        const sc = customSchemes.find((x) => x.id === id);
        if (!sc) return;
        if (!P.confirm(`确定删除自定义方案「${sc.name}」吗？`)) return;
        customSchemes = customSchemes.filter((x) => x.id !== id);
        saveSchemes();
        notify(`已删除方案「${sc.name}」`, 'info');
        paintModal();
      });
    });

    // 喵预设场景一键套用
    modalSr.querySelectorAll('[data-miao-scene]').forEach((b) => {
      b.addEventListener('click', () => {
        const sc = MIAO_BUILTIN_SCENES.find((x) => x.id === b.getAttribute('data-miao-scene'));
        if (!sc) return;
        const cnt = applyBatchChanges(items, sc.enable, sc.disable, sc.enableMatches || []);
        notify(`已切换至喵场景「${sc.name}」（变动 ${cnt} 项）`, 'success');
        P.setTimeout(() => paintModal(), 80);
      });
    });

    // 喵预设单选组
    modalSr.querySelectorAll('[data-mg]').forEach((b) => {
      b.addEventListener('click', () => {
        const g = MIAO_GROUPS.find((x) => x.key === b.getAttribute('data-mg'));
        if (!g) return;
        const oi = Number(b.getAttribute('data-mo'));
        if (g.subGroups) {
          const sgi = Number(b.getAttribute('data-msg'));
          const sg = g.subGroups[sgi];
          if (sg && sg[oi]) applyExclusiveOption(items, sg, sg[oi], false);
        } else if (g.options && g.options[oi]) {
          applyExclusiveOption(items, g.options, g.options[oi], false);
        }
        P.setTimeout(() => paintModal(), 60);
      });
    });

    // 喵预设模型肘击套组
    modalSr.querySelectorAll('[data-mboost]').forEach((b) => {
      b.addEventListener('click', () => {
        const key = b.getAttribute('data-mboost');
        const allBoostIds = MIAO_MODEL_BOOSTS.flatMap((x) => x.ids);
        if (key === 'clear') {
          applyBatchChanges(items, [], allBoostIds);
          notify('已关闭全部模型肘击', 'info');
        } else {
          const target = MIAO_MODEL_BOOSTS.find((x) => x.key === key);
          if (target) {
            const disableOthers = allBoostIds.filter((id) => !target.ids.includes(id));
            applyBatchChanges(items, target.ids, disableOthers, target.matches);
            notify(`已启用 ${target.label}`, 'success');
          }
        }
        P.setTimeout(() => paintModal(), 80);
      });
    });

    // 喵预设常用开关
    modalSr.querySelectorAll('[data-mtog]').forEach((b) => {
      b.addEventListener('click', () => {
        const tg = MIAO_TOGGLES[Number(b.getAttribute('data-mtog'))];
        if (!tg) return;
        const it = findItem(items, tg.id, tg.match);
        if (it) {
          setPromptItemEnabled(it, !it.enabled);
          P.setTimeout(() => paintModal(), 60);
        }
      });
    });

    // 喵预设文风单选
    modalSr.querySelectorAll('[data-mstyle]').forEach((b) => {
      b.addEventListener('click', () => {
        const val = b.getAttribute('data-mstyle');
        if (val === '__none__') {
          applyBatchChanges(items, [], MIAO_STYLES.map((x) => x.id));
        } else {
          const st = MIAO_STYLES[Number(val)];
          if (st) applyExclusiveOption(items, MIAO_STYLES, st, true);
        }
        P.setTimeout(() => paintModal(), 60);
      });
    });

    // Tab 2 & 3 通用搜索/分组/条目开关/预设切换
    const sInp = modalSr.querySelector('#pf-search');
    if (sInp) {
      sInp.addEventListener('input', () => {
        searchKw = sInp.value;
        const pos = sInp.selectionStart;
        paintModal();
        const nxt = modalSr.querySelector('#pf-search');
        if (nxt) { nxt.focus(); try { nxt.setSelectionRange(pos, pos); } catch (_) {} }
      });
    }
    modalSr.querySelectorAll('[data-ef]').forEach((b) => {
      b.addEventListener('click', () => { entryFilter = b.getAttribute('data-ef'); paintModal(); });
    });
    const foldBtn = modalSr.querySelector('#pf-fold-all');
    if (foldBtn) {
      foldBtn.addEventListener('click', () => {
        if (collapsedGroups.size) collapsedGroups.clear();
        else groups.forEach((g) => collapsedGroups.add(g.id));
        paintModal();
      });
    }
    modalSr.querySelectorAll('[data-grp]').forEach((el) => {
      el.addEventListener('click', () => {
        const gid = el.getAttribute('data-grp');
        if (collapsedGroups.has(gid)) collapsedGroups.delete(gid);
        else collapsedGroups.add(gid);
        paintModal();
      });
    });
    modalSr.querySelectorAll('[data-etog]').forEach((sw) => {
      sw.addEventListener('click', (e) => {
        e.stopPropagation();
        const it = items.find((x) => x.id === sw.getAttribute('data-etog'));
        if (it) {
          setPromptItemEnabled(it, !it.enabled);
          P.setTimeout(() => paintModal(), 60);
        }
      });
    });
    modalSr.querySelectorAll('[data-pick-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        triggerSTSelect(sel, btn.getAttribute('data-pick-preset'));
        notify('已切换对话预设', 'success');
        P.setTimeout(() => paintModal(), 260);
      });
    });

    const swFab = modalSr.querySelector('#pf-sw-fab');
    if (swFab) {
      swFab.addEventListener('click', () => {
        prefs.showFab = !prefs.showFab;
        savePrefs();
        paintModal();
      });
    }
    modalSr.querySelectorAll('[data-fab-sz]').forEach((b) => {
      b.addEventListener('click', () => {
        prefs.fabSize = Number(b.getAttribute('data-fab-sz'));
        savePrefs();
        paintModal();
      });
    });
  }

  // 挂载扩展菜单快捷入口（即使隐藏了悬浮球也能随时呼出悬浮窗）
  function mountExtMenuEntry() {
    if (dead || D.getElementById('lens-preset-float-ext-btn')) return;
    const menu = D.querySelector('#extensionsMenu');
    if (!menu) return;
    const item = D.createElement('div');
    item.id = 'lens-preset-float-ext-btn';
    item.className = 'list-group-item flex-container flexGap5';
    item.tabIndex = 0;
    item.setAttribute('role', 'button');
    item.innerHTML = '<span style="font-size:15px;width:20px;text-align:center;color:#b79eff;">⚡</span><span>预设快切 &amp; 防思考悬浮窗</span>';
    item.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (P.getComputedStyle(menu).display !== 'none') {
        const b = D.querySelector('#extensionsMenuButton');
        if (b) b.click();
      }
      openWindow('quick');
    });
    menu.appendChild(item);
  }

  const onResize = () => { if (!dead) syncFabAppearance(); };
  const onKeyDown = (e) => { if (e.key === 'Escape' && winOpen) closeWindow(); };
  P.addEventListener('resize', onResize);
  D.addEventListener('keydown', onKeyDown);
  const timerId = P.setInterval(() => {
    if (dead) return;
    mountExtMenuEntry();
    installFetchInterceptor();
  }, 2200);

  function destroy() {
    if (dead) return;
    dead = true;
    P.clearInterval(timerId);
    P.removeEventListener('resize', onResize);
    D.removeEventListener('keydown', onKeyDown);
    uninstallFetchInterceptor();
    closeWindow();
    fabBtn.remove();
    fabStyleEl.remove();
    const extBtn = D.getElementById('lens-preset-float-ext-btn');
    if (extBtn) extBtn.remove();
    if (P[INSTANCE] && P[INSTANCE].destroy === destroy) delete P[INSTANCE];
  }

  installFetchInterceptor();
  syncFabAppearance();
  mountExtMenuEntry();

  const api = { destroy, open: openWindow, close: closeWindow, getPrefs: () => Object.assign({}, prefs) };
  P[INSTANCE] = api;
  return api;
}
