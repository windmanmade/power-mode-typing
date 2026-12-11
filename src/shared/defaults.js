(function initPowerModeDefaults(global) {
  'use strict';

  const ns = (global.__PowerModeExt = global.__PowerModeExt || {});

  const DEFAULT_SETTINGS = {
    schemaVersion: 4,
    enabled: true,
    siteScope: 'all', // 'all' | 'allowlist'
    allowedHosts: [
      'gemini.google.com',
      'chatgpt.com',
      'claude.ai',
      'github.com',
    ],
    disabledHosts: [],
    imeMode: 'all', // 'all' (every keystroke in all languages) | 'commit' (only committed text)
    particlesEnabled: true,
    particleCount: 4,
    particleSize: 3.5,
    particleTheme: 'haruki', // 'haruki' | 'rainbow'
    shakeEnabled: true,
    // New installs only. mergeSettings keeps any stored number, including the old default of 3.
    shakeIntensity: 1,
    shakeTarget: 'smart', // 'smart' (input box / site container) | 'page'
    comboEnabled: true,
    comboTimeoutMs: 3000,
    comboPosition: 'top-right', // 'top-right' | 'bottom-right'
    eruptionStyle: 'volcano', // 'volcano' | 'off'
    eruptionTrigger: 'enter', // 'enter' | 'mod_enter' | 'none' (none = erupt after comboTimeoutMs)
    eruptionMaxDurationMs: 5000,
    soundMode: 'off', // 'off' | 'mechanical' | 'spark' | 'typewriter'
    soundVolume: 0.35,
  };

  /**
   * Built-in site profiles avoid brittle framework hashes (like Angular's _ngcontent-*)
   * and target semantic / stable container selectors instead.
   */
  const SITE_PROFILES = {
    'gemini.google.com': {
      name: 'Google Gemini',
      containerSelectors: [
        'fieldset.input-area-fieldset',
        '.input-area-container',
        '.input-area',
        'rich-textarea',
      ],
    },
    'chatgpt.com': {
      name: 'ChatGPT',
      containerSelectors: [
        'form[data-type="unified-composer"]',
        'main form',
        '#prompt-textarea',
      ],
    },
    'chat.openai.com': {
      name: 'ChatGPT',
      containerSelectors: [
        'form[data-type="unified-composer"]',
        'main form',
        '#prompt-textarea',
      ],
    },
    'claude.ai': {
      name: 'Claude',
      containerSelectors: [
        'fieldset',
        '[data-testid="chat-input-ssr"]',
        '.ProseMirror',
      ],
    },
    'github.com': {
      name: 'GitHub',
      containerSelectors: [
        '.comment-form-textarea',
        '.MarkdownInput-module__textArea',
        'textarea',
      ],
    },
  };

  const PARTICLE_PALETTES = {
    haruki: [
      '#4285F4',
      '#60A5FA',
      '#38BDF8',
      '#9B72CB',
      '#A78BFA',
      '#D96570',
      '#F472B6',
    ],
    // Unlocked & blended into Haruki once APS >= 3: vivid red / pink / purple / yellow / gold
    harukiVibrant: [
      '#FF2E54', // vivid red
      '#FF4D6D', // crimson coral
      '#FF4FB8', // hot pink
      '#F43F8E', // neon rose pink
      '#C026D3', // vibrant magenta-purple
      '#A855F7', // electric purple
      '#FFE600', // bright yellow
      '#FACC15', // sunburst yellow
      '#FFB703', // rich gold
      '#FFD166', // radiant warm gold
    ],
  };

  function normalizeHost(host) {
    if (!host || typeof host !== 'string') return '';
    return host
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/\/.*$/, '')
      .replace(/:\d+$/, '');
  }

  function hostMatches(hostname, pattern) {
    const h = normalizeHost(hostname);
    const p = normalizeHost(pattern);
    if (!h || !p) return false;
    if (p.startsWith('*.')) {
      const suffix = p.slice(2);
      return h === suffix || h.endsWith('.' + suffix);
    }
    return h === p || h.endsWith('.' + p);
  }

  function isSiteEnabled(settings, hostname) {
    if (!settings || !settings.enabled) return false;
    const h = normalizeHost(hostname);
    if (!h) {
      // Allow local file:// pages in 'all' mode
      return settings.siteScope === 'all';
    }

    const disabled = Array.isArray(settings.disabledHosts)
      ? settings.disabledHosts
      : [];
    if (disabled.some((item) => hostMatches(h, item))) {
      return false;
    }

    if (settings.siteScope === 'allowlist') {
      const allowed = Array.isArray(settings.allowedHosts)
        ? settings.allowedHosts
        : [];
      return allowed.some((item) => hostMatches(h, item));
    }

    return true;
  }

  function getSiteProfile(hostname) {
    const h = normalizeHost(hostname);
    if (!h) return null;
    if (SITE_PROFILES[h]) return SITE_PROFILES[h];
    for (const key of Object.keys(SITE_PROFILES)) {
      if (hostMatches(h, key)) {
        return SITE_PROFILES[key];
      }
    }
    return null;
  }

  // After this much silence, Enter / Ctrl(Cmd)+Enter combos stop growing and count down.
  const IDLE_BEFORE_DRAIN_MS = 5000;
  // The countdown itself. Reaching 0 fades the HUD. Typing during it resumes upward.
  const DRAIN_MS = 3000;

  /**
   * What should happen when the user simply stops typing.
   * - enter / mod_enter: no eruption. After IDLE_BEFORE_DRAIN_MS the number counts
   *   down to 0 over DRAIN_MS, then the HUD fades. A keystroke during the drain
   *   continues from the number still on screen.
   * - none: explicit "auto after a pause" — keep erupting at comboTimeoutMs (default 3s).
   * Does not write storage.
   */
  function resolveIdleSettlement(settings) {
    const src = settings && typeof settings === 'object' ? settings : {};
    const autoErupt = src.eruptionTrigger === 'none' && src.eruptionStyle !== 'off';
    const pauseMs = Math.max(
      1000,
      Math.min(15000, Number(src.comboTimeoutMs) || DEFAULT_SETTINGS.comboTimeoutMs)
    );
    return {
      autoErupt: Boolean(autoErupt),
      timeoutMs: autoErupt ? pauseMs : IDLE_BEFORE_DRAIN_MS,
      drainMs: autoErupt ? 0 : DRAIN_MS,
    };
  }

  function mergeSettings(stored) {
    const base = Object.assign({}, DEFAULT_SETTINGS);
    const prevVersion =
      stored && typeof stored === 'object' ? Number(stored.schemaVersion) || 1 : DEFAULT_SETTINGS.schemaVersion;
    if (stored && typeof stored === 'object') {
      Object.assign(base, stored);
    }
    // Migrate legacy v1 stored timeout (4s/6s) to the updated 3s combo window
    if (prevVersion < 2) {
      base.comboTimeoutMs = DEFAULT_SETTINGS.comboTimeoutMs;
      base.eruptionMaxDurationMs = DEFAULT_SETTINGS.eruptionMaxDurationMs;
    }
    // Migrate untouched v1/v2 defaults (11 / 4) to the new cleaner defaults (4 / 3.5)
    if (prevVersion < 3) {
      if (Number(base.particleCount) === 11 || Number(base.particleCount) === 14) {
        base.particleCount = DEFAULT_SETTINGS.particleCount;
      }
      if (Number(base.particleSize) === 4) {
        base.particleSize = DEFAULT_SETTINGS.particleSize;
      }
    }
    base.schemaVersion = DEFAULT_SETTINGS.schemaVersion;
    base.allowedHosts = Array.isArray(base.allowedHosts)
      ? base.allowedHosts.map(normalizeHost).filter(Boolean)
      : DEFAULT_SETTINGS.allowedHosts.slice();
    base.disabledHosts = Array.isArray(base.disabledHosts)
      ? base.disabledHosts.map(normalizeHost).filter(Boolean)
      : [];
    base.particleCount = Math.max(2, Math.min(35, Number(base.particleCount) || 4));
    base.particleSize = Math.max(2, Math.min(8, Number(base.particleSize) || 3.5));
    // Missing intensity uses the default (1). A stored number — including the
    // previous default of 3 — is kept. Any popup save writes the whole object,
    // so "never touched the slider" and "chose 3" look the same in storage.
    const shakeRaw = Number(base.shakeIntensity);
    base.shakeIntensity = Math.max(
      1,
      Math.min(14, Number.isFinite(shakeRaw) ? shakeRaw : DEFAULT_SETTINGS.shakeIntensity)
    );
    base.comboTimeoutMs = Math.max(1000, Math.min(15000, Number(base.comboTimeoutMs) || 3000));
    base.eruptionMaxDurationMs = Math.max(
      1500,
      Math.min(15000, Number(base.eruptionMaxDurationMs) || 5000)
    );
    base.soundVolume = Math.max(0.05, Math.min(1, Number(base.soundVolume) || 0.35));

    // Only 'haruki' and 'rainbow' themes are supported; migrate legacy values gracefully
    if (base.particleTheme !== 'haruki' && base.particleTheme !== 'rainbow') {
      base.particleTheme = 'haruki';
    }
    // Only 'volcano' and 'off' eruption styles are supported
    if (base.eruptionStyle !== 'volcano' && base.eruptionStyle !== 'off') {
      base.eruptionStyle = 'volcano';
    }
    // Only 'top-right' and 'bottom-right' positions are supported; migrate legacy 'input'/'corner'
    if (base.comboPosition !== 'top-right' && base.comboPosition !== 'bottom-right') {
      base.comboPosition = 'top-right';
    }
    if (!['enter', 'mod_enter', 'none'].includes(base.eruptionTrigger)) {
      base.eruptionTrigger = 'enter';
    }
    return base;
  }

  ns.defaults = {
    DEFAULT_SETTINGS,
    IDLE_BEFORE_DRAIN_MS,
    DRAIN_MS,
    SITE_PROFILES,
    PARTICLE_PALETTES,
    normalizeHost,
    hostMatches,
    isSiteEnabled,
    getSiteProfile,
    resolveIdleSettlement,
    mergeSettings,
  };
})(globalThis);
