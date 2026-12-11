(function initPowerModePopup() {
  'use strict';

  const ns = globalThis.__PowerModeExt;
  const {
    DEFAULT_SETTINGS,
    normalizeHost,
    hostMatches,
    isSiteEnabled,
    getSiteProfile,
    mergeSettings,
  } = ns.defaults;

  const t = ns.i18n.t;

  let settings = mergeSettings(DEFAULT_SETTINGS);
  // null until the active tab is known, so we don't flash "unsupported".
  let activeTabHost = null;

  const els = {
    toggleEnabled: document.getElementById('toggle-enabled'),
    controlsPanel: document.getElementById('controls-panel'),
    siteStatusDot: document.getElementById('site-status-dot'),
    siteHost: document.getElementById('site-host'),
    siteProfileBadge: document.getElementById('site-profile-badge'),
    maxComboValue: document.getElementById('max-combo-value'),
    btnToggleSite: document.getElementById('btn-toggle-site'),

    toggleParticles: document.getElementById('toggle-particles'),
    themeGrid: document.getElementById('theme-grid'),
    rangeParticleCount: document.getElementById('range-particle-count'),
    valParticleCount: document.getElementById('val-particle-count'),
    rangeParticleSize: document.getElementById('range-particle-size'),
    valParticleSize: document.getElementById('val-particle-size'),

    toggleShake: document.getElementById('toggle-shake'),
    rangeShakeIntensity: document.getElementById('range-shake-intensity'),
    valShakeIntensity: document.getElementById('val-shake-intensity'),

    toggleCombo: document.getElementById('toggle-combo'),
    eruptionTriggerRow: document.getElementById('eruption-trigger-row'),

    selectSoundMode: document.getElementById('select-sound-mode'),
    rangeSoundVolume: document.getElementById('range-sound-volume'),
    valSoundVolume: document.getElementById('val-sound-volume'),
    soundVolumeRow: document.getElementById('sound-volume-row'),

    allowlistBox: document.getElementById('allowlist-box'),
    hostChips: document.getElementById('host-chips'),
    addHostForm: document.getElementById('add-host-form'),
    inputAddHost: document.getElementById('input-add-host'),
  };

  function syncPreviewEngine() {
    if (!ns.controller) return;
    // Always keep the popup's own mini preview sandbox active regardless of site allowlist
    ns.controller.updateSettings(
      Object.assign({}, settings, {
        siteScope: 'all',
        disabledHosts: [],
      })
    );
  }

  function saveSettings(partial) {
    settings = mergeSettings(Object.assign({}, settings, partial));
    render();
    syncPreviewEngine();

    try {
      if (globalThis.chrome && chrome.storage && chrome.storage.sync) {
        chrome.storage.sync.set(settings);
      }
    } catch (_) {}
  }

  function renderSiteCard() {
    if (activeTabHost === null) {
      els.siteHost.textContent = t('siteDetecting');
      els.siteHost.title = t('siteDetecting');
      els.siteHost.classList.add('site-host-wrap');
      els.siteStatusDot.classList.remove('active');
      els.siteProfileBadge.classList.add('hidden');
      els.btnToggleSite.disabled = true;
      els.btnToggleSite.textContent = '…';
      els.btnToggleSite.title = t('siteDetecting');
      return;
    }

    if (!activeTabHost) {
      els.siteHost.textContent = t('siteUnsupported');
      els.siteHost.title = t('siteUnsupported');
      els.siteHost.classList.add('site-host-wrap');
      els.siteStatusDot.classList.remove('active');
      els.siteProfileBadge.classList.add('hidden');
      els.btnToggleSite.disabled = true;
      els.btnToggleSite.textContent = t('siteUnavailable');
      els.btnToggleSite.title = t('siteUnsupported');
      return;
    }

    els.siteHost.textContent = activeTabHost;
    els.siteHost.title = activeTabHost;
    els.siteHost.classList.remove('site-host-wrap');
    const active = isSiteEnabled(settings, activeTabHost);
    els.siteStatusDot.classList.toggle('active', active);

    const profile = getSiteProfile(activeTabHost);
    if (profile) {
      els.siteProfileBadge.textContent = t('siteTuned', [profile.name]);
      els.siteProfileBadge.classList.remove('hidden');
    } else {
      els.siteProfileBadge.classList.add('hidden');
    }

    els.btnToggleSite.disabled = !settings.enabled;
    if (settings.siteScope === 'allowlist') {
      const inList = settings.allowedHosts.some((h) => hostMatches(activeTabHost, h));
      els.btnToggleSite.textContent = inList ? t('siteDeny') : t('siteAllow');
      els.btnToggleSite.title = inList ? t('siteDenyHint') : t('siteAllowHint');
    } else {
      els.btnToggleSite.textContent = active ? t('sitePause') : t('siteResume');
      els.btnToggleSite.title = active ? t('sitePauseHint') : t('siteResumeHint');
    }
  }

  function renderAllowlist() {
    const show = settings.siteScope === 'allowlist';
    els.allowlistBox.classList.toggle('hidden', !show);
    if (!show) return;

    els.hostChips.innerHTML = '';
    for (const host of settings.allowedHosts) {
      const chip = document.createElement('span');
      chip.className = 'host-chip';
      const label = document.createElement('span');
      label.textContent = host;
      const rmBtn = document.createElement('button');
      rmBtn.type = 'button';
      rmBtn.textContent = '×';
      rmBtn.title = t('removeHostTitle', [host]);
      rmBtn.setAttribute('aria-label', t('removeHostTitle', [host]));
      rmBtn.addEventListener('click', () => {
        saveSettings({
          allowedHosts: settings.allowedHosts.filter((h) => h !== host),
        });
      });
      chip.appendChild(label);
      chip.appendChild(rmBtn);
      els.hostChips.appendChild(chip);
    }
  }

  function render() {
    els.toggleEnabled.checked = settings.enabled;
    els.controlsPanel.classList.toggle('disabled-all', !settings.enabled);

    els.toggleParticles.checked = settings.particlesEnabled;
    els.rangeParticleCount.value = String(settings.particleCount);
    els.valParticleCount.textContent = String(settings.particleCount);
    els.rangeParticleSize.value = String(settings.particleSize);
    els.valParticleSize.textContent = String(settings.particleSize);

    for (const btn of els.themeGrid.querySelectorAll('.theme-pill')) {
      btn.classList.toggle('active', btn.dataset.theme === settings.particleTheme);
    }

    els.toggleShake.checked = settings.shakeEnabled;
    els.rangeShakeIntensity.value = String(settings.shakeIntensity);
    els.valShakeIntensity.textContent = String(settings.shakeIntensity);

    els.toggleCombo.checked = settings.comboEnabled;
    if (els.eruptionTriggerRow) {
      els.eruptionTriggerRow.classList.toggle('hidden', settings.eruptionStyle === 'off');
    }

    els.selectSoundMode.value = settings.soundMode;
    const volPct = Math.round(settings.soundVolume * 100);
    els.rangeSoundVolume.value = String(volPct);
    els.valSoundVolume.textContent = `${volPct}%`;
    els.soundVolumeRow.classList.toggle('hidden', settings.soundMode === 'off');

    for (const group of document.querySelectorAll('.segmented')) {
      const key = group.dataset.setting;
      const cur = settings[key];
      for (const btn of group.querySelectorAll('button')) {
        btn.classList.toggle('active', btn.dataset.value === cur);
      }
    }

    renderSiteCard();
    renderAllowlist();
  }

  function bindEvents() {
    els.toggleEnabled.addEventListener('change', () => {
      saveSettings({ enabled: els.toggleEnabled.checked });
    });

    els.btnToggleSite.addEventListener('click', () => {
      if (!activeTabHost) return;
      if (settings.siteScope === 'allowlist') {
        const exists = settings.allowedHosts.some((h) => hostMatches(activeTabHost, h));
        const nextAllowed = exists
          ? settings.allowedHosts.filter((h) => !hostMatches(activeTabHost, h))
          : [...settings.allowedHosts, activeTabHost];
        saveSettings({ allowedHosts: nextAllowed });
      } else {
        const isDisabled = settings.disabledHosts.some((h) => hostMatches(activeTabHost, h));
        const nextDisabled = isDisabled
          ? settings.disabledHosts.filter((h) => !hostMatches(activeTabHost, h))
          : [...settings.disabledHosts, activeTabHost];
        saveSettings({ disabledHosts: nextDisabled });
      }
    });

    els.toggleParticles.addEventListener('change', () => {
      saveSettings({ particlesEnabled: els.toggleParticles.checked });
    });

    els.themeGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('.theme-pill');
      if (!btn) return;
      saveSettings({ particleTheme: btn.dataset.theme });
    });

    els.rangeParticleCount.addEventListener('input', () => {
      saveSettings({ particleCount: Number(els.rangeParticleCount.value) });
    });

    els.rangeParticleSize.addEventListener('input', () => {
      saveSettings({ particleSize: Number(els.rangeParticleSize.value) });
    });

    els.toggleShake.addEventListener('change', () => {
      saveSettings({ shakeEnabled: els.toggleShake.checked });
    });

    els.rangeShakeIntensity.addEventListener('input', () => {
      saveSettings({ shakeIntensity: Number(els.rangeShakeIntensity.value) });
    });

    els.toggleCombo.addEventListener('change', () => {
      saveSettings({ comboEnabled: els.toggleCombo.checked });
    });

    els.selectSoundMode.addEventListener('change', () => {
      saveSettings({ soundMode: els.selectSoundMode.value });
    });

    els.rangeSoundVolume.addEventListener('input', () => {
      saveSettings({ soundVolume: Number(els.rangeSoundVolume.value) / 100 });
    });

    for (const group of document.querySelectorAll('.segmented')) {
      const key = group.dataset.setting;
      group.addEventListener('click', (e) => {
        const btn = e.target.closest('button');
        if (!btn) return;
        saveSettings({ [key]: btn.dataset.value });
      });
    }

    els.addHostForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const host = normalizeHost(els.inputAddHost.value);
      if (!host) return;
      if (!settings.allowedHosts.includes(host)) {
        saveSettings({ allowedHosts: [...settings.allowedHosts, host] });
      }
      els.inputAddHost.value = '';
    });
  }

  function detectActiveTab() {
    if (!(globalThis.chrome && chrome.tabs && chrome.tabs.query)) {
      activeTabHost = 'gemini.google.com';
      renderSiteCard();
      return;
    }

    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs && tabs[0];
      if (!tab || !tab.url) {
        activeTabHost = '';
        renderSiteCard();
        return;
      }
      try {
        const u = new URL(tab.url);
        if (u.protocol === 'http:' || u.protocol === 'https:') {
          activeTabHost = normalizeHost(u.hostname);
        } else {
          activeTabHost = '';
        }
      } catch (_) {
        activeTabHost = '';
      }
      renderSiteCard();
    });
  }

  function loadInitialState() {
    ns.i18n.applyDom(document);
    const badge = document.getElementById('badge-ver');
    try {
      const version = chrome.runtime.getManifest().version;
      if (badge && version) badge.textContent = `v${version}`;
    } catch (_) {}

    bindEvents();
    detectActiveTab();

    if (globalThis.chrome && chrome.storage) {
      chrome.storage.sync.get(null, (stored) => {
        settings = mergeSettings(stored);
        render();
        syncPreviewEngine();
      });

      chrome.storage.local.get(['maxCombo'], (res) => {
        if (res && typeof res.maxCombo === 'number') {
          els.maxComboValue.textContent = String(res.maxCombo);
        }
      });

      chrome.storage.onChanged.addListener((changes, areaName) => {
        if (areaName === 'local' && changes.maxCombo) {
          els.maxComboValue.textContent = String(changes.maxCombo.newValue || 0);
        }
      });
    } else {
      render();
      syncPreviewEngine();
    }
  }

  loadInitialState();
})();
