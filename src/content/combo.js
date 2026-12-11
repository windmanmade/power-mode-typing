(function initPowerModeCombo(global) {
  'use strict';

  const ns = (global.__PowerModeExt = global.__PowerModeExt || {});

  // HUD copy stays English in every locale. Popup strings are translated separately.
  const MILESTONES = [
    { count: 10, text: 'NICE!' },
    { count: 25, text: 'SUPER!' },
    { count: 50, text: 'POWER MODE!' },
    { count: 75, text: 'ON FIRE!' },
    { count: 100, text: 'UNSTOPPABLE!' },
    { count: 150, text: 'DOMINATING!' },
    { count: 200, text: 'GODLIKE!' },
    { count: 300, text: 'LEGENDARY!' },
    { count: 500, text: 'TRANSCENDENT!' },
  ];

  // Slightly longer than the .pm-hud.pm-idle-fade opacity transition.
  const IDLE_FADE_CLEANUP_MS = 760;

  const VOLCANO_SVG = `
    <svg viewBox="0 0 72 38" width="66" height="35" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="pm-volc-body" x1="36" y1="9" x2="36" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#3F2B38"/>
          <stop offset="55%" stop-color="#221D2E"/>
          <stop offset="100%" stop-color="#141827"/>
        </linearGradient>
        <linearGradient id="pm-lava-grad" x1="36" y1="5" x2="36" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FFF2A6"/>
          <stop offset="35%" stop-color="#FF9E00"/>
          <stop offset="100%" stop-color="#FF2E00"/>
        </linearGradient>
        <radialGradient id="pm-crater-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#FFF5B8" stop-opacity="1"/>
          <stop offset="55%" stop-color="#FF6B00" stop-opacity="0.75"/>
          <stop offset="100%" stop-color="#FF2A00" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <ellipse class="pm-crater-halo" cx="36" cy="11" rx="18" ry="8" fill="url(#pm-crater-glow)"/>
      <path d="M5 38 L25 11 Q36 15 47 11 L67 38 Z" fill="url(#pm-volc-body)" stroke="rgba(255,140,66,0.45)" stroke-width="1"/>
      <ellipse cx="36" cy="11.5" rx="11.2" ry="3.2" fill="url(#pm-lava-grad)"/>
      <path d="M29 12.5 C31 18 28 21 31 26 C33 22 34 19 35 14 Z" fill="url(#pm-lava-grad)" opacity="0.92"/>
      <path d="M38 13.5 C40 19 42 22 44 28 C46 23 44 18 42 13 Z" fill="url(#pm-lava-grad)" opacity="0.88"/>
      <path d="M35 13 C35.5 18 36.5 20 36 24 C37.8 20.5 38 17 37.5 13 Z" fill="#FFD166" opacity="0.95"/>
    </svg>
  `;

  function getTierColor(combo) {
    if (combo >= 200) return '#FFD166';
    if (combo >= 100) return '#FF4D9D';
    if (combo >= 50) return '#C084FC';
    if (combo >= 25) return '#60A5FA';
    return '#38BDF8';
  }

  function getApsTier(aps) {
    if (aps >= 8.0) return 'peak';
    if (aps >= 5.0) return 'intense';
    if (aps >= 1.0) return 'gentle';
    return 'calm';
  }

  function getApsColor(aps) {
    if (aps >= 8.0) return '#FFD166'; // Peak radiant gold
    if (aps >= 7.0) return '#FFB703'; // Upper intense warm gold
    if (aps >= 6.0) return '#FF5E7E'; // Mid intense coral-pink
    if (aps >= 5.0) return '#F472B6'; // Lower intense vivid magenta-pink
    if (aps >= 3.0) return '#A78BFA'; // Upper gentle lavender
    if (aps >= 1.0) return '#38BDF8'; // Gentle sky cyan
    return '#94A3B8';
  }

  class ComboHUD {
    constructor(shadowRoot, callbacks) {
      this.shadowRoot = shadowRoot;
      this.callbacks = callbacks || {};

      this.phase = 'idle'; // 'idle' | 'active' | 'draining' | 'erupting' | 'cooldown'
      this.count = 0;
      this.maxCombo = 0;
      this.aps = 0;
      this.hitTimestamps = [];

      this.timeoutMs = 3000;
      this.positionMode = 'top-right';
      this.eruptionStyle = 'volcano';
      this.eruptionMaxDurationMs = 5000;
      this.theme = 'haruki';
      this.comboEnabled = true;

      this.anchorEl = null;
      this.expiresAt = 0;
      this.rafId = 0;
      this.eruptionTimerId = 0;
      this.cooldownTimerId = 0;
      this.lastApsRenderAt = 0;

      this.eruptionInitial = 0;
      this.eruptionRemaining = 0;
      this.eruptionTickCount = 0;

      this.popAnim = null;
      this.apsPopAnim = null;
      this.calloutAnim = null;
      this.saveTimer = 0;
      this.fadeTimerId = 0;
      this.drainFrom = 0;
      this.drainStartedAt = 0;
      // True only for the explicit "auto after a pause" trigger. See resolveIdleSettlement.
      this.autoEruptOnTimeout = false;

      this._buildDOM();
      this._loadMaxCombo();
    }

    _maxLabel(value) {
      return `MAX ${value}`;
    }

    _buildDOM() {
      const style = document.createElement('style');
      style.textContent = `
        @keyframes pm-crater-pulse {
          0%, 100% { opacity: 0.72; transform: scale(0.95); }
          50% { opacity: 1; transform: scale(1.1); }
        }
        @keyframes pm-card-rumble {
          0% { transform: translate3d(0, 0, 0); }
          25% { transform: translate3d(-1.5px, 1px, 0); }
          50% { transform: translate3d(1.5px, -1px, 0); }
          75% { transform: translate3d(-1px, -0.5px, 0); }
          100% { transform: translate3d(0, 0, 0); }
        }
        @keyframes pm-aps-gentle-glow {
          0%, 100% {
            opacity: 0.90;
            text-shadow: 0 0 5px currentColor;
          }
          50% {
            opacity: 1;
            text-shadow: 0 0 10px currentColor;
          }
        }
        @keyframes pm-aps-intense {
          0% {
            transform: translate3d(0, 0, 0) skewX(var(--pm-aps-skew, -5deg));
            filter: blur(0px);
            text-shadow:
              calc(var(--pm-aps-trail, 2.5px) * -1) 0 5px currentColor,
              var(--pm-aps-trail, 2.5px) 0 5px currentColor,
              0 0 11px currentColor;
          }
          32% {
            transform: translate3d(var(--pm-aps-jitter, 1px), calc(var(--pm-aps-jitter, 1px) * -0.35), 0)
              skewX(calc(var(--pm-aps-skew, -5deg) - 2.5deg));
            filter: blur(var(--pm-aps-blur, 0.4px));
            text-shadow:
              calc(var(--pm-aps-trail, 2.5px) * -1.45) 0 7px currentColor,
              calc(var(--pm-aps-trail, 2.5px) * 1.25) 0 7px currentColor,
              0 0 15px currentColor;
          }
          66% {
            transform: translate3d(calc(var(--pm-aps-jitter, 1px) * -0.75), calc(var(--pm-aps-jitter, 1px) * 0.25), 0)
              skewX(var(--pm-aps-skew, -5deg));
            filter: blur(calc(var(--pm-aps-blur, 0.4px) * 0.45));
            text-shadow:
              calc(var(--pm-aps-trail, 2.5px) * -1.1) 0 6px currentColor,
              calc(var(--pm-aps-trail, 2.5px) * 1.35) 0 7px currentColor,
              0 0 13px currentColor;
          }
          100% {
            transform: translate3d(0, 0, 0) skewX(var(--pm-aps-skew, -5deg));
            filter: blur(0px);
            text-shadow:
              calc(var(--pm-aps-trail, 2.5px) * -1) 0 5px currentColor,
              var(--pm-aps-trail, 2.5px) 0 5px currentColor,
              0 0 11px currentColor;
          }
        }
        @keyframes pm-aps-peak {
          0% {
            transform: translate3d(0, 0, 0) skewX(-10deg);
            filter: blur(0.2px);
            text-shadow: -4px 0 7px rgba(56, 189, 248, 0.95), 4px 0 7px rgba(244, 114, 182, 0.95), 0 0 16px currentColor;
          }
          33% {
            transform: translate3d(2.1px, -0.7px, 0) skewX(-14deg);
            filter: blur(1.0px);
            text-shadow: -6px 0 9px rgba(56, 189, 248, 1), 6px 0 9px rgba(244, 114, 182, 1), 0 0 22px currentColor;
          }
          66% {
            transform: translate3d(-1.7px, 0.6px, 0) skewX(-9deg);
            filter: blur(0.55px);
            text-shadow: -4.5px 0 8px rgba(255, 209, 102, 0.95), 5px 0 9px rgba(244, 114, 182, 0.95), 0 0 19px currentColor;
          }
          100% {
            transform: translate3d(0, 0, 0) skewX(-10deg);
            filter: blur(0.2px);
            text-shadow: -4px 0 7px rgba(56, 189, 248, 0.95), 4px 0 7px rgba(244, 114, 182, 0.95), 0 0 16px currentColor;
          }
        }
        @keyframes pm-aps-dot-pulse {
          0%, 100% { transform: scale(1); opacity: 0.85; }
          50% { transform: scale(1.6); opacity: 1; }
        }
        .pm-hud {
          position: fixed;
          top: 46px;
          right: 26px;
          pointer-events: none;
          user-select: none;
          z-index: 2147483647;
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", "PingFang SC", "Hiragino Sans", "Noto Sans CJK SC", "Noto Sans SC", "Microsoft YaHei", "Yu Gothic UI", "Malgun Gothic", Roboto, sans-serif;
          opacity: 0;
          transform: translate3d(0, 6px, 0) scale(0.95);
          max-width: min(280px, calc(100vw - 40px));
          transition: opacity 220ms ease, transform 220ms ease, top 180ms ease, bottom 180ms ease;
        }
        .pm-hud.pm-visible {
          opacity: 1;
          transform: translate3d(0, 0, 0) scale(1);
        }
        /* Idle dismiss is slower than the snappy fade-in on the next combo. */
        .pm-hud.pm-idle-fade {
          transition: opacity 700ms ease, transform 700ms cubic-bezier(0.22, 1, 0.36, 1), top 180ms ease, bottom 180ms ease;
        }
        @media (prefers-reduced-motion: reduce) {
          .pm-hud,
          .pm-hud.pm-idle-fade {
            transition-duration: 120ms;
          }
        }
        .pm-callout {
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 0.04em;
          color: #FFD166;
          text-shadow: 0 2px 10px rgba(0, 0, 0, 0.55);
          margin-bottom: 4px;
          min-height: 15px;
          max-width: 220px;
          line-height: 1.25;
          text-align: right;
          opacity: 0;
        }
        .pm-card {
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          min-width: 118px;
          max-width: 100%;
          padding: 7px 12px 7px 14px;
          border-radius: 12px;
          background: rgba(15, 20, 34, 0.84);
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
          border: 1px solid rgba(255, 255, 255, 0.14);
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.30);
          transition: border-color 180ms ease, box-shadow 180ms ease;
        }
        .pm-card.pm-erupt-volcano {
          border-color: rgba(255, 115, 0, 0.65);
          box-shadow: 0 0 20px rgba(255, 90, 0, 0.35), 0 8px 24px rgba(0, 0, 0, 0.35);
          animation: pm-card-rumble 130ms linear infinite;
        }
        .pm-emblem-wrap {
          position: absolute;
          bottom: calc(100% - 3px);
          left: 50%;
          transform: translate3d(-50%, 8px, 0) scale(0.55);
          opacity: 0;
          pointer-events: none;
          transition: opacity 200ms ease, transform 240ms cubic-bezier(0.22, 1, 0.36, 1);
          filter: drop-shadow(0 2px 8px rgba(0, 0, 0, 0.45));
        }
        .pm-emblem-wrap.pm-emblem-show {
          opacity: 1;
          transform: translate3d(-50%, 0, 0) scale(1);
        }
        .pm-emblem-wrap svg {
          display: block;
          overflow: visible;
        }
        .pm-crater-halo {
          transform-box: fill-box;
          transform-origin: center;
          animation: pm-crater-pulse 420ms ease-in-out infinite;
        }
        .pm-top-row {
          display: flex;
          align-items: baseline;
          gap: 6px;
          line-height: 1;
        }
        .pm-number {
          font-size: 32px;
          font-weight: 900;
          font-variant-numeric: tabular-nums;
          letter-spacing: -0.03em;
          color: #38BDF8;
          text-shadow: 0 0 18px currentColor;
          transform-origin: right bottom;
        }
        .pm-label-col {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 1px;
        }
        .pm-label {
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 0.04em;
          line-height: 1.15;
          max-width: 112px;
          color: rgba(255, 255, 255, 0.88);
        }
        .pm-best {
          font-size: 9px;
          font-weight: 600;
          letter-spacing: 0.06em;
          color: rgba(255, 255, 255, 0.50);
          font-variant-numeric: tabular-nums;
        }
        .pm-aps-row {
          margin-top: 4px;
          display: flex;
          align-items: center;
          gap: 4px;
          font-size: 10px;
          font-weight: 700;
          font-variant-numeric: tabular-nums;
          letter-spacing: 0.04em;
          color: #94A3B8;
          line-height: 1;
          transform-origin: right center;
          transition: color 140ms ease, font-size 140ms ease;
        }
        .pm-aps-row.pm-aps-gentle {
          font-size: 10.5px;
          animation: pm-aps-gentle-glow 1.6s ease-in-out infinite;
        }
        .pm-aps-row.pm-aps-intense {
          font-size: var(--pm-aps-size, 11px);
          animation: pm-aps-intense var(--pm-aps-dur, 240ms) linear infinite;
        }
        .pm-aps-row.pm-aps-peak {
          font-size: 12.5px;
          animation: pm-aps-peak 135ms linear infinite;
        }
        .pm-aps-dot {
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: currentColor;
          box-shadow: 0 0 6px currentColor;
        }
        .pm-aps-row.pm-aps-intense .pm-aps-dot {
          box-shadow: 0 0 9px currentColor, 0 0 14px currentColor;
          animation: pm-aps-dot-pulse 300ms ease-in-out infinite;
        }
        .pm-aps-row.pm-aps-peak .pm-aps-dot {
          width: 6px;
          height: 6px;
          box-shadow: 0 0 12px currentColor, 0 0 20px currentColor;
          animation: pm-aps-dot-pulse 180ms ease-in-out infinite;
        }
        .pm-aps-val {
          display: inline-block;
          font-weight: 800;
          transform-origin: right center;
        }
        .pm-aps-unit {
          opacity: 0.72;
          font-size: 9px;
          font-weight: 700;
        }
        .pm-bar-track {
          margin-top: 5px;
          width: 100px;
          height: 3px;
          border-radius: 99px;
          background: rgba(255, 255, 255, 0.16);
          overflow: hidden;
        }
        .pm-bar-fill {
          width: 100%;
          height: 100%;
          border-radius: 99px;
          background: #38BDF8;
          transform-origin: left center;
          transform: scaleX(1);
        }
      `;

      this.container = document.createElement('div');
      this.container.className = 'pm-hud';
      this.container.setAttribute('aria-hidden', 'true');

      this.calloutEl = document.createElement('div');
      this.calloutEl.className = 'pm-callout';

      this.cardEl = document.createElement('div');
      this.cardEl.className = 'pm-card';

      this.emblemWrap = document.createElement('div');
      this.emblemWrap.className = 'pm-emblem-wrap';
      this.emblemWrap.innerHTML = VOLCANO_SVG;

      const topRow = document.createElement('div');
      topRow.className = 'pm-top-row';

      this.numberEl = document.createElement('span');
      this.numberEl.className = 'pm-number';
      this.numberEl.textContent = '0';

      const labelCol = document.createElement('div');
      labelCol.className = 'pm-label-col';

      this.labelEl = document.createElement('span');
      this.labelEl.className = 'pm-label';
      this.labelEl.textContent = 'COMBO';

      this.bestEl = document.createElement('span');
      this.bestEl.className = 'pm-best';
      this.bestEl.textContent = this._maxLabel(0);

      labelCol.appendChild(this.labelEl);
      labelCol.appendChild(this.bestEl);
      topRow.appendChild(this.numberEl);
      topRow.appendChild(labelCol);

      this.apsRowEl = document.createElement('div');
      this.apsRowEl.className = 'pm-aps-row';
      const apsDot = document.createElement('span');
      apsDot.className = 'pm-aps-dot';
      this.apsValEl = document.createElement('span');
      this.apsValEl.className = 'pm-aps-val';
      this.apsValEl.textContent = '0.0';
      this.apsUnitEl = document.createElement('span');
      this.apsUnitEl.className = 'pm-aps-unit';
      this.apsUnitEl.textContent = 'APS';
      this.apsRowEl.appendChild(apsDot);
      this.apsRowEl.appendChild(this.apsValEl);
      this.apsRowEl.appendChild(this.apsUnitEl);

      const barTrack = document.createElement('div');
      barTrack.className = 'pm-bar-track';

      this.barFillEl = document.createElement('div');
      this.barFillEl.className = 'pm-bar-fill';
      barTrack.appendChild(this.barFillEl);

      this.cardEl.appendChild(this.emblemWrap);
      this.cardEl.appendChild(topRow);
      this.cardEl.appendChild(this.apsRowEl);
      this.cardEl.appendChild(barTrack);

      this.container.appendChild(this.calloutEl);
      this.container.appendChild(this.cardEl);

      this.shadowRoot.appendChild(style);
      this.shadowRoot.appendChild(this.container);
    }

    _loadMaxCombo() {
      try {
        if (global.chrome && chrome.storage && chrome.storage.local) {
          chrome.storage.local.get(['maxCombo'], (res) => {
            if (res && typeof res.maxCombo === 'number' && res.maxCombo > this.maxCombo) {
              this.maxCombo = res.maxCombo;
              this.bestEl.textContent = this._maxLabel(this.maxCombo);
            }
          });
        }
      } catch (_) {}
    }

    _scheduleSaveMaxCombo() {
      if (this.saveTimer) return;
      this.saveTimer = window.setTimeout(() => {
        this.saveTimer = 0;
        try {
          if (global.chrome && chrome.storage && chrome.storage.local) {
            chrome.storage.local.set({ maxCombo: this.maxCombo });
          }
        } catch (_) {}
      }, 600);
    }

    _computeAps(now) {
      const cutoff2s = now - 2000;
      while (this.hitTimestamps.length > 0 && this.hitTimestamps[0] < cutoff2s) {
        this.hitTimestamps.shift();
      }
      if (this.hitTimestamps.length === 0) return 0;

      const cutoff1s = now - 1000;
      let count1s = 0;
      for (let i = this.hitTimestamps.length - 1; i >= 0; i--) {
        if (this.hitTimestamps[i] >= cutoff1s) count1s++;
        else break;
      }
      const aps2s = this.hitTimestamps.length / 2.0;
      return count1s * 0.7 + aps2s * 0.3;
    }

    _renderAps(aps, statusOverride) {
      if (statusOverride) {
        this.apsValEl.textContent = statusOverride;
        this.apsUnitEl.textContent = '';
        this.apsRowEl.style.color = '#FF9E00';
        this.apsRowEl.classList.remove('pm-aps-gentle', 'pm-aps-intense', 'pm-aps-peak');
        if (this.apsPopAnim) {
          this.apsPopAnim.cancel();
          this.apsPopAnim = null;
        }
        return;
      }
      const rounded = Math.max(0, aps);
      this.apsValEl.textContent = rounded.toFixed(1);
      this.apsUnitEl.textContent = 'APS';
      this.apsRowEl.style.color = getApsColor(rounded);

      const tier = getApsTier(rounded);
      this.apsRowEl.classList.toggle('pm-aps-gentle', tier === 'gentle');
      this.apsRowEl.classList.toggle('pm-aps-intense', tier === 'intense');
      this.apsRowEl.classList.toggle('pm-aps-peak', tier === 'peak');

      // Scale [5, 7] intense tier continuously with the live APS value
      if (tier === 'intense') {
        const t = Math.max(0, Math.min(1, (rounded - 5.0) / 3.0));
        this.apsRowEl.style.setProperty('--pm-aps-size', `${(10.8 + t * 1.2).toFixed(2)}px`);
        this.apsRowEl.style.setProperty('--pm-aps-skew', `${(-4.0 - t * 6.0).toFixed(1)}deg`);
        this.apsRowEl.style.setProperty('--pm-aps-jitter', `${(0.6 + t * 1.1).toFixed(2)}px`);
        this.apsRowEl.style.setProperty('--pm-aps-blur', `${(0.25 + t * 0.55).toFixed(2)}px`);
        this.apsRowEl.style.setProperty('--pm-aps-trail', `${(1.8 + t * 2.2).toFixed(2)}px`);
        this.apsRowEl.style.setProperty('--pm-aps-dur', `${Math.round(280 - t * 110)}ms`);
      }

      if (tier === 'calm' && this.apsPopAnim) {
        this.apsPopAnim.cancel();
        this.apsPopAnim = null;
      }
    }

    _abortEruption() {
      if (this.eruptionTimerId) {
        window.clearTimeout(this.eruptionTimerId);
        this.eruptionTimerId = 0;
      }
      if (this.cooldownTimerId) {
        window.clearTimeout(this.cooldownTimerId);
        this.cooldownTimerId = 0;
      }
      this.emblemWrap.classList.remove('pm-emblem-show');
      this.cardEl.classList.remove('pm-erupt-volcano');
      this.labelEl.textContent = 'COMBO';
      this.eruptionInitial = 0;
      this.eruptionRemaining = 0;
    }

    hit(anchorEl, settings) {
      const now = performance.now();
      let interruptedEruption = false;

      // A keystroke during the idle fade starts a fresh combo and fades the HUD back in.
      // A keystroke during the countdown keeps the number on screen and counts up from it.
      if (this.fadeTimerId) {
        window.clearTimeout(this.fadeTimerId);
        this.fadeTimerId = 0;
      }
      this.container.classList.remove('pm-idle-fade');
      if (this.phase === 'draining' && this.rafId) {
        window.cancelAnimationFrame(this.rafId);
        this.rafId = 0;
      }

      // If user starts typing while energy is erupting (or cooling down),
      // immediately stop the eruption and restart combo & APS statistics from scratch!
      if (this.phase === 'erupting' || this.phase === 'cooldown') {
        this._abortEruption();
        this.count = 0;
        this.hitTimestamps.length = 0;
        interruptedEruption = true;
      }

      this.phase = 'active';
      const idle = ns.defaults.resolveIdleSettlement(settings);
      this.autoEruptOnTimeout = idle.autoErupt;
      this.timeoutMs = idle.timeoutMs;
      this.positionMode =
        settings.comboPosition === 'bottom-right' ? 'bottom-right' : 'top-right';
      this.eruptionStyle = settings.eruptionStyle || 'volcano';
      this.eruptionMaxDurationMs = settings.eruptionMaxDurationMs || 5000;
      this.theme = settings.particleTheme || 'haruki';
      this.comboEnabled = Boolean(settings.comboEnabled);
      this.anchorEl = anchorEl;

      this.hitTimestamps.push(now);
      this.aps = this._computeAps(now);

      this.count += 1;
      if (this.count > this.maxCombo) {
        this.maxCombo = this.count;
        this._scheduleSaveMaxCombo();
      }

      const color = getTierColor(this.count);
      this.labelEl.textContent = 'COMBO';
      this.numberEl.textContent = String(this.count);
      this.numberEl.style.color = color;
      this.barFillEl.style.background = color;
      this.barFillEl.style.transform = 'scaleX(1)';
      this.bestEl.textContent = this._maxLabel(this.maxCombo);
      this._renderAps(this.aps);
      this.lastApsRenderAt = now;

      this.expiresAt = now + this.timeoutMs;

      if (this.comboEnabled) {
        this.updatePosition();
        this.container.classList.add('pm-visible');
        this._animatePop();
        if (this.aps >= 1.0) {
          this._animateApsPop(this.aps);
        }
        this._checkMilestone();
        if (!this.rafId) {
          this.rafId = window.requestAnimationFrame((t) => this._tickActive(t));
        }
      } else {
        this.hide();
      }

      return {
        combo: this.count,
        aps: this.aps,
        interruptedEruption,
      };
    }

    _animatePop(scalePeak) {
      if (typeof this.numberEl.animate !== 'function') return;
      if (this.popAnim) this.popAnim.cancel();
      const peak = scalePeak || 1.3;
      const blurPx = this.phase === 'active' && this.count >= 40 ? 0.8 : 0;
      this.popAnim = this.numberEl.animate(
        [
          { transform: `scale(${peak})`, filter: blurPx ? `blur(${blurPx}px)` : 'none' },
          { transform: 'scale(0.96)', filter: 'blur(0px)', offset: 0.65 },
          { transform: 'scale(1)', filter: 'blur(0px)' },
        ],
        { duration: 165, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
      );
    }

    _animateApsPop(aps) {
      if (typeof this.apsValEl.animate !== 'function') return;
      if (this.apsPopAnim) this.apsPopAnim.cancel();

      const tier = getApsTier(aps);
      if (tier === 'calm') return;

      if (tier === 'gentle') {
        // [1, 4]: soft, gentle micro-bounce without blur or harsh tilt
        const g = Math.max(0, Math.min(1, (aps - 1.0) / 4.0));
        const peakScale = 1.08 + g * 0.08;
        this.apsPopAnim = this.apsValEl.animate(
          [
            { transform: `scale(${peakScale.toFixed(2)})` },
            { transform: 'scale(1)' },
          ],
          { duration: 190, easing: 'ease-out' }
        );
        return;
      }

      if (tier === 'intense') {
        // [5, 7]: progressively more energetic pop + motion blur as APS climbs from 5 -> 8
        const t = Math.max(0, Math.min(1, (aps - 5.0) / 3.0));
        const peakScale = 1.2 + t * 0.2;
        const peakBlur = 0.5 + t * 0.8;
        const peakSkew = -6 - t * 6;
        this.apsPopAnim = this.apsValEl.animate(
          [
            {
              transform: `scale(${peakScale.toFixed(2)}) skewX(${peakSkew.toFixed(1)}deg) translate3d(${(1 + t).toFixed(1)}px, 0, 0)`,
              filter: `blur(${peakBlur.toFixed(2)}px)`,
            },
            {
              transform: `scale(0.97) skewX(${(peakSkew * 0.35).toFixed(1)}deg) translate3d(-0.4px, 0, 0)`,
              filter: `blur(${(peakBlur * 0.25).toFixed(2)}px)`,
              offset: 0.58,
            },
            {
              transform: 'scale(1) skewX(0deg) translate3d(0, 0, 0)',
              filter: 'blur(0px)',
            },
          ],
          { duration: 170, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
        );
        return;
      }

      // [8, +inf): peak overdrive motion-blur kick
      this.apsPopAnim = this.apsValEl.animate(
        [
          {
            transform: 'scale(1.48) skewX(-14deg) translate3d(2.2px, 0, 0)',
            filter: 'blur(1.6px)',
          },
          {
            transform: 'scale(0.95) skewX(-5deg) translate3d(-0.6px, 0, 0)',
            filter: 'blur(0.4px)',
            offset: 0.58,
          },
          {
            transform: 'scale(1) skewX(0deg) translate3d(0, 0, 0)',
            filter: 'blur(0px)',
          },
        ],
        { duration: 160, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
      );
    }

    _checkMilestone() {
      const hit = MILESTONES.find((m) => m.count === this.count);
      const text = hit
        ? hit.text
        : this.count > 500 && this.count % 100 === 0
          ? `${this.count}x STREAK!`
          : null;
      if (!text) return;

      this.calloutEl.textContent = text;
      if (typeof this.calloutEl.animate === 'function') {
        if (this.calloutAnim) this.calloutAnim.cancel();
        this.calloutAnim = this.calloutEl.animate(
          [
            { opacity: 0, transform: 'translate3d(0, 8px, 0) scale(0.85)' },
            { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1.06)', offset: 0.18 },
            { opacity: 1, transform: 'translate3d(0, -2px, 0) scale(1)', offset: 0.72 },
            { opacity: 0, transform: 'translate3d(0, -10px, 0) scale(0.95)' },
          ],
          { duration: 1450, easing: 'ease-out', fill: 'forwards' }
        );
      }
    }

    updatePosition() {
      this.container.style.left = '';
      this.container.style.right = '26px';

      if (this.positionMode === 'bottom-right') {
        this.container.style.top = 'auto';
        this.container.style.bottom = '26px';
        return;
      }

      // Default: top-right (with comfortable headroom above the card for volcano eruption)
      const minTop = this.phase === 'erupting' ? 48 : 42;
      this.container.style.bottom = 'auto';
      this.container.style.top = `${minTop}px`;
    }

    _tickActive(now) {
      if (this.phase !== 'active') {
        this.rafId = 0;
        return;
      }

      const remaining = this.expiresAt - now;
      if (remaining <= 0) {
        this.rafId = 0;
        // "none" is the explicit auto-after-pause choice and still erupts here.
        // Otherwise the number counts down; only the shortcut erupts.
        if (
          this.comboEnabled &&
          this.count > 0 &&
          this.autoEruptOnTimeout &&
          this.eruptionStyle !== 'off'
        ) {
          this.aps = 0;
          this.hitTimestamps.length = 0;
          this._renderAps(0);
          this._startEruption();
        } else if (this.comboEnabled && this.count > 0) {
          this._startDrain(now);
        } else {
          this.aps = 0;
          this.hitTimestamps.length = 0;
          this._renderAps(0);
          this.reset();
        }
        return;
      }

      if (now - this.lastApsRenderAt >= 90) {
        this.lastApsRenderAt = now;
        this.aps = this._computeAps(now);
        this._renderAps(this.aps);
      }

      const ratio = Math.max(0, Math.min(1, remaining / this.timeoutMs));
      this.barFillEl.style.transform = `scaleX(${ratio.toFixed(4)})`;
      if (ratio < 0.25) {
        this.barFillEl.style.background = '#FF5E6C';
      }

      this.rafId = window.requestAnimationFrame((t) => this._tickActive(t));
    }

    _getEruptionOrigin() {
      const rect = this.emblemWrap.getBoundingClientRect();
      if (rect && rect.width > 0 && rect.height > 0) {
        return {
          x: rect.left + rect.width * 0.5,
          y: rect.top + 9,
        };
      }
      const cardRect = this.cardEl.getBoundingClientRect();
      return {
        x: cardRect.left + cardRect.width * 0.5,
        y: cardRect.top,
      };
    }

    _startEruption() {
      this.phase = 'erupting';
      this.eruptionInitial = this.count;
      this.eruptionRemaining = this.count;
      this.eruptionTickCount = 0;

      // Ensure there is enough vertical headroom above the HUD for the volcano graphic
      this.updatePosition();

      this.emblemWrap.innerHTML = VOLCANO_SVG;
      this.cardEl.classList.add('pm-erupt-volcano');
      this.emblemWrap.classList.add('pm-emblem-show');
      // Clear any lingering milestone callout so it never overlaps the rising volcano SVG
      if (this.calloutAnim) {
        this.calloutAnim.cancel();
        this.calloutAnim = null;
      }
      this.calloutEl.textContent = '';

      this.labelEl.textContent = 'ERUPTING';
      this.numberEl.style.color = '#FF7B00';
      this.barFillEl.style.background =
        'linear-gradient(90deg, #FF3B5C, #FF7B00, #FFD166)';
      this.barFillEl.style.transform = 'scaleX(1)';
      this._renderAps(0, 'Erupting');

      const total = this.eruptionInitial;
      const maxDurationMs = Math.max(1500, this.eruptionMaxDurationMs || 5000);
      // Smooth duration curve strictly capped at maxDurationMs (default 5s):
      // small combos finish crisply (~0.4-1.2s), large combos never drag past 5s
      let targetDurationMs;
      if (total <= 10) {
        targetDurationMs = total * 85;
      } else if (total <= 40) {
        targetDurationMs = 850 + (total - 10) * 45;
      } else if (total <= 120) {
        targetDurationMs = 2200 + (total - 40) * 20;
      } else {
        targetDurationMs = 3800 + Math.round(Math.log2(total / 120) * 600);
      }
      targetDurationMs = Math.max(250, Math.min(maxDurationMs, targetDurationMs));

      const intervalMs = Math.max(
        42,
        Math.min(85, Math.round(targetDurationMs / Math.min(total, 65)))
      );
      const startTime = performance.now() + 90;

      const runStep = () => {
        if (this.phase !== 'erupting') return;

        const now = performance.now();
        const elapsed = Math.max(0, now - startTime);
        const progress = Math.min(1, elapsed / targetDurationMs);
        const targetRemaining =
          progress >= 1 ? 0 : Math.max(0, Math.round(total * (1 - progress)));
        // Guarantee at least 1 unit drains per tick and hits 0 strictly on deadline
        const nextRemaining =
          progress >= 1 ? 0 : Math.min(this.eruptionRemaining - 1, targetRemaining);

        this.eruptionRemaining = Math.max(0, nextRemaining);
        this.count = this.eruptionRemaining;
        this.eruptionTickCount += 1;

        this.numberEl.textContent = String(this.eruptionRemaining);
        const ratio =
          this.eruptionInitial > 0 ? this.eruptionRemaining / this.eruptionInitial : 0;
        this.barFillEl.style.transform = `scaleX(${Math.max(0, ratio).toFixed(4)})`;
        this._animatePop(1.16);

        const isFinale = this.eruptionRemaining === 0;
        const origin = this._getEruptionOrigin();

        if (typeof this.callbacks.onEruptTick === 'function') {
          this.callbacks.onEruptTick({
            style: 'volcano',
            x: origin.x,
            y: origin.y,
            remaining: this.eruptionRemaining,
            initial: this.eruptionInitial,
            tickIndex: this.eruptionTickCount,
            power: Math.min(5, 1 + Math.log2(1 + this.eruptionInitial) * 0.55),
            theme: this.theme,
            isFinale,
          });
        }

        if (isFinale) {
          this.eruptionTimerId = 0;
          this.phase = 'cooldown';
          this.cardEl.classList.remove('pm-erupt-volcano');
          this.cooldownTimerId = window.setTimeout(() => {
            this.cooldownTimerId = 0;
            if (this.phase === 'cooldown') {
              this.reset();
            }
          }, 480);
          return;
        }

        this.eruptionTimerId = window.setTimeout(runStep, intervalMs);
      };

      // Small 90ms dramatic charge delay as volcano rises, then begin erupting!
      this.eruptionTimerId = window.setTimeout(runStep, 90);
    }

    eruptNow(settings) {
      if (settings) {
        this.comboEnabled = Boolean(settings.comboEnabled);
        this.eruptionStyle = settings.eruptionStyle || 'volcano';
        this.eruptionMaxDurationMs = settings.eruptionMaxDurationMs || 5000;
        this.positionMode =
          settings.comboPosition === 'bottom-right' ? 'bottom-right' : 'top-right';
        this.theme = settings.particleTheme || 'haruki';
      }
      const canSettle = this.phase === 'active' || this.phase === 'draining';
      if (
        !canSettle ||
        !this.comboEnabled ||
        this.count <= 0 ||
        this.eruptionStyle === 'off'
      ) {
        return false;
      }

      if (this.rafId) {
        window.cancelAnimationFrame(this.rafId);
        this.rafId = 0;
      }
      this.aps = 0;
      this.hitTimestamps.length = 0;
      this._startEruption();
      return true;
    }

    // Count the on-screen combo down to 0. Typing in hit() cancels this and adds upward.
    _startDrain(now) {
      this.phase = 'draining';
      this.drainFrom = this.count;
      this.drainStartedAt = now;
      this.aps = 0;
      this.hitTimestamps.length = 0;
      this._renderAps(0);
      this.labelEl.textContent = 'COMBO';
      this.barFillEl.style.background = '#FF5E6C';
      this.barFillEl.style.transform = 'scaleX(1)';
      this.rafId = window.requestAnimationFrame((t) => this._tickDrain(t));
    }

    _tickDrain(now) {
      if (this.phase !== 'draining') {
        this.rafId = 0;
        return;
      }

      const drainMs = (ns.defaults && ns.defaults.DRAIN_MS) || 3000;
      const elapsed = Math.max(0, now - this.drainStartedAt);
      const progress = Math.min(1, elapsed / drainMs);
      const next = progress >= 1 ? 0 : Math.ceil(this.drainFrom * (1 - progress));

      if (next !== this.count) {
        this.count = next;
        this.numberEl.textContent = String(next);
        this.numberEl.style.color = next > 0 ? getTierColor(next) : '#94A3B8';
        this._animatePop(1.08);
      }
      this.barFillEl.style.transform = `scaleX(${(1 - progress).toFixed(4)})`;

      if (next === 0) {
        this.rafId = 0;
        this._fadeOutAndReset();
        return;
      }

      this.rafId = window.requestAnimationFrame((t) => this._tickDrain(t));
    }

    // Drain finished at 0: fade the card and clear the combo so the next key starts at 1.
    _fadeOutAndReset() {
      if (this.rafId) {
        window.cancelAnimationFrame(this.rafId);
        this.rafId = 0;
      }
      if (this.fadeTimerId) {
        window.clearTimeout(this.fadeTimerId);
        this.fadeTimerId = 0;
      }
      this.phase = 'idle';
      this.count = 0;
      this.aps = 0;
      this.hitTimestamps.length = 0;
      this.barFillEl.style.transform = 'scaleX(0)';
      this.apsRowEl.classList.remove('pm-aps-gentle', 'pm-aps-intense', 'pm-aps-peak');
      if (this.apsPopAnim) {
        this.apsPopAnim.cancel();
        this.apsPopAnim = null;
      }
      this.container.classList.add('pm-idle-fade');
      this.container.classList.remove('pm-visible');
      this.fadeTimerId = window.setTimeout(() => {
        this.fadeTimerId = 0;
        if (this.phase === 'idle') {
          this.container.classList.remove('pm-idle-fade');
        }
      }, IDLE_FADE_CLEANUP_MS);
    }

    reset() {
      this._abortEruption();
      this.phase = 'idle';
      this.count = 0;
      this.aps = 0;
      this.hitTimestamps.length = 0;
      this.hide();
    }

    hide() {
      this._abortEruption();
      if (this.fadeTimerId) {
        window.clearTimeout(this.fadeTimerId);
        this.fadeTimerId = 0;
      }
      if (this.rafId) {
        window.cancelAnimationFrame(this.rafId);
        this.rafId = 0;
      }
      if (this.apsPopAnim) {
        this.apsPopAnim.cancel();
        this.apsPopAnim = null;
      }
      this.apsRowEl.classList.remove('pm-aps-gentle', 'pm-aps-intense', 'pm-aps-peak');
      if (this.phase !== 'idle') {
        this.phase = 'idle';
      }
      this.container.classList.remove('pm-idle-fade');
      this.container.classList.remove('pm-visible');
    }

    getState() {
      return {
        combo: this.count,
        maxCombo: this.maxCombo,
        aps: Number(this.aps.toFixed(2)),
        apsTier: getApsTier(this.aps),
        phase: this.phase,
      };
    }
  }

  ns.ComboHUD = ComboHUD;
})(globalThis);
