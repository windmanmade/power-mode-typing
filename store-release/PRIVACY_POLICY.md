# Privacy Policy — Fun Typing

**Effective date:** 2026-12-11
**Last updated:** 2026-12-11

Fun Typing (formerly Power Mode Typing) is a Chrome extension that draws local typing effects — heart particles, a small shake, an English combo counter, and an optional volcano of hearts — while you type in web pages. This policy describes what the extension does with information. The developer does not run a server for this extension.

## Summary

- The extension does not collect, log, upload, or sell what you type, and it does not include analytics.
- It makes no network requests of its own and does not load remote code.
- Password fields are ignored.
- The only data it saves is your settings and a local high-score number, using Chrome's storage APIs.

## What the extension is allowed to do

The package manifest (`manifest.json`, version 1.1.0) declares:

| Manifest entry | What it is used for |
| --- | --- |
| `storage` | Save your settings with `chrome.storage.sync`, and save the highest combo count with `chrome.storage.local`. |
| `activeTab` | When you open the toolbar popup, read the active tab's address just far enough to show its hostname, so you can pause that site or add it to your allowlist. The popup does not read the page text. |
| Content script on `<all_urls>` | Run the effect scripts on pages you visit (including all frames) so particles and the combo counter can appear in text fields. This is not a permission to send page contents anywhere. |

There is no background service worker, no `host_permissions` block beyond that content-script match, no optional permissions, and no externally connected sites.

## What is processed, and what is saved

While you type in a normal text field, the extension looks at the keystroke in memory to place a particle near the caret, update a speed readout (actions per second), and update the combo count. That processing stays in the tab. The characters you typed are not written to storage, not added to a log, and not transmitted.

These fields are skipped:

- `<input type="password">` (password is not one of the input types the extension handles)
- disabled and read-only fields
- elements marked `data-power-mode-ignore="true"`

Saved data is limited to:

- **Settings** (`chrome.storage.sync`): whether effects are on, which sites are paused or allowed, particle count/size/theme, shake on/off and intensity, combo on/off and screen corner, eruption style and trigger (Enter, Ctrl/Cmd+Enter, or automatic after a pause), and optional typing-sound mode and volume.
- **High score** (`chrome.storage.local`): a single number, your highest combo on this browser profile.

If you turn on Chrome Sync, Chrome itself may sync `chrome.storage.sync` data as part of your browser sync. Fun Typing does not send that data to a server of its own. The high score in `chrome.storage.local` stays on the device.

## Network and remote code

The extension does not call `fetch`, WebSocket, or any other network API. Particles, sounds, and icons are generated or packaged locally. Sounds use the Web Audio API in the browser. There are no analytics scripts, ads, or remotely hosted JavaScript or CSS files.

## Children

The extension is a general typing effect. It is not directed at children, and it does not knowingly collect personal information from anyone.

## Changes

If this policy changes, the "Last updated" date above will change, and the copy linked from the Chrome Web Store listing will be updated.

## Contact

Questions about this policy: use the support contact on the Fun Typing listing in the Chrome Web Store.

---

## 隐私政策（简体中文）

**生效日期：** 2026-12-11
**最近更新：** 2026-12-11

Fun Typing（原名 Power Mode Typing）是一款 Chrome 扩展。你在网页里打字时，它会在本地画出爱心粒子、轻微震动、英文连击计数，以及可选的爱心火山。开发者不为此扩展运营任何服务器。

### 摘要

- 不收集、不记录、不上传、不出售你输入的文字，也没有统计埋点。
- 扩展自己不发起网络请求，不加载远程代码。
- 密码框会被跳过。
- 唯一保存的数据是你的设置，以及一个本地最高连击数字，使用的是 Chrome 自带的存储接口。

### 扩展申请的能力

安装包清单（`manifest.json`，版本 1.1.0）里声明的是：

| 清单项 | 用途 |
| --- | --- |
| `storage` | 用 `chrome.storage.sync` 保存设置，用 `chrome.storage.local` 保存最高连击数。 |
| `activeTab` | 你打开工具栏弹窗时，只读取当前标签页的主机名，用来显示本站是否生效，以及暂停本站或加入白名单。弹窗不读取页面正文。 |
| 内容脚本，匹配 `<all_urls>` | 在你访问的页面（含所有框架）里运行特效脚本，让粒子和连击计数能出现在文本框旁。这不是把页面内容发送出去的权限。 |

没有后台 Service Worker，没有额外的 `host_permissions`，没有可选权限，也没有对外连接的网站。

### 处理什么、保存什么

在普通文本框里打字时，扩展只在内存中根据按键计算光标附近的粒子、手速（APS）和连击数。这些计算留在当前标签页里。你输入的字符不会写入存储、不会记入日志、也不会被传输出去。

以下输入会被跳过：

- `<input type="password">`（密码类型不在扩展处理的输入类型里）
- 禁用和只读的输入框
- 带有 `data-power-mode-ignore="true"` 的元素

保存下来的只有：

- **设置**（`chrome.storage.sync`）：总开关、暂停或允许的网站、粒子数量/大小/主题、震动开关和强度、连击开关和屏幕角落、喷发样式和触发方式（Enter、Ctrl/Cmd+Enter，或停顿后自动），以及可选的打字音效和音量。
- **最高分**（`chrome.storage.local`）：一个数字，即本浏览器配置里的最高连击。

如果你打开了 Chrome 同步，浏览器自己可能会把 `chrome.storage.sync` 里的数据当作浏览器同步的一部分进行同步。Fun Typing 不会把这些数据发到开发者自己的服务器。`chrome.storage.local` 里的最高分留在本机。

### 网络与远程代码

扩展不使用 `fetch`、WebSocket 或任何其他网络接口。粒子、音效和图标都在本地生成或打包在扩展里。音效使用浏览器的 Web Audio API。没有分析脚本、广告，也没有远程托管的 JavaScript 或 CSS。

### 变更

如果本政策有修改，上方的「最近更新」日期会一起改，Chrome 网上应用店商品详情里的链接也会换成新文本。

### 联系

对本政策有疑问，请使用 Fun Typing 在 Chrome 网上应用店页面上的支持联系方式。
