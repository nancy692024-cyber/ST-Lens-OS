/* Lens OS Module: 01 零基础 & Mufy 玩家上手指南（Mufy 速通对照 + 8 课教程 + 3 步自检 + 黑话词典） */
import {
  getHostWindow,
  getSTContext,
  escHtml,
  downloadTextFile,
  openWorkshop,
} from './shared.js';

const CHAPTERS = [{"id": "ch0", "tag": "第 0 课 · 必读入门", "title": "30 秒看懂「酒馆 (SillyTavern)」和「透镜」到底是什么", "summary": "完全没玩过酒馆？先用「演话剧」的比喻 30 秒搞懂所有零件的关系。", "blocks": ["很多人第一次打开酒馆会被满屏按钮吓到，其实把酒馆想象成一座【私人话剧剧场】就瞬间秒懂了：", "• 酒馆 (SillyTavern) ＝ 剧场本身（它不自带 AI，只负责把你的剧本、道具、演员串联起来）。", "• API（模型）＝ 幕后演员的大脑（比如 Gemini、Claude、DeepSeek、GPT 等，真正负责写回复的是它）。", "• 角色卡 ＝ 演员的剧本（写着 TA 叫什么、什么性格、和你什么关系、第一句开场白怎么说）。", "• 人设面具 (Persona) ＝ 「你」自己在戏里的身份（你的名字、性别、外貌、背景，不戴面具 AI 就不知道你是谁）。", "• 预设 (Preset) ＝ 导演的拍摄要求（决定文笔像小说还是网文、一次写多少字、不要替你说话、要不要输出思考过程）。", "• 世界书 (World Info) ＝ 故事百科全书（放着世界观、地图、配角设定；聊到关键词时才翻开给 AI 看）。", "• 正则 (Regex) ＝ 舞台特效滤镜（把 AI 输出里的代码变成好看的手机聊天框、状态栏、折叠思考区）。", "• ✦ 透镜插件 (Lens OS) ＝ 你的高级手机化中控台（把酒馆原本繁琐的网页界面，重构成像手机阅读 App 一样顺手、清晰、带排错与导卡神器的前端）。"]}, {"id": "ch1", "tag": "第 1 课 · 3 步开聊", "title": "第一次打开酒馆：只需 3 步就能立刻聊上天", "summary": "不用一开始研究所有复杂设置，先完成「接大脑 → 装角色卡 → 戴面具」最小闭环！", "blocks": ["【第 1 步：接上 AI 大脑（配置 API）】", "1) 在首页最顶部的一排原生图标里，点击第 2 个「插头图标（API 连接）」。", "2) 在「API」选「聊天补全 (Chat Completion)」，然后在「来源 (Source)」里选你的渠道（如果买的是中转/反代站，一般选「自定义 OpenAI 兼容」或对应模型通道）。", "3) 填入你的代理地址 (Base URL) 和密钥 (API Key)，点击「连接 (Connect)」，看到绿点并刷出模型列表后选一个模型。", "4) 强烈建议顺手点一下「连接配置 (Connection Profile)」旁边的保存按钮，给它起个名字（如 Gemini常用），以后在聊天页底部胶囊点一下就能秒切模型！", "【第 2 步：装入你的第一张角色卡】", "1) 回到首页「角色卡」页，点击搜索框右侧的「+ 导入」（会打开透镜的智能导入器）。", "2) 选择你下载的角色卡图片（.png）或文件（.json），透镜会自动识别它是角色卡，点击「导入并立即开聊」即可直接进入对话！", "【第 3 步：戴上你的「面具」（告诉 AI 你是谁）】", "1) 进入聊天页后，点击右上角「☰ 三条横杠」打开中控台 → 切到第 3 栏「设置」→ 点击顶部的「人设面具」大卡片。", "2) 点「+ 新建面具」，填上你在故事里的名字和简介（例如：姓名、性别、年龄、外貌特征、与角色的关系）。", "3) 选中这张面具，再点「将当前面具绑定到此角色」，这样以后换别的角色也不会串人设啦！", "完成这 3 步，回到聊天页输入框打字发送，你的第一段互动故事就正式开始了！"]}, {"id": "ch2", "tag": "第 2 课 · 不迷路地图", "title": "看懂「透镜」重构后的 4 个核心区域（按图索骥）", "summary": "每个按钮都在哪、点开干什么，一张文字地图全讲清楚。", "blocks": ["【区域 A：首页（4 个标签一眼全览）】", "• 最顶部：完整保留酒馆原生的 9 个系统图标（AI预设、API连接、格式化、世界书、用户设置、背景设置、扩展插件、人设管理、角色列表），想换首页壁纸就点第 6 个「背景设置」图片图标。", "• 品牌行右侧：「卡库」直达克克卡库联动；「✦ 工坊」打开透镜的全部进阶工具。", "• 单行四等分标签：「角色卡」（支持全部角色/按作者/标签筛选/搜索，并可点「⊞ 布局」自由设置几行几列、比例与间距）、「最近会话」（看最近的聊天）、「收藏对话」（把喜欢的存档标星置顶）、「收藏角色」（把常玩的角色置顶排序）。", "【区域 B：聊天页（沉浸阅读界面）】", "• 顶栏左到右：「←」返回首页、点击头像/名字看角色卡详情、「☀️」快捷调底图亮度/清晰度/透明度、「💬」历史聊天存档、「☰」打开透镜中控台。", "• AI 每条回复左下角「···」圆点：点开可「删除 | 修改 | 续写 | 复制 | 透视」（点透视可直接看这一楼的提示词与原生思维链）。", "• AI 回复右下角「< 1/2 >」：如果觉得 AI 写得不够好，点输入框上方的「↻ 重说」会生成新版本，点左右箭头可以来回翻看对比（这叫 Swipe）。", "• 输入框上方胶囊行：「↻ 重说」、当前模型快切、「☰ 快捷栏」（展开快捷回复）、「✦ 样式」（调底图、气泡、对话引号特效、字体、缩进）。", "• 输入框最左侧：「≡」对话选项菜单、「🪄」扩展魔棒菜单（菜单顶部自带「⚙ 自选显示项」，不常用的按钮全都可以藏起来！）。", "【区域 C：中控台（聊天页右上角 ☰）】", "• 保持最顺手的 3 栏：「总控」（快切模型/预设、直达 9 个原生抽屉、作者注释、批量隐藏楼层）、「世界与正则」（切换开场白、点世界书名逐条开关和切蓝绿灯、开关正则）、「设置」（面具库管理与绑定、纯黑 OLED 开关）。", "【区域 D：✦ 透镜工坊（首页「✦ 工坊」或魔棒菜单置顶项进入）】", "• 收纳 7 大扩展能力：01 新手与Mufy指南、02 提示词与原文透视、03 便捷智能导入、04 克克卡库联动、05 酒馆菜单自选、06 插件美化与AI文档、07 版本更新推送。"]}, {"id": "ch3", "tag": "第 3 课 · 文笔翻倍", "title": "进阶必学：预设、世界书蓝绿灯、正则、作者注释与省钱技巧", "summary": "为什么别人家的 AI 写得像小说、不抢话还不贵？秘密全在这 5 个概念里。", "blocks": ["1) 对话预设 (Preset) —— 决定文风的灵魂", "• 酒馆默认的空白预设写出来的文比较像普通客服。去社群找一份口碑好的预设（通常是 .json 文件），直接丢进「✦ 工坊 → 03 便捷智能导入」，选「导入并立即应用」即可。", "• 以后想换文风，点聊天页输入框上方的模型胶囊 → 「切换预设」，或在右上角 ☰ 中控台一键切换。", "2) 世界书 (World Info) —— 蓝灯与绿灯的区别（超重要！）", "• 世界书里有很多条目，每条都有一个小灯：", "  🔵 蓝灯（常驻）：不管聊什么，每一轮都会强制发给 AI。适合放核心规则、主角重要秘密。注意：蓝灯开太多会狂吃 Token 变贵！", "  🟢 绿灯（关键词触发）：只有聊天里提到了你设定的关键词（比如某个地名、配角名），才会临时发给 AI，非常省钱。", "• 在聊天页点右上角「☰ → 世界与正则」，点击任意世界书名字，就能看到内部所有条目，直接点击「蓝灯/绿灯」胶囊切换灯色，或用开关单独启停某一条。", "3) 正则脚本 (Regex) —— 界面特效与防乱码", "• 很多高级角色卡或预设会附带正则 .json（比如隐藏思维链标签、把特定格式渲染成微信聊天或状态栏）。", "• 同样直接丢进「03 便捷智能导入」选「导入并立即启用」即可；如果某天发现 AI 回复突然空白，多半是正则把正文误吞了，去「☰ → 世界与正则」里关掉可疑正则排查就行。", "4) 作者注释 (Author's Note) —— 给导演递小纸条", "• 想临时引导剧情（例如：“下一轮下雨，两人被迫躲进便利店”“保持克制慢热，不要突然告白”）？不要直接骂 AI，点「☰ → 总控 → 作者注释」写进去，深度填 2~4，AI 立刻会照着演，演完记得删掉或改掉！", "5) 隐藏楼层省钱大法 —— 聊到长篇不卡不贵", "• 聊天越长，每次发给 AI 的历史记录（上下文 Token）就越多，回复变慢、费用变高、AI 也容易记混。", "• 当聊到 40~60 楼以上时，先把前面的剧情做个摘要放进世界书或作者注释，然后点「☰ → 总控 → 隐藏/恢复指定楼层」，输入 0-35 点「隐藏该范围」——这些楼层不会删除，只是暂时不发给 AI，瞬间省下 60% 以上 Token！"]}, {"id": "ch4", "tag": "第 4 课 · 排错神器", "title": "怎么用「提示词透视」和「原始回复」秒查 AI 失忆/崩人设", "summary": "遇到 AI 忘设定、不听话、回复变空白时，再也不用瞎猜，直接像 X 光一样透视。", "blocks": ["【入口在哪？】", "• 方法 1：在聊天页点击任意一条 AI 回复左下角的「···」→ 点「透视」，直接定位到那一轮。", "• 方法 2：打开「✦ 工坊 → 02 提示词与原文透视」。", "【场景 1：AI 好像忘了我的设定 / 世界书没生效？】", "• 切到「本轮发送提示词」，在搜索框里输入你那条设定的关键词（比如“猫过敏”或角色小名）。", "• 如果显示「命中 0 处」，说明那条世界书没触发（关键词没写对或没开绿灯/蓝灯）或者被上下文长度挤掉了！", "• 如果命中了，每块提示词左上角都会用彩色标签标出它来自「预设 / 角色卡 / 世界书 / 人设 / 作者注释 / 某个具体第三方插件（如记忆表格、变量管理器）」，一眼揪出是不是某个插件注入了冲突指令。", "【场景 2：AI 回复变空白 / 思考过程没折叠 / 想知道这一轮花了多少 Token？】", "• 切到「AI 原始回复 & Token」：", "• 顶部 4 张卡片会清楚列出：输入 Prompt、原生思维链 (CoT)、正文回复、总计 Token，以及首字耗时与总耗时。", "• 下方分开展示「原生思维链原文」和「未经正则处理的 AI 原始正文」——就算前台被正则吞字了，这里永远能看到 100% 完整原文！"]}, {"id": "ch5", "tag": "第 5 课 · 导卡与卡库", "title": "懒人一键导卡 & 「克克卡库 v4.1.6」联动攻略", "summary": "分不清文件类型？手机装了克克卡库 App？看这一课全打通。", "blocks": ["【懒人导入：03 便捷智能导入】", "• 以后不管群友发来的是 .png、.json 还是 .zip 压缩包，全都不需要自己分辨它是什么！", "• 在首页点「+ 导入」或进「✦ 工坊 → 03 便捷智能导入」，选中文件（支持多选和 ZIP 自动解压），透镜会自动贴上彩色标签告诉你它是角色卡、世界书、预设、正则还是主题，你只需点「导入并立即应用」或「仅导入保存」即可。", "【联动「克克卡库 v4.1.6」App（3 种方式任选）】", "• 方式 A（最丝滑 · 链接互通直推）：打开「✦ 工坊 → 04 克克卡库联动 → 链接互通」，点「复制地址」；打开克克卡库 App → 「酒馆互通中心 → 01 链接互通」粘贴地址测试通过后，在卡库里点「推送到酒馆」，回到透镜首页角色卡就会自动出现！", "• 方式 B（备份/导出包直导）：在克克卡库点「导出完整备份」或「导出原始文件」，在透镜「04 克克卡库联动 → 备份包直导」里选中文件，透镜会自动和当前酒馆去重，勾选未入库的卡片一键批量同步。", "• 方式 C（WebDAV 云同步）：如果你在克克卡库配了坚果云等 WebDAV，在透镜「WebDAV 云」里填入相同账号即可读取 KakuSync/Index.json 清单拉取卡片（若网盘拦截浏览器跨域，优先使用方式 A 或 B）。"]}, {"id": "ch6", "tag": "第 6 课 · 专属美化", "title": "两层美化全掌握：聊天阅读排版 + 让 AI 帮你写插件皮肤", "summary": "字体大小、对话高亮、背景模糊随时调，零代码也能让 AI 给你定制独一无二的界面。", "blocks": ["【第一层：聊天阅读体验美化（点聊天页底部「✦ 样式」）】", "• 底图：自动用角色卡立绘当聊天背景，支持调亮度、清晰度、暗幕浓度、焦点位置，还可以给每个角色单独存专属底图参数；平时在聊天页点右上角「☀️」就能弹出迷你浮卡单手微调。", "• 消息：支持 10 种用户消息样式（含无气泡纯文字）+ 10 种 AI 消息框样式，顶部自带实时预览。", "• 对话：支持 11 种“”引号对话高亮特效（磨砂高光条、荧光底线、星芒微光等）+ 8 种思维链折叠外观。", "• 字体：内置思源宋体、霞鹜文楷、文渊宋体等小说字体，支持首行缩进两字符与两端对齐。", "【第二层：Lens OS 插件自身换肤（点「✦ 工坊 → 06 插件美化」）】", "• 内置 5 套精选皮肤（暗幕紫、纯黑 OLED、雾蓝极夜、暖棕书卷、玫瑰夜幕），可自由改主强调色与卡片圆角。", "• 想要全网独一份的配色和边框？点击「📋 一键复制完整文档」或「✨ 复制带提问模板的 AI 美化指令」，直接发给任意 AI，把 AI 写的 CSS 代码粘贴进「自定义 CSS 注入框」点「保存并立即生效」，整个插件瞬间焕然一新！"]}, {"id": "ch7", "tag": "第 7 课 · 救急 FAQ", "title": "新手 10 大高频踩坑与救急解法（收藏备用）", "summary": "遇到空白回复、报错、卡顿、背景不显示、数据怕丢？先查这里！", "blocks": ["Q1：发消息后 AI 回复了一片空白，或者字少了一半？", "→ 先点该楼左下角「··· → 透视 → AI 原始回复」看底层原文有没有字。如果底层有字但前台空白，99% 是某个正则脚本把正文匹配删掉了，去「☰ → 世界与正则」里关掉最近开启的正则即可。", "Q2：点击发送一直转圈，或者报错 400 / 429 / stream was reset？", "→ 429 通常是 API 额度用完或请求太频繁；400 常见于提示词超长或模型不支持某些参数；stream was reset 是上游模型接口超时/中断（思考太久常见）。建议：隐藏旧楼层减少上下文、关掉多余蓝灯世界书、或换一个节点/模型重试。", "Q3：AI 老是替我说话、抢我的台词（抢话）怎么办？", "→ 换一份带防抢话规则的对话预设，或在「☰ → 总控 → 作者注释」里加上一句：“严禁描写{{user}}的台词、动作与心理，只描写{{char}}的反应。”", "Q4：聊天页怎么突然没有角色卡背景图了？", "→ 首页默认展示酒馆原背景（可在首页顶部第 6 个「背景设置」图标更换）；进入具体角色对话后才会自动加载角色卡原图。如果对话页也没显示，点底部「✦ 样式 → 底图」确认「自动使用角色卡作聊天底图」已开启且透明度/亮度不为 0%。", "Q5：怎么临时找回酒馆原本最上面那排图标栏？", "→ 在聊天页点右上角「☰ → 总控」，最上面 9 个方块就是酒馆原生菜单的直达入口；也可以打开下方的「临时展开原生顶部菜单栏」开关。", "Q6：不小心在「05 酒馆菜单自选」里把常用按钮隐藏了怎么办？", "→ 点开「≡」或「🪄」菜单最顶部的「⚙ 自选显示项」，点「全部恢复显示」即可一键还原。", "Q7：开场白怎么切换？为什么点「下一条」是灰色的？", "→ 很多角色卡有多个开场白，但只有在【还没有发送过第 2 楼消息】时才能直接切换。如果已经聊起来了，先点「☰ → 总控 → 开启新对话」，就能自由切换或点「目录跳选」看全部开场白了。", "Q8：怎么备份我的聊天记录和透镜美化设置？", "→ 角色卡、聊天记录、世界书、预设都存在你的酒馆服务器文件夹（data 文件夹）里；透镜的美化参数存在浏览器 localStorage，建议定期在「✦ 样式 → 界面 → 复制当前配置代码」存一份到备忘录。", "Q9：以前装过旧版的「透镜」酒馆助手脚本，现在装了插件版会冲突吗？", "→ 透镜插件内置了自动接管清理机制，但仍建议你在酒馆助手里把旧版透镜相关的 5 个独立脚本关闭或删除，避免重复加载拖慢速度。", "Q10：在手机上用怎么最舒服？", "→ 推荐使用 Chrome / Edge / Via 等现代浏览器把酒馆网址「添加到主屏幕」当 App 用，并可在「☰ → 设置」里按喜好开启「真纯黑 OLED 模式」和「自动折叠新回复思维链」。"]}];
const GLOSSARY = [["API / Base URL / Key", "连接 AI 大脑的「电话线」。Base URL 是服务器网址，API Key 是你的专属通行密码（切勿泄露给他人）。"], ["Token（词元）", "AI 计费和算长度的最小单位。粗略换算：1 个汉字约等于 0.7~1.5 个 Token，1 个英文单词约等于 1.3 个 Token。"], ["上下文 (Context)", "你每次发消息时，酒馆打包发给 AI 的全部内容总和（预设 + 角色卡 + 世界书 + 人设 + 历史聊天记录）。上下文越长越费 Token。"], ["角色卡 (Character Card)", "记录 AI 角色设定的文件，最常见的是带立绘封面的 .png 图片（设定藏在图片信息里），也可以是 .json 文件。"], ["开场白 / Swipe", "角色卡的第 0 楼第一句话。一张卡可以有多个备用开场白；聊天中重新生成（重说）产生的多个版本也叫 Swipe，可左右翻页挑选。"], ["人设面具 (User Persona)", "你在故事中扮演的角色设定（姓名、性别、外貌、背景）。可以建很多张不同面具，分别绑定给不同角色防串戏。"], ["预设 (Preset)", "一套发给 AI 的「导演指令 + 生成参数（如温度 Temperature）」，直接决定 AI 的文笔、细腻度、节奏和格式。"], ["世界书 (World Info / Lorebook)", "按条目存放背景资料的设定集，分为「蓝灯常驻」和「绿灯关键词触发」两种激活方式。"], ["蓝灯 vs 绿灯", "世界书条目的两种状态：🔵 蓝灯 = 每轮必发（不看关键词）；🟢 绿灯 = 只有聊天提到关键词才发（省 Token）。"], ["正则 (Regex)", "用规则自动查找并替换文本的工具。常用于把 AI 输出里的状态栏代码美化成卡片、或隐藏思考过程标签。"], ["作者注释 (Author's Note)", "可以插在最近几楼里的临时剧情导演提示（如“下一段气氛转紧张”），权重很高，用完记得修改或清空。"], ["思维链 (CoT / Reasoning)", "AI 在写正文之前「先在草稿纸上思考剧情」的过程。支持原生思考的模型（如 Gemini Thinking / DeepSeek R1 / Claude）会输出独立思维链。"], ["楼层 (Message / mesid)", "聊天里的每一条消息算一楼，从第 0 楼（开场白）开始编号。隐藏旧楼层可以大幅节省 Token。"], ["分支 (Branch)", "把当前聊天复制一份另起一条平行时间线，方便你尝试不同剧情选择而不破坏原存档。"], ["连接配置 (Connection Profile)", "把「渠道 + 地址 + Key + 模型名」打包保存成一个快捷方案，以后在聊天页点一下就能在多个模型间秒切。"], ["流式传输 (Streaming)", "让 AI 像打字机一样一个字一个字吐出来，而不是等全部写完才一次性显示，能极大降低等待焦虑。"], ["克克卡库", "一款专为酒馆玩家打造的本地角色卡整理 App，支持标签分类、备份与通过「酒馆互通中心」直接推送角色卡到酒馆。"], ["Lens OS 透镜工坊", "本插件提供的独立扩展工具箱，收录菜单自选、提示词透视、AI 原始回复、皮肤美化、智能导入、新手教程与卡库联动。"]];
const BEGINNER_MD = "# 📖 零基础小白保姆级指南：从 0 玩转 SillyTavern 酒馆 & 透镜插件 (Lens OS)\n\n> 本指南专为**从未接触过 SillyTavern（酒馆）**的新手编写。无需任何编程基础，跟着第 0 课到第 7 课走，10 分钟即可顺畅开聊并掌握全部进阶工具。\n\n## 🔄 特别篇：Mufy 玩家 1 分钟无痛转酒馆对照表\n\n| Mufy 原有功能 | 透镜酒馆对应位置 | 上手要点 |\n|---|---|---|\n| 首页 / 角色广场 | 首页「角色卡」标签 | 同款双列画报，点「⊞ 布局」可自定义每行列数、每页行数分页、卡片比例与间距 |\n| 切换模型（纯爱/大模型） | 底部「✦ 模型名 ▾」或「☰ 总控」 | 酒馆把「API 模型（智商）」与「对话预设（文风）」分开，自由混搭更强 |\n| 我的面具 / 人设 | 右上角「☰ → 设置 → 人设面具」 | 1:1 复刻 Mufy 居中面具库，支持绑定当前角色或对话防串戏 |\n| 聊天背景 / 亮度 / 模糊 | 右上角「☀️」+ 底部「✦ 样式 → 底图」 | 自动加载角色卡原图，支持给每个角色单独存底图构图 |\n| 气泡 / 引号高光 / 字体 | 聊天页底部「✦ 样式」 | 自带实时预览，支持无气泡纯文字、10 种消息框、11 种引号特效 |\n| 重说 / 滑卡 | 底部「↻ 重说」+ 右下角「< 1/2 >」 | 重说自动保留多版本（Swipe），随时左右翻页挑选 |\n| 修改 / 删除 / 续写 / 复制 | AI 回复左下角「···」圆点 | 展开即可操作，并自带「透视」直看本轮提示词与原生思维链 |\n| 切换开场白 | 「☰ → 世界与正则 → 开场白切换」 | 需在未发送第 2 楼时切换，聊开后开新对话即可切换 |\n| 历史记录 / 新对话 / 分支 | 顶部「💬」或「☰ → 总控」 | 一键读档、开新对话或创建平行分支 |\n| 记忆 / 补设定 / 导戏 | 「世界书」+「☰ → 总控 → 作者注释」 | 长期背景用世界书绿灯，临时控剧情写作者注释（深度 2~4），比括号 OOC 稳得多 |\n\n## 第 0 课 · 必读入门｜30 秒看懂「酒馆 (SillyTavern)」和「透镜」到底是什么\n*完全没玩过酒馆？先用「演话剧」的比喻 30 秒搞懂所有零件的关系。*\n\n很多人第一次打开酒馆会被满屏按钮吓到，其实把酒馆想象成一座【私人话剧剧场】就瞬间秒懂了：\n\n• 酒馆 (SillyTavern) ＝ 剧场本身（它不自带 AI，只负责把你的剧本、道具、演员串联起来）。\n\n• API（模型）＝ 幕后演员的大脑（比如 Gemini、Claude、DeepSeek、GPT 等，真正负责写回复的是它）。\n\n• 角色卡 ＝ 演员的剧本（写着 TA 叫什么、什么性格、和你什么关系、第一句开场白怎么说）。\n\n• 人设面具 (Persona) ＝ 「你」自己在戏里的身份（你的名字、性别、外貌、背景，不戴面具 AI 就不知道你是谁）。\n\n• 预设 (Preset) ＝ 导演的拍摄要求（决定文笔像小说还是网文、一次写多少字、不要替你说话、要不要输出思考过程）。\n\n• 世界书 (World Info) ＝ 故事百科全书（放着世界观、地图、配角设定；聊到关键词时才翻开给 AI 看）。\n\n• 正则 (Regex) ＝ 舞台特效滤镜（把 AI 输出里的代码变成好看的手机聊天框、状态栏、折叠思考区）。\n\n• ✦ 透镜插件 (Lens OS) ＝ 你的高级手机化中控台（把酒馆原本繁琐的网页界面，重构成像手机阅读 App 一样顺手、清晰、带排错与导卡神器的前端）。\n\n## 第 1 课 · 3 步开聊｜第一次打开酒馆：只需 3 步就能立刻聊上天\n*不用一开始研究所有复杂设置，先完成「接大脑 → 装角色卡 → 戴面具」最小闭环！*\n\n【第 1 步：接上 AI 大脑（配置 API）】\n\n1) 在首页最顶部的一排原生图标里，点击第 2 个「插头图标（API 连接）」。\n\n2) 在「API」选「聊天补全 (Chat Completion)」，然后在「来源 (Source)」里选你的渠道（如果买的是中转/反代站，一般选「自定义 OpenAI 兼容」或对应模型通道）。\n\n3) 填入你的代理地址 (Base URL) 和密钥 (API Key)，点击「连接 (Connect)」，看到绿点并刷出模型列表后选一个模型。\n\n4) 强烈建议顺手点一下「连接配置 (Connection Profile)」旁边的保存按钮，给它起个名字（如 Gemini常用），以后在聊天页底部胶囊点一下就能秒切模型！\n\n【第 2 步：装入你的第一张角色卡】\n\n1) 回到首页「角色卡」页，点击搜索框右侧的「+ 导入」（会打开透镜的智能导入器）。\n\n2) 选择你下载的角色卡图片（.png）或文件（.json），透镜会自动识别它是角色卡，点击「导入并立即开聊」即可直接进入对话！\n\n【第 3 步：戴上你的「面具」（告诉 AI 你是谁）】\n\n1) 进入聊天页后，点击右上角「☰ 三条横杠」打开中控台 → 切到第 3 栏「设置」→ 点击顶部的「人设面具」大卡片。\n\n2) 点「+ 新建面具」，填上你在故事里的名字和简介（例如：姓名、性别、年龄、外貌特征、与角色的关系）。\n\n3) 选中这张面具，再点「将当前面具绑定到此角色」，这样以后换别的角色也不会串人设啦！\n\n完成这 3 步，回到聊天页输入框打字发送，你的第一段互动故事就正式开始了！\n\n## 第 2 课 · 不迷路地图｜看懂「透镜」重构后的 4 个核心区域（按图索骥）\n*每个按钮都在哪、点开干什么，一张文字地图全讲清楚。*\n\n【区域 A：首页（4 个标签一眼全览）】\n\n• 最顶部：完整保留酒馆原生的 9 个系统图标（AI预设、API连接、格式化、世界书、用户设置、背景设置、扩展插件、人设管理、角色列表），想换首页壁纸就点第 6 个「背景设置」图片图标。\n\n• 品牌行右侧：「卡库」直达克克卡库联动；「✦ 工坊」打开透镜的全部进阶工具。\n\n• 单行四等分标签：「角色卡」（支持全部角色/按作者/标签筛选/搜索，并可点「⊞ 布局」自由设置几行几列、比例与间距）、「最近会话」（看最近的聊天）、「收藏对话」（把喜欢的存档标星置顶）、「收藏角色」（把常玩的角色置顶排序）。\n\n【区域 B：聊天页（沉浸阅读界面）】\n\n• 顶栏左到右：「←」返回首页、点击头像/名字看角色卡详情、「☀️」快捷调底图亮度/清晰度/透明度、「💬」历史聊天存档、「☰」打开透镜中控台。\n\n• AI 每条回复左下角「···」圆点：点开可「删除 | 修改 | 续写 | 复制 | 透视」（点透视可直接看这一楼的提示词与原生思维链）。\n\n• AI 回复右下角「< 1/2 >」：如果觉得 AI 写得不够好，点输入框上方的「↻ 重说」会生成新版本，点左右箭头可以来回翻看对比（这叫 Swipe）。\n\n• 输入框上方胶囊行：「↻ 重说」、当前模型快切、「☰ 快捷栏」（展开快捷回复）、「✦ 样式」（调底图、气泡、对话引号特效、字体、缩进）。\n\n• 输入框最左侧：「≡」对话选项菜单、「🪄」扩展魔棒菜单（菜单顶部自带「⚙ 自选显示项」，不常用的按钮全都可以藏起来！）。\n\n【区域 C：中控台（聊天页右上角 ☰）】\n\n• 保持最顺手的 3 栏：「总控」（快切模型/预设、直达 9 个原生抽屉、作者注释、批量隐藏楼层）、「世界与正则」（切换开场白、点世界书名逐条开关和切蓝绿灯、开关正则）、「设置」（面具库管理与绑定、纯黑 OLED 开关）。\n\n【区域 D：✦ 透镜工坊（首页「✦ 工坊」或魔棒菜单置顶项进入）】\n\n• 收纳 7 大扩展能力：01 新手与Mufy指南、02 提示词与原文透视、03 便捷智能导入、04 克克卡库联动、05 酒馆菜单自选、06 插件美化与AI文档、07 版本更新推送。\n\n## 第 3 课 · 文笔翻倍｜进阶必学：预设、世界书蓝绿灯、正则、作者注释与省钱技巧\n*为什么别人家的 AI 写得像小说、不抢话还不贵？秘密全在这 5 个概念里。*\n\n1) 对话预设 (Preset) —— 决定文风的灵魂\n\n• 酒馆默认的空白预设写出来的文比较像普通客服。去社群找一份口碑好的预设（通常是 .json 文件），直接丢进「✦ 工坊 → 03 便捷智能导入」，选「导入并立即应用」即可。\n\n• 以后想换文风，点聊天页输入框上方的模型胶囊 → 「切换预设」，或在右上角 ☰ 中控台一键切换。\n\n2) 世界书 (World Info) —— 蓝灯与绿灯的区别（超重要！）\n\n• 世界书里有很多条目，每条都有一个小灯：\n\n  🔵 蓝灯（常驻）：不管聊什么，每一轮都会强制发给 AI。适合放核心规则、主角重要秘密。注意：蓝灯开太多会狂吃 Token 变贵！\n\n  🟢 绿灯（关键词触发）：只有聊天里提到了你设定的关键词（比如某个地名、配角名），才会临时发给 AI，非常省钱。\n\n• 在聊天页点右上角「☰ → 世界与正则」，点击任意世界书名字，就能看到内部所有条目，直接点击「蓝灯/绿灯」胶囊切换灯色，或用开关单独启停某一条。\n\n3) 正则脚本 (Regex) —— 界面特效与防乱码\n\n• 很多高级角色卡或预设会附带正则 .json（比如隐藏思维链标签、把特定格式渲染成微信聊天或状态栏）。\n\n• 同样直接丢进「03 便捷智能导入」选「导入并立即启用」即可；如果某天发现 AI 回复突然空白，多半是正则把正文误吞了，去「☰ → 世界与正则」里关掉可疑正则排查就行。\n\n4) 作者注释 (Author's Note) —— 给导演递小纸条\n\n• 想临时引导剧情（例如：“下一轮下雨，两人被迫躲进便利店”“保持克制慢热，不要突然告白”）？不要直接骂 AI，点「☰ → 总控 → 作者注释」写进去，深度填 2~4，AI 立刻会照着演，演完记得删掉或改掉！\n\n5) 隐藏楼层省钱大法 —— 聊到长篇不卡不贵\n\n• 聊天越长，每次发给 AI 的历史记录（上下文 Token）就越多，回复变慢、费用变高、AI 也容易记混。\n\n• 当聊到 40~60 楼以上时，先把前面的剧情做个摘要放进世界书或作者注释，然后点「☰ → 总控 → 隐藏/恢复指定楼层」，输入 0-35 点「隐藏该范围」——这些楼层不会删除，只是暂时不发给 AI，瞬间省下 60% 以上 Token！\n\n## 第 4 课 · 排错神器｜怎么用「提示词透视」和「原始回复」秒查 AI 失忆/崩人设\n*遇到 AI 忘设定、不听话、回复变空白时，再也不用瞎猜，直接像 X 光一样透视。*\n\n【入口在哪？】\n\n• 方法 1：在聊天页点击任意一条 AI 回复左下角的「···」→ 点「透视」，直接定位到那一轮。\n\n• 方法 2：打开「✦ 工坊 → 02 提示词与原文透视」。\n\n【场景 1：AI 好像忘了我的设定 / 世界书没生效？】\n\n• 切到「本轮发送提示词」，在搜索框里输入你那条设定的关键词（比如“猫过敏”或角色小名）。\n\n• 如果显示「命中 0 处」，说明那条世界书没触发（关键词没写对或没开绿灯/蓝灯）或者被上下文长度挤掉了！\n\n• 如果命中了，每块提示词左上角都会用彩色标签标出它来自「预设 / 角色卡 / 世界书 / 人设 / 作者注释 / 某个具体第三方插件（如记忆表格、变量管理器）」，一眼揪出是不是某个插件注入了冲突指令。\n\n【场景 2：AI 回复变空白 / 思考过程没折叠 / 想知道这一轮花了多少 Token？】\n\n• 切到「AI 原始回复 & Token」：\n\n• 顶部 4 张卡片会清楚列出：输入 Prompt、原生思维链 (CoT)、正文回复、总计 Token，以及首字耗时与总耗时。\n\n• 下方分开展示「原生思维链原文」和「未经正则处理的 AI 原始正文」——就算前台被正则吞字了，这里永远能看到 100% 完整原文！\n\n## 第 5 课 · 导卡与卡库｜懒人一键导卡 & 「克克卡库 v4.1.6」联动攻略\n*分不清文件类型？手机装了克克卡库 App？看这一课全打通。*\n\n【懒人导入：03 便捷智能导入】\n\n• 以后不管群友发来的是 .png、.json 还是 .zip 压缩包，全都不需要自己分辨它是什么！\n\n• 在首页点「+ 导入」或进「✦ 工坊 → 03 便捷智能导入」，选中文件（支持多选和 ZIP 自动解压），透镜会自动贴上彩色标签告诉你它是角色卡、世界书、预设、正则还是主题，你只需点「导入并立即应用」或「仅导入保存」即可。\n\n【联动「克克卡库 v4.1.6」App（3 种方式任选）】\n\n• 方式 A（最丝滑 · 链接互通直推）：打开「✦ 工坊 → 04 克克卡库联动 → 链接互通」，点「复制地址」；打开克克卡库 App → 「酒馆互通中心 → 01 链接互通」粘贴地址测试通过后，在卡库里点「推送到酒馆」，回到透镜首页角色卡就会自动出现！\n\n• 方式 B（备份/导出包直导）：在克克卡库点「导出完整备份」或「导出原始文件」，在透镜「04 克克卡库联动 → 备份包直导」里选中文件，透镜会自动和当前酒馆去重，勾选未入库的卡片一键批量同步。\n\n• 方式 C（WebDAV 云同步）：如果你在克克卡库配了坚果云等 WebDAV，在透镜「WebDAV 云」里填入相同账号即可读取 KakuSync/Index.json 清单拉取卡片（若网盘拦截浏览器跨域，优先使用方式 A 或 B）。\n\n## 第 6 课 · 专属美化｜两层美化全掌握：聊天阅读排版 + 让 AI 帮你写插件皮肤\n*字体大小、对话高亮、背景模糊随时调，零代码也能让 AI 给你定制独一无二的界面。*\n\n【第一层：聊天阅读体验美化（点聊天页底部「✦ 样式」）】\n\n• 底图：自动用角色卡立绘当聊天背景，支持调亮度、清晰度、暗幕浓度、焦点位置，还可以给每个角色单独存专属底图参数；平时在聊天页点右上角「☀️」就能弹出迷你浮卡单手微调。\n\n• 消息：支持 10 种用户消息样式（含无气泡纯文字）+ 10 种 AI 消息框样式，顶部自带实时预览。\n\n• 对话：支持 11 种“”引号对话高亮特效（磨砂高光条、荧光底线、星芒微光等）+ 8 种思维链折叠外观。\n\n• 字体：内置思源宋体、霞鹜文楷、文渊宋体等小说字体，支持首行缩进两字符与两端对齐。\n\n【第二层：Lens OS 插件自身换肤（点「✦ 工坊 → 06 插件美化」）】\n\n• 内置 5 套精选皮肤（暗幕紫、纯黑 OLED、雾蓝极夜、暖棕书卷、玫瑰夜幕），可自由改主强调色与卡片圆角。\n\n• 想要全网独一份的配色和边框？点击「📋 一键复制完整文档」或「✨ 复制带提问模板的 AI 美化指令」，直接发给任意 AI，把 AI 写的 CSS 代码粘贴进「自定义 CSS 注入框」点「保存并立即生效」，整个插件瞬间焕然一新！\n\n## 第 7 课 · 救急 FAQ｜新手 10 大高频踩坑与救急解法（收藏备用）\n*遇到空白回复、报错、卡顿、背景不显示、数据怕丢？先查这里！*\n\nQ1：发消息后 AI 回复了一片空白，或者字少了一半？\n\n→ 先点该楼左下角「··· → 透视 → AI 原始回复」看底层原文有没有字。如果底层有字但前台空白，99% 是某个正则脚本把正文匹配删掉了，去「☰ → 世界与正则」里关掉最近开启的正则即可。\n\nQ2：点击发送一直转圈，或者报错 400 / 429 / stream was reset？\n\n→ 429 通常是 API 额度用完或请求太频繁；400 常见于提示词超长或模型不支持某些参数；stream was reset 是上游模型接口超时/中断（思考太久常见）。建议：隐藏旧楼层减少上下文、关掉多余蓝灯世界书、或换一个节点/模型重试。\n\nQ3：AI 老是替我说话、抢我的台词（抢话）怎么办？\n\n→ 换一份带防抢话规则的对话预设，或在「☰ → 总控 → 作者注释」里加上一句：“严禁描写{{user}}的台词、动作与心理，只描写{{char}}的反应。”\n\nQ4：聊天页怎么突然没有角色卡背景图了？\n\n→ 首页默认展示酒馆原背景（可在首页顶部第 6 个「背景设置」图标更换）；进入具体角色对话后才会自动加载角色卡原图。如果对话页也没显示，点底部「✦ 样式 → 底图」确认「自动使用角色卡作聊天底图」已开启且透明度/亮度不为 0%。\n\nQ5：怎么临时找回酒馆原本最上面那排图标栏？\n\n→ 在聊天页点右上角「☰ → 总控」，最上面 9 个方块就是酒馆原生菜单的直达入口；也可以打开下方的「临时展开原生顶部菜单栏」开关。\n\nQ6：不小心在「05 酒馆菜单自选」里把常用按钮隐藏了怎么办？\n\n→ 点开「≡」或「🪄」菜单最顶部的「⚙ 自选显示项」，点「全部恢复显示」即可一键还原。\n\nQ7：开场白怎么切换？为什么点「下一条」是灰色的？\n\n→ 很多角色卡有多个开场白，但只有在【还没有发送过第 2 楼消息】时才能直接切换。如果已经聊起来了，先点「☰ → 总控 → 开启新对话」，就能自由切换或点「目录跳选」看全部开场白了。\n\nQ8：怎么备份我的聊天记录和透镜美化设置？\n\n→ 角色卡、聊天记录、世界书、预设都存在你的酒馆服务器文件夹（data 文件夹）里；透镜的美化参数存在浏览器 localStorage，建议定期在「✦ 样式 → 界面 → 复制当前配置代码」存一份到备忘录。\n\nQ9：以前装过旧版的「透镜」酒馆助手脚本，现在装了插件版会冲突吗？\n\n→ 透镜插件内置了自动接管清理机制，但仍建议你在酒馆助手里把旧版透镜相关的 5 个独立脚本关闭或删除，避免重复加载拖慢速度。\n\nQ10：在手机上用怎么最舒服？\n\n→ 推荐使用 Chrome / Edge / Via 等现代浏览器把酒馆网址「添加到主屏幕」当 App 用，并可在「☰ → 设置」里按喜好开启「真纯黑 OLED 模式」和「自动折叠新回复思维链」。\n\n## 📚 附录：酒馆常见黑话小词典\n\n| 名词 | 大白话解释 |\n|---|---|\n| **API / Base URL / Key** | 连接 AI 大脑的「电话线」。Base URL 是服务器网址，API Key 是你的专属通行密码（切勿泄露给他人）。 |\n| **Token（词元）** | AI 计费和算长度的最小单位。粗略换算：1 个汉字约等于 0.7~1.5 个 Token，1 个英文单词约等于 1.3 个 Token。 |\n| **上下文 (Context)** | 你每次发消息时，酒馆打包发给 AI 的全部内容总和（预设 + 角色卡 + 世界书 + 人设 + 历史聊天记录）。上下文越长越费 Token。 |\n| **角色卡 (Character Card)** | 记录 AI 角色设定的文件，最常见的是带立绘封面的 .png 图片（设定藏在图片信息里），也可以是 .json 文件。 |\n| **开场白 / Swipe** | 角色卡的第 0 楼第一句话。一张卡可以有多个备用开场白；聊天中重新生成（重说）产生的多个版本也叫 Swipe，可左右翻页挑选。 |\n| **人设面具 (User Persona)** | 你在故事中扮演的角色设定（姓名、性别、外貌、背景）。可以建很多张不同面具，分别绑定给不同角色防串戏。 |\n| **预设 (Preset)** | 一套发给 AI 的「导演指令 + 生成参数（如温度 Temperature）」，直接决定 AI 的文笔、细腻度、节奏和格式。 |\n| **世界书 (World Info / Lorebook)** | 按条目存放背景资料的设定集，分为「蓝灯常驻」和「绿灯关键词触发」两种激活方式。 |\n| **蓝灯 vs 绿灯** | 世界书条目的两种状态：🔵 蓝灯 = 每轮必发（不看关键词）；🟢 绿灯 = 只有聊天提到关键词才发（省 Token）。 |\n| **正则 (Regex)** | 用规则自动查找并替换文本的工具。常用于把 AI 输出里的状态栏代码美化成卡片、或隐藏思考过程标签。 |\n| **作者注释 (Author's Note)** | 可以插在最近几楼里的临时剧情导演提示（如“下一段气氛转紧张”），权重很高，用完记得修改或清空。 |\n| **思维链 (CoT / Reasoning)** | AI 在写正文之前「先在草稿纸上思考剧情」的过程。支持原生思考的模型（如 Gemini Thinking / DeepSeek R1 / Claude）会输出独立思维链。 |\n| **楼层 (Message / mesid)** | 聊天里的每一条消息算一楼，从第 0 楼（开场白）开始编号。隐藏旧楼层可以大幅节省 Token。 |\n| **分支 (Branch)** | 把当前聊天复制一份另起一条平行时间线，方便你尝试不同剧情选择而不破坏原存档。 |\n| **连接配置 (Connection Profile)** | 把「渠道 + 地址 + Key + 模型名」打包保存成一个快捷方案，以后在聊天页点一下就能在多个模型间秒切。 |\n| **流式传输 (Streaming)** | 让 AI 像打字机一样一个字一个字吐出来，而不是等全部写完才一次性显示，能极大降低等待焦虑。 |\n| **克克卡库** | 一款专为酒馆玩家打造的本地角色卡整理 App，支持标签分类、备份与通过「酒馆互通中心」直接推送角色卡到酒馆。 |\n| **Lens OS 透镜工坊** | 本插件提供的独立扩展工具箱，收录菜单自选、提示词透视、AI 原始回复、皮肤美化、智能导入、新手教程与卡库联动。 |\n";


