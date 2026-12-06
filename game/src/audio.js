// ASTRA SURVEYOR — audio.js
// One job: every sound the game makes, synthesised in WebAudio. No files.
// Thrust hum follows the throttle, scans ping, discoveries chime.

export function makeAudio() {
  let ctx = null;
  let master = null;
  let thrustOsc = null;
  let thrustGain = null;
  let muted = false;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.35;
      master.connect(ctx.destination);
      thrustOsc = ctx.createOscillator();
      thrustOsc.type = 'sawtooth';
      thrustOsc.frequency.value = 55;
      thrustGain = ctx.createGain();
      thrustGain.gain.value = 0;
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = 320;
      thrustOsc.connect(filt);
      filt.connect(thrustGain);
      thrustGain.connect(master);
      thrustOsc.start();
      return true;
    } catch {
      return false;
    }
  }

  function blip(freq, dur, type, vol, slideTo) {
    if (!ensure() || muted) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol || 0.2, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g);
    g.connect(master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  return {
    unlock() { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume(); },
    setThrust(on, speed) {
      if (!ensure() || muted) { if (thrustGain) thrustGain.gain.value = 0; return; }
      thrustGain.gain.setTargetAtTime(on ? 0.10 : 0, ctx.currentTime, 0.08);
      thrustOsc.frequency.setTargetAtTime(48 + Math.min(120, speed * 0.12), ctx.currentTime, 0.1);
    },
    scanTick() { blip(880, 0.07, 'sine', 0.08); },
    scanDone() { blip(660, 0.12, 'sine', 0.18); setTimeout(() => blip(990, 0.2, 'sine', 0.18), 110); },
    discover() {
      blip(523, 0.16, 'triangle', 0.22);
      setTimeout(() => blip(659, 0.16, 'triangle', 0.22), 130);
      setTimeout(() => blip(784, 0.3, 'triangle', 0.24), 260);
    },
    mission() { blip(392, 0.14, 'triangle', 0.2); setTimeout(() => blip(587, 0.28, 'triangle', 0.22), 140); },
    hit() { blip(140, 0.18, 'square', 0.22, 60); },
    coin() { blip(1200, 0.09, 'sine', 0.14, 1600); },
    dock() { blip(330, 0.15, 'sine', 0.18); setTimeout(() => blip(440, 0.25, 'sine', 0.18), 150); },
    jump() { blip(220, 0.5, 'sawtooth', 0.12, 880); },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.35;
      return muted;
    },
    get muted() { return muted; },
  };
}
