(function initPowerModeSound(global) {
  'use strict';

  const ns = (global.__PowerModeExt = global.__PowerModeExt || {});

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.noiseBuffer = null;
    }

    _ensureContext() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return this.ctx;
      }
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
        // Pre-bake a short 60ms white noise buffer for tactile mechanical/typewriter transients
        const len = Math.floor(this.ctx.sampleRate * 0.06);
        this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.28));
        }
        return this.ctx;
      } catch (_) {
        return null;
      }
    }

    play(mode, volume, combo) {
      if (!mode || mode === 'off') return;
      const ctx = this._ensureContext();
      if (!ctx) return;

      const vol = Math.max(0.02, Math.min(1, Number(volume) || 0.35));
      const now = ctx.currentTime;

      try {
        if (mode === 'mechanical') {
          this._playMechanical(ctx, now, vol);
        } else if (mode === 'spark') {
          this._playSpark(ctx, now, vol, combo || 1);
        } else if (mode === 'typewriter') {
          this._playTypewriter(ctx, now, vol);
        }
      } catch (_) {
        // Ignore audio errors on restricted frames
      }
    }

    _playMechanical(ctx, now, vol) {
      // Crisp bandpass click
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2200 + Math.random() * 500, now);
      filter.Q.setValueAtTime(1.8, now);

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(vol * 0.45, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(now);

      // Subtle low woody thock
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(190 + Math.random() * 35, now);
      osc.frequency.exponentialRampToValueAtTime(65, now + 0.038);

      const oGain = ctx.createGain();
      oGain.gain.setValueAtTime(vol * 0.32, now);
      oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

      osc.connect(oGain);
      oGain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.045);
    }

    _playSpark(ctx, now, vol, combo) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      // Gently rising pitch with combo (capped cleanly)
      const baseFreq = 520 + Math.min(480, combo * 7) + (Math.random() * 40 - 20);
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.45, now + 0.045);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(vol * 0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.06);
    }

    _playTypewriter(ctx, now, vol) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(1400 + Math.random() * 400, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(vol * 0.5, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.048);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(now);
    }
  }

  ns.SoundEngine = SoundEngine;
})(globalThis);
