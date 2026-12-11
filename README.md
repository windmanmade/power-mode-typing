# Fun Typing

Fun Typing is a Chrome extension (Manifest V3). It was previously published as Power Mode Typing. Version **1.1.0** draws heart particles, a light shake, and an English combo counter while you type in web fields, and it can finish a combo with a volcano of hearts.

The current version is read from `manifest.json`. There is no build step.

## English

### Features

- **Heart particles** on text fields, including `contenteditable` editors (Gemini, ChatGPT, Claude, and similar) and normal `input` / `textarea` fields. The caret is measured without rewriting the page. Password inputs are not handled, so `<input type="password">` is skipped, along with disabled and read-only fields.
- **Combo HUD**, fixed to the top-right by default (bottom-right is optional). The HUD words stay in English in every locale: `COMBO`, `MAX`, `APS`, `ERUPTING`, and milestone lines such as `POWER MODE!`.
- **Idle combo**, when the trigger is Enter or Ctrl/Cmd+Enter:
  1. After **5 seconds** with no typing, the combo stops increasing.
  2. The number **counts down to 0 over 3 seconds**.
  3. Typing during those 3 seconds continues upward from the number still on screen. No volcano.
  4. At 0, the HUD fades out. The next keystroke starts a new combo at 1 and the HUD fades back in.
- **Eruption.** Enter (default) or Ctrl/Cmd+Enter erupts immediately, including during the countdown, using the number on screen if it is still above 0. IME confirmation Enter and Shift+Enter do not erupt. The **Auto** option (`eruptionTrigger: "none"`) still erupts after a short pause (about 3 seconds) and does not use the countdown.
- **Shake.** New installs default to intensity **1**. A value already saved in `chrome.storage` is left as-is, including an older saved default of 3.
- **Popup languages.** English is the default. Also shipped: Simplified Chinese (`zh_CN`), Traditional Chinese (`zh_TW`), Japanese (`ja`), Korean (`ko`), Spanish (`es`), Brazilian Portuguese (`pt_BR`), French (`fr`), and German (`de`). The store name is the `extName` message, currently `Fun Typing` in every locale.
- **Scope.** On for all sites by default. The popup can pause the current site, or limit effects to an allowlist.
- **Optional sounds** are synthesized in the page with the Web Audio API (mechanical, spark, typewriter). They are off by default.

### Privacy

Fun Typing runs entirely in the browser. It does not collect typed text, it makes no network requests, and it does not load remote code. Details, including the `storage` and `activeTab` permissions and the `<all_urls>` content script, are in [`store-release/PRIVACY_POLICY.md`](store-release/PRIVACY_POLICY.md).

### Load the unpacked extension

1. Open `chrome://extensions/`.
2. Turn on **Developer mode**.
3. Click **Load unpacked**.
4. Select **this repository's root**: the folder that contains `manifest.json`. After a normal clone that folder is named `power-mode-typing`. There is no `power-mode-extension` directory.
5. Type in any web field. Refresh tabs that were already open.

`test/demo.html` is only a local playground. It is not part of the installed extension.

### Tests

No install step. Node.js 18 or newer:

```bash
node --test test/settings-and-i18n.test.mjs
```

### Package for the Chrome Web Store

```bash
./scripts/package.sh
```

The script reads the version from `manifest.json` and writes `store-release/fun-typing-v<version>.zip`. For 1.1.0 that file is `store-release/fun-typing-v1.1.0.zip`.

The zip root contains only the runtime set:

| Path | Why it is required |
| --- | --- |
| `manifest.json` | Extension manifest. |
| `_locales/` | Required once `default_locale` is set. Popup and manifest strings. |
| `icons/` | Toolbar and store icons referenced by the manifest (`icon16.png`, `icon48.png`, `icon128.png`). The popup also uses `icons/icon48.png`. |
| `src/` | Content scripts, shared defaults and i18n, and the popup (`popup.html`, `popup.css`, `popup.js`). |

Nothing else is loaded at runtime. There is no background service worker, no extra image or font file, and no remote asset. `test/`, `store-release/` (screenshots, listing copy, the zip itself), `scripts/`, `README.md`, and `.git` are not in the package and are not needed to run the extension.

### Layout

```text
.
├── manifest.json
├── _locales/                 # en (default), zh_CN, zh_TW, ja, ko, es, pt_BR, fr, de
├── icons/
├── src/
│   ├── shared/               # defaults.js, i18n.js
│   ├── content/              # caret, particles, shake, combo, sound, content.js
│   └── popup/                # popup.html, popup.css, popup.js
├── scripts/package.sh
├── test/                     # demo page and node:test; not shipped
└── store-release/            # listing copy, privacy policy, screenshots, zips
```

### Changelog

#### 1.1.0

- Popup and manifest strings use Chrome i18n. The combo HUD stays in English.
- Shake intensity defaults to 1 for installs that have not saved a value.
- Enter / Ctrl/Cmd+Enter: 5 seconds idle, then a 3 second count-down, then fade. Auto still erupts after about 3 seconds.