const MUFY_COMPARE = [
  ['Mufy 首页 / 角色广场', '透镜首页「角色卡」标签', '同款双列立绘画报，支持搜角色/@作者/标签，点「⊞ 布局」还能自由改几行几列、卡片比例与间距；上方单行切「角色卡 / 最近会话 / 收藏对话 / 收藏角色」。'],
  ['Mufy 选模型（纯爱/大模型）', '底部「✦ 模型名 ▾」或「☰ 总控」', '酒馆把大脑和文笔拆成两样：「API 模型」决定智商，「对话预设」决定文风节奏，自由混搭上限更高。'],
  ['Mufy 我的面具 / 人设', '右上角「☰ → 设置 → 人设面具」', '1:1 复刻 Mufy 居中面具库！支持新建、编辑、一键切换，还能分别绑定当前角色或当前对话，彻底防串戏。'],
  ['Mufy 背景图 / 亮度 / 模糊', '右上角「☀️」+ 底部「✦ 样式 → 底图」', '自动用角色卡立绘做底图；点右上角 ☀️ 单手调亮度/清晰度/透明度，还能为每个角色单独保存构图与缩放。'],
  ['Mufy 气泡 / 引号高光 / 字体', '聊天页底部「✦ 样式」', '顶部自带实时预览舞台，支持无气泡纯文字、10 种消息框、11 种引号特效、小说字体与首行缩进。'],
  ['Mufy 重说 / 滑卡换回复', '底部「↻ 重说」+ 回复右下角「< 1/2 >」', '每点一次重说就多一个版本（Swipe），左右翻页随时挑最合心意的那一条，不丢失旧回复。'],
  ['Mufy 修改 / 删除 / 续写 / 复制', 'AI 回复左下角「···」圆点按钮', '点开即出「删除 | 修改 | 续写 | 复制 | 透视」，不占画面空间。'],
  ['Mufy 切换开场白', '「☰ → 世界与正则 → 开场白切换」', '支持上一条/下一条与多开场白目录直跳（需在未发送第 2 楼时切换；聊开后点新对话即可再切）。'],
  ['Mufy 历史记录 / 新对话 / 分支', '顶部「💬」图标 或「☰ → 总控」', '随时查看/导入历史存档、开启新对话，或从当前楼层拉出平行剧情分支。'],
  ['Mufy 记忆 / 补充设定 / 导戏', '「世界书」+「☰ → 总控 → 作者注释」', '长期设定放世界书（🟢绿灯按关键词触发超省钱），临时想控制剧情走向直接写进「作者注释」，比敲括号稳得多！'],
  ['Mufy 没有的酒馆独家神器', '「✦ 透镜工坊」01 ~ 07 全部工具', '自由换文风预设、正则美化小剧场、隐藏旧楼层省 Token、提示词透视查失忆、本地存卡永不下架、克克卡库联动。'],
];

