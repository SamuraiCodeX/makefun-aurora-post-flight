// Procedural WebAudio: a puttering radial engine, slipstream wind, and
// little chimes/thuds for mission events. Starts only after a user gesture.

export function createAudio() {
  let ctx = null;
  let master = null;
  let engineOsc = null;
  let engineGain = null;
  let windGain = null;
  let muted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === "suspended") ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.55;
    master.connect(ctx.destination);

    engineOsc = ctx.createOscillator();
    engineOsc.type = "sawtooth";
    engineOsc.frequency.value = 58;
    const engineFilter = ctx.createBiquadFilter();
    engineFilter.type = "lowpass";
    engineFilter.frequency.value = 420;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0.0;
    engineOsc.connect(engineFilter).connect(engineGain).connect(master);
    engineOsc.start();

    // Looping filtered noise for wind over the wings.
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = last * 0.82 + white * 0.18;
      data[i] = last * 2.4;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = "bandpass";
    windFilter.frequency.value = 640;
    windGain = ctx.createGain();
    windGain.gain.value = 0.0;
    noise.connect(windFilter).connect(windGain).connect(master);
    noise.start();
    return true;
  }

  function blip(freq, dur, type, gain, slideTo) {
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.connect(g).connect(master);
    osc.start();
    osc.stop(ctx.currentTime + dur + 0.02);
  }

  return {
    start() { ensure(); },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.55;
      return muted;
    },
    update(throttle, speed, engineOn) {
      if (!ctx) return;
      const t = ctx.currentTime;
      engineOsc.frequency.setTargetAtTime(46 + throttle * 52, t, 0.12);
      engineGain.gain.setTargetAtTime(engineOn ? 0.028 + throttle * 0.05 : 0, t, 0.15);
      windGain.gain.setTargetAtTime(Math.min(0.11, speed / 900), t, 0.2);
    },
    chime() { blip(880, 0.5, "sine", 0.16); blip(1318, 0.7, "sine", 0.12); },
    delivery() { blip(659, 0.35, "triangle", 0.18); setTimeout(() => blip(988, 0.55, "triangle", 0.16), 130); },
    thud() { blip(92, 0.32, "sine", 0.32, 44); },
    drop() { blip(740, 0.65, "sine", 0.07, 240); },
    stall() { blip(1175, 0.16, "square", 0.045); },
  };
}
