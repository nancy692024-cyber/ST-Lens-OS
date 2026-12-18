/* Lens OS Module: Preset & Thinking Floating Console v2.7.5
 * 透明无底框独立悬浮图标（8款可选） + 视口完美居中悬浮窗 + 禁止原生思考 + 一键切换第二人称Airp/第三人称小说 + 喵预设快切 + 自定义方案保存
 */
import {
  getHostWindow,
  getSTContext,
  escHtml,
  notify,
  registerShadowRoot,
  unregisterShadowRoot,
} from './shared.js';
import { createEscortGuard, ESCORT_PROFILES } from './escort-guard.js';

const PREFS_KEY = 'lens_preset_float_prefs_v3';
const LEGACY_PREFS_KEY_V2 = 'lens_preset_float_prefs_v2';
const LEGACY_PREFS_KEY = 'lens_preset_float_prefs_v1';
const SCHEMES_KEY = 'lens_preset_custom_schemes_v1';
const FAB_POS_KEY = 'lens_preset_fab_pos_v1';

// 8 款纯透明无底框独立悬浮图标（与预览图 1:1 一致）
const FAB_ICONS = [
  {
    id: 'star',
    name: '1·极简星芒',
    svg: '<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M24 4C25.2 15.8 32.2 22.8 44 24C32.2 25.2 25.2 32.2 24 44C22.8 32.2 15.8 25.2 4 24C15.8 22.8 22.8 15.8 24 4Z" fill="url(#lfg1)" stroke="#F8F5FF" stroke-width="1.3" stroke-linejoin="round"/><path d="M37.5 8.5C37.9 11.4 39.6 13.1 42.5 13.5C39.6 13.9 37.9 15.6 37.5 18.5C37.1 15.6 35.4 13.9 32.5 13.5C35.4 13.1 37.1 11.4 37.5 8.5Z" fill="#EFE9FF"/><defs><linearGradient id="lfg1" x1="8" y1="6" x2="40" y2="42" gradientUnits="userSpaceOnUse"><stop stop-color="#FFFFFF"/><stop offset="0.55" stop-color="#CCB9FF"/><stop offset="1" stop-color="#8B6CF2"/></linearGradient></defs></svg>',
  },
  {
    id: 'cat',
    name: '2·线稿猫耳',
    svg: '<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M11 21L9 9.5L19.5 15.5C21 15.1 22.5 14.9 24 14.9C25.5 14.9 27 15.1 28.5 15.5L39 9.5L37 21C38.7 23.2 39.5 25.9 39.5 28.8C39.5 36.2 32.6 41 24 41C15.4 41 8.5 36.2 8.5 28.8C8.5 25.9 9.3 23.2 11 21Z" stroke="#E8DEFF" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M18.2 27.5C19.1 26 21 26 21.9 27.5" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/><path d="M26.1 27.5C27 26 28.9 26 29.8 27.5" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/><path d="M22.2 32.3C23.1 33.5 24.9 33.5 25.8 32.3" stroke="#CBB6FF" stroke-width="2.1" stroke-linecap="round"/></svg>',
  },
  {
    id: 'moon',
    name: '3·新月星辉',
    svg: '<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M31.8 34.4C22.4 34.4 14.8 26.8 14.8 17.4C14.8 13.6 16.1 10.1 18.2 7.3C11.4 9.5 6.5 15.9 6.5 23.4C6.5 32.8 14.1 40.4 23.5 40.4C30.4 40.4 36.3 36.3 39 30.4C36.8 32.9 34.5 34.4 31.8 34.4Z" fill="url(#lfg3)" stroke="#F8F5FF" stroke-width="1.4" stroke-linejoin="round"/><path d="M34 9C34.5 12.6 36.4 14.5 40 15C36.4 15.5 34.5 17.4 34 21C33.5 17.4 31.6 15.5 28 15C31.6 14.5 33.5 12.6 34 9Z" fill="#FFFFFF"/><circle cx="26" cy="22" r="1.7" fill="#E3D7FF"/><defs><linearGradient id="lfg3" x1="9" y1="8" x2="36" y2="40" gradientUnits="userSpaceOnUse"><stop stop-color="#FFFFFF"/><stop offset="0.6" stop-color="#CFBFFF"/><stop offset="1" stop-color="#8B6CF2"/></linearGradient></defs></svg>',
  },
  {
    id: 'butterfly',
    name: '4·轻盈蝶影',
    svg: '<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M24 23C20.5 14 11.5 9.5 7.5 13C4.5 15.6 6.8 22.8 13.2 25.2C8.8 27.6 8.2 33.5 11.8 35.8C15.5 38.2 21.2 33.5 24 27.2C26.8 33.5 32.5 38.2 36.2 35.8C39.8 33.5 39.2 27.6 34.8 25.2C41.2 22.8 43.5 15.6 40.5 13C36.5 9.5 27.5 14 24 23Z" stroke="#E7DCFF" stroke-width="2.3" stroke-linejoin="round" fill="rgba(183,158,255,0.22)"/><path d="M24 17V34" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="round"/><path d="M24 17C22.4 13.5 20.5 11.5 18.8 10.5M24 17C25.6 13.5 27.5 11.5 29.2 10.5" stroke="#EFEAFF" stroke-width="1.8" stroke-linecap="round"/></svg>',
  },
  {
    id: 'prism',
    name: '5·透镜棱晶',
    svg: '<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M24 5L40 24L24 43L8 24L24 5Z" stroke="#DFD2FF" stroke-width="2.3" stroke-linejoin="round" fill="rgba(164,139,250,0.18)"/><path d="M24 13L33 24L24 35L15 24L24 13Z" stroke="#FFFFFF" stroke-width="1.9" stroke-linejoin="round"/><circle cx="24" cy="24" r="2.8" fill="#FFFFFF"/></svg>',
  },
  {
    id: 'quill',
    name: '6·极简羽笔',
    svg: '<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M39 9C30 9.5 21 15.2 15.5 25.5L13 35L22.5 32.5C32.8 27 38.5 18 39 9Z" stroke="#EAE2FF" stroke-width="2.3" stroke-linejoin="round" fill="rgba(183,158,255,0.24)"/><path d="M9 39L28 20" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/><path d="M19 29H25.5M23 24H29.5" stroke="#D9CAFF" stroke-width="1.7" stroke-linecap="round"/></svg>',
  },
  {
    id: 'orbit',
    name: '7·星轨环',
    svg: '<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><ellipse cx="24" cy="24" rx="19" ry="8.5" transform="rotate(-28 24 24)" stroke="#DFD2FF" stroke-width="2.3"/><circle cx="24" cy="24" r="6" fill="url(#lfg7b)" stroke="#FFFFFF" stroke-width="1.6"/><circle cx="38.5" cy="15.5" r="2.7" fill="#FFFFFF"/><defs><radialGradient id="lfg7b" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(22 22) rotate(45) scale(10)"><stop stop-color="#FFFFFF"/><stop offset="1" stop-color="#8B6CF2"/></radialGradient></defs></svg>',
  },
  {
    id: 'paw',
    name: '8·镂空猫爪',
    svg: '<svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M24 24.5C18.5 24.5 14 29 14 33.8C14 37.2 17 39.2 20.4 38.5C22.2 38.1 23.1 37.6 24 37.6C24.9 37.6 25.8 38.1 27.6 38.5C31 39.2 34 37.2 34 33.8C34 29 29.5 24.5 24 24.5Z" stroke="#EAE2FF" stroke-width="2.4" fill="rgba(183,158,255,0.22)"/><ellipse cx="12.5" cy="22" rx="3.4" ry="4.6" transform="rotate(-18 12.5 22)" stroke="#FFFFFF" stroke-width="2.2"/><ellipse cx="20" cy="15.5" rx="3.3" ry="4.8" transform="rotate(-6 20 15.5)" stroke="#FFFFFF" stroke-width="2.2"/><ellipse cx="28" cy="15.5" rx="3.3" ry="4.8" transform="rotate(6 28 15.5)" stroke="#FFFFFF" stroke-width="2.2"/><ellipse cx="35.5" cy="22" rx="3.4" ry="4.6" transform="rotate(18 35.5 22)" stroke="#FFFFFF" stroke-width="2.2"/></svg>',
  },
];

