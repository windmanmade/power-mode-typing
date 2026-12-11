import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

const LOCALES = ['en', 'zh_CN', 'zh_TW', 'ja', 'ko', 'es', 'pt_BR', 'fr', 'de'];

function loadCatalog(lang) {
  return JSON.parse(read(path.join('_locales', lang, 'messages.json')));
}

function loadExtensionNs(extra = {}) {
  const sandbox = {
    console,
    document: extra.document,
    performance: extra.performance,
    setTimeout: extra.setTimeout,
    clearTimeout: extra.clearTimeout,
    requestAnimationFrame: extra.requestAnimationFrame,
    cancelAnimationFrame: extra.cancelAnimationFrame,
    chrome: extra.chrome,
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(read('src/shared/defaults.js'), sandbox, { filename: 'defaults.js' });
  vm.runInContext(read('src/shared/i18n.js'), sandbox, { filename: 'i18n.js' });
  if (extra.withCombo) {
    vm.runInContext(read('src/content/combo.js'), sandbox, { filename: 'combo.js' });
  }
  return sandbox.__PowerModeExt;
}

function formatChrome(entry, subs) {
  let msg = entry.message;
  const list = subs == null ? [] : Array.isArray(subs) ? subs : [subs];
  for (const [name, def] of Object.entries(entry.placeholders || {})) {
    const index = Number(String(def.content).replace(/\$/g, '')) - 1;
    const value = list[index] == null ? '' : String(list[index]);
    msg = msg.replace(new RegExp(`\\$${name}\\$`, 'gi'), value);
  }
  return msg;
}

function usedMessageKeys() {
  const src = [
    read('src/popup/popup.html'),
    read('src/popup/popup.js'),
    read('src/content/combo.js'),
    read('manifest.json'),
  ].join('\n');
  const keys = new Set();
  const patterns = [
    /data-i18n(?:-title|-placeholder|-alt)?="([^"]+)"/g,
    /\bt\(\s*'([^']+)'/g,
    /\._t\(\s*'([^']+)'/g,
    /key:\s*'([^']+)'/g,
    /__MSG_([A-Za-z0-9_]+)__/g,
  ];
  for (const re of patterns) {
    for (const match of src.matchAll(re)) keys.add(match[1]);
  }
  return keys;
}

test('manifest points at Chrome i18n and v1.1.0', () => {
  const manifest = JSON.parse(read('manifest.json'));
  assert.equal(manifest.default_locale, 'en');
  assert.equal(manifest.name, '__MSG_extName__');
  assert.equal(manifest.description, '__MSG_extDescription__');
  assert.equal(manifest.action.default_title, '__MSG_extName__');
  assert.equal(manifest.version, '1.1.0');
  const scripts = manifest.content_scripts[0].js;
  const defaultsAt = scripts.indexOf('src/shared/defaults.js');
  const i18nAt = scripts.indexOf('src/shared/i18n.js');
  const comboAt = scripts.indexOf('src/content/combo.js');
  assert.ok(defaultsAt >= 0 && i18nAt > defaultsAt && comboAt > i18nAt);
});

test('every locale has the same keys, a short shared name, and a legal description', () => {
  const en = loadCatalog('en');
  const enKeys = Object.keys(en).sort();
  assert.ok(enKeys.includes('extName'));
  for (const lang of LOCALES) {
    const catalog = loadCatalog(lang);
    assert.deepEqual(Object.keys(catalog).sort(), enKeys, lang);
    assert.equal(catalog.extName.message, 'Fun Typing', lang);
    assert.ok(catalog.extDescription.message.length <= 132, `${lang} description too long`);
    for (const [key, entry] of Object.entries(catalog)) {
      assert.equal(typeof entry.message, 'string');
      assert.ok(entry.message.trim().length > 0, `${lang}.${key} empty`);
      assert.equal(entry.message.includes('<'), false, `${lang}.${key} has HTML`);
      const enPh = Object.keys(en[key].placeholders || {}).sort();
      const langPh = Object.keys(entry.placeholders || {}).sort();
      assert.deepEqual(langPh, enPh, `${lang}.${key} placeholders`);
    }
  }
});

test('popup, HUD, and manifest only reference real messages', () => {
  const en = loadCatalog('en');
  const used = usedMessageKeys();
  assert.ok(used.size > 40);
  for (const key of used) {
    assert.ok(en[key], `missing message: ${key}`);
  }
});