const MUFY_TRAPS = [
  ['习惯坑 1：直接用酒馆默认空白预设开聊，觉得“没 Mufy 会写”', '酒馆默认空白预设像普通客服。去「✦ 工坊 → 03 便捷智能导入」导入一份口碑好的对话预设 (.json) 并选「导入并立即应用」，文笔与情绪张力会立刻翻倍！'],
  ['习惯坑 2：习惯在输入框打 (括号) OOC 指挥 AI 剧情', '在酒馆里频繁用括号容易让 AI 跟着满屏输出括号。改成点「☰ → 总控 → 作者注释」写导演提示（深度填 2~4），演完那段再删掉或改掉，正文干干净净。'],
  ['习惯坑 3：世界书全开蓝灯 + 聊上百楼不隐藏旧楼层', '非核心背景请保持「🟢 绿灯（关键词触发）」；聊到 50 楼以上时，把前情写进摘要，再去「☰ → 总控 → 隐藏楼层」隐藏旧楼层，立刻又快又省钱。'],
  ['习惯坑 4：AI 突然输出空白或奇怪标签，以为模型坏了', '先点该楼左下角「··· → 透视」看「AI 原始回复」里有没有字。如果底层有字前台空白，多半是正则脚本误伤，去「☰ → 世界与正则」关掉对应正则即可。'],
];