// 核心双模式一键切换（第二人称 Airp 纯RP vs 第三人称小说流全演）
const DUAL_RP_MODES = {
  airp: {
    label: '第二人称 Airp',
    desc: '用「你」· 不抢话 · 不扮演 User',
    enable: [
      'a3929f59-e97a-57f6-b8f3-304b1a49b320', // 选-人称·第二人称
      '94a4bf1f-08e9-51eb-9fa0-073096608132', // 选-抢话·绝对不抢话（纯RP）
    ],
    enableMatches: ['选-人称·第二人称', '选-抢话·绝对不抢话'],
    disable: [
      '70b70790-2091-5236-854d-23551c12ef5b', // 第三人称
      '40f893be-37d5-52fc-97b0-b2e510d5dd51', // 第一人称
      '9235418b-7146-517d-b41b-ad88d07bb7d9', // 微幅顺延
      '6ee3fe94-8dd3-570b-8c86-599c4f92f25a', // 小说流梦境转述全演
      'be3aedf4-77d6-585c-9655-aaf0987e2ae7', // 小说流无纲自由全演
      'aba32a80-ff82-5432-b724-4270e86869f5', // 小说流无缝直续
    ],
    disableMatches: ['选-人称·第三人称', '选-人称·第一人称', '选-抢话·微幅顺延', '选-抢话·小说流'],
  },
  novel: {
    label: '第三人称小说',
    desc: '用「他/她」· 抢话承接 · 扮演 User',
    enable: [
      '70b70790-2091-5236-854d-23551c12ef5b', // 选-人称·第三人称
      '6ee3fe94-8dd3-570b-8c86-599c4f92f25a', // 选-抢话·小说流梦境转述全演（默认开）
    ],
    enableMatches: ['选-人称·第三人称', '选-抢话·小说流梦境转述全演'],
    disable: [
      'a3929f59-e97a-57f6-b8f3-304b1a49b320', // 第二人称
      '40f893be-37d5-52fc-97b0-b2e510d5dd51', // 第一人称
      '94a4bf1f-08e9-51eb-9fa0-073096608132', // 绝对不抢话（纯RP）
      '9235418b-7146-517d-b41b-ad88d07bb7d9', // 微幅顺延
      'be3aedf4-77d6-585c-9655-aaf0987e2ae7', // 小说流无纲自由全演
      'aba32a80-ff82-5432-b724-4270e86869f5', // 小说流无缝直续
    ],
    disableMatches: ['选-人称·第二人称', '选-人称·第一人称', '选-抢话·绝对不抢话', '选-抢话·微幅顺延', '选-抢话·小说流无纲', '选-抢话·小说流无缝'],
  },
};

// 喵预设核心条目定义（同时支持 UUID 精确匹配与名称关键词模糊兜底，已同步适配 喵-v10-卡面驱动缝合版）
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
    key: 'cardDrive',
    label: '卡面驱动（4选1）',
    exclusive: true,
    options: [
      { label: '⏸️ 停驻当下', id: '984dc25d-07a9-5727-b49c-ea0d9de92243', match: '选-卡面驱动·停驻当下' },
      { label: '🌱 设定造戏', id: '7a267bfd-d034-58a6-8ff1-c6a0891b5e3a', match: '选-卡面驱动·设定造戏' },
      { label: '🧭 主线伏笔', id: '1d18b34c-fa33-5157-8cd4-c21ec392964f', match: '选-卡面驱动·主线伏笔' },
      { label: '🔥 矛盾挑事', id: 'deb7b740-c93b-5518-b386-855e018badb0', match: '选-卡面驱动·矛盾挑事' },
    ],
  },
  {
    key: 'psych',
    label: '心理',
    exclusive: true,
    options: [
      { label: '外显白描', id: '3bbf1ee0-6ce5-5ce4-9e73-d4d7a22fa93c', match: '选-心理·纯外显白描' },
      { label: '克制渗透', id: '8c132bb9-3468-5226-95d5-6e0cdde2476c', match: '选-心理·克制渗透' },
    ],
  },
  {
    key: 'cot',
    label: '思维链',
    exclusive: true,
    options: [
      { label: '标准推演', id: 'a2bec3b3-30f5-53dc-aa8c-969a3a0d8149', match: '选-标准推演' },
      { label: '极简省Tok', id: '79f7805d-e32f-5ace-9354-376a1718f04e', match: '选-极简推演' },
    ],
  },
];

const MIAO_STYLES = [
  { label: '半句情话', id: 'eeee918a-3549-4bc5-86b3-656976c94eb0', match: '文风·半句情话' },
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
  { label: '🧊 情之所至', id: '5d2722e3-7401-4b4d-ba1d-3172948c5bd5', match: '情之所至' },
  { label: '🛡️ 铁壁隔离', id: 'f8a5b31b-0e8e-4960-b9fb-4c0c325277a6', match: '铁壁视角隔离' },
  { label: '🔥 亲密总开关', id: 'e6244c5c-5ccb-543a-8199-dabd577aced0', match: '亲密总开关' },
  { label: '🔥 亲密体征栏', id: '299b4dea-6878-5823-82f9-59f9238e96c9', match: '亲密体征状态栏' },
  { label: '📖 章节头', id: '1d7508c8-3599-55d4-9279-b47bb5ec6471', match: '📖 章节头' },
  { label: '✨ 状态栏', id: 'd7cfe34c-6a84-5f2b-8a4c-136a0d43e4af', match: '✨ 角色状态栏' },
  { label: '🌟 行动选项', id: 'adc6beb4-4694-5666-a1c6-cbd39677618e', match: '🌟 行动选项' },
  { label: '🎲 附栏盲盒', id: 'ddb379ab-d09f-5c58-9762-ac4eb3eef005', match: '自动贴合当前题材盲盒' },
  { label: '🔒 喵禁思考锁', id: 'b19d0683-6686-5585-903a-946802548ec6', match: '卡原生思考·系统锁' },
  { label: '🛡️ 完整输出锁', id: 'd93fbf92-bc14-5b8b-a898-1ade403f7143', match: '防截断·完整输出锁' },
];

