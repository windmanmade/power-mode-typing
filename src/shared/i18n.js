(function initPowerModeI18n(global) {
  'use strict';

  const ns = (global.__PowerModeExt = global.__PowerModeExt || {});

  // English copy for the local demo page, where chrome.i18n does not exist.
  // Keep this aligned with _locales/en/messages.json; the unit test checks it.
  const EN = {
  "extName": "Fun Typing",
  "extDescription": "Make browser typing fun & relaxing: speed-reactive heart particles, gentle shake, combo counter & customizable volcano eruptions.",
  "popupTagline": "Fun, relaxed typing — any language",
  "toggleGlobal": "Turn effects on or off",
  "popupMax": "MAX",
  "siteDetecting": "Checking this tab…",
  "siteUnsupported": "This page can’t run the extension",
  "siteUnavailable": "Unavailable",
  "siteTuned": "✨ $1 tuned",
  "sitePause": "Pause site",
  "siteResume": "Resume",
  "siteAllow": "Allow site",
  "siteDeny": "Remove",
  "sitePauseHint": "Pause effects on this site",
  "siteResumeHint": "Turn effects back on for this site",
  "siteAllowHint": "Add this site to the allowlist",
  "siteDenyHint": "Remove this site from the allowlist",
  "removeHostTitle": "Remove $1",
  "particlesTitle": "Heart particles",
  "themeHaruki": "Haruki",
  "themeRainbow": "Rainbow",
  "particleCount": "Count",
  "particleSize": "Size",
  "shakeTitle": "Input shake",
  "shakeIntensity": "Intensity",
  "shakeTarget": "Target",
  "shakeSmart": "Input box",
  "shakePage": "Whole page",
  "comboTitle": "Combo",
  "comboPosition": "Position",
  "posTopRight": "Top right",
  "posBottomRight": "Bottom right",
  "posTopHint": "Top-right corner",
  "posBottomHint": "Bottom-right corner",
  "eruptionLabel": "Eruption",
  "eruptionVolcano": "🌋 Volcano",
  "eruptionOff": "Off",
  "triggerLabel": "Trigger",
  "triggerEnter": "Enter",
  "triggerEnterHint": "Press Enter to erupt now. IME confirm and Shift+Enter are ignored.",
  "triggerMod": "Ctrl/⌘+↵",
  "triggerModHint": "Press Ctrl or ⌘ + Enter to erupt now.",
  "triggerAuto": "Auto",
  "triggerAutoHint": "No shortcut. Erupts after about 3 seconds without typing.",
  "imeLabel": "Typing",
  "imeAll": "Every key",
  "imeCommit": "On commit",
  "imeAllHint": "React to every keystroke, including IME preedit.",
  "imeCommitHint": "React only when composed text is committed.",
  "soundLabel": "Sounds",
  "soundOff": "Off",
  "soundMechanical": "Mechanical",
  "soundSpark": "Spark",
  "soundTypewriter": "Typewriter",
  "soundVolume": "Volume",
  "scopeLabel": "Sites",
  "scopeAll": "All sites",
  "scopeAllow": "Allowlist",
  "scopeAllHint": "Run on every site. You can still pause the current one.",
  "scopeAllowHint": "Run only on the domains you add below.",
  "hostPlaceholder": "Domain, e.g. gemini.google.com",
  "hostAdd": "Add",
  "previewLabel": "Try it — any language",
  "previewPlaceholder": "Type here to preview particles and shake…",
  "hudCombo": "COMBO",
  "hudErupting": "ERUPTING",
  "hudMax": "MAX $1",
  "hudApsUnit": "APS",
  "hudEruptingStatus": "Erupting",
  "milestone10": "NICE!",
  "milestone25": "SUPER!",
  "milestone50": "POWER MODE!",
  "milestone75": "ON FIRE!",
  "milestone100": "UNSTOPPABLE!",
  "milestone150": "DOMINATING!",
  "milestone200": "GODLIKE!",
  "milestone300": "LEGENDARY!",
  "milestone500": "TRANSCENDENT!",
  "milestoneStreak": "$1× STREAK!"
};

  function applySubs(template, substitutions) {
    if (substitutions == null || template.indexOf('$') === -1) return template;
    const list = Array.isArray(substitutions) ? substitutions : [substitutions];
    return template.replace(/\$(\d+)/g, (_, n) => {
      const value = list[Number(n) - 1];
      return value == null ? '' : String(value);
    });
  }

  function t(key, substitutions) {
    try {
      const api = global.chrome && global.chrome.i18n && global.chrome.i18n.getMessage;
      if (typeof api === 'function') {
        const msg = substitutions == null ? api(key) : api(key, substitutions);
        if (msg) return msg;
      }
    } catch (_) {
      // file:// demo and restricted frames have no i18n API.
    }
    const template = EN[key];
    if (typeof template !== 'string') return key;
    return applySubs(template, substitutions);
  }

  function applyDom(doc) {
    const root = doc || global.document;
    if (!root || typeof root.querySelectorAll !== 'function') return;

    let uiLang = 'en';
    try {
      if (global.chrome && global.chrome.i18n && global.chrome.i18n.getUILanguage) {
        uiLang = global.chrome.i18n.getUILanguage() || 'en';
      }
    } catch (_) {}

    if (root.documentElement) {
      root.documentElement.lang = String(uiLang).replace(/_/g, '-');
    }
    try {
      root.title = t('extName');
    } catch (_) {}

    for (const el of root.querySelectorAll('[data-i18n]')) {
      el.textContent = t(el.getAttribute('data-i18n'));
    }
    for (const el of root.querySelectorAll('[data-i18n-title]')) {
      el.setAttribute('title', t(el.getAttribute('data-i18n-title')));
    }
    for (const el of root.querySelectorAll('[data-i18n-alt]')) {
      el.setAttribute('alt', t(el.getAttribute('data-i18n-alt')));
    }
    for (const el of root.querySelectorAll('[data-i18n-placeholder]')) {
      const msg = t(el.getAttribute('data-i18n-placeholder'));
      el.setAttribute('data-placeholder', msg);
      const tag = el.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') el.placeholder = msg;
    }
  }

  ns.i18n = { t, applyDom, EN };
})(globalThis);
