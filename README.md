# Fun Typing (Chrome Extension)

原名 `Power Mode Typing`，将经典 Atom 编辑器插件 `activate-power-mode` 的打字动画效果带到 Chrome 浏览器网页输入框中，让日常打字更解压好玩，并针对 `https://gemini.google.com/app` 等现代富文本站点做了专项适配。

## 核心特性

- **全语言默认触发**：支持英文、中文拼音/五笔输入法（含实时拼音敲击与选词上屏）、日文、韩文、Emoji 等所有语言输入；也可在弹窗中切换为“仅上屏触发”。
- **多类型输入框兼容**：
  - `contenteditable` 富文本编辑器（Gemini、ChatGPT、Claude、Notion、X 等）：只读 `Selection / Range` 测算光标位置，不篡改宿主 DOM，避免 Angular/Quill/ProseMirror 光标跳动。
  - 原生 `<textarea>` 与 `<input>`：通过 Shadow DOM 内隐藏 Mirror Div 精确计算光标像素坐标。
  - 自动跳过 `<input type="password">` 密码框。
- **Gemini 专项优化**：不依赖易变的 Angular `_ngcontent-*` 哈希属性，自动定位 `fieldset.input-area-fieldset` 作为局部震动容器，视觉精致且不影响页面其他浮层定位；Combo 浮层支持固定在**右上角（默认）**或**右下角**。
- **经典 Power Mode 套件 + APS 动态爆发 + 爱心火山喷发**：
  - **实时 APS（Actions Per Second）**：与 Combo 组合以小字同屏展示；打字速度 `≤ 1/s` 时只弹出零星几颗小爱心，`≥ 5/s` 释放大量爱心、光束与星芒；APS 动效分三档：`[1, 4]` 柔和微弹、`[5, 7]` 随数值渐进激烈、`[8, +∞)` 顶峰色散残影。
  - **高帧率 Canvas 爱心粒子系统**（适配 macOS Retina 与 120Hz ProMotion，精选 `Haruki` 与 `彩虹` 2 套配色；`Haruki` 在 `APS ≥ 3` 时自动点亮红/粉/紫/黄/金鲜艳色；默认基准数量 `4`、大小 `3.5`）
  - **阻尼式输入框/页面震动**（新安装默认强度 `1`，随手速动态调节力度，结束后彻底还原 `transform`；已经保存过的强度不会被改写）
  - **Combo 结束火山爱心能量喷发**：默认按 `Enter` 立即结算喷发（跳过输入法选词与 `Shift+Enter` 换行），也可改为 `Ctrl/Cmd + Enter`。若停打 **5 秒**仍没按触发键，连击数字会在 **3 秒**内倒数到 0（这 3 秒里继续打字，就从屏幕上剩下的数字接着往上加），到 0 后浮层再渐隐；下一次按键从 1 开始。只有按下所选触发键才会喷发，倒数途中按下也按当前数字喷发。设置里的「自动」仍是停顿约 **3 秒**后直接喷发（存储值 `none`）。右上角浮层文字（COMBO、MAX、ERUPTING、POWER MODE 等）始终是英语；弹窗跟随浏览器语言。
  - **零外链 Web Audio API 合成打字音效**（机械轴 / 电光 / 打字机，可在弹窗开启）
- **界面语言跟随 Chrome**：弹窗、名称和简介使用 `_locales/<lang>/messages.json`。默认英语，并提供简体中文、繁体中文、日语、韩语、西班牙语、巴西葡萄牙语、法语、德语。扩展名只写在各语言的 `extName` 里（目前都是 `Fun Typing`）。连击浮层不翻译。
- **灵活作用域**：默认全站开启，可在弹窗一键“本站暂停”或切换为“仅白名单网站”模式（内置 `gemini.google.com` 等常用站点）。

## 安装方法（无需构建，直接加载）

1. 在 Chrome 地址栏打开 `chrome://extensions/`
2. 打开右上角 **开发者模式（Developer mode）**
3. 点击左上角 **加载已解压的扩展程序（Load unpacked）**
4. 选择本目录：`power-mode-extension`
5. 打开 `https://gemini.google.com/app`（或任意网页输入框）直接打字即可体验！
   > 如果 Gemini 页面之前已经打开，首次安装扩展后刷新一下页面即可生效。

## 目录结构

```text
power-mode-extension/
├── manifest.json            # Manifest V3 扩展配置
├── icons/                   # 16 / 48 / 128px 扩展图标
├── src/
│   ├── shared/
│   │   ├── defaults.js      # 默认配置、站点适配规则、调色板、空闲结算
│   │   └── i18n.js          # chrome.i18n.getMessage，以及本地演示页的英文回退
│   ├── content/
│   │   ├── caret.js         # 光标坐标测算 (contenteditable + Mirror Div)
│   │   ├── particles.js     # 高 DPI Canvas 粒子系统
│   │   ├── shake.js         # 安全震动引擎 (支持 Gemini fieldset 精准震动)
│   │   ├── combo.js         # Shadow DOM Combo 浮层与里程碑动效
│   │   ├── sound.js         # Web Audio 合成音效
│   │   └── content.js       # 事件委托与多语言/IME 去重调度
│   └── popup/
│       ├── popup.html       # 控制面板与实时试打框
│       ├── popup.css
│       └── popup.js
├── _locales/                # Chrome i18n：en（默认）以及 zh_CN、zh_TW、ja、ko、es、pt_BR、fr、de
└── test/
    ├── demo.html            # 本地交互测试页（含 Gemini 仿真输入框）
    └── settings-and-i18n.test.mjs
```

## 更新日志

### 1.1.0

- 弹窗和扩展名称/简介改为 Chrome 标准 i18n（`default_locale: en`，`__MSG_extName__` / `chrome.i18n.getMessage`）。英语是默认语言；另外提供 zh_CN、zh_TW、ja、ko、es、pt_BR、fr、de。右上角连击浮层（COMBO、MAX、ERUPTING、里程碑）保持英语。扩展名集中在 `extName`，目前每种语言都是 `Fun Typing`。
- 输入框震动强度的默认值改为 `1`。只影响从未把该值写入 `chrome.storage` 的安装；已经存过的数字（包括以前的默认值 3）保持不变。
- 连击：Enter / Ctrl(⌘)+Enter 仍会立刻喷发。停打 5 秒后数字用 3 秒倒数到 0，倒数中继续打字就从当前数字往上加；到 0 后浮层渐隐，下一次从 1 开始。倒数中按下触发键，按当时的数字喷发。若触发方式选的是「自动」（`eruptionTrigger: "none"`），仍在 `comboTimeoutMs`（默认 3 秒）后直接喷发。

本地检查：`node --test test/settings-and-i18n.test.mjs`