export function initNewbieGuide() {
  const P = getHostWindow();
  const D = P.document;

  function checkBeginnerStatus() {
    const ctx = getSTContext();
    // 1. Check API model/key presence
    let hasApi = false;
    try {
      const srcSel = D.getElementById('chat_completion_source');
      const customUrl = D.getElementById('custom_api_url_text');
      const statusDot = D.querySelector('#api_button_openai .online_status_indicator, #online_status_indicator');
      const profiles = D.getElementById('connection_profiles');
      hasApi = Boolean(
        (statusDot && /green|online|connected/i.test(statusDot.className + ' ' + (statusDot.style.backgroundColor || '')))
        || (profiles && profiles.options && profiles.options.length > 1)
        || (customUrl && customUrl.value && customUrl.value.trim())
        || (ctx && ctx.chatCompletionSettings && (ctx.chatCompletionSettings.openai_model || ctx.chatCompletionSettings.google_model || ctx.chatCompletionSettings.claude_model || ctx.chatCompletionSettings.custom_model_id))
      );
    } catch (_) {}

    // 2. Check character cards count
    const charCount = (ctx && Array.isArray(ctx.characters)) ? ctx.characters.filter((c) => c && c.avatar && c.avatar !== 'none').length : 0;

    // 3. Check persona description
    const pDescEl = D.getElementById('persona_description');
    const pu = (ctx && ctx.powerUserSettings) || P.power_user || {};
    const hasPersona = Boolean(
      (pDescEl && pDescEl.value && pDescEl.value.trim().length >= 2)
      || (pu && pu.persona_descriptions && Object.values(pu.persona_descriptions).some((v) => v && v.description && v.description.trim().length >= 2))
    );

    return { hasApi, charCount, hasPersona };
  }

  function renderPanel(container, state = {}) {
    let tab = state.guideTab || 'mufy'; // mufy | lessons | checklist | glossary
    let search = '';
    let openChapId = 'ch0';

    const paint = () => {
      let bodyHtml = '';
      if (tab === 'mufy') {
        const kw = search.trim().toLowerCase();
        const filteredCmp = kw
          ? MUFY_COMPARE.filter(([a, b, c]) => (a + ' ' + b + ' ' + c).toLowerCase().includes(kw))
          : MUFY_COMPARE;
        bodyHtml = `
          <div class="ws-card" style="background:linear-gradient(105deg,var(--acc-soft),var(--card));border-color:rgba(183,158,255,0.36);">
            <div style="font-size:14.5px;font-weight:700;color:#fff;margin-bottom:5px;">🔄 从 Mufy 转酒馆：1 分钟无痛上手</div>
            <div style="font-size:12px;color:var(--lens-muted);line-height:1.6;">
              透镜已经把酒馆重构成了你最熟悉的 Mufy 手感（双列画报首页、居中面具库、底图亮度浮卡、重说翻页、折叠操作条）。唯一的新观念只有一句话：<br>
              <b style="color:#fff;">Mufy 是精装成品房；酒馆是「大脑 (API) + 文风 (预设) + 剧本 (角色卡)」自由拼装！</b>
            </div>
          </div>

          <input class="ws-inp" id="ng-search" type="text" placeholder="搜 Mufy 功能怎么对应（如：面具、模型、开场白、重说、记忆）…" value="${escHtml(search)}">

          <div class="ws-sec-head"><span>Mufy → 酒馆（透镜版）1 对 1 对照表</span><span class="ws-sub">${filteredCmp.length} 项</span></div>
          <div class="ws-stack">
            ${filteredCmp.length ? filteredCmp.map(([mufyFn, stFn, tip]) => `
              <div class="ws-card">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:5px;">
                  <span class="ws-badge" style="color:#fde68a;border-color:rgba(251,191,36,0.35);background:rgba(251,191,36,0.12);">Mufy · ${escHtml(mufyFn)}</span>
                  <span style="font-size:11.5px;font-weight:700;color:var(--lens-accent-hi);">→ ${escHtml(stFn)}</span>
                </div>
                <div style="font-size:12px;color:var(--lens-muted);line-height:1.58;">${escHtml(tip)}</div>
              </div>
            `).join('') : '<div class="ws-empty">没有找到匹配的对照项</div>'}
          </div>

          <div class="ws-sec-head"><span>⚠ Mufy 老玩家转酒馆最常踩的 4 个习惯坑</span></div>
          <div class="ws-stack">
            ${MUFY_TRAPS.map(([title, desc]) => `
              <div class="ws-card">
                <div style="font-size:13px;font-weight:700;color:#fecaca;margin-bottom:4px;">${escHtml(title)}</div>
                <div style="font-size:12px;color:var(--lens-muted);line-height:1.6;">${escHtml(desc)}</div>
              </div>
            `).join('')}
          </div>

          <div class="ws-row-gap">
            <button type="button" class="ws-btn primary" id="ng-mufy-check" style="flex:1;">✅ 去做 3 步上车自检 ›</button>
            <button type="button" class="ws-btn" id="ng-mufy-imp" style="flex:1;">📥 去导卡 / 导预设 ›</button>
          </div>
        `;
      } else if (tab === 'checklist') {
        const st = checkBeginnerStatus();
        const doneCnt = Number(st.hasApi) + Number(st.charCount > 0) + Number(st.hasPersona);
        bodyHtml = `
          <div class="ws-card">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
              <div style="font-size:14.5px;font-weight:700;color:#fff;">🚀 零基础 3 步上车自检</div>
              <span class="ws-badge" style="color:#86efac;border-color:rgba(134,239,172,0.4);background:rgba(34,197,94,0.14);">已完成 ${doneCnt} / 3</span>
            </div>
            <div style="font-size:12px;color:var(--lens-muted);line-height:1.55;">
              第一次打开酒馆不用慌！系统已自动检测你当前的配置进度，把下面 3 步全部点亮就能顺畅开始对话：
            </div>
          </div>

          <div class="ws-stack">
            <div class="ws-card">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                <div style="font-weight:600;color:#fff;">第 1 步：接上 AI 大脑（配置 API）</div>
                <span class="ws-sub" style="color:${st.hasApi ? '#86efac' : '#fbbf24'};">${st.hasApi ? '✓ 已检测到配置' : '待配置'}</span>
              </div>
              <div style="font-size:12px;color:var(--lens-muted);margin:6px 0 9px;line-height:1.55;">
                点击下方按钮打开酒馆「API 连接」面板，选择渠道并填入 API 地址与密钥，连接成功后选好模型。
              </div>
              <button type="button" class="ws-btn primary" id="ng-go-api">前往配置 API 连接 ›</button>
            </div>

            <div class="ws-card">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                <div style="font-weight:600;color:#fff;">第 2 步：装入你的第一张角色卡</div>
                <span class="ws-sub" style="color:${st.charCount > 0 ? '#86efac' : '#fbbf24'};">${st.charCount > 0 ? `✓ 已有 ${st.charCount} 张角色卡` : '暂无角色卡'}</span>
              </div>
              <div style="font-size:12px;color:var(--lens-muted);margin:6px 0 9px;line-height:1.55;">
                把下载好的角色卡（.png 图片或 .json 文件）丢进智能导入器，透镜会自动识别并帮你一键开聊。
              </div>
              <div class="ws-row-gap">
                <button type="button" class="ws-btn primary" id="ng-go-imp" style="flex:1;">去「03 便捷智能导入」导卡 ›</button>
                <button type="button" class="ws-btn" id="ng-go-kaku" style="flex:1;">从克克卡库同步 ›</button>
              </div>
            </div>

            <div class="ws-card">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                <div style="font-weight:600;color:#fff;">第 3 步：戴上你的「人设面具」（我是谁）</div>
                <span class="ws-sub" style="color:${st.hasPersona ? '#86efac' : '#fbbf24'};">${st.hasPersona ? '✓ 已填写人设' : '建议填写'}</span>
              </div>
              <div style="font-size:12px;color:var(--lens-muted);margin:6px 0 9px;line-height:1.55;">
                填好你在故事里的名字和简介，让 AI 知道你的身份与性格，聊天代入感瞬间翻倍！
              </div>
              <button type="button" class="ws-btn primary" id="ng-go-persona">前往设置人设面具 ›</button>
            </div>
          </div>
        `;
      } else if (tab === 'lessons') {
        const kw = search.trim().toLowerCase();
        const filtered = kw
          ? CHAPTERS.filter((c) => (c.tag + ' ' + c.title + ' ' + c.summary + ' ' + c.blocks.join(' ')).toLowerCase().includes(kw))
          : CHAPTERS;

        bodyHtml = `
          <div class="ws-row-gap">
            <input class="ws-inp" id="ng-search" type="text" placeholder="搜教程关键词（如：蓝灯、空白、抢话、API、卡库）…" value="${escHtml(search)}">
            <button type="button" class="ws-btn" id="ng-dl" style="flex-shrink:0;">⬇ 下载</button>
          </div>
          <div class="ws-stack">
            ${filtered.length ? filtered.map((ch) => {
              const isOpen = kw ? true : openChapId === ch.id;
              return `
                <div class="ws-card" style="padding:0;overflow:hidden;">
                  <button type="button" class="ws-acc-head" data-chap="${ch.id}">
                    <div style="min-width:0;text-align:left;">
                      <div class="ws-sub" style="color:var(--lens-accent-hi);margin-bottom:2px;">${escHtml(ch.tag)}</div>
                      <div style="font-size:13.5px;font-weight:600;color:#fff;line-height:1.35;">${escHtml(ch.title)}</div>
                      <div style="font-size:11.5px;color:var(--lens-muted);margin-top:3px;">${escHtml(ch.summary)}</div>
                    </div>
                    <span style="font-size:12px;color:var(--lens-dim);flex-shrink:0;">${isOpen ? '▴' : '▾'}</span>
                  </button>
                  ${isOpen ? `
                    <div class="ws-acc-body">
                      ${ch.blocks.map((p) => `<p style="margin:0 0 7px 0;">${escHtml(p)}</p>`).join('')}
                    </div>
                  ` : ''}
                </div>
              `;
            }).join('') : '<div class="ws-empty">没有找到匹配的教程章节，试试换个关键词</div>'}
          </div>
        `;
      } else {
        const kw = search.trim().toLowerCase();
        const filtered = kw
          ? GLOSSARY.filter(([t, d]) => (t + ' ' + d).toLowerCase().includes(kw))
          : GLOSSARY;
        bodyHtml = `
          <input class="ws-inp" id="ng-search" type="text" placeholder="搜索酒馆黑话（如：Token、Swipe、蓝灯、正则）…" value="${escHtml(search)}">
          <div class="ws-card-list">
            ${filtered.length ? filtered.map(([term, desc]) => `
              <div class="ws-list-row" style="align-items:flex-start;flex-direction:column;gap:4px;">
                <div style="font-size:13px;font-weight:700;color:var(--lens-accent-hi);">${escHtml(term)}</div>
                <div style="font-size:12px;color:var(--lens-muted);line-height:1.58;">${escHtml(desc)}</div>
              </div>
            `).join('') : '<div class="ws-empty">没有匹配的词条</div>'}
          </div>
        `;
      }

      container.innerHTML = `
        <div class="ws-seg-4">
          <button type="button" class="ws-seg-btn ${tab === 'mufy' ? 'active' : ''}" data-gt="mufy">🔄 Mufy速通</button>
          <button type="button" class="ws-seg-btn ${tab === 'lessons' ? 'active' : ''}" data-gt="lessons">📖 8课教程</button>
          <button type="button" class="ws-seg-btn ${tab === 'checklist' ? 'active' : ''}" data-gt="checklist">✅ 3步自检</button>
          <button type="button" class="ws-seg-btn ${tab === 'glossary' ? 'active' : ''}" data-gt="glossary">📚 词典</button>
        </div>
        ${bodyHtml}
      `;

      container.querySelectorAll('[data-gt]').forEach((b) => {
        b.addEventListener('click', () => { tab = b.getAttribute('data-gt'); search = ''; paint(); });
      });

      const sInp = container.querySelector('#ng-search');
      if (sInp) {
        sInp.addEventListener('input', () => {
          search = sInp.value;
          const pos = sInp.selectionStart;
          paint();
          const nxt = container.querySelector('#ng-search');
          if (nxt) { nxt.focus(); try { nxt.setSelectionRange(pos, pos); } catch (_) {} }
        });
      }

      const dlBtn = container.querySelector('#ng-dl');
      if (dlBtn) dlBtn.addEventListener('click', () => downloadTextFile('SillyTavern_透镜零基础保姆教程.md', BEGINNER_MD));

      container.querySelectorAll('[data-chap]').forEach((b) => {
        b.addEventListener('click', () => {
          const cid = b.getAttribute('data-chap');
          openChapId = openChapId === cid ? '' : cid;
          paint();
        });
      });

      const goApi = container.querySelector('#ng-go-api');
      if (goApi) {
        goApi.addEventListener('click', () => {
          if (P.__lensOS && P.__lensOS.closeWorkshop) P.__lensOS.closeWorkshop();
          const icon = D.querySelector('#sys-settings-button .drawer-icon');
          if (icon) icon.click();
        });
      }
      const mCheck = container.querySelector('#ng-mufy-check');
      if (mCheck) mCheck.addEventListener('click', () => { tab = 'checklist'; search = ''; paint(); });
      const mImp = container.querySelector('#ng-mufy-imp');
      if (mImp) mImp.addEventListener('click', () => openWorkshop('importer'));
      const goImp = container.querySelector('#ng-go-imp');
      if (goImp) goImp.addEventListener('click', () => openWorkshop('importer'));
      const goKaku = container.querySelector('#ng-go-kaku');
      if (goKaku) goKaku.addEventListener('click', () => openWorkshop('kaku'));
      const goPs = container.querySelector('#ng-go-persona');
      if (goPs) {
        goPs.addEventListener('click', () => {
          if (P.__lensOS && P.__lensOS.closeWorkshop) P.__lensOS.closeWorkshop();
          const icon = D.querySelector('#persona-management-button .drawer-icon');
          if (icon) icon.click();
        });
      }
    };

    paint();
  }

  return { renderPanel };
}
