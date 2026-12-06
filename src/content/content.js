(function initPowerModeContent(global) {
  'use strict';

  const ns = (global.__PowerModeExt = global.__PowerModeExt || {});

  // Prevent double injection in the same document
  if (ns._initialized) return;
  ns._initialized = true;

  const {
    DEFAULT_SETTINGS,
    isSiteEnabled,
    getSiteProfile,
    mergeSettings,
  } = ns.defaults;

  const IGNORED_KEYS = new Set([
    'Shift',
    'Control',
    'Alt',
    'Meta',
    'CapsLock',
    'Escape',
    'Tab',
    'ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
    'Home',
    'End',
    'PageUp',
    'PageDown',
    'Insert',
    'NumLock',
    'ScrollLock',
    'Pause',
    'ContextMenu',
    'OS',
    'Unidentified',
    'F1',
    'F2',
    'F3',
    'F4',
    'F5',
    'F6',
    'F7',
    'F8',
    'F9',
    'F10',
    'F11',
    'F12',
  ]);

  let settings = mergeSettings(DEFAULT_SETTINGS);
  const hostname = (window.location && window.location.hostname) || '';
  const siteProfile = getSiteProfile(hostname);

  // Lazy-mounted isolated Shadow DOM host so pages where extension is disabled pay zero DOM cost
  let hostEl = null;
  let shadowRoot = null;
  let particles = null;
  let comboHUD = null;
  const shakeEngine = new ns.ShakeEngine();
  const soundEngine = new ns.SoundEngine();

  let isComposing = false;
  let lastTriggerTime = 0;
  let pendingKeydownFallback = 0;
  let lastBurstCount = 0;
  let suppressPostEruptInputUntil = 0;

  function handleEruptionTick(evt) {
    if (!particles || !isActiveNow()) return;
    particles.spawnVolcanoBurst(evt.x, evt.y, {
      power: evt.power,
      theme: evt.theme,
      combo: evt.initial,
      isFinale: evt.isFinale,
    });

    if (
      settings.soundMode &&
      settings.soundMode !== 'off' &&
      (evt.isFinale || evt.tickIndex % 3 === 1)
    ) {
      soundEngine.play('spark', settings.soundVolume * 0.45, evt.remaining + 12);
    }
  }

  function ensureOverlay() {
    if (hostEl && hostEl.isConnected && shadowRoot) return true;
    const mountParent = document.documentElement || document.body;
    if (!mountParent) return false;

    hostEl = document.createElement('div');
    hostEl.id = 'power-mode-ext-root';
    hostEl.setAttribute('aria-hidden', 'true');
    hostEl.style.cssText =
      'all:initial;position:fixed;inset:0;width:0;height:0;overflow:visible;pointer-events:none;z-index:2147483647;';
    shadowRoot = hostEl.attachShadow({ mode: 'open' });
    mountParent.appendChild(hostEl);

    particles = new ns.ParticleSystem(shadowRoot);
    comboHUD = new ns.ComboHUD(shadowRoot, {
      onEruptTick: handleEruptionTick,
    });
    return true;
  }

  function isActiveNow() {
    // Keep the extension's own popup preview sandbox active whenever globally enabled
    if (window.location && window.location.protocol === 'chrome-extension:') {
      return Boolean(settings.enabled);
    }
    return isSiteEnabled(settings, hostname);
  }

  function cancelPendingFallback() {
    if (pendingKeydownFallback) {
      window.clearTimeout(pendingKeydownFallback);
      pendingKeydownFallback = 0;
    }
  }

  function triggerEffect(editable, kind, opts) {
    if (!isActiveNow()) return;

    const now = performance.now();
    // Deduplicate back-to-back synthetic events from the same single keystroke
    if (now - lastTriggerTime < 18) return;
    lastTriggerTime = now;

    if (!ensureOverlay()) return;

    const containerEl = shakeEngine.resolveTarget(editable, settings, siteProfile);
    const hitInfo = comboHUD.hit(containerEl || editable, settings);
    const comboCount = hitInfo.combo;
    const aps = hitInfo.aps;

    if (settings.particlesEnabled) {
      const caretPoint = ns.caret.getCaretPoint(editable, kind, shadowRoot);
      if (caretPoint) {
        lastBurstCount =
          particles.spawn(caretPoint.x, caretPoint.y, {
            count: settings.particleCount,
            size: settings.particleSize,
            theme: settings.particleTheme,
            combo: comboCount,
            aps,
            textColor: caretPoint.color,
            isCommit: Boolean(opts && opts.isCommit),
          }) || 0;
      }
    }

    if (settings.shakeEnabled && containerEl) {
      shakeEngine.trigger(containerEl, settings.shakeIntensity, comboCount, aps);
    }

    if (settings.soundMode && settings.soundMode !== 'off') {
      soundEngine.play(settings.soundMode, settings.soundVolume, comboCount);
    }
  }

  function resolveEventTarget(event) {
    // Use composedPath()[0] so inputs inside open Shadow DOM components also work!
    const path = typeof event.composedPath === 'function' ? event.composedPath() : null;
    const rawTarget = path && path.length > 0 ? path[0] : event.target;
    return ns.caret.resolveEditable(rawTarget);
  }

  function matchesEruptionShortcut(event) {
    if (event.key !== 'Enter') return false;
    // Never treat IME candidate confirmation Enter as submit/eruption trigger
    if (isComposing || event.isComposing || event.keyCode === 229) return false;

    const trigger = settings.eruptionTrigger || 'enter';
    if (trigger === 'none') return false;
    if (trigger === 'enter') {
      // Plain Enter only (keep Shift+Enter for newlines without settling)
      return !event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey;
    }
    if (trigger === 'mod_enter') {
      return (event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey;
    }
    return false;
  }

  // Primary trigger: 'input' fires AFTER the caret moves for English, CJK IME preedit,
  // CJK commit, Japanese, Korean, Arabic, Emoji, Backspace, etc.
  document.addEventListener(
    'input',
    (event) => {
      if (!isActiveNow()) return;
      const resolved = resolveEventTarget(event);
      if (!resolved) return;

      cancelPendingFallback();

      // Ignore the immediate newline insertion or app-driven input clear caused by
      // the Enter / Ctrl+Enter keystroke that just triggered an eruption.
      // Any genuine new character typing (e.g. insertText with data) still interrupts immediately.
      if (performance.now() < suppressPostEruptInputUntil) {
        const it = event.inputType || '';
        const isResidualEnterOrClear =
          it === 'insertLineBreak' ||
          it === 'insertParagraph' ||
          it === 'deleteContentBackward' ||
          it === 'deleteContentForward' ||
          it === 'deleteContent' ||
          !event.data;
        if (isResidualEnterOrClear) {
          return;
        }
      }

      const composingNow = Boolean(event.isComposing || isComposing);
      if (settings.imeMode === 'commit' && composingNow) {
        return;
      }

      const isCommit =
        event.inputType === 'insertFromComposition' ||
        event.inputType === 'insertReplacementText';

      triggerEffect(resolved.editable, resolved.kind, { isCommit });
    },
    true
  );

  document.addEventListener(
    'compositionstart',
    () => {
      isComposing = true;
    },
    true
  );

  // Fallback for IME engines that emit compositionupdate without an immediate input event
  document.addEventListener(
    'compositionupdate',
    (event) => {
      isComposing = true;
      if (!isActiveNow() || settings.imeMode === 'commit') return;
      const resolved = resolveEventTarget(event);
      if (!resolved) return;

      cancelPendingFallback();
      pendingKeydownFallback = window.setTimeout(() => {
        pendingKeydownFallback = 0;
        triggerEffect(resolved.editable, resolved.kind, { isCommit: false });
      }, 22);
    },
    true
  );

  // Celebratory commit fallback if compositionend arrives without a preceding input event
  document.addEventListener(
    'compositionend',
    (event) => {
      isComposing = false;
      if (!isActiveNow()) return;
      if (typeof event.data === 'string' && event.data.length === 0) return;
      const resolved = resolveEventTarget(event);
      if (!resolved) return;

      cancelPendingFallback();
      const now = performance.now();
      if (now - lastTriggerTime > 38) {
        triggerEffect(resolved.editable, resolved.kind, { isCommit: true });
      }
    },
    true
  );

  // Fallback for non-inline IMEs (keyCode 229 / Process) and Enter key submissions
  // plus immediate keyboard-triggered Combo settlement / eruption.
  document.addEventListener(
    'keydown',
    (event) => {
      if (!isActiveNow()) return;

      const resolved = resolveEventTarget(event);
      if (!resolved) return;

      // Check immediate settlement shortcut BEFORE filtering Ctrl/Meta modifiers
      if (matchesEruptionShortcut(event)) {
        if (comboHUD && comboHUD.eruptNow(settings)) {
          cancelPendingFallback();
          suppressPostEruptInputUntil = performance.now() + 200;
          return;
        }
        // If already erupting from a quick double-Enter, don't abort the eruption
        if (comboHUD && comboHUD.getState().phase === 'erupting') {
          cancelPendingFallback();
          suppressPostEruptInputUntil = performance.now() + 200;
          return;
        }
      }

      if (event.ctrlKey || event.metaKey || event.altKey) return;

      const isImeKey =
        Boolean(event.isComposing) ||
        event.key === 'Process' ||
        event.keyCode === 229;

      if (settings.imeMode === 'commit' && isImeKey) {
        return;
      }

      const isActionKey =
        isImeKey ||
        event.key === 'Enter' ||
        event.key === 'Backspace' ||
        event.key === 'Delete' ||
        (typeof event.key === 'string' && event.key.length === 1);

      if (!isActionKey || (!isImeKey && IGNORED_KEYS.has(event.key))) {
        return;
      }

      cancelPendingFallback();
      // If a normal 'input' event fires within 22ms, it cancels this fallback so we never double-fire.
      pendingKeydownFallback = window.setTimeout(() => {
        pendingKeydownFallback = 0;
        triggerEffect(resolved.editable, resolved.kind, {
          isCommit: event.key === 'Enter',
        });
      }, 22);
    },
    true
  );

  // Reposition combo HUD smoothly on scroll/resize
  const repositionHud = () => {
    if (comboHUD) comboHUD.updatePosition();
  };
  window.addEventListener('scroll', repositionHud, { passive: true, capture: true });
  window.addEventListener('resize', repositionHud, { passive: true });

  function applySettings(newSettings) {
    settings = mergeSettings(newSettings);
    if (!isActiveNow()) {
      cancelPendingFallback();
      shakeEngine.stopAll();
      if (particles) particles.clear();
      if (comboHUD) comboHUD.hide();
    } else if (comboHUD && !settings.comboEnabled) {
      comboHUD.hide();
    }
  }

  // Load persisted settings from Chrome storage (if running inside extension)
  if (global.chrome && chrome.storage && chrome.storage.sync) {
    chrome.storage.sync.get(null, (stored) => {
      applySettings(stored);
    });

    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== 'sync') return;
      const updated = Object.assign({}, settings);
      for (const key of Object.keys(changes)) {
        updated[key] = changes[key].newValue;
      }
      applySettings(updated);
    });
  }

  // Respond to popup status queries
  if (global.chrome && chrome.runtime && chrome.runtime.onMessage) {
    chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'POWER_MODE_GET_STATUS') {
        sendResponse({
          active: isActiveNow(),
          hostname,
          siteProfile: siteProfile ? siteProfile.name : null,
          combo: comboHUD ? comboHUD.getState().combo : 0,
          maxCombo: comboHUD ? comboHUD.getState().maxCombo : 0,
        });
      }
    });
  }

  // Expose live controller for local test playground / debugging
  ns.controller = {
    getSettings: () => Object.assign({}, settings),
    updateSettings: applySettings,
    getComboState: () => {
      const st = comboHUD
        ? comboHUD.getState()
        : { combo: 0, maxCombo: 0, aps: 0, phase: 'idle' };
      return Object.assign({}, st, { lastBurstCount });
    },
    getSiteProfile: () => siteProfile,
    isActive: isActiveNow,
  };
})(globalThis);
