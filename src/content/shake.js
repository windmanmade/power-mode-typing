(function initPowerModeShake(global) {
  'use strict';

  const ns = (global.__PowerModeExt = global.__PowerModeExt || {});

  const SHAKE_DURATION_MS = 115;

  class ShakeEngine {
    constructor() {
      this.activeStates = new Map(); // Element -> state
    }

    resolveTarget(editable, settings, siteProfile) {
      if (!editable || !editable.isConnected) return null;

      if (settings.shakeTarget === 'page') {
        return document.body || document.documentElement;
      }

      // 1. Site-specific semantic container (e.g., Gemini's fieldset.input-area-fieldset)
      if (siteProfile && Array.isArray(siteProfile.containerSelectors)) {
        for (const selector of siteProfile.containerSelectors) {
          try {
            const matched = editable.closest(selector);
            if (matched && matched.isConnected) {
              return matched;
            }
          } catch (_) {
            // Ignore invalid selectors
          }
        }
      }

      // 2. Direct support for Gemini's fieldset even on mirrored/local test pages
      try {
        const geminiFieldset = editable.closest('fieldset.input-area-fieldset');
        if (geminiFieldset && geminiFieldset.isConnected) {
          return geminiFieldset;
        }
      } catch (_) {}

      // 3. Generic compact container heuristic (never shake a full-page wrapper)
      try {
        const candidate = editable.closest('fieldset, [role="search"], form');
        if (candidate && candidate.isConnected && candidate !== document.body) {
          const rect = candidate.getBoundingClientRect();
          const maxH = Math.min(440, window.innerHeight * 0.55);
          if (rect.height > 0 && rect.height <= maxH) {
            return candidate;
          }
        }
      } catch (_) {}

      return editable;
    }

    trigger(targetEl, intensity, combo, aps) {
      if (!targetEl || !targetEl.isConnected) return;
      // 1 matches DEFAULT_SETTINGS when the caller omits an intensity.
      const safeIntensity = Math.max(1, Math.min(14, Number(intensity) || 1));
      const comboScale = 1 + Math.min(0.35, (combo || 0) / 160);
      let apsScale = 1.0;
      if (typeof aps === 'number' && Number.isFinite(aps)) {
        if (aps <= 1.0) {
          apsScale = 0.52;
        } else if (aps < 5.0) {
          apsScale = 0.52 + ((aps - 1.0) / 4.0) * 0.56;
        } else {
          apsScale = 1.08 + Math.min(0.25, ((aps - 5.0) / 5.0) * 0.25);
        }
      }
      const maxOffset = safeIntensity * comboScale * apsScale;

      const now = performance.now();
      let state = this.activeStates.get(targetEl);

      if (!state) {
        state = {
          originalTransform: targetEl.style.transform,
          originalTransition: targetEl.style.transition,
          originalWillChange: targetEl.style.willChange,
          endTime: now + SHAKE_DURATION_MS,
          duration: SHAKE_DURATION_MS,
          maxOffset,
          rafId: 0,
          lastStepTime: 0,
        };
        targetEl.style.transition = 'none';
        targetEl.style.willChange = 'transform';
        this.activeStates.set(targetEl, state);
        this._applyJitter(targetEl, state, 1.0);
        state.rafId = window.requestAnimationFrame((t) => this._step(targetEl, t));
      } else {
        state.endTime = now + SHAKE_DURATION_MS;
        state.maxOffset = maxOffset;
        state.lastStepTime = now;
        this._applyJitter(targetEl, state, 1.0);
      }
    }

    _applyJitter(targetEl, state, decay) {
      const mag = state.maxOffset * decay;
      const dx = Math.round((Math.random() * 2 - 1) * mag * 2) / 2;
      const dy = Math.round((Math.random() * 2 - 1) * mag * 2) / 2;
      const base = state.originalTransform ? state.originalTransform + ' ' : '';
      targetEl.style.transform = `${base}translate3d(${dx}px, ${dy}px, 0)`;
    }

    _step(targetEl, now) {
      const state = this.activeStates.get(targetEl);
      if (!state) return;

      if (!targetEl.isConnected || now >= state.endTime) {
        this._restore(targetEl, state);
        return;
      }

      // Refresh jitter roughly every 28ms for crisp classic Atom rumble
      if (now - state.lastStepTime >= 28) {
        state.lastStepTime = now;
        const remaining = Math.max(0, (state.endTime - now) / state.duration);
        this._applyJitter(targetEl, state, remaining);
      }

      state.rafId = window.requestAnimationFrame((t) => this._step(targetEl, t));
    }

    _restore(targetEl, state) {
      if (state.rafId) {
        window.cancelAnimationFrame(state.rafId);
      }
      if (targetEl && targetEl.isConnected) {
        targetEl.style.transform = state.originalTransform || '';
        targetEl.style.transition = state.originalTransition || '';
        targetEl.style.willChange = state.originalWillChange || '';
      }
      this.activeStates.delete(targetEl);
    }

    stopAll() {
      for (const [el, state] of this.activeStates.entries()) {
        this._restore(el, state);
      }
      this.activeStates.clear();
    }
  }

  ns.ShakeEngine = ShakeEngine;
})(globalThis);