test('English fallback matches _locales/en when chrome.i18n is absent', () => {
  const ns = loadExtensionNs();
  const en = loadCatalog('en');
  for (const [key, entry] of Object.entries(en)) {
    const sample = entry.placeholders ? ['Gemini'] : undefined;
    assert.equal(ns.i18n.t(key, sample), formatChrome(entry, sample), key);
  }
  assert.equal(ns.i18n.t('siteTuned', ['Claude']), '✨ Claude tuned');
});

test('chrome.i18n.getMessage wins over the English fallback', () => {
  const zh = loadCatalog('zh_CN');
  const ns = loadExtensionNs({
    chrome: {
      i18n: {
        getMessage(key, subs) {
          const entry = zh[key];
          return entry ? formatChrome(entry, subs) : '';
        },
        getUILanguage: () => 'zh-CN',
      },
    },
  });
  assert.equal(ns.i18n.t('shakeTitle'), '输入框震动');
  assert.equal(ns.i18n.t('siteTuned', ['Gemini']), '✨ 已适配 Gemini');
  assert.equal(ns.i18n.t('notARealKey'), 'notARealKey');
});

test('shake intensity defaults to 1 and does not overwrite a stored value', () => {
  const { mergeSettings, DEFAULT_SETTINGS } = loadExtensionNs().defaults;
  assert.equal(DEFAULT_SETTINGS.shakeIntensity, 1);
  assert.equal(DEFAULT_SETTINGS.schemaVersion, 4);
  assert.equal(mergeSettings(null).shakeIntensity, 1);
  assert.equal(mergeSettings(undefined).shakeIntensity, 1);
  assert.equal(mergeSettings({}).shakeIntensity, 1);
  assert.equal(mergeSettings({ schemaVersion: 4, shakeIntensity: 3 }).shakeIntensity, 3);
  assert.equal(mergeSettings({ schemaVersion: 4, shakeIntensity: 8 }).shakeIntensity, 8);
  assert.equal(mergeSettings({ schemaVersion: 4, shakeIntensity: 1 }).shakeIntensity, 1);
  assert.equal(mergeSettings({ shakeIntensity: 3 }).shakeIntensity, 3);
  assert.equal(mergeSettings({ schemaVersion: 4, shakeIntensity: 'nope' }).shakeIntensity, 1);
  assert.equal(mergeSettings({ schemaVersion: 4, particleCount: 8 }).particleCount, 8);
});

test('idle countdown is 5s plus a 3s drain unless the user chose auto-after-pause', () => {
  const { resolveIdleSettlement, IDLE_BEFORE_DRAIN_MS, DRAIN_MS, mergeSettings } = loadExtensionNs().defaults;
  assert.equal(IDLE_BEFORE_DRAIN_MS, 5000);
  assert.equal(DRAIN_MS, 3000);

  const enter = resolveIdleSettlement(mergeSettings({ eruptionTrigger: 'enter', eruptionStyle: 'volcano' }));
  // The object is created inside the extension realm, so compare fields, not prototypes.
  assert.equal(enter.autoErupt, false);
  assert.equal(enter.timeoutMs, 5000);
  assert.equal(enter.drainMs, 3000);

  const mod = resolveIdleSettlement(
    mergeSettings({ eruptionTrigger: 'mod_enter', eruptionStyle: 'volcano', comboTimeoutMs: 1500 })
  );
  assert.equal(mod.autoErupt, false);
  assert.equal(mod.timeoutMs, 5000);
  assert.equal(mod.drainMs, 3000);

  const auto = resolveIdleSettlement(mergeSettings({ eruptionTrigger: 'none', eruptionStyle: 'volcano' }));
  assert.equal(auto.autoErupt, true);
  assert.equal(auto.timeoutMs, 3000);
  assert.equal(auto.drainMs, 0);

  const autoFast = resolveIdleSettlement(
    mergeSettings({
      schemaVersion: 4,
      eruptionTrigger: 'none',
      eruptionStyle: 'volcano',
      comboTimeoutMs: 1500,
    })
  );
  assert.equal(autoFast.autoErupt, true);
  assert.equal(autoFast.timeoutMs, 1500);

  const autoButOff = resolveIdleSettlement(mergeSettings({ eruptionTrigger: 'none', eruptionStyle: 'off' }));
  assert.equal(autoButOff.autoErupt, false);
  assert.equal(autoButOff.timeoutMs, 5000);
  assert.equal(autoButOff.drainMs, 3000);
});

