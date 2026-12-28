// Som sintetizado: vento, água no casco, pano a bater e buzina de regata.
export function makeAudio() {
  let ctx, master, wind, water, flap, on = true;
  const noise = (type, freq, q) => {
    const src = ctx.createBufferSource(); src.buffer = noise.buf; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain(); g.gain.value = 0; src.connect(f).connect(g).connect(master); src.start();
    return { f, g };
  };
  const tone = (freq, dur, vol, when = 0, type = 'sawtooth') => {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + when;
    o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.setValueAtTime(vol, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + 0.08);
    o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.1);
  };
  return {
    start() {
      try {
        if (!ctx) {
          ctx = new AudioContext(); master = ctx.createGain(); master.gain.value = on ? 1 : 0; master.connect(ctx.destination);
          noise.buf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
          const d = noise.buf.getChannelData(0); for (let i = 0, p = 0; i < d.length; i++) { p = p * 0.6 + (Math.random() * 2 - 1) * 0.4; d[i] = p * 2; }
          wind = noise('bandpass', 400, 0.5); water = noise('highpass', 900, 0.3); flap = noise('lowpass', 700, 1);
        }
        ctx.resume();
      } catch { ctx = null; }
    },
    set(v) { on = !!v; if (master) master.gain.value = on ? 1 : 0; },
    update(aws, speed, luff) {
      if (!ctx) return;
      const t = ctx.currentTime;
      wind.g.gain.setTargetAtTime(Math.min(0.22, aws * aws * 0.00045), t, 0.3); wind.f.frequency.setTargetAtTime(220 + aws * 26, t, 0.3);
      water.g.gain.setTargetAtTime(Math.min(0.14, speed * speed * 0.012), t, 0.2);
      flap.g.gain.setTargetAtTime(luff ? 0.1 * (0.4 + Math.abs(Math.sin(t * 21))) : 0, t, 0.03);
    },
    horn(dur = 0.6, times = 1) { if (ctx) for (let i = 0; i < times; i++) { tone(311, dur, 0.14, i * (dur + 0.2)); tone(392, dur, 0.1, i * (dur + 0.2)); } },
    beep() { if (ctx) tone(880, 0.09, 0.12, 0, 'square'); },
  };
}
