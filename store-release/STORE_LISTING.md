# Chrome Web Store 上架资料包（可直接复制粘贴）

> 所有待上传文件均已同步至最新版本，位于同目录 `store-release/` 下：
> - **扩展包（Package）**：`power-mode-typing-v1.0.0.zip`（Manifest V3，已排除测试与开发文件）
> - **商店图标（Store icon, 128×128）**：`store-icon-128x128.png`
> - **商店截图（Screenshots, 1280×800, 24-bit RGB）**：
>   1. `screenshot-1-typing-aps.png`
>   2. `screenshot-2-volcano-eruption.png`
>   3. `screenshot-3-settings-popup.png`
> - **小号推广图（Small promo tile, 440×280, 24-bit RGB）**：`promo-small-440x280.png`

---

## 一、商店商品详情（Store Listing）

- **推荐分类（Category）**：`Fun`（娱乐）或 `Productivity`（效率工具）
- **默认语言（Primary language）**：`English` 或 `Chinese (Simplified)`（可在后台同时添加中英文两套本地化文案）

### 1. 中文版文案（Chinese - Simplified）

**名称（Name）：**
```text
Fun Typing
```

**简短摘要（Summary，≤ 132 字符）：**
```text
Atom 风格网页打字特效：实时手速 APS 爱心粒子、输入框震动、Combo 计数，以及可自定义触发方式的火山爱心能量喷发。
```

**详细说明（Description）：**
```text
把经典 Atom 编辑器插件 activate-power-mode 的爽快打字体验带到 Chrome 浏览器！支持 Google Gemini、ChatGPT、Claude、GitHub 以及绝大多数网页输入框，让每一次敲击都飞出灵动爱心与火花反馈。

✨ 核心亮点
• 实时手速（APS）驱动爱心粒子爆发：
  自动统计每秒按键次数（Actions Per Second），并与 Combo 同屏以紧凑小字展示。慢速敲击（≤ 1/s）仅弹出零星几颗小爱心；高速输入（≥ 5/s）触发满屏旋转爱心、拖尾光束与四角星芒；APS 显示分三档动效：[1, 4] 温柔微弹，[5, 7] 随手速逐渐激烈，[8, +∞) 达到色散动态模糊顶峰。
• Combo 结束火山爱心能量喷发：
  默认按 Enter 立刻结算喷发（自动跳过输入法选词回车与 Shift+Enter 换行）。如果没有按触发键，停打 5 秒后连击数字会在 3 秒内倒数到 0；这 3 秒里继续打字，就从还没减完的数字接着往上加。减到 0 后浮层再渐渐淡出，下一次打字从 1 开始。倒数过程中按下触发键，会按当时的数字喷发。若在设置里把触发方式选为「自动」，则仍在停打约 3 秒后直接喷发。也可改为只在 Ctrl/Cmd + Enter 时喷发。喷发时长随 Combo 递增，最长不超过 5 秒。右上角连击浮层始终显示英文。
• 全语言输入法默认支持：
  默认支持英文、中文拼音/五笔、日文、韩文、Emoji 等所有语言输入，适配 macOS 与 Windows 主流输入法；并自动忽略密码框（input[type="password"]），安全无打扰。
• 现代富文本编辑器与 Gemini 专项适配：
  兼容 contenteditable 富文本编辑区与原生 textarea/input，只读测算光标位置不篡改页面 DOM；针对 gemini.google.com 自动精准震动输入卡片，不破坏页面弹窗定位。

⚙️ 丰富可定制设置（点击浏览器右上角扩展图标即可实时调整并试打预览）
1. 火山喷发开关与触发方式（可自由配置）：
   - 结束喷发：支持「🌋 火山（默认）」或「关闭」。
   - 按键喷发触发方式：
     (1) Enter 喷发（默认）：敲击 Enter 立即结算 Combo 并火山喷发（自动跳过输入法选词回车与 Shift+Enter 换行）；
     (2) Ctrl/Cmd + Enter 喷发：仅在按下 Ctrl/Cmd + Enter 时立即喷发，普通 Enter 保持正常累计；
     (3) 自动：不用快捷键，停打约 3 秒后自动喷发。
2. 爱心粒子设置：精选 2 套配色主题（Haruki 默认 / 彩虹），支持自由调节基准数量（默认 4）与粒子大小（默认 3.5）。
3. 震动与 Combo 浮层：支持震动强度调节（新安装默认 1；已保存的强度不会被覆盖）、震动目标切换（智能输入框 / 整个页面），以及 Combo 显示位置切换（右上角 / 右下角）。界面语言跟随 Chrome。
4. 输入法触发模式：支持「全语言实时（默认，拼音敲击过程同步触发）」或「仅上屏触发」。
5. 合成打字音效：内置零外链 Web Audio API 音效（默认关闭，可选机械轴 / 电光音效 / 打字机及音量调节）。
6. 生效站点范围：支持「所有网站（可一键暂停当前站点）」或「仅白名单网站（内置 gemini.google.com、chatgpt.com、claude.ai、github.com 并支持自由增删）」。

🔒 隐私与性能承诺
• 100% 纯本地运行，零外部网络请求，零统计埋点，绝不读取、存储或上传你输入的任何文本内容。
• 所有动画渲染在独立 Shadow DOM 与 Canvas 中，空闲自动休眠，不污染网页样式。
```

---

### 2. English Listing Copy（英文版）

**Name:**
```text
Fun Typing
```

**Summary (≤ 132 chars):**
```text
Atom-style Power Mode for web inputs: APS-reactive heart particles, shake, combo counter & customizable volcano eruptions.
```

