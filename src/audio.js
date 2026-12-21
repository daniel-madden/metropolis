/**
 * METROPOLIS (1927) — v4.0 PROCEDURAL WEB AUDIO ENGINE (Step 6)
 *
 * 100% Web Audio API synthesis (zero external audio files, zero network calls).
 * Safely unlocked on first user gesture, with mute toggle on U key and
 * worldAPI.setAudioMuted(bool).
 *
 * Stratum-aware ambient soundscape:
 *   - S5 / S4 (Skyline & Airfield): High-altitude wind + subtle biplane hum
 *   - S3 (Grand Boulevard): 1920s street rumble + occasional horn + Hochbahn clatter
 *   - S2 (Machine Halls): Deep rhythmic Heart Machine dynamo pulse + steam hiss + metallic stamp
 *   - S1 (Workers' City & Catacombs): Low subterranean drone + echoing bronze shift-change gong
 */
(function (root) {
  "use strict";

  const AudioCtx = root.AudioContext || root.webkitAudioContext;
  let ctx = null;
  let masterGain = null;
  let muted = false;
  let unlocked = false;

  const buses = {
    sky: null,
    street: null,
    machine: null,
    deep: null,
  };

  let eventTimer = 0;
  let currentStratum = "S5";

  function createNoiseBuffer(audioCtx, seconds = 2.0) {
    const len = Math.floor(audioCtx.sampleRate * seconds);
    const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.04 * white) / 1.04;
      data[i] = last * 2.8;
    }
    return buf;
  }

  function initAudio() {
    if (unlocked || !AudioCtx) return;
    try {
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0.0 : 0.22;
      masterGain.connect(ctx.destination);

      const noiseBuf = createNoiseBuffer(ctx, 2.5);

      // 1. S5/S4 Skyline Bus: Bandpass high-altitude wind + subtle biplane prop hum
      buses.sky = ctx.createGain();
      buses.sky.gain.value = 0.0;
      buses.sky.connect(masterGain);

      const windSrc = ctx.createBufferSource();
      windSrc.buffer = noiseBuf;
      windSrc.loop = true;
      const windFilt = ctx.createBiquadFilter();
      windFilt.type = "bandpass";
      windFilt.frequency.value = 420;
      windFilt.Q.value = 1.8;
      windSrc.connect(windFilt);
      windFilt.connect(buses.sky);
      windSrc.start();

      const propOsc = ctx.createOscillator();
      propOsc.type = "sawtooth";
      propOsc.frequency.value = 82;
      const propFilt = ctx.createBiquadFilter();
      propFilt.type = "lowpass";
      propFilt.frequency.value = 180;
      const propGain = ctx.createGain();
      propGain.gain.value = 0.14;
      propOsc.connect(propFilt);
      propFilt.connect(propGain);
      propGain.connect(buses.sky);
      propOsc.start();

      // 2. S3 Street Bus: Low-pass 1920s boulevard traffic rumble
      buses.street = ctx.createGain();
      buses.street.gain.value = 0.0;
      buses.street.connect(masterGain);

      const streetSrc = ctx.createBufferSource();
      streetSrc.buffer = noiseBuf;
      streetSrc.loop = true;
      const streetFilt = ctx.createBiquadFilter();
      streetFilt.type = "lowpass";
      streetFilt.frequency.value = 210;
      streetSrc.connect(streetFilt);
      streetFilt.connect(buses.street);
      streetSrc.start();

      // 3. S2 Machine Halls Bus: Rhythmic Heart Machine sub-bass dynamo pulse
      buses.machine = ctx.createGain();
      buses.machine.gain.value = 0.0;
      buses.machine.connect(masterGain);

      const dynOsc = ctx.createOscillator();
      dynOsc.type = "triangle";
      dynOsc.frequency.value = 54;
      const dynLfo = ctx.createOscillator();
      dynLfo.frequency.value = 1.6;
      const dynLfoGain = ctx.createGain();
      dynLfoGain.gain.value = 0.25;
      const dynAmp = ctx.createGain();
      dynAmp.gain.value = 0.55;
      dynLfo.connect(dynLfoGain);
      dynLfoGain.connect(dynAmp.gain);
      dynOsc.connect(dynAmp);
      dynAmp.connect(buses.machine);
      dynOsc.start();
      dynLfo.start();

      // 4. S1 Deep Subterranean Bus: Oppressive low cavern drone
      buses.deep = ctx.createGain();
      buses.deep.gain.value = 0.0;
      buses.deep.connect(masterGain);

      const deepOsc = ctx.createOscillator();
      deepOsc.type = "sine";
      deepOsc.frequency.value = 38;
      const deepGain = ctx.createGain();
      deepGain.gain.value = 0.65;
      deepOsc.connect(deepGain);
      deepGain.connect(buses.deep);
      deepOsc.start();

      unlocked = true;
    } catch (_) {
      // Ignore autoplay blocks until next gesture
    }
  }

  function triggerTransient(stratum) {
    if (!unlocked || !ctx || muted || ctx.state !== "running") return;
    const now = ctx.currentTime;

    if (stratum === "S3") {
      // Occasional distant 1920s brass bulb horn
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(310, now);
      osc.frequency.exponentialRampToValueAtTime(296, now + 0.32);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.08, now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      osc.connect(g);
      g.connect(buses.street);
      osc.start(now);
      osc.stop(now + 0.38);
    } else if (stratum === "S2") {
      // Metallic hydraulic stamping thud
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(115, now);
      osc.frequency.exponentialRampToValueAtTime(34, now + 0.18);
      g.gain.setValueAtTime(0.16, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(g);
      g.connect(buses.machine);
      osc.start(now);
      osc.stop(now + 0.24);
    } else if (stratum === "S1") {
      // Echoing bronze shift-change gong resonance
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(146, now);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.12, now + 0.06);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 2.4);
      osc.connect(g);
      g.connect(buses.deep);
      osc.start(now);
      osc.stop(now + 2.5);
    }
  }

  function update(dt, stratumId) {
    currentStratum = stratumId;
    if (!unlocked || !ctx) return;
    if (ctx.state === "suspended" && !muted) {
      ctx.resume?.().catch(() => {});
    }
    const now = ctx.currentTime;
    const isSky = stratumId === "S5" || stratumId === "S4" ? 1 : 0;
    const isStreet = stratumId === "S3" ? 1 : 0;
    const isMachine = stratumId === "S2" ? 1 : 0;
    const isDeep = stratumId === "S1" ? 1 : 0;

    buses.sky.gain.setTargetAtTime(isSky * 0.7, now, 0.35);
    buses.street.gain.setTargetAtTime(isStreet * 0.85, now, 0.35);
    buses.machine.gain.setTargetAtTime(isMachine * 0.9, now, 0.35);
    buses.deep.gain.setTargetAtTime(isDeep * 0.9, now, 0.35);

    eventTimer += dt;
    const interval = stratumId === "S2" ? 1.8 : stratumId === "S1" ? 6.5 : 5.2;
    if (eventTimer >= interval) {
      eventTimer = 0;
      triggerTransient(stratumId);
    }
  }

  function setMuted(m) {
    muted = Boolean(m);
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(muted ? 0.0 : 0.22, ctx.currentTime, 0.08);
    }
    return muted;
  }

  // Safely unlock Web Audio on first user gesture
  const unlockOnce = () => {
    initAudio();
    if (ctx && ctx.state === "suspended" && !muted) {
      ctx.resume?.().catch(() => {});
    }
  };
  root.addEventListener?.("pointerdown", unlockOnce, { passive: true });
  root.addEventListener?.("keydown", unlockOnce, { passive: true });

  root.METROPOLIS_AUDIO = {
    update,
    setMuted,
    toggleMute: () => setMuted(!muted),
    getState: () => ({ unlocked, muted, stratum: currentStratum }),
  };

  root.worldAPI = Object.assign(root.worldAPI || {}, {
    setAudioMuted: setMuted,
    getAudioState: () => ({ unlocked, muted, stratum: currentStratum }),
  });
})(typeof globalThis !== "undefined" ? globalThis : window);
