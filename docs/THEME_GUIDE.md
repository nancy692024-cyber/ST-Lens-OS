# ✦ Lens OS（透镜前端重构插件）美化与皮肤开发文档（发给 AI 专用）

> **使用说明**：请直接把本完整文档发送给任意 AI（如 Gemini / ChatGPT / Claude / DeepSeek），并在末尾补充你想要的风格描述（例如：“请根据这份文档，为我写一套「奶油复古报刊风」或「冰川蓝冷调纯黑风」的自定义 CSS，要求文字高对比、不刺眼、手机端紧凑美观”）。
> 然后把 AI 输出的 CSS 代码粘贴到 **「✦ 透镜工坊 → 06 插件美化 → 自定义 CSS 注入框」**，点击 **「保存并立即生效」** 即可完成换肤！

---

## 一、架构说明（写给 AI 看的技术约束）

1. **双层生效机制**：你在「自定义 CSS 注入框」里编写的 CSS 会被 Lens OS **同时注入到两个位置**：
   - 宿主页面 `<head>`（影响首页角色卡中心、聊天页顶栏/输入栏、酒馆原菜单）；
   - Lens OS 的所有 **Shadow DOM**（影响「✦ 透镜工坊」、「☰ 透镜中控台」、「角色详情弹窗」、「✦ 透镜样式面板」）。
2. **推荐优先覆盖 CSS 变量（`:root` 与 `:host` 同时声明）**：
   - 为了让皮肤同时在宿主 DOM 和 Shadow DOM 中零遗漏生效，请务必使用 `:root, :host { ... }` 声明变量！
3. **禁止破坏的核心布局规则**：
   - 不要给 `.scroll-box` / `.content` / `.mm-scroll` 写 `overflow: hidden` 或写死过小高度，以免手机端无法滚动；
   - 不要隐藏 `#top-settings-holder`（首页顶部 9 个原生酒馆图标）；
   - 不要覆盖 FontAwesome 图标字体（`[class*="fa-"]`, `.fa`, `.fa-solid`）。

---

## 二、全部可自定义 CSS 变量清单（Design Tokens）

```css
:root, :host {
  /* 1. 背景层级 */
  --lens-bg: #13131a;                    /* 面板主背景 */
  --lens-bg-elev: #1c1b25;               /* 次级抬升层（分段器/弹层背景） */
  --lens-bg-deep: #0b0b10;               /* 深色凹槽（代码块/面具卡片底色） */
  --lens-card: rgba(38, 37, 48, 0.86);   /* 通用卡片背景 */
  --lens-card-hover: rgba(50, 48, 63, 0.94); /* 卡片悬浮背景 */
  --lens-pill: rgba(255, 255, 255, 0.06);/* 胶囊/标签底色 */

  /* 2. 边框线 */
  --lens-edge: rgba(255, 255, 255, 0.10);       /* 常规细边框 */
  --lens-edge-strong: rgba(255, 255, 255, 0.18);/* 强调边框/输入框边框 */

  /* 3. 文字颜色 */
  --lens-ink: #f4f4fa;                   /* 主文字色 */
  --lens-muted: rgba(190, 192, 212, 0.8);/* 副标题/描述文字 */
  --lens-dim: rgba(154, 156, 178, 0.66); /* 辅助小字/计数 */

  /* 4. 品牌强调色 */
  --lens-accent: #8668eb;                /* 主强调色（按钮/激活态/开关） */
  --lens-accent-hi: #b79eff;             /* 高亮强调色（图标/下划线/链接） */
  --lens-accent-soft: rgba(134, 104, 235, 0.22); /* 强调色浅底 */

  /* 5. 形状与质感 */
  --lens-radius: 14px;                   /* 全局卡片圆角 (4px ~ 24px) */
  --lens-blur: 14px;                     /* 磨砂玻璃模糊度 */
  --lens-font: "PingFang SC", "Noto Sans SC", sans-serif;

  /* 6. 联动聊天页「沉浸暗幕」变量（可选一起定制） */
  --mufy-accent: rgba(166, 154, 255, 0.72);
  --mufy-quote-accent: rgba(196, 186, 255, 0.65);
  --mufy-cot-accent: rgba(180, 174, 255, 0.55);
}
```