**Description:**
```text
Bring the iconic Atom editor "activate-power-mode" typing experience to Chrome! Works across Google Gemini, ChatGPT, Claude, GitHub, and nearly every web input field with buttery-smooth 60/120fps animations.

✨ Key Features
• APS-Reactive Heart Particle Bursts & Kinetic Speed HUD:
  Tracks your live Actions Per Second (APS) alongside your Combo counter. Gentle typing (≤ 1 APS) spawns delicate mini hearts, while rapid typing (≥ 5 APS) unleashes dense bursts of tumbling hearts, streaks, and stars. APS visuals scale across three tiers: gentle glow/bounce at 1–4 APS, progressively intensifying motion blur at 5–7 APS, and peak chromatic overdrive at 8+ APS.
• Post-Combo Volcano Heart Eruption:
  Enter settles the combo and erupts immediately (IME confirm and Shift+Enter are ignored). If you never press the trigger, the combo number counts down to 0 over 3 seconds after 5 seconds of idle. Typing during that countdown continues upward from the number still on screen. At 0 the HUD fades out, and the next keystroke starts at 1. Pressing the trigger during the countdown erupts at the current value. Choose Auto to keep erupting after a short pause (about 3 seconds) with no countdown. Ctrl/Cmd+Enter is the other shortcut. Eruption length scales with the combo and is capped at 5 seconds. The combo HUD itself stays in English.
• All Languages Supported by Default:
  Works seamlessly with English, Chinese Pinyin/IME, Japanese, Korean, Emoji, and more. Automatically skips password fields.
• Optimized for Modern Rich Editors & Gemini:
  Read-only Selection/Range caret tracking for contenteditable editors (never mutates host DOM) plus Shadow DOM Mirror Div tracking for native textarea/input elements.

⚙️ Fully Customizable Settings (Click the extension icon to tune & live-preview)
1. Volcano Eruption & Trigger Controls:
   - Eruption Effect: Volcano (default) or Off.
   - Keyboard Eruption Trigger:
     (1) Enter (default): Press Enter to immediately settle your Combo and erupt (safely ignores IME confirmation Enter and Shift+Enter newlines);
     (2) Ctrl/Cmd + Enter: Only erupt immediately on Ctrl/Cmd + Enter;
     (3) Auto: No keyboard shortcut. Erupts after about 3 seconds without typing.
2. Heart Particle Controls: Toggle on/off, adjust base count (default 4) & size (default 3.5), and switch between Haruki (default) and Rainbow palettes.
3. Shake & Combo HUD: Adjust shake intensity (default 1 on new installs; a value you already saved is kept), switch between Smart Input Container or Whole Page shake, and place the Combo HUD at the top-right or bottom-right. The popup follows your Chrome language.
4. IME Mode: Trigger on every keystroke across all languages (default) or on text commit only.
5. Built-in Synthesized Sound: Optional Web Audio typing sounds (Off by default; Mechanical, Spark, Typewriter + volume slider).
6. Site Scope: Run on All Websites (with 1-click pause per site) or Allowlist Only (customizable domain list).

🔒 Privacy First
• 100% local execution. Zero network requests, zero analytics, zero text collection. Password fields are automatically ignored.
```

---

## 二、隐私权做法与权限审核填写参考（Privacy Practices Tab）

### 1. Single purpose description（单一用途说明）
```text
Renders optional Atom-style visual typing animations (heart particles, subtle container shake, combo/APS counter, volcano energy bursts, and optional local Web Audio sounds) when users type in web input fields.
```

### 2. Permission justifications（权限用途说明）

- **`storage`：**
```text
Used exclusively to persist the user's local extension preferences (particle theme, particle count/size, shake intensity, volcano eruption & keyboard trigger mode, sound mode, site allowlist/disabled hosts) via chrome.storage.sync and local high-score combo via chrome.storage.local.
```

- **`activeTab`：**
```text
Used only when the user opens the extension popup to display the current tab's hostname and let the user pause/resume or add/remove the current domain in their allowlist with one click.
```

- **Host permissions（`<all_urls>` in content_scripts）：**
```text
Allows the visual typing overlay to work on any website input field the user chooses to type in, including modern rich-text web apps (such as Gemini, ChatGPT, Claude, and GitHub) as well as general web forms. The user can restrict execution to an explicit domain allowlist or pause specific sites at any time. No typed text is ever stored, logged, or transmitted.
```

### 3. Remote code（远程代码）
- 选择：**No, I am not using Remote code**

### 4. Data usage（数据使用情况）
- **不勾选任何用户数据收集项**，勾选全部 3 项合规声明。

---

## 三、上传上架操作步骤（约 3 分钟）

1. 访问 [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole) 并使用 Google 账号登录（首次使用需支付一次性 \$5 USD 开发者注册费并验证邮箱）。
2. 点击 **New Item（新增项）**，上传 `store-release/power-mode-typing-v1.0.0.zip`。
3. 依次填写：
   - **Store listing**：粘贴上方中/英文文案，上传 `store-icon-128x128.png`、3 张 `screenshot-*.png` 以及 `promo-small-440x280.png`。
   - **Privacy practices**：粘贴上方单一用途与 3 项权限说明，勾选零数据收集与无远程代码；隐私政策 URL 直接填写：`https://gist.github.com/windmanmade/800cf48cfe82beeec33e2256e26a2681`。
   - **Distribution**：选择公开（Public）及发布地区。
4. 点击 **Save draft** 确认无警告后，点击 **Submit for review（提交审核）**。