const MIAO_BUILTIN_SCENES = [
  {
    id: 'miao_daily',
    name: '🌱 日常默认',
    desc: '中字数 · 设定造戏 · 情之所至 · 关亲密',
    enable: [
      '782016bc-779a-5a26-a8f3-a1251fbd2aa6', // 中字数
      '5860abc7-d5e6-567d-8416-fb2bcc358e65', // 动态张弛
      '3bbf1ee0-6ce5-5ce4-9e73-d4d7a22fa93c', // 外显白描
      'a2bec3b3-30f5-53dc-aa8c-969a3a0d8149', // 标准推演
      '7a267bfd-d034-58a6-8ff1-c6a0891b5e3a', // 设定造戏
      '5d2722e3-7401-4b4d-ba1d-3172948c5bd5', // 情之所至
      'f8a5b31b-0e8e-4960-b9fb-4c0c325277a6', // 铁壁视角隔离
    ],
    disable: [
      '25a4dac8-efbd-5c6a-97de-f2d15dd87a43',
      '5a10a798-cdfe-5693-93b0-9ea3020a6941',
      '993b2877-0df2-50cc-b8db-26065db0e0bf',
      '87e24c49-9092-58af-a63f-bd7dc16afc2d',
      '8c132bb9-3468-5226-95d5-6e0cdde2476c',
      '79f7805d-e32f-5ace-9354-376a1718f04e',
      '984dc25d-07a9-5727-b49c-ea0d9de92243', // 停驻当下
      '1d18b34c-fa33-5157-8cd4-c21ec392964f', // 主线伏笔
      'deb7b740-c93b-5518-b386-855e018badb0', // 矛盾挑事
      'e6244c5c-5ccb-543a-8199-dabd577aced0', // 亲密总开关
      '299b4dea-6878-5823-82f9-59f9238e96c9', // 亲密体征栏
    ],
  },
  {
    id: 'miao_slowburn',
    name: '⏸️ 慢热拉扯',
    desc: '停驻当下 · 慢速聚焦 · 克制渗透 · 防快进',
    enable: [
      '782016bc-779a-5a26-a8f3-a1251fbd2aa6', // 中字数
      '993b2877-0df2-50cc-b8db-26065db0e0bf', // 慢速聚焦
      '8c132bb9-3468-5226-95d5-6e0cdde2476c', // 克制渗透
      'a2bec3b3-30f5-53dc-aa8c-969a3a0d8149', // 标准推演
      '984dc25d-07a9-5727-b49c-ea0d9de92243', // 停驻当下
      '5d2722e3-7401-4b4d-ba1d-3172948c5bd5', // 情之所至
      'ffe2d0a9-9c90-5505-b4ac-c7ab85fd72ef', // 慢热好感
      'ca9a8eaf-44eb-5140-9488-190e539d9d27', // 慢节奏防快进
      '25d3b7d3-7194-5a82-851e-52a3c3323e30', // 情感场域保护
      'f8a5b31b-0e8e-4960-b9fb-4c0c325277a6', // 铁壁视角隔离
    ],
    enableMatches: ['选-字数·中', '选-推进·慢速聚焦', '选-心理·克制渗透', '选-标准推演', '选-卡面驱动·停驻当下', '情之所至', '慢热好感', '慢节奏防快进', '情感场域保护'],
    disable: [
      '25a4dac8-efbd-5c6a-97de-f2d15dd87a43',
      '5a10a798-cdfe-5693-93b0-9ea3020a6941',
      '5860abc7-d5e6-567d-8416-fb2bcc358e65',
      '87e24c49-9092-58af-a63f-bd7dc16afc2d',
      '3bbf1ee0-6ce5-5ce4-9e73-d4d7a22fa93c',
      '79f7805d-e32f-5ace-9354-376a1718f04e',
      '7a267bfd-d034-58a6-8ff1-c6a0891b5e3a',
      '1d18b34c-fa33-5157-8cd4-c21ec392964f',
      'deb7b740-c93b-5518-b386-855e018badb0',
      'e6244c5c-5ccb-543a-8199-dabd577aced0',
    ],
  },
  {
    id: 'miao_mainplot',
    name: '🧭 主线推进',
    desc: '主线伏笔 · 大世界运转 · 情之所至',
    enable: [
      '782016bc-779a-5a26-a8f3-a1251fbd2aa6', // 中字数
      '5860abc7-d5e6-567d-8416-fb2bcc358e65', // 动态张弛
      'a2bec3b3-30f5-53dc-aa8c-969a3a0d8149', // 标准推演
      '1d18b34c-fa33-5157-8cd4-c21ec392964f', // 主线伏笔
      '6c72e41f-a1dc-543d-98b1-b6eb8d1ccb23', // 大世界运转与去恋爱脑
      '5d2722e3-7401-4b4d-ba1d-3172948c5bd5', // 情之所至
      'f8a5b31b-0e8e-4960-b9fb-4c0c325277a6', // 铁壁视角隔离
    ],
    enableMatches: ['选-卡面驱动·主线伏笔', '大世界运转', '情之所至'],
    disable: [
      '25a4dac8-efbd-5c6a-97de-f2d15dd87a43',
      '5a10a798-cdfe-5693-93b0-9ea3020a6941',
      '993b2877-0df2-50cc-b8db-26065db0e0bf',
      '87e24c49-9092-58af-a63f-bd7dc16afc2d',
      '79f7805d-e32f-5ace-9354-376a1718f04e',
      '984dc25d-07a9-5727-b49c-ea0d9de92243',
      '7a267bfd-d034-58a6-8ff1-c6a0891b5e3a',
      'deb7b740-c93b-5518-b386-855e018badb0',
      'e6244c5c-5ccb-543a-8199-dabd577aced0',
    ],
  },
  {
    id: 'miao_conflict',
    name: '⚔️ 矛盾挑事',
    desc: '按卡面冲突升级 · 活人反洗白 · 强交锋',
    enable: [
      '782016bc-779a-5a26-a8f3-a1251fbd2aa6', // 中字数
      '5860abc7-d5e6-567d-8416-fb2bcc358e65', // 动态张弛
      'a2bec3b3-30f5-53dc-aa8c-969a3a0d8149', // 标准推演
      'deb7b740-c93b-5518-b386-855e018badb0', // 矛盾挑事
      '12af88e4-078f-5145-a199-7e95468e54a6', // 活人感与反自动健康化
      '5d2722e3-7401-4b4d-ba1d-3172948c5bd5', // 情之所至
      'f8a5b31b-0e8e-4960-b9fb-4c0c325277a6', // 铁壁视角隔离
    ],
    enableMatches: ['选-卡面驱动·矛盾挑事', '活人感与反自动健康化', '情之所至'],
    disable: [
      '25a4dac8-efbd-5c6a-97de-f2d15dd87a43',
      '5a10a798-cdfe-5693-93b0-9ea3020a6941',
      '993b2877-0df2-50cc-b8db-26065db0e0bf',
      '87e24c49-9092-58af-a63f-bd7dc16afc2d',
      '79f7805d-e32f-5ace-9354-376a1718f04e',
      '984dc25d-07a9-5727-b49c-ea0d9de92243',
      '7a267bfd-d034-58a6-8ff1-c6a0891b5e3a',
      '1d18b34c-fa33-5157-8cd4-c21ec392964f',
      'e6244c5c-5ccb-543a-8199-dabd577aced0',
    ],
  },
  {
    id: 'miao_intimate',
    name: '🔥 亲密模式',
    desc: '停驻当下 · 亲密全开 + 3档写实 + 体征栏',
    enable: [
      '5a10a798-cdfe-5693-93b0-9ea3020a6941', // 长字数
      '993b2877-0df2-50cc-b8db-26065db0e0bf', // 慢速聚焦
      '984dc25d-07a9-5727-b49c-ea0d9de92243', // 停驻当下（禁新事件打断）
      'e6244c5c-5ccb-543a-8199-dabd577aced0', // 亲密总开关
      '223e6c64-9c67-5661-a7ff-0b7ab70d90fb', // 3档清晰写实
      '403d9dd6-4546-51f5-9e52-eafea4f0dcfe', // 自然写实直给
      '299b4dea-6878-5823-82f9-59f9238e96c9', // 亲密体征状态栏
      '25d3b7d3-7194-5a82-851e-52a3c3323e30', // 情感场域保护
    ],
    disable: [
      '25a4dac8-efbd-5c6a-97de-f2d15dd87a43',
      '782016bc-779a-5a26-a8f3-a1251fbd2aa6',
      '5860abc7-d5e6-567d-8416-fb2bcc358e65',
      '87e24c49-9092-58af-a63f-bd7dc16afc2d',
      '7a267bfd-d034-58a6-8ff1-c6a0891b5e3a',
      '1d18b34c-fa33-5157-8cd4-c21ec392964f',
      'deb7b740-c93b-5518-b386-855e018badb0',
      '5d2722e3-7401-4b4d-ba1d-3172948c5bd5', // 关禁无故发情避免模型犹豫
      '4225942e-232d-5714-9221-b80779eb2b25',
      '00435d80-34ee-5086-b1e8-488f48e52bb1',
      '499ab900-ddff-5440-8a5a-745068e77186',
    ],
  },
  {
    id: 'miao_lite',
    name: '⚡ 省流快推',
    desc: '短字数 · 明快强推 · 极简推演 · 设定造戏',
    enable: [
      '25a4dac8-efbd-5c6a-97de-f2d15dd87a43',
      '87e24c49-9092-58af-a63f-bd7dc16afc2d',
      '79f7805d-e32f-5ace-9354-376a1718f04e',
      '7a267bfd-d034-58a6-8ff1-c6a0891b5e3a',
    ],
    disable: [
      '782016bc-779a-5a26-a8f3-a1251fbd2aa6',
      '5a10a798-cdfe-5693-93b0-9ea3020a6941',
      '993b2877-0df2-50cc-b8db-26065db0e0bf',
      '5860abc7-d5e6-567d-8416-fb2bcc358e65',
      'a2bec3b3-30f5-53dc-aa8c-969a3a0d8149',
      '984dc25d-07a9-5727-b49c-ea0d9de92243',
      '1d18b34c-fa33-5157-8cd4-c21ec392964f',
      'deb7b740-c93b-5518-b386-855e018badb0',
      'e6244c5c-5ccb-543a-8199-dabd577aced0',
      '299b4dea-6878-5823-82f9-59f9238e96c9',
      '1d7508c8-3599-55d4-9279-b47bb5ec6471',
      'd7cfe34c-6a84-5f2b-8a4c-136a0d43e4af',
      'adc6beb4-4694-5666-a1c6-cbd39677618e',
    ],
  },
];