function installDom() {
  class ClassList {
    constructor() {
      this.set = new Set();
    }
    add(...xs) {
      for (const x of xs) this.set.add(x);
    }
    remove(...xs) {
      for (const x of xs) this.set.delete(x);
    }
    contains(x) {
      return this.set.has(x);
    }
    toggle(x, force) {
      const next = force === undefined ? !this.set.has(x) : Boolean(force);
      if (next) this.set.add(x);
      else this.set.delete(x);
      return next;
    }
  }

  class El {
    constructor(tag) {
      this.tagName = String(tag).toUpperCase();
      this.className = '';
      this.classList = new ClassList();
      this.style = { setProperty(k, v) { this[k] = v; } };
      this.children = [];
      this.textContent = '';
      this.innerHTML = '';
    }
    setAttribute() {}
    appendChild(child) {
      this.children.push(child);
      return child;
    }
    getBoundingClientRect() {
      return { left: 0, top: 0, width: 0, height: 0, right: 0, bottom: 0 };
    }
    animate() {
      return { cancel() {} };
    }
  }

  const timers = new Map();
  let seq = 1;
  const clock = { t: 5000 };
  return {
    clock,
    timers,
    document: { createElement: (tag) => new El(tag) },
    performance: { now: () => clock.t },
    setTimeout(fn) {
      const id = seq++;
      timers.set(id, fn);
      return id;
    },
    clearTimeout(id) {
      timers.delete(id);
    },
    requestAnimationFrame() {
      return seq++;
    },
    cancelAnimationFrame() {},
    flush() {
      const pending = [...timers.values()];
      timers.clear();
      for (const fn of pending) fn();
    },
  };
}

function bootHud(dom, chrome) {
  const ns = loadExtensionNs({ ...dom, withCombo: true, chrome });
  const anchor = dom.document.createElement('div');
  let erupted = 0;
  const hud = new ns.ComboHUD(dom.document.createElement('div'), {
    onEruptTick() {
      erupted += 1;
    },
  });
  return {
    ns,
    hud,
    anchor,
    erupted: () => erupted,
  };
}

test('after 5s the combo counts down for 3s, resumes mid-drain, then fades at 0', () => {
  const dom = installDom();
  const { ns, hud, anchor, erupted } = bootHud(dom);
  const settings = ns.defaults.mergeSettings({
    eruptionTrigger: 'enter',
    eruptionStyle: 'volcano',
    comboEnabled: true,
    comboTimeoutMs: 1500,
  });

  for (let i = 0; i < 10; i++) hud.hit(anchor, settings);
  assert.equal(hud.getState().combo, 10);
  assert.equal(hud.getState().phase, 'active');
  assert.equal(hud.timeoutMs, 5000);
  assert.equal(hud.labelEl.textContent, 'COMBO');
  assert.equal(hud.bestEl.textContent, 'MAX 10');

  // Still inside the 5s window: the number does not move.
  const idleDeadline = dom.clock.t + 5000;
  hud._tickActive(idleDeadline - 100);
  assert.equal(hud.getState().phase, 'active');
  assert.equal(hud.getState().combo, 10);

  hud._tickActive(idleDeadline);
  assert.equal(erupted(), 0);
  assert.equal(hud.getState().phase, 'draining');
  assert.equal(hud.getState().combo, 10);
  assert.equal(hud.container.classList.contains('pm-visible'), true);
  assert.equal(hud.container.classList.contains('pm-idle-fade'), false);

  const start = hud.drainStartedAt;
  hud._tickDrain(start + 1500);
  assert.equal(hud.getState().combo, 5);
  assert.equal(hud.numberEl.textContent, '5');
  assert.equal(hud.labelEl.textContent, 'COMBO');

  hud.hit(anchor, settings);
  assert.equal(hud.getState().phase, 'active');
  assert.equal(hud.getState().combo, 6);
  assert.equal(hud.container.classList.contains('pm-visible'), true);

  hud.eruptNow(settings);
  assert.equal(hud.getState().phase, 'erupting');
  assert.equal(hud.eruptionInitial, 6);
  assert.equal(hud.labelEl.textContent, 'ERUPTING');

  const drained = bootHud(installDom());
  const drainSettings = drained.ns.defaults.mergeSettings({
    eruptionTrigger: 'mod_enter',
    eruptionStyle: 'volcano',
    comboEnabled: true,
  });
  for (let i = 0; i < 10; i++) drained.hud.hit(drained.anchor, drainSettings);
  drained.hud.expiresAt = 0;
  drained.hud._tickActive(1);
  const drainStart = drained.hud.drainStartedAt;
  drained.hud._tickDrain(drainStart + 1500);
  assert.equal(drained.hud.getState().combo, 5);
  assert.equal(drained.hud.eruptNow(drainSettings), true);
  assert.equal(drained.hud.eruptionInitial, 5);

  drained.hud._abortEruption();
  drained.hud.phase = 'draining';
  drained.hud.count = 4;
  drained.hud.drainFrom = 8;
  drained.hud.drainStartedAt = 0;
  drained.hud._tickDrain(3000);
  assert.equal(drained.erupted(), 0);
  assert.equal(drained.hud.getState().phase, 'idle');
  assert.equal(drained.hud.getState().combo, 0);
  assert.equal(drained.hud.numberEl.textContent, '0');
  assert.equal(drained.hud.container.classList.contains('pm-idle-fade'), true);

  drained.hud.hit(drained.anchor, drainSettings);
  assert.equal(drained.hud.getState().combo, 1);
  assert.equal(drained.hud.getState().phase, 'active');
  assert.equal(drained.hud.container.classList.contains('pm-visible'), true);
});

