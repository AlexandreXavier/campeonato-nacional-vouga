// Som: quatro gravações de água no barco, misturadas conforme a velocidade e o estado da ria, mais os sinais da regata (buzina e contagem).
const FILES = {                                  // ciclo em segundos; cada ficheiro traz 0,25 s repetidos em cada ponta (ver ferramentas/sons.py)
  parado: ['waves_lapping_wooden_boat', 27],     // barco parado ou lento, a água a bater na madeira
  medio: ['distant_sailing_boat_bow', 20],       // a andar: a proa ouvida de longe
  rapido: ['close_sailboat_bow_wave', 24],       // depressa: a onda da proa mesmo ao lado
  ondas: ['waves_against_a_boat', 2],            // ria agitada: pancadas das ondas no casco
};
const PAD = 0.25, ramp = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// kn: velocidade em nós; sea: estado da ria (0,6 com 8 nós de vento, 1 com 12, 1,6 com 18). Devolve o volume de cada gravação.
export function mix(kn, sea) {
  const w = [1 - ramp(0.8, 2.8, kn), ramp(0.8, 2.6, kn) * (1 - ramp(3.6, 5.2, kn)), ramp(3, 5, kn)];
  const sum = Math.hypot(...w) || 1, total = (0.45 + 0.55 * ramp(0, 5.5, kn)) * (0.7 + 0.3 * Math.min(1.6, sea));   // a soma nunca abre buracos na passagem de um som ao outro
  return { parado: w[0] / sum * total, medio: w[1] / sum * total, rapido: w[2] / sum * total, ondas: 0.9 * ramp(0.75, 1.6, sea) };
}

export function makeAudio() {
  let ctx, master, bus, on = true, asked = false, hushed = false, hit = 0; const tracks = {};
  const tone = (freq, dur, vol, when = 0, type = 'sawtooth') => {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + when;
    o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.setValueAtTime(vol, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + 0.08);
    o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.1);
  };
  // os sons só se descarregam quando fazem falta, sem atrasar o arranque; se um falhar, os outros tocam na mesma
  function load() {
    if (asked) return; asked = true;
    for (const [k, [file, len]] of Object.entries(FILES)) fetch(`sons/${file}.mp3`).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then(b => new Promise((ok, no) => ctx.decodeAudioData(b, ok, no))).then(buf => {
      const g = ctx.createGain(); g.gain.value = 0; g.connect(bus); tracks[k] = { g, buf, len };
      if (k === 'ondas') return;
      const s = tracks[k].s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.loopStart = PAD; s.loopEnd = PAD + len; s.connect(g); s.start(0, PAD + Math.random() * len);
    }).catch(() => {});
  }
  // uma pancada de onda: um bocado da gravação, sempre outro, para não soar a repetido
  function slap(vol) {
    const { buf, g } = tracks.ondas, t = ctx.currentTime, d = 0.7 + Math.random() * 0.7, s = ctx.createBufferSource(), e = ctx.createGain(); s.buffer = buf; s.loop = true; s.loopStart = PAD; s.loopEnd = PAD + tracks.ondas.len; s.playbackRate.value = 0.85 + Math.random() * 0.4;
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(vol, t + 0.06); e.gain.setTargetAtTime(0, t + 0.12, d / 3); s.connect(e).connect(g); s.start(t, PAD + Math.random() * tracks.ondas.len); s.stop(t + d * 2 + 0.2);
  }
  const wake = () => { if (ctx) hushed || document.visibilityState === 'hidden' ? ctx.suspend() : ctx.resume(); };
  document.addEventListener('visibilitychange', wake);
  return {
    start() {
      try {
        if (!ctx) { ctx = new AudioContext(); master = ctx.createGain(); master.gain.value = on ? 1 : 0; const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 8; master.connect(lim).connect(ctx.destination); bus = ctx.createGain(); bus.gain.value = 1.5; bus.connect(master); }
        hushed = false; wake(); if (on) load();
      } catch { ctx = null; }
    },
    set(v) { on = !!v; if (master) { master.gain.value = on ? 1 : 0; if (on) load(); } },
    pause(p) { hushed = !!p; wake(); },
    // slam: 0 a 1,6, quando a proa bate numa onda
    update(speedKn, sea, slam) {
      if (!ctx || !on) return;
      const t = ctx.currentTime, m = mix(speedKn, sea);
      for (const k in tracks) tracks[k].g.gain.setTargetAtTime(m[k], t, k === 'ondas' ? 0.3 : 0.8);
      if (tracks.rapido) tracks.rapido.s.playbackRate.setTargetAtTime(0.94 + 0.03 * Math.min(4, Math.max(0, speedKn - 3)), t, 0.8);
      if (tracks.medio) tracks.medio.s.playbackRate.setTargetAtTime(0.92 + 0.035 * Math.min(4, speedKn), t, 0.8);
      if (tracks.ondas && m.ondas > 0.02 && t > hit) { const force = Math.max(slam, 0.25 * Math.random()); if (force > 0.2) { slap(Math.min(1, 0.35 + force * 0.6)); hit = t + 0.7 + Math.random() * 0.9; } }
    },
    horn(dur = 0.6, times = 1) { if (ctx) for (let i = 0; i < times; i++) { tone(311, dur, 0.14, i * (dur + 0.2)); tone(392, dur, 0.1, i * (dur + 0.2)); } },
    beep() { if (ctx) tone(880, 0.09, 0.12, 0, 'square'); },
    get state() { return { ctx: ctx?.state, tracks: Object.fromEntries(Object.entries(tracks).map(([k, v]) => [k, { vol: +v.g.gain.value.toFixed(2), s: +v.buf.duration.toFixed(2) }])) }; }, get debug() { return { ctx, tracks, master }; },
  };
}