---

## 三、核心组件选择器速查表（深度精修用）

### 1. 首页角色卡中心（宿主 DOM）
| 选择器 | 作用说明 |
|---|---|
| `#lens-home-head` | 首页顶部品牌与「卡库 / ✦ 工坊」按钮行 |
| `#lens-home-tabs` / `.lens-htab` / `.lens-htab.active` | 首页四等分导航栏（角色卡 / 最近会话 / 收藏对话 / 收藏角色） |
| `.lens-chars-search-box` | 角色卡搜索框容器 |
| `.lens-mode-seg` / `.lens-mode-btn.active` | 「全部角色 / 按作者」分段切换胶囊 |
| `.lens-tag-chip` / `.lens-tag-chip.active` | 角色标签筛选胶囊 |
| `.lens-char-card` / `.lens-char-scrim` / `.lens-char-name` | 角色卡双列立绘卡片与底部渐变信息层 |
| `.lens-creator-row` | 按作者列表的单行作者卡片 |
| `#lens-layout-panel` / `.lens-lp-pill.active` | 首页角色卡自定义行列布局面板与选项胶囊 |
| `.lens-pager` / `.lens-pager-btn` | 首页角色卡按行数分页时的底部分页器 |
| `#lens-update-banner` | 首页顶部版本更新推送横幅 |
| `.lens-fav-card` / `.lens-fav-card.pinned` | 收藏对话 / 收藏角色列表卡片与置顶态 |

### 2. 聊天页组件（宿主 DOM）
| 选择器 | 作用说明 |
|---|---|
| `#mufy-header` / `#mufy-char-name` / `.mufy-icon-btn` | 聊天页顶部角色信息栏与右侧图标按钮 |
| `#mufy-notice-bar` | 顶部公告条 |
| `#mufy-api-row` / `.mufy-pill-btn` | 输入框上方的「重说 / 模型 / 快捷栏 / 样式」胶囊栏 |
| `.mufy-action-dock` / `.mufy-dock-trigger` / `.mufy-dock-drawer` | AI 楼层左下角 `···` 折叠操作胶囊 |
| `#send_form #nonQRFormItems` | 底部输入框整体容器 |

### 3. 透镜工坊 & 中控台（Shadow DOM 内部）
| 选择器 | 作用说明 |
|---|---|
| `.ws-shell` / `.ws-head` / `.ws-tile` | 透镜工坊主窗口、顶栏与首页 7 功能宫格卡片 |
| `.ws-card` / `.ws-card-list` / `.ws-list-row` | 工坊二级页的分组卡片与列表行 |
| `.ws-btn` / `.ws-btn.primary` / `.ws-switch.on` | 按钮与拨动开关 |
| `.ws-prompt-blk` / `.ws-src-badge` / `.ws-mark` | 提示词透视区块、来源标签与搜索命中高亮 |
| `.ws-tok-box` / `.ws-code` | Token 仪表盘卡片与思维链/原文代码展示框 |
| `.shell` / `.seg` / `.seg-btn.active` / `.mask-card` | 右上角 `☰` 中控台抽屉、3栏分段器与人设面具卡 |

---

## 四、示例皮肤代码（AI 可参考此格式输出）

### 示例：极简纯黑 OLED + 冷银流光风
```css
:root, :host {
  --lens-bg: #000000;
  --lens-bg-elev: #0a0a0e;
  --lens-bg-deep: #000000;
  --lens-card: rgba(16, 16, 22, 0.92);
  --lens-card-hover: rgba(26, 26, 36, 0.98);
  --lens-edge: rgba(255, 255, 255, 0.12);
  --lens-accent: #cbd5e1;
  --lens-accent-hi: #f8fafc;
  --lens-accent-soft: rgba(226, 232, 240, 0.16);
  --lens-radius: 12px;
}
.ws-btn.primary,
.ws-seg-btn.active,
.seg-btn.active,
#chat > .welcomePanel #lens-home-body button.lens-mode-btn.active {
  color: #09090d !important;
}
```