test('Enter still erupts immediately, and Auto still erupts after the pause', () => {
  const dom = installDom();
  const { ns, hud, anchor, erupted } = bootHud(dom);
  const enter = ns.defaults.mergeSettings({
    eruptionTrigger: 'enter',
    eruptionStyle: 'volcano',
    comboEnabled: true,
  });
  hud.hit(anchor, enter);
  assert.equal(hud.eruptNow(enter), true);
  assert.equal(hud.getState().phase, 'erupting');
  assert.equal(hud.labelEl.textContent, 'ERUPTING');
  assert.equal(erupted(), 0);

  const domAuto = installDom();
  const autoBoot = bootHud(domAuto);
  const auto = autoBoot.ns.defaults.mergeSettings({
    eruptionTrigger: 'none',
    eruptionStyle: 'volcano',
    comboEnabled: true,
  });
  autoBoot.hud.hit(autoBoot.anchor, auto);
  assert.equal(autoBoot.hud.timeoutMs, 3000);
  assert.equal(autoBoot.hud.autoEruptOnTimeout, true);
  autoBoot.hud.expiresAt = 0;
  autoBoot.hud._tickActive(domAuto.clock.t + 50);
  assert.equal(autoBoot.hud.getState().phase, 'erupting');
  assert.equal(autoBoot.hud.container.classList.contains('pm-idle-fade'), false);

  const domOff = installDom();
  const offBoot = bootHud(domOff);
  const off = offBoot.ns.defaults.mergeSettings({
    eruptionTrigger: 'none',
    eruptionStyle: 'off',
    comboEnabled: true,
  });
  offBoot.hud.hit(offBoot.anchor, off);
  offBoot.hud.expiresAt = 0;
  offBoot.hud._tickActive(domOff.clock.t + 50);
  assert.equal(offBoot.erupted(), 0);
  assert.equal(offBoot.hud.getState().phase, 'draining');
  assert.equal(offBoot.hud.container.classList.contains('pm-idle-fade'), false);
});

test('HUD copy stays English even when the UI locale is Chinese', () => {
  const dom = installDom();
  const zh = loadCatalog('zh_CN');
  assert.equal(zh.hudCombo, undefined);
  assert.equal(zh.milestone50, undefined);
  assert.equal(zh.shakeTitle.message, '输入框震动');
  const { hud, anchor, ns } = bootHud(dom, {
    i18n: {
      getMessage(key, subs) {
        const entry = zh[key];
        return entry ? formatChrome(entry, subs) : '';
      },
    },
  });
  const settings = ns.defaults.mergeSettings({ comboEnabled: true, eruptionTrigger: 'enter' });
  for (let i = 0; i < 10; i++) hud.hit(anchor, settings);
  assert.equal(hud.labelEl.textContent, 'COMBO');
  assert.equal(hud.bestEl.textContent, 'MAX 10');
  assert.equal(hud.calloutEl.textContent, 'NICE!');
  hud.eruptNow(settings);
  assert.equal(hud.labelEl.textContent, 'ERUPTING');
  assert.equal(hud.apsValEl.textContent, 'Erupting');
});

test('user-facing source no longer hardcodes the old popup copy', () => {
  const popup = read('src/popup/popup.js');
  const combo = read('src/content/combo.js');
  assert.equal(popup.includes('本站暂停'), false);
  assert.equal(popup.includes('专属优化'), false);
  assert.equal(combo.includes('能量喷发中'), false);
  assert.equal(combo.includes("textContent = 'ERUPTING'"), true);
  assert.equal(combo.includes("textContent = 'COMBO'"), true);
});