// 纯透明无背景独立悬浮图标样式（无圆框、无背景色、无边框）
const FAB_HOST_CSS = `
  #lens-float-fab {
    position: fixed !important;
    z-index: 2147483640 !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    background: transparent !important;
    background-color: transparent !important;
    border: none !important;
    outline: none !important;
    border-radius: 0 !important;
    box-shadow: none !important;
    box-sizing: border-box !important;
    min-width: 0 !important;
    min-height: 0 !important;
    padding: 0 !important;
    margin: 0 !important;
    cursor: pointer !important;
    user-select: none !important;
    -webkit-user-select: none !important;
    touch-action: none !important;
    -webkit-tap-highlight-color: transparent !important;
    transition: transform 0.14s ease, opacity 0.18s ease !important;
    overflow: visible !important;
  }
  #lens-float-fab[hidden] { display: none !important; }
  #lens-float-fab:active { transform: scale(0.88) !important; }
  #lens-float-fab .lff-svg {
    width: 100% !important;
    height: 100% !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    pointer-events: none !important;
  }
  #lens-float-fab .lff-svg svg {
    width: 100% !important;
    height: 100% !important;
    display: block !important;
    pointer-events: none !important;
    filter: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.88)) drop-shadow(0 0 6px rgba(183, 158, 255, 0.36)) !important;
  }
  #lens-float-fab .lff-dot {
    position: absolute !important;
    right: -2px !important;
    top: -2px !important;
    min-width: 14px !important;
    height: 14px !important;
    padding: 0 3px !important;
    border-radius: 999px !important;
    border: 1px solid rgba(10, 10, 16, 0.9) !important;
    font-size: 8.5px !important;
    font-weight: 700 !important;
    line-height: 12px !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    pointer-events: none !important;
    box-sizing: border-box !important;
  }
  #lens-float-fab[data-badge="0"] .lff-dot,
  #lens-float-fab[data-think="preset"] .lff-dot {
    display: none !important;
  }
  #lens-float-fab[data-think="forbid"] .lff-dot {
    background: #8668eb !important;
    color: #ffffff !important;
  }
  #lens-float-fab[data-think="allow"] .lff-dot {
    background: #10b981 !important;
    color: #03221a !important;
  }
  #lens-preset-float-win-host {
    position: fixed !important;
    left: var(--pf-vp-left, 0px) !important;
    top: var(--pf-vp-top, 0px) !important;
    width: var(--pf-vp-w, 100vw) !important;
    height: var(--pf-vp-h, 100dvh) !important;
    z-index: 2147483642 !important;
    pointer-events: none !important;
    isolation: isolate !important;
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
    from { opacity: 0.2; transform: scale(0.96); }
    to { opacity: 1; transform: scale(1); }
  }
  /* 关键修复：绝对铺满 visualViewport 宿主容器，Flex 居中 + relative 子窗体，iOS Safari 绝不再向上偏移截断 */
  .veil {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: auto;
    background: rgba(0, 0, 0, 0.58);
    backdrop-filter: blur(5px);
    -webkit-backdrop-filter: blur(5px);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: calc(14px + env(safe-area-inset-top)) 10px calc(14px + env(safe-area-inset-bottom));
  }
  .win {
    position: relative;
    z-index: 3;
    width: min(386px, 100%);
    height: min(630px, 100%);
    max-height: 100%;
    border-radius: 20px;
    background: #111118;
    border: 1px solid rgba(183, 158, 255, 0.28);
    box-shadow: 0 24px 68px rgba(0, 0, 0, 0.88), inset 0 1px 0 rgba(255, 255, 255, 0.08);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    animation: pfPopIn 0.16s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .win.dragged {
    position: fixed;
    max-width: calc(100vw - 16px);
  }

  .head {
    flex: 0 0 auto;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 11px 13px 9px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.09);
    background: #14141e;
    cursor: grab;
    touch-action: none;
    user-select: none;
  }
  .head:active { cursor: grabbing; }
  .head-l { min-width: 0; flex: 1; }
  .head-title {
    font-size: 14px;
    font-weight: 700;
    color: #ffffff;
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .head-sub {
    font-size: 11px;
    color: rgba(182, 184, 208, 0.78);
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
    border: 1px solid rgba(255, 255, 255, 0.14);
    background: rgba(255, 255, 255, 0.07);
    color: #eef0fa;
    font-size: 11px;
    cursor: pointer;
    white-space: nowrap;
  }
  .hbtn:hover { background: rgba(134, 104, 235, 0.26); border-color: rgba(183, 158, 255, 0.46); color: #fff; }
  .xbtn {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    border: 1px solid rgba(255, 255, 255, 0.14);
    background: rgba(255, 255, 255, 0.07);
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
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 3px;
    margin: 8px 12px 6px;
    padding: 3px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.055);
    border: 1px solid rgba(255, 255, 255, 0.08);
  }
  .tab {
    height: 29px;
    padding: 0 4px;
    border: none;
    border-radius: 999px;
    background: transparent;
    color: rgba(196, 198, 220, 0.82);
    font-size: 11.5px;
    font-weight: 500;
    cursor: pointer;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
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
    overflow-x: hidden;
    overscroll-behavior: contain;
    -webkit-overflow-scrolling: touch;
    padding: 3px 12px 18px;
    display: flex;
    flex-direction: column;
    gap: 9px;
  }
  /* 关键修复：禁止 iOS/Safari Flexbox 压缩滚动子项，彻底根治条目分组压扁与文字截断 */
  .scroll > * {
    flex: 0 0 auto;
  }

  .card {
    border-radius: 13px;
    padding: 10px 11px;
    background: rgba(255, 255, 255, 0.042);
    border: 1px solid rgba(255, 255, 255, 0.08);
    display: flex;
    flex-direction: column;
    gap: 7px;
  }
  .card.accent {
    background: linear-gradient(150deg, rgba(134, 104, 235, 0.14), rgba(22, 22, 34, 0.85));
    border-color: rgba(183, 158, 255, 0.32);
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
    color: rgba(176, 178, 204, 0.76);
  }

  /* 第二人称 Airp vs 第三人称小说 大按钮双卡 */
  .dual-mode-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 7px;
  }
  .dual-mode-btn {
    position: relative;
    padding: 9px 10px;
    border-radius: 12px;
    border: 1px solid rgba(255, 255, 255, 0.11);
    background: rgba(255, 255, 255, 0.05);
    text-align: left;
    cursor: pointer;
    display: flex;
    flex-direction: column;
    gap: 3px;
    transition: background 0.14s ease, border-color 0.14s ease;
  }
  .dual-mode-btn:hover { background: rgba(255, 255, 255, 0.09); }
  .dual-mode-btn.active {
    background: linear-gradient(145deg, rgba(134, 104, 235, 0.32), rgba(76, 56, 150, 0.24));
    border-color: rgba(196, 178, 255, 0.78);
    box-shadow: 0 4px 16px rgba(134, 104, 235, 0.22);
  }
  .dm-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 4px;
  }
  .dm-title { font-size: 12.5px; font-weight: 700; color: #ffffff; }
  .dm-tag {
    font-size: 9.5px;
    padding: 1px 5px;
    border-radius: 999px;
    background: #8668eb;
    color: #ffffff;
    font-weight: 600;
  }
  .dm-desc { font-size: 10.5px; color: rgba(206, 208, 228, 0.8); line-height: 1.35; }

  .seg3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 5px; }
  .seg4 { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 5px; }
  .seg-btn {
    height: 30px;
    padding: 0 5px;
    border-radius: 9px;
    border: 1px solid rgba(255, 255, 255, 0.1);
    background: rgba(255, 255, 255, 0.05);
    color: rgba(220, 222, 240, 0.88);
    font-size: 11.5px;
    font-weight: 500;
    cursor: pointer;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .seg-btn.active {
    background: rgba(134, 104, 235, 0.36);
    border-color: rgba(183, 158, 255, 0.68);
    color: #ffffff;
    font-weight: 600;
  }
  .seg-btn.forbid-on {
    background: rgba(244, 63, 94, 0.26);
    border-color: rgba(251, 113, 133, 0.65);
    color: #ffe4e6;
    font-weight: 600;
  }
  .status-line {
    font-size: 10.5px;
    color: rgba(196, 198, 220, 0.8);
    padding: 5px 8px;
    border-radius: 8px;
    background: rgba(0, 0, 0, 0.34);
    line-height: 1.42;
  }

  /* 8款独立悬浮图标选择器 */
  .icon-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 6px;
  }
  .icon-opt {
    padding: 7px 4px 6px;
    border-radius: 11px;
    border: 1px solid rgba(255, 255, 255, 0.09);
    background: rgba(255, 255, 255, 0.04);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    cursor: pointer;
  }
  .icon-opt.active {
    background: rgba(134, 104, 235, 0.24);
    border-color: rgba(196, 178, 255, 0.72);
  }
  .icon-opt-svg { width: 30px; height: 30px; display: flex; align-items: center; justify-content: center; }
  .icon-opt-svg svg { width: 28px; height: 28px; }
  .icon-opt-name { font-size: 10px; color: rgba(226, 228, 244, 0.88); white-space: nowrap; }

  .scheme-list { display: flex; flex-direction: column; gap: 6px; }
  .scheme-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    padding: 7px 9px;
    border-radius: 10px;
    background: rgba(255, 255, 255, 0.048);
    border: 1px solid rgba(255, 255, 255, 0.08);
  }
  .scheme-main { min-width: 0; flex: 1; cursor: pointer; display: flex; flex-direction: column; gap: 2px; }
  .scheme-name { font-size: 12.5px; font-weight: 600; color: #f6f6fc; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .scheme-meta { font-size: 10.5px; color: rgba(176, 178, 202, 0.74); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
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
  .mini-pill.pri { background: rgba(134, 104, 235, 0.32); border-color: rgba(183, 158, 255, 0.56); color: #ffffff; font-weight: 600; }
  .mini-pill.danger { color: #fca5a5; border-color: rgba(248, 113, 113, 0.35); background: rgba(239, 68, 68, 0.12); }
  .save-inline { display: flex; gap: 6px; align-items: center; }

  .scene-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }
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
  .scene-card-d { font-size: 10.5px; color: rgba(188, 190, 212, 0.78); line-height: 1.35; }

  .qgroup { display: flex; flex-direction: column; gap: 5px; }
  .qlabel { font-size: 11px; color: rgba(182, 184, 208, 0.8); font-weight: 600; }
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
  .chip.active { background: #8668eb; border-color: rgba(196, 178, 255, 0.78); color: #ffffff; font-weight: 600; }

  .inp {
    width: 100%;
    height: 33px;
    padding: 0 10px;
    border-radius: 9px;
    border: 1px solid rgba(255, 255, 255, 0.14);
    background: rgba(255, 255, 255, 0.065);
    color: #ffffff;
    font-size: 12.5px;
    outline: none;
  }
  .inp:focus { border-color: rgba(183, 158, 255, 0.65); }

  .grp {
    flex: 0 0 auto;
    border-radius: 12px;
    border: 1px solid rgba(255, 255, 255, 0.09);
    background: rgba(255, 255, 255, 0.03);
    overflow: hidden;
  }
  .grp-head {
    flex: 0 0 auto;
    min-height: 38px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 9px 11px;
    background: rgba(255, 255, 255, 0.045);
    cursor: pointer;
  }
  .grp-name { min-width: 0; flex: 1; font-size: 12.5px; font-weight: 600; color: #f0f0ff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .grp-cnt { font-size: 10.5px; color: rgba(176, 178, 200, 0.74); font-variant-numeric: tabular-nums; flex-shrink: 0; }
  .grp-body { display: flex; flex-direction: column; border-top: 1px solid rgba(255, 255, 255, 0.06); }
  .erow {
    flex: 0 0 auto;
    min-height: 40px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 8px 11px;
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
  .opt-item.active { background: rgba(134, 104, 235, 0.26); border-color: rgba(183, 158, 255, 0.58); color: #ffffff; font-weight: 600; }
  .empty { padding: 18px 10px; text-align: center; color: rgba(176, 178, 202, 0.74); font-size: 12px; line-height: 1.55; }
`;