## 简体中文

Fun Typing 是一个 Manifest V3 的 Chrome 扩展，以前的商店名称是 Power Mode Typing。当前版本 **1.1.0**。你在网页输入框里打字时，它会画出爱心粒子、轻微震动和英文连击计数，并可以在连击结束时喷发一簇爱心火山。版本号写在 `manifest.json` 里。不需要构建。

### 功能

- **爱心粒子。** 支持 `contenteditable`（Gemini、ChatGPT、Claude 等）以及普通 `input` / `textarea`。只读取光标位置，不改写页面。`<input type="password">` 不在处理的输入类型里，因此密码框不会触发；禁用和只读输入框同样跳过。
- **连击浮层。** 默认固定在右上角，也可以改到右下角。浮层上的字在所有语言里都是英语：`COMBO`、`MAX`、`APS`、`ERUPTING`，以及 `POWER MODE!` 这类里程碑。
- **空闲连击**（触发方式为 Enter 或 Ctrl/Cmd+Enter 时）：
  1. 停打 **5 秒**后，连击不再增加。
  2. 数字在 **3 秒**内倒数到 0。
  3. 这 3 秒里如果继续打字，就从屏幕上剩下的数字往上加，不喷发。
  4. 减到 0 后浮层渐隐。下一次按键从 1 开始，浮层再淡入。
- **喷发。** 默认按 Enter 立刻喷发，也可以改成 Ctrl/Cmd+Enter。倒数过程中按下触发键，会按当时仍大于 0 的数字喷发。输入法确认用的 Enter 和 Shift+Enter 不会喷发。**自动**（存储值 `eruptionTrigger: "none"`）仍是停顿约 3 秒后直接喷发，不走这段倒数。
- **震动。** 新安装的默认强度是 **1**。已经写进 `chrome.storage` 的数值不会被覆盖，包括以前保存过的默认值 3。
- **弹窗语言。** 默认英语。另外提供简体中文（`zh_CN`）、繁体中文（`zh_TW`）、日语（`ja`）、韩语（`ko`）、西班牙语（`es`）、巴西葡萄牙语（`pt_BR`）、法语（`fr`）、德语（`de`）。扩展名是各语言文件里的 `extName`，目前都是 `Fun Typing`。
- **作用范围。** 默认所有网站。弹窗里可以暂停当前网站，或改成只在白名单里生效。
- **可选音效**用页面里的 Web Audio API 合成（机械轴、电光、打字机），默认关闭。

### 隐私

Fun Typing 只在浏览器里运行。不收集输入的文字，自己不发起网络请求，也不加载远程代码。`storage`、`activeTab` 权限，以及匹配 `<all_urls>` 的内容脚本，说明见 [`store-release/PRIVACY_POLICY.md`](store-release/PRIVACY_POLICY.md)。

### 加载未打包的扩展

1. 打开 `chrome://extensions/`。
2. 打开**开发者模式**。
3. 点击**加载已解压的扩展程序**。
4. 选择**本仓库的根目录**，也就是包含 `manifest.json` 的那一层。普通克隆后，这个文件夹的名字是 `power-mode-typing`。仓库里没有名为 `power-mode-extension` 的目录。
5. 在任意网页输入框里打字。已经打开的标签页需要刷新一次。

`test/demo.html` 只是本地试玩页，不属于安装后的扩展。

### 测试

不需要安装依赖。需要 Node.js 18 或更新版本：

```bash
node --test test/settings-and-i18n.test.mjs
```

### 打包上传商店

```bash
./scripts/package.sh
```

脚本从 `manifest.json` 读取版本号，写出 `store-release/fun-typing-v<version>.zip`。1.1.0 对应 `store-release/fun-typing-v1.1.0.zip`。

压缩包的根目录只有运行时需要的这些路径：

| 路径 | 为什么需要 |
| --- | --- |
| `manifest.json` | 扩展清单。 |
| `_locales/` | 设置了 `default_locale` 之后必须带上。弹窗和清单文案。 |
| `icons/` | 清单引用的工具栏图标（`icon16.png`、`icon48.png`、`icon128.png`）。弹窗也使用 `icons/icon48.png`。 |
| `src/` | 内容脚本、共享的默认配置和 i18n，以及弹窗（`popup.html`、`popup.css`、`popup.js`）。 |

运行时不会再加载别的文件。没有后台 Service Worker，没有额外的图片或字体，也没有远程资源。`test/`、`store-release/`（截图、上架文案、压缩包本身）、`scripts/`、`README.md` 和 `.git` 都不在安装包里，运行扩展也不需要它们。

### 更新记录

#### 1.1.0

- 弹窗和清单文案使用 Chrome i18n。连击浮层保持英语。
- 没有保存过震动强度的安装，默认强度为 1。
- Enter / Ctrl/Cmd+Enter：停打 5 秒，再倒数 3 秒，然后渐隐。自动模式仍是约 3 秒后直接喷发。