export function initPresetFloat() {
  const P = getHostWindow();
  const D = P.document;
  if (!P || !D || !D.body) return null;

  const INSTANCE = '__lensPresetFloatV1';
  if (P[INSTANCE] && typeof P[INSTANCE].destroy === 'function') {
    try { P[INSTANCE].destroy(); } catch (_) {}
  }

  const VALID_ICONS = FAB_ICONS.map((x) => x.id);
  const DEFAULT_PREFS = {
    nativeThinkingMode: 'forbid', // 'forbid' | 'preset' | 'allow'
    forbidEffort: 'auto',         // 'auto' | 'none' | 'minimal' | 'low'
    showFab: true,
    fabSize: 42,                  // 34 | 42 | 50
    fabIcon: 'paw',               // paw | star | cat | moon | butterfly | prism | quill | orbit
    fabShowBadge: false,          // 默认关闭「禁」角标，保持纯独立透明图标
  };

  function loadPrefs() {
    try {
      const rawV3 = P.localStorage.getItem(PREFS_KEY);
      const raw = rawV3 || P.localStorage.getItem(LEGACY_PREFS_KEY_V2) || P.localStorage.getItem(LEGACY_PREFS_KEY);
      if (!raw) return Object.assign({}, DEFAULT_PREFS);
      const p = JSON.parse(raw);
      return {
        nativeThinkingMode: ['forbid', 'preset', 'allow'].includes(p.nativeThinkingMode) ? p.nativeThinkingMode : 'forbid',
        forbidEffort: ['auto', 'none', 'minimal', 'low'].includes(p.forbidEffort) ? p.forbidEffort : 'auto',
        showFab: p.showFab !== false,
        fabSize: [34, 42, 50].includes(Number(p.fabSize)) ? Number(p.fabSize) : 42,
        fabIcon: (rawV3 && VALID_ICONS.includes(p.fabIcon)) ? p.fabIcon : 'paw',
        fabShowBadge: p.fabShowBadge === true,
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
  let preloaderGone = false;
  let winTab = 'quick';       // 'quick' | 'entries' | 'presets'
  let entryFilter = 'all';    // 'all' | 'on'
  let searchKw = '';
  let collapsedGroups = new Set();
  let entriesCollapseInitedFor = '';
  let saveInputOpen = false;
  let saveNameDraft = '';
  let winPos = null;          // { left, top } only after user drags
  let lastInterceptInfo = '';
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

  function fitModalViewport() {
    if (!modalHost) return;
    const v = P.visualViewport;
    const w = Math.round((v && v.width) || P.innerWidth || D.documentElement.clientWidth || 390);
    const h = Math.round((v && v.height) || P.innerHeight || D.documentElement.clientHeight || 700);
    const ox = Math.round((v && v.offsetLeft) || 0);
    const oy = Math.round((v && v.offsetTop) || 0);
    modalHost.style.setProperty('--pf-vp-w', `${w}px`);
    modalHost.style.setProperty('--pf-vp-h', `${h}px`);
    modalHost.style.setProperty('--pf-vp-left', `${ox}px`);
    modalHost.style.setProperty('--pf-vp-top', `${oy}px`);
  }

  // =========================================================================
  // 1. 护航引擎（卡原生思考 + 防路由 + 输入转义 + 流式防截断）
  // =========================================================================
  const escort = createEscortGuard();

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

    const curPresetName = getCurrentPresetName();
    const isMiao = /喵/.test(curPresetName)
      || items.some((x) => x.id === 'e6244c5c-5ccb-543a-8199-dabd577aced0' || x.id === '7a267bfd-d034-58a6-8ff1-c6a0891b5e3a' || x.name.includes('选-字数·中') || x.name.includes('选-卡面驱动') || x.name.includes('卡原生思考·系统锁'));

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

  function applyBatchChanges(items, toEnableIds, toDisableIds, toEnableMatches = [], toDisableMatches = []) {
    let changed = 0;
    const enableSet = new Set(toEnableIds || []);
    const disableSet = new Set(toDisableIds || []);
    for (const it of items) {
      const hitEnable = enableSet.has(it.id) || toEnableMatches.some((m) => m && it.name.includes(m));
      const hitDisable = !hitEnable && (disableSet.has(it.id) || toDisableMatches.some((m) => m && it.name.includes(m)));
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

  function detectDualRpMode(items) {
    const pov2 = findItem(items, 'a3929f59-e97a-57f6-b8f3-304b1a49b320', '选-人称·第二人称');
    const pov3 = findItem(items, '70b70790-2091-5236-854d-23551c12ef5b', '选-人称·第三人称');
    const noSteal = findItem(items, '94a4bf1f-08e9-51eb-9fa0-073096608132', '选-抢话·绝对不抢话');
    const novelFlow = findItem(items, '6ee3fe94-8dd3-570b-8c86-599c4f92f25a', '选-抢话·小说流梦境转述全演')
      || findItem(items, 'be3aedf4-77d6-585c-9655-aaf0987e2ae7', '选-抢话·小说流无纲')
      || findItem(items, 'aba32a80-ff82-5432-b724-4270e86869f5', '选-抢话·小说流无缝');
    if (pov2 && pov2.enabled && noSteal && noSteal.enabled) return 'airp';
    if (pov3 && pov3.enabled && novelFlow && novelFlow.enabled) return 'novel';
    return '';
  }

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
      nativeThinkingMode: escort.getPrefs().nativeThinkingMode,
      forbidEffort: escort.getPrefs().forbidEffort,
      escortPatch: escort.getPrefs(),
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
    if (scheme.escortPatch && typeof scheme.escortPatch === 'object') {
      escort.setPrefs(scheme.escortPatch);
    } else {
      const epPatch = {};
      if (['forbid', 'preset', 'allow'].includes(scheme.nativeThinkingMode)) epPatch.nativeThinkingMode = scheme.nativeThinkingMode;
      if (['auto', 'none', 'minimal', 'low'].includes(scheme.forbidEffort)) epPatch.forbidEffort = scheme.forbidEffort;
      if (Object.keys(epPatch).length) escort.setPrefs(epPatch);
    }
    savePrefs();
    notify(`已载入方案「${scheme.name}」（切换 ${changed} 项）`, 'success');
    P.setTimeout(() => paintModal(), 80);
  }

  // =========================================================================
  // 3. 挂载纯透明无底框独立悬浮图标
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
  fabBtn.innerHTML = '<span class="lff-svg"></span><span class="lff-dot">禁</span>';
  D.body.appendChild(fabBtn);

  let renderedFabIconId = '';
  function syncFabAppearance() {
    if (!fabBtn) return;
    const sz = prefs.fabSize || 42;
    fabBtn.style.width = `${sz}px`;
    fabBtn.style.height = `${sz}px`;
    let preVisible = false;
    if (!preloaderGone) {
      const pre = D.getElementById('preloader');
      preVisible = Boolean(pre && P.getComputedStyle && P.getComputedStyle(pre).display !== 'none');
      if (!preVisible) preloaderGone = true;
    }
    fabBtn.hidden = !prefs.showFab || winOpen || preVisible;
    const ep = escort.getPrefs();
    fabBtn.setAttribute('data-think', ep.enabled ? ep.nativeThinkingMode : 'preset');
    fabBtn.setAttribute('data-badge', prefs.fabShowBadge ? '1' : '0');

    const iconObj = FAB_ICONS.find((x) => x.id === prefs.fabIcon) || FAB_ICONS[0];
    if (renderedFabIconId !== iconObj.id) {
      renderedFabIconId = iconObj.id;
      const svgBox = fabBtn.querySelector('.lff-svg');
      if (svgBox) svgBox.innerHTML = iconObj.svg;
    }

    const dot = fabBtn.querySelector('.lff-dot');
    if (dot) {
      dot.textContent = ep.nativeThinkingMode === 'forbid' ? '禁' : (ep.nativeThinkingMode === 'allow' ? '思' : '');
    }
    const vh = (P.visualViewport && P.visualViewport.height) || P.innerHeight || 700;
    const topPx = Math.round(Math.max(54, Math.min(vh - sz - 80, (vh * fabPos.topPct) / 100)));
    fabBtn.style.top = `${topPx}px`;
    if (fabPos.side === 'left') {
      fabBtn.style.left = '8px';
      fabBtn.style.right = 'auto';
    } else {
      fabBtn.style.right = '8px';
      fabBtn.style.left = 'auto';
    }
  }

  let fabDrag = null;
  fabBtn.addEventListener('pointerdown', (e) => {
    const rect = fabBtn.getBoundingClientRect();
    fabDrag = { pid: e.pointerId, startX: e.clientX, startY: e.clientY, origL: rect.left, origT: rect.top, moved: false };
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
    const sz = prefs.fabSize || 42;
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
  // 4. 悬浮窗主体渲染（visualViewport 严格居中，彻底修复显示不全）
  // =========================================================================
  function closeWindow() {
    winOpen = false;
    winPos = null;
    if (modalSr) unregisterShadowRoot(modalSr);
    if (modalHost) { modalHost.remove(); modalHost = null; modalSr = null; }
    syncFabAppearance();
  }

  function openWindow(tab) {
    if (tab && ['quick', 'entries', 'presets', 'escort'].includes(tab)) winTab = tab;
    winPos = null;
    if (!modalHost) {
      modalHost = D.createElement('div');
      modalHost.id = 'lens-preset-float-win-host';
      D.body.appendChild(modalHost);
      modalSr = modalHost.attachShadow({ mode: 'open' });
      registerShadowRoot(modalSr);
    }
    winOpen = true;
    fitModalViewport();
    syncFabAppearance();
    paintModal();
  }

  function paintModal() {
    if (!winOpen || !modalSr || dead) return;
    fitModalViewport();
    const prevScroll = modalSr.querySelector('.scroll') ? modalSr.querySelector('.scroll').scrollTop : 0;

    const { items, groups, isMiao, curPresetName } = readPresetData();
    const enabledCnt = items.filter((x) => x.enabled).length;
    const sel = getPresetSelect();
    const presetOpts = sel ? Array.from(sel.options).filter((o) => o.value || o.textContent.trim()) : [];
    const thinkLabelMap = { forbid: '禁止原生思考', preset: '跟随预设', allow: '允许原生思考' };
    const curDualMode = detectDualRpMode(items);

    let bodyHtml = '';

    if (winTab === 'quick') {
      // 1) 一键切换：第二人称 Airp vs 第三人称小说
      const dualModeCard = `
        <div class="card accent">
          <div class="sec-row">
            <span class="sec-title">🎭 游玩视角一键切换</span>
            <span class="sec-sub">${curDualMode === 'airp' ? '当前：第二人称 Airp' : (curDualMode === 'novel' ? '当前：第三人称小说' : '自定义组合')}</span>
          </div>
          <div class="dual-mode-grid">
            <button type="button" class="dual-mode-btn ${curDualMode === 'airp' ? 'active' : ''}" data-dual-mode="airp">
              <div class="dm-top">
                <span class="dm-title">💬 第二人称 Airp</span>
                ${curDualMode === 'airp' ? '<span class="dm-tag">生效</span>' : ''}
              </div>
              <div class="dm-desc">用「你」· 不抢话 · 不扮演 User</div>
            </button>
            <button type="button" class="dual-mode-btn ${curDualMode === 'novel' ? 'active' : ''}" data-dual-mode="novel">
              <div class="dm-top">
                <span class="dm-title">📖 第三人称小说</span>
                ${curDualMode === 'novel' ? '<span class="dm-tag">生效</span>' : ''}
              </div>
              <div class="dm-desc">用「他/她」· 抢话承接 · 扮演 User</div>
            </button>
          </div>
        </div>
      `;

      // 2) 护航状态速览条（点击直达 🛡️ 护航页）
      const epNow = escort.getPrefs();
      const activeGuardCnt = escort.getActiveCount();
      const guardSummary = !epNow.enabled
        ? '护航总开关已关闭（直通）'
        : [
            epNow.nativeThinkingMode === 'forbid' ? '禁原生思考' : (epNow.nativeThinkingMode === 'allow' ? '允许思考' : ''),
            epNow.routingLevel === 'demote' ? '防路由2档' : (epNow.routingLevel === 'clean' ? '防路由1档' : ''),
            epNow.escapeMode !== 'off' ? ({ compact: '四档转义', json_escape: '一档转义', broken_bar: '断词转义' }[epNow.escapeMode] || '转义开') : '',
            epNow.antiTruncMode === 'boost' ? '防截断加强' : (epNow.antiTruncMode === 'standard' ? '流式防截断' : ''),
          ].filter(Boolean).join(' · ') || '全部直通';
      const thinkCard = `
        <button type="button" class="opt-item ${activeGuardCnt ? 'active' : ''}" id="pf-jump-escort" style="padding:8px 11px;">
          <span style="display:flex;align-items:center;gap:6px;font-size:12px;">
            <span>🛡️ 护航${activeGuardCnt ? '·' + activeGuardCnt : ''}</span>
            <span style="font-size:11px;font-weight:400;opacity:0.86;overflow:hidden;text-overflow:ellipsis;">${escHtml(guardSummary)}</span>
          </span>
          <span style="font-size:11px;opacity:0.82;flex-shrink:0;">设置 ›</span>
        </button>
      `;

      // 3) 我的自定义方案
      const schemesCard = `
        <div class="card">
          <div class="sec-row">
            <span class="sec-title">💾 我的自定义方案 (${customSchemes.length})</span>
            <button type="button" class="mini-pill pri" id="pf-save-toggle">${saveInputOpen ? '收起' : '+ 保存当前设置'}</button>
          </div>
          ${saveInputOpen ? `
            <div class="save-inline">
              <input class="inp" id="pf-save-name" type="text" placeholder="方案名（如：Airp日常 / 深夜小说）…" value="${escHtml(saveNameDraft)}">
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
                    <button type="button" class="mini-pill" data-ow-scheme="${escHtml(s.id)}" title="用当前设置覆盖">覆盖</button>
                    <button type="button" class="mini-pill danger" data-del-scheme="${escHtml(s.id)}" title="删除">删</button>
                  </div>
                </div>
              `).join('')}
            </div>
          ` : '<div class="empty" style="padding:8px 6px;">调好视角、开关与原生思考后，点右上角「+ 保存当前设置」即可随时一键切回。</div>'}
        </div>
      `;

      // 4) 喵预设专属快速切换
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
              <span class="sec-sub">保留当前人称/抢话</span>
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
      }

      bodyHtml = dualModeCard + thinkCard + schemesCard + miaoCard;
    } else if (winTab === 'entries') {
      if (groups.length > 4 && entriesCollapseInitedFor !== curPresetName) {
        entriesCollapseInitedFor = curPresetName;
        collapsedGroups = new Set(groups.map((g) => g.id));
      }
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
          <div class="sec-row">
            <span class="sec-title">✨ 悬浮图标样式（纯透明无底框）</span>
            <span class="sec-sub">点选即刻更换</span>
          </div>
          <div class="icon-grid">
            ${FAB_ICONS.map((ic) => `
              <button type="button" class="icon-opt ${prefs.fabIcon === ic.id ? 'active' : ''}" data-fab-icon="${ic.id}">
                <span class="icon-opt-svg">${ic.svg}</span>
                <span class="icon-opt-name">${escHtml(ic.name)}</span>
              </button>
            `).join('')}
          </div>
          <div class="sec-row" style="margin-top:2px;">
            <span class="sec-sub">图标大小</span>
            <div class="chips">
              ${[[34, '小'], [42, '中'], [50, '大']].map(([sz, lbl]) => `
                <button type="button" class="chip ${prefs.fabSize === sz ? 'active' : ''}" data-fab-sz="${sz}">${lbl}</button>
              `).join('')}
            </div>
          </div>
          <div class="sec-row">
            <span style="font-size:12px;">显示独立悬浮图标</span>
            <button type="button" class="sw ${prefs.showFab ? 'on' : ''}" id="pf-sw-fab"></button>
          </div>
          <div class="sec-row">
            <span style="font-size:12px;">图标右上角显示「禁/思」微标</span>
            <button type="button" class="sw ${prefs.fabShowBadge ? 'on' : ''}" id="pf-sw-badge"></button>
          </div>
        </div>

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
      `;
    } else if (winTab === 'escort') {
      const ep = escort.getPrefs();
      const ttLive = escort.isStandaloneTwintailActive();
      const logs = escort.getRecentLogs();

      bodyHtml = `
        <div class="card accent">
          <div class="sec-row">
            <span class="sec-title">🛡️ 护航总开关（卡思考 · 防路由 · 转义 · 防截断）</span>
            <button type="button" class="sw ${ep.enabled ? 'on' : ''}" id="ef-sw-enable" aria-label="护航总开关"></button>
          </div>
          ${ttLive ? `
            <div class="sec-row" style="padding-top:2px;">
              <span class="sec-sub" style="color:#fde68a;">检测到独立版「双马尾插件」正在运行 · 自动让位防重复处理</span>
              <button type="button" class="sw ${ep.yieldToTwintail ? 'on' : ''}" id="ef-sw-yield" aria-label="双马尾共存让位"></button>
            </div>
          ` : ''}
          <div class="scene-grid">
            ${ESCORT_PROFILES.map((pr) => `
              <button type="button" class="scene-card" data-ef-prof="${pr.id}">
                <div class="scene-card-t">${escHtml(pr.name)}</div>
                <div class="scene-card-d">${escHtml(pr.desc)}</div>
              </button>
            `).join('')}
          </div>
        </div>

        <div class="card">
          <div class="sec-row">
            <span class="sec-title">🧠 1 · 卡掉思维链 / 原生思考</span>
            <span class="sec-sub">${escHtml(thinkLabelMap[ep.nativeThinkingMode])}</span>
          </div>
          <div class="seg3">
            <button type="button" class="seg-btn ${ep.nativeThinkingMode === 'forbid' ? 'forbid-on' : ''}" data-ef-tmode="forbid">🚫 禁止思考</button>
            <button type="button" class="seg-btn ${ep.nativeThinkingMode === 'preset' ? 'active' : ''}" data-ef-tmode="preset">跟随预设</button>
            <button type="button" class="seg-btn ${ep.nativeThinkingMode === 'allow' ? 'active' : ''}" data-ef-tmode="allow">允许思考</button>
          </div>
          ${ep.nativeThinkingMode === 'forbid' ? `
            <div class="sec-row"><span class="sec-sub">禁止强度 (reasoning_effort)</span></div>
            <div class="seg4">
              ${[['auto', '自动(推荐)'], ['none', 'none'], ['minimal', 'minimal'], ['low', 'low']].map(([v, l]) => `
                <button type="button" class="seg-btn ${ep.forbidEffort === v ? 'active' : ''}" data-ef-teff="${v}">${l}</button>
              `).join('')}
            </div>
          ` : (ep.nativeThinkingMode === 'allow' ? `
            <div class="sec-row"><span class="sec-sub">允许思考算力档位</span></div>
            <div class="seg4">
              ${[['auto', '自动'], ['low', '低'], ['medium', '中'], ['high', '高']].map(([v, l]) => `
                <button type="button" class="seg-btn ${ep.allowThinkingLevel === v ? 'active' : ''}" data-ef-alevel="${v}">${l}</button>
              `).join('')}
            </div>
          ` : '')}
          <div class="sec-row" style="margin-top:2px;">
            <span class="sec-sub">会话盐 (Session-ID)</span>
            <div class="chips">
              ${[['off', '关'], ['fixed', '固定(保缓存)'], ['random', '随机']].map(([v, l]) => `
                <button type="button" class="chip ${ep.sessionSaltMode === v ? 'active' : ''}" data-ef-salt="${v}">${l}</button>
              `).join('')}
            </div>
          </div>
        </div>

        <div class="card">
          <div class="sec-row">
            <span class="sec-title">🧭 2 · 防路由 & 破甲温和化</span>
            <span class="sec-sub">${ep.routingLevel === 'demote' ? '2档(降权)' : (ep.routingLevel === 'clean' ? '1档(清洗)' : '已关')}</span>
          </div>
          <div class="seg3">
            <button type="button" class="seg-btn ${ep.routingLevel === 'off' ? 'active' : ''}" data-ef-route="off">关闭</button>
            <button type="button" class="seg-btn ${ep.routingLevel === 'clean' ? 'active' : ''}" data-ef-route="clean">1档·特征清洗</button>
            <button type="button" class="seg-btn ${ep.routingLevel === 'demote' ? 'active' : ''}" data-ef-route="demote">2档·System降权</button>
          </div>
          <div class="sec-row" style="margin-top:2px;">
            <span style="font-size:12px;">破甲去引信（+419 过激越狱词温和改写）</span>
            <button type="button" class="sw ${ep.cleanJailbreak ? 'on' : ''}" id="ef-sw-jb"></button>
          </div>
        </div>

        <div class="card">
          <div class="sec-row">
            <span class="sec-title">🔐 3 · 输入转义（输出端流式自动还原）</span>
            <span class="sec-sub">${{ off: '关闭', compact: '四档码点', json_escape: '一档\\u', broken_bar: '二档断词' }[ep.escapeMode]}</span>
          </div>
          <div class="seg4">
            ${[['off', '关闭'], ['compact', '四档 ⟦U⟧'], ['json_escape', '一档 \\u'], ['broken_bar', '二档 ¦']].map(([v, l]) => `
              <button type="button" class="seg-btn ${ep.escapeMode === v ? 'active' : ''}" data-ef-esc="${v}">${l}</button>
            `).join('')}
          </div>
          ${ep.escapeMode !== 'off' ? `
            <div class="chips" style="margin-top:2px;">
              <button type="button" class="chip ${ep.escapeScopeTurn ? 'active' : ''}" data-ef-esctog="escapeScopeTurn">本轮输入</button>
              <button type="button" class="chip ${ep.escapeScopeHistory ? 'active' : ''}" data-ef-esctog="escapeScopeHistory">聊天历史</button>
              <button type="button" class="chip ${ep.escapeScopeWorld ? 'active' : ''}" data-ef-esctog="escapeScopeWorld">世界书/系统</button>
              <button type="button" class="chip ${ep.escapeFullTextTurn ? 'active' : ''}" data-ef-esctog="escapeFullTextTurn">本轮全文转义</button>
            </div>
            <div class="status-line">
              ${ep.escapeFullTextTurn ? '本轮输入全文转义，历史/系统仅转义高危词；AI 回复会在流式传输时实时还原为正常中文。' : '仅精准转义高危敏感词（省 Token），并在流式输出端自动还原无残留。'}
            </div>
          ` : ''}
        </div>

        <div class="card">
          <div class="sec-row">
            <span class="sec-title">🛡️ 4 · 流式防截断 & 断流保护</span>
            <span class="sec-sub">${ep.antiTruncMode === 'boost' ? '加强校验' : (ep.antiTruncMode === 'standard' ? '标准保活' : '已关')}</span>
          </div>
          <div class="seg3">
            <button type="button" class="seg-btn ${ep.antiTruncMode === 'off' ? 'active' : ''}" data-ef-trunc="off">关闭</button>
            <button type="button" class="seg-btn ${ep.antiTruncMode === 'standard' ? 'active' : ''}" data-ef-trunc="standard">标准·流式保活</button>
            <button type="button" class="seg-btn ${ep.antiTruncMode === 'boost' ? 'active' : ''}" data-ef-trunc="boost">加强·尾置校验</button>
          </div>
          <div class="sec-row" style="margin-top:2px;">
            <span class="sec-sub">断流超时止损</span>
            <div class="chips">
              ${[[0, '关'], [120, '120s'], [180, '180s'], [300, '300s']].map(([v, l]) => `
                <button type="button" class="chip ${Number(ep.idleTimeoutSec) === v ? 'active' : ''}" data-ef-idle="${v}">${l}</button>
              `).join('')}
            </div>
          </div>
          <div class="status-line">
            ${ep.antiTruncMode === 'boost'
              ? '加强模式：引导模型末尾输出 <xxs_postscript> 完整性校验锚点并在流式输出端零闪烁自动剥离，同时开启 15s SSE 心跳保活。'
              : (ep.antiTruncMode === 'standard'
                ? '标准模式：开启 15s SSE 注释心跳保活 + 收到结束信号 4s 优雅收尾 + 异常断流残帧抢救。'
                : '防截断已关闭。')}
          </div>
        </div>

        <div class="card">
          <div class="sec-row">
            <span class="sec-title">📊 最近护航生效日志</span>
            <span class="sec-sub">最多留存 5 条</span>
          </div>
          <div class="status-line">
            ${logs.length
              ? logs.map((l) => `<div>✅ ${escHtml(l)}</div>`).join('')
              : '尚未拦截到对话请求——发一条消息后，这里会实时显示生效的护航项目。'}
          </div>
        </div>
      `;
    }

    const dragClass = winPos ? 'dragged' : '';
    const posStyle = winPos ? `left:${winPos.left}px;top:${winPos.top}px;` : '';
    modalSr.innerHTML = `
      <style>${PANEL_SHADOW_CSS}</style>
      <div class="veil" id="pf-veil">
        <section class="win ${dragClass}" id="pf-win" role="dialog" aria-label="透镜预设悬浮窗" style="${posStyle}">
          <div class="head" id="pf-drag">
            <div class="head-l">
              <div class="head-title"><span>✦ 透镜预设 &amp; 护航悬浮窗</span></div>
              <div class="head-sub">${escHtml(curPresetName)} · 已开 ${enabledCnt}/${items.length}</div>
            </div>
            <div class="head-r">
              <button type="button" class="hbtn" id="pf-native">原生页 ›</button>
              <button type="button" class="xbtn" id="pf-close" aria-label="关闭">×</button>
            </div>
          </div>
          <div class="tabs">
            <button type="button" class="tab ${winTab === 'quick' ? 'active' : ''}" data-tab="quick">⚡ 快捷</button>
            <button type="button" class="tab ${winTab === 'entries' ? 'active' : ''}" data-tab="entries">📋 条目</button>
            <button type="button" class="tab ${winTab === 'presets' ? 'active' : ''}" data-tab="presets">✨ 预设</button>
            <button type="button" class="tab ${winTab === 'escort' ? 'active' : ''}" data-tab="escort">🛡️ 护航${escort.getActiveCount() ? '·' + escort.getActiveCount() : ''}</button>
          </div>
          <div class="scroll">${bodyHtml}</div>
        </section>
      </div>
    `;

    const newScroll = modalSr.querySelector('.scroll');
    if (newScroll && prevScroll) newScroll.scrollTop = prevScroll;

    // 标题栏拖动（仅在拖动位移 > 6px 后转为 fixed；双击复位居中）
    const dragHandle = modalSr.querySelector('#pf-drag');
    const winEl = modalSr.querySelector('#pf-win');
    if (dragHandle && winEl) {
      dragHandle.addEventListener('dblclick', () => {
        winPos = null;
        paintModal();
      });
      dragHandle.addEventListener('pointerdown', (e) => {
        if (e.target && e.target.closest && e.target.closest('button')) return;
        const rect = winEl.getBoundingClientRect();
        const sx = e.clientX, sy = e.clientY, ol = rect.left, ot = rect.top;
        let moved = false;
        const onMove = (mv) => {
          const dx = mv.clientX - sx;
          const dy = mv.clientY - sy;
          if (!moved && Math.hypot(dx, dy) < 6) return;
          moved = true;
          winEl.classList.add('dragged');
          const vw = P.innerWidth || 390, vh = P.innerHeight || 700;
          const nl = Math.max(8, Math.min(vw - rect.width - 8, ol + dx));
          const nt = Math.max(12, Math.min(vh - 80, ot + dy));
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

    // 一键切换：第二人称 Airp vs 第三人称小说
    modalSr.querySelectorAll('[data-dual-mode]').forEach((b) => {
      b.addEventListener('click', () => {
        const modeKey = b.getAttribute('data-dual-mode');
        const cfg = DUAL_RP_MODES[modeKey];
        if (!cfg) return;
        const hasAnyTarget = items.some((it) => cfg.enable.includes(it.id) || cfg.enableMatches.some((m) => it.name.includes(m)));
        if (!hasAnyTarget) {
          notify('当前预设中未找到「选-人称 / 选-抢话」条目（请先切至喵预设）', 'warning');
          return;
        }
        applyBatchChanges(items, cfg.enable, cfg.disable, cfg.enableMatches, cfg.disableMatches);
        notify(`已切换为「${cfg.label}」：${cfg.desc}`, 'success');
        P.setTimeout(() => paintModal(), 70);
      });
    });

    const jumpEscort = modalSr.querySelector('#pf-jump-escort');
    if (jumpEscort) {
      jumpEscort.addEventListener('click', () => { winTab = 'escort'; paintModal(); });
    }
    const efEnable = modalSr.querySelector('#ef-sw-enable');
    if (efEnable) {
      efEnable.addEventListener('click', () => {
        const next = !escort.getPrefs().enabled;
        escort.setPrefs({ enabled: next });
        syncFabAppearance();
        notify(next ? '护航总开关已开启' : '护航总开关已关闭（请求完全直通）', 'info');
        paintModal();
      });
    }
    const efYield = modalSr.querySelector('#ef-sw-yield');
    if (efYield) {
      efYield.addEventListener('click', () => {
        escort.setPrefs({ yieldToTwintail: !escort.getPrefs().yieldToTwintail });
        paintModal();
      });
    }
    modalSr.querySelectorAll('[data-ef-prof]').forEach((b) => {
      b.addEventListener('click', () => {
        const pr = escort.applyProfile(b.getAttribute('data-ef-prof'));
        syncFabAppearance();
        if (pr) notify(`已套用护航档位：${pr.name}`, 'success');
        paintModal();
      });
    });
    modalSr.querySelectorAll('[data-ef-tmode]').forEach((b) => {
      b.addEventListener('click', () => {
        const v = b.getAttribute('data-ef-tmode');
        escort.setPrefs({ nativeThinkingMode: v });
        syncFabAppearance();
        notify(`原生思考已设为：${thinkLabelMap[v]}`, 'info');
        paintModal();
      });
    });
    modalSr.querySelectorAll('[data-ef-teff]').forEach((b) => {
      b.addEventListener('click', () => { escort.setPrefs({ forbidEffort: b.getAttribute('data-ef-teff') }); paintModal(); });
    });
    modalSr.querySelectorAll('[data-ef-alevel]').forEach((b) => {
      b.addEventListener('click', () => { escort.setPrefs({ allowThinkingLevel: b.getAttribute('data-ef-alevel') }); paintModal(); });
    });
    modalSr.querySelectorAll('[data-ef-salt]').forEach((b) => {
      b.addEventListener('click', () => { escort.setPrefs({ sessionSaltMode: b.getAttribute('data-ef-salt') }); paintModal(); });
    });
    modalSr.querySelectorAll('[data-ef-route]').forEach((b) => {
      b.addEventListener('click', () => { escort.setPrefs({ routingLevel: b.getAttribute('data-ef-route') }); paintModal(); });
    });
    const efJb = modalSr.querySelector('#ef-sw-jb');
    if (efJb) {
      efJb.addEventListener('click', () => { escort.setPrefs({ cleanJailbreak: !escort.getPrefs().cleanJailbreak }); paintModal(); });
    }
    modalSr.querySelectorAll('[data-ef-esc]').forEach((b) => {
      b.addEventListener('click', () => { escort.setPrefs({ escapeMode: b.getAttribute('data-ef-esc') }); paintModal(); });
    });
    modalSr.querySelectorAll('[data-ef-esctog]').forEach((b) => {
      b.addEventListener('click', () => {
        const k = b.getAttribute('data-ef-esctog');
        const cur = escort.getPrefs();
        escort.setPrefs({ [k]: !cur[k] });
        paintModal();
      });
    });
    modalSr.querySelectorAll('[data-ef-trunc]').forEach((b) => {
      b.addEventListener('click', () => { escort.setPrefs({ antiTruncMode: b.getAttribute('data-ef-trunc') }); paintModal(); });
    });
    modalSr.querySelectorAll('[data-ef-idle]').forEach((b) => {
      b.addEventListener('click', () => { escort.setPrefs({ idleTimeoutSec: Number(b.getAttribute('data-ef-idle')) || 0 }); paintModal(); });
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
        if (sc) { captureCurrentScheme(sc.name, sc.id); paintModal(); }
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

    modalSr.querySelectorAll('[data-miao-scene]').forEach((b) => {
      b.addEventListener('click', () => {
        const sc = MIAO_BUILTIN_SCENES.find((x) => x.id === b.getAttribute('data-miao-scene'));
        if (!sc) return;
        const cnt = applyBatchChanges(items, sc.enable, sc.disable, sc.enableMatches || []);
        notify(`已切换至喵场景「${sc.name}」（变动 ${cnt} 项）`, 'success');
        P.setTimeout(() => paintModal(), 80);
      });
    });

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

    modalSr.querySelectorAll('[data-mtog]').forEach((b) => {
      b.addEventListener('click', () => {
        const tg = MIAO_TOGGLES[Number(b.getAttribute('data-mtog'))];
        if (!tg) return;
        const it = findItem(items, tg.id, tg.match);
        if (it) { setPromptItemEnabled(it, !it.enabled); P.setTimeout(() => paintModal(), 60); }
      });
    });

    modalSr.querySelectorAll('[data-mstyle]').forEach((b) => {
      b.addEventListener('click', () => {
        const val = b.getAttribute('data-mstyle');
        if (val === '__none__') applyBatchChanges(items, [], MIAO_STYLES.map((x) => x.id));
        else {
          const st = MIAO_STYLES[Number(val)];
          if (st) applyExclusiveOption(items, MIAO_STYLES, st, true);
        }
        P.setTimeout(() => paintModal(), 60);
      });
    });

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
        if (it) { setPromptItemEnabled(it, !it.enabled); P.setTimeout(() => paintModal(), 60); }
      });
    });
    modalSr.querySelectorAll('[data-pick-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        triggerSTSelect(sel, btn.getAttribute('data-pick-preset'));
        notify('已切换对话预设', 'success');
        P.setTimeout(() => paintModal(), 260);
      });
    });

    // 图标与外观绑定
    modalSr.querySelectorAll('[data-fab-icon]').forEach((b) => {
      b.addEventListener('click', () => {
        prefs.fabIcon = b.getAttribute('data-fab-icon');
        savePrefs();
        paintModal();
      });
    });
    modalSr.querySelectorAll('[data-fab-sz]').forEach((b) => {
      b.addEventListener('click', () => {
        prefs.fabSize = Number(b.getAttribute('data-fab-sz'));
        savePrefs();
        paintModal();
      });
    });
    const swFab = modalSr.querySelector('#pf-sw-fab');
    if (swFab) swFab.addEventListener('click', () => { prefs.showFab = !prefs.showFab; savePrefs(); paintModal(); });
    const swBadge = modalSr.querySelector('#pf-sw-badge');
    if (swBadge) swBadge.addEventListener('click', () => { prefs.fabShowBadge = !prefs.fabShowBadge; savePrefs(); paintModal(); });
  }

  function mountExtMenuEntry() {
    if (dead || D.getElementById('lens-preset-float-ext-btn')) return;
    const menu = D.querySelector('#extensionsMenu');
    if (!menu) return;
    const item = D.createElement('div');
    item.id = 'lens-preset-float-ext-btn';
    item.className = 'list-group-item flex-container flexGap5';
    item.tabIndex = 0;
    item.setAttribute('role', 'button');
    item.innerHTML = '<span style="font-size:15px;width:20px;text-align:center;color:#b79eff;">⚡</span><span>预设快切 &amp; 护航悬浮窗</span>';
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

  const onViewport = () => {
    if (dead) return;
    fitModalViewport();
    syncFabAppearance();
  };
  const onKeyDown = (e) => { if (e.key === 'Escape' && winOpen) closeWindow(); };
  P.addEventListener('resize', onViewport);
  P.addEventListener('orientationchange', onViewport);
  if (P.visualViewport) {
    P.visualViewport.addEventListener('resize', onViewport);
    P.visualViewport.addEventListener('scroll', onViewport);
  }
  D.addEventListener('keydown', onKeyDown);
  const timerId = P.setInterval(() => {
    if (dead || D.hidden) return;
    mountExtMenuEntry();
    if (!preloaderGone) syncFabAppearance();
  }, 4000);

  function destroy() {
    if (dead) return;
    dead = true;
    P.clearInterval(timerId);
    P.removeEventListener('resize', onViewport);
    P.removeEventListener('orientationchange', onViewport);
    if (P.visualViewport) {
      P.visualViewport.removeEventListener('resize', onViewport);
      P.visualViewport.removeEventListener('scroll', onViewport);
    }
    D.removeEventListener('keydown', onKeyDown);
    escort.uninstall();
    closeWindow();
    fabBtn.remove();
    fabStyleEl.remove();
    const extBtn = D.getElementById('lens-preset-float-ext-btn');
    if (extBtn) extBtn.remove();
    if (P[INSTANCE] && P[INSTANCE].destroy === destroy) delete P[INSTANCE];
  }

  syncFabAppearance();
  mountExtMenuEntry();

  const api = { destroy, open: openWindow, close: closeWindow, getPrefs: () => Object.assign({}, prefs) };
  P[INSTANCE] = api;
  return api;
}
