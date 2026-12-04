// Áudio sintetizado (WebAudio): efeitos em camadas e música chiptune em loop por região.
// Cadeia: [música -> duck] + [efeitos -> seco + reverb] -> master -> compressor -> saída.
(function () {
  let ac = null, master = null, comp = null, musicGain = null, duckGain = null, sfxBus = null, revIn = null;
  let noiseBuf = null;
  let unlocked = false;
  // volumes 0..10 -> ganho com curva perceptiva
  const curve = v => Math.pow(Math.max(0, Math.min(10, v)) / 10, 1.5);
  const MUSIC_BASE = 0.4, SFX_BASE = 0.7;
  const vol = { music: 6, sfx: 8, voice: 10 };

  function buildGraph() {
    master = ac.createGain(); master.gain.value = 0.6;
    comp = ac.createDynamicsCompressor();
    comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 5;
    comp.attack.value = 0.004; comp.release.value = 0.2;
    master.connect(comp); comp.connect(ac.destination);
    duckGain = ac.createGain(); duckGain.gain.value = 1; duckGain.connect(master);
    musicGain = ac.createGain(); musicGain.connect(duckGain);
    sfxBus = ac.createGain(); sfxBus.connect(master);
    // ruído compartilhado (2 s), reaproveitado por todos os efeitos
    const len = ac.sampleRate * 2;
    noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    // reverb: impulso de ruído estéreo com decaimento exponencial
    const rl = Math.floor(ac.sampleRate * 1.5);
    const imp = ac.createBuffer(2, rl, ac.sampleRate);
    for (let c = 0; c < 2; c++) {
      const ch = imp.getChannelData(c);
      for (let i = 0; i < rl; i++) { const k = i / rl; ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - k, 3.2) * (i < 40 ? i / 40 : 1); }
    }
    const conv = ac.createConvolver(); conv.buffer = imp;
    const wetLp = ac.createBiquadFilter(); wetLp.type = 'lowpass'; wetLp.frequency.value = 5000;
    const wet = ac.createGain(); wet.gain.value = 0.5;
    revIn = ac.createGain();
    revIn.connect(conv); conv.connect(wetLp); wetLp.connect(wet); wet.connect(master);
  }
  function applyVolumes() {
    if (!ac) return;
    const t = ac.currentTime;
    musicGain.gain.setTargetAtTime(MUSIC_BASE * curve(vol.music), t, 0.05);
    sfxBus.gain.setTargetAtTime(SFX_BASE * curve(vol.sfx), t, 0.05);
  }

  // ---------- Blocos de síntese ----------
  let R = 1; // variação de pitch do efeito atual
  function route(node, rev) {
    node.connect(sfxBus);
    if (rev > 0) { const s = ac.createGain(); s.gain.value = rev; node.connect(s); s.connect(revIn); }
  }
  // oscilador com envelope: {t,type,f,f2,glide,dur,vol,a,lp,hp,q,rev,vib:[rate,depth],det}
  function osc(p) {
    const t = p.t, dur = p.dur, a = p.a || 0.004;
    const o = ac.createOscillator(); o.type = p.type || 'sine';
    o.frequency.setValueAtTime(p.f * R, t);
    if (p.f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, p.f2 * R), t + (p.glide || dur));
    if (p.det) o.detune.value = p.det;
    let lfo = null;
    if (p.vib) { lfo = ac.createOscillator(); const lg = ac.createGain(); lfo.frequency.value = p.vib[0]; lg.gain.value = p.vib[1]; lfo.connect(lg); lg.connect(o.frequency); lfo.start(t); lfo.stop(t + dur + 0.05); }
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(p.vol, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, a + 0.01));
    let n = o;
    if (p.lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = p.lp; f.Q.value = p.q || 0.7; n.connect(f); n = f; }
    if (p.hp) { const f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = p.hp; n.connect(f); n = f; }
    n.connect(g); route(g, p.rev || 0);
    o.start(t); o.stop(t + dur + 0.05);
  }
  // ruído filtrado: {t,dur,vol,a,ft:'bandpass'|'lowpass'|'highpass',f,f2,q,rev}
  function noise(p) {
    const t = p.t, dur = p.dur, a = p.a || 0.002;
    const s = ac.createBufferSource(); s.buffer = noiseBuf; s.playbackRate.value = 0.9 + Math.random() * 0.2;
    const f = ac.createBiquadFilter(); f.type = p.ft || 'bandpass'; f.Q.value = p.q || 0.8;
    f.frequency.setValueAtTime(p.f * R, t);
    if (p.f2) f.frequency.exponentialRampToValueAtTime(Math.max(20, p.f2 * R), t + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(p.vol, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, a + 0.01));
    s.connect(f); f.connect(g); route(g, p.rev || 0);
    s.start(t, Math.random() * 1.5, dur + 0.05);
  }
  // sino: fundamental + parciais inarmônicas
  function bell(t, f, dur, v, rev = 0.35) {
    osc({ t, f, dur, vol: v, a: 0.002, rev });
    osc({ t, f: f * 2.76, dur: dur * 0.45, vol: v * 0.3, a: 0.002, rev });
    osc({ t, f: f * 5.4, dur: dur * 0.2, vol: v * 0.12, a: 0.001, rev });
  }
  // pancada grave (bumbo)
  function thump(t, f0, f1, dur, v, rev = 0) { osc({ t, f: f0, f2: f1, glide: dur * 0.6, dur, vol: v, a: 0.002, rev }); }
  const rnd = (a, b) => a + Math.random() * (b - a);
  const PENTA = [1568, 1760, 2093, 2349, 2637, 3136];
  function twinkles(t, n, span, v) { for (let i = 0; i < n; i++) bell(t + i * span / n + rnd(0, 0.02), PENTA[(Math.random() * PENTA.length) | 0], 0.18, v, 0.45); }

  // ---------- Efeitos (nome -> [variação de pitch, função]) ----------
  const FX = {
    cursor: [0.05, t => { osc({ t, type: 'triangle', f: 1320, f2: 1150, dur: 0.045, vol: 0.09, rev: 0.05 }); osc({ t, f: 2640, dur: 0.02, vol: 0.03 }); }],
    ok: [0.02, t => { osc({ t, type: 'triangle', f: 784, dur: 0.09, vol: 0.12 }); osc({ t: t + 0.055, type: 'triangle', f: 1175, dur: 0.18, vol: 0.13, rev: 0.15 }); osc({ t: t + 0.055, f: 2350, dur: 0.08, vol: 0.03 }); }],
    back: [0.04, t => { osc({ t, type: 'triangle', f: 700, f2: 460, dur: 0.1, vol: 0.11 }); noise({ t, dur: 0.02, vol: 0.03, ft: 'highpass', f: 4000 }); }],
    hit: [0.08, t => {
      noise({ t, dur: 0.035, vol: 0.5, a: 0.001, f: 3000, q: 0.8 });
      thump(t, 170, 48, 0.18, 0.55);
      osc({ t, type: 'square', f: 260, f2: 120, dur: 0.09, vol: 0.12, lp: 1400 });
      noise({ t: t + 0.01, dur: 0.16, vol: 0.22, ft: 'lowpass', f: 1400, f2: 300, rev: 0.12 });
    }],
    crit: [0.06, t => {
      noise({ t, dur: 0.05, vol: 0.6, a: 0.001, f: 2500, q: 0.7 });
      thump(t, 210, 38, 0.32, 0.7);
      osc({ t, type: 'sawtooth', f: 420, f2: 90, dur: 0.18, vol: 0.16, lp: 2200 });
      noise({ t, dur: 0.08, vol: 0.18, ft: 'highpass', f: 5000 });
      noise({ t: t + 0.02, dur: 0.4, vol: 0.25, ft: 'lowpass', f: 900, f2: 200, rev: 0.3 });
      bell(t + 0.03, 1760, 0.4, 0.07, 0.4); bell(t + 0.06, 2637, 0.3, 0.05, 0.4);
    }],
    perfect: [0.02, t => {
      noise({ t, dur: 0.03, vol: 0.4, a: 0.001, f: 3200, q: 0.8 });
      thump(t, 180, 50, 0.16, 0.45);
      [1047, 1319, 1568, 2093].forEach((f, i) => bell(t + 0.03 + i * 0.045, f, 0.3, 0.075, 0.35));
      osc({ t: t + 0.2, f: 3136, dur: 0.45, vol: 0.04, a: 0.03, vib: [9, 30], rev: 0.5 });
    }],
    block: [0.06, t => {
      noise({ t, dur: 0.025, vol: 0.35, a: 0.001, ft: 'highpass', f: 3500 });
      [[587, 0.16, 0.5], [1397, 0.1, 0.35], [2213, 0.07, 0.25], [3271, 0.04, 0.15]].forEach(([f, v, d]) => osc({ t, f, dur: d, vol: v, a: 0.001, rev: 0.25 }));
      thump(t, 140, 70, 0.1, 0.3);
    }],
    magic: [0.06, t => {
      osc({ t, f: 440, f2: 1760, dur: 0.45, vol: 0.1, a: 0.08, vib: [9, 25], rev: 0.4 });
      twinkles(t + 0.03, 6, 0.3, 0.06);
      noise({ t, dur: 0.4, vol: 0.05, a: 0.1, f: 6000, q: 2, rev: 0.3 });
    }],
    fire: [0.07, t => {
      noise({ t, dur: 0.5, vol: 0.4, a: 0.06, f: 400, f2: 2200, q: 1.2, rev: 0.2 });
      osc({ t, type: 'sawtooth', f: 70, f2: 130, dur: 0.45, vol: 0.12, a: 0.04, lp: 500 });
      osc({ t: t + 0.04, f: 900, f2: 300, dur: 0.06, vol: 0.08 });
      for (let i = 0; i < 7; i++) noise({ t: t + rnd(0.05, 0.5), dur: 0.015, vol: 0.2, ft: 'highpass', f: 2500 });
    }],
    water: [0.08, t => {
      noise({ t, dur: 0.3, vol: 0.3, a: 0.005, f: 1800, f2: 700, q: 1, rev: 0.2 });
      for (let i = 0; i < 4; i++) { const f = rnd(300, 550); osc({ t: t + i * 0.06 + rnd(0, 0.02), f, f2: f * 2.6, glide: 0.05, dur: 0.07, vol: 0.16, rev: 0.25 }); }
      osc({ t: t + 0.28, f: 1400, f2: 2200, dur: 0.05, vol: 0.06, rev: 0.3 });
    }],
    leaf: [0.07, t => {
      for (let i = 0; i < 5; i++) noise({ t: t + i * 0.045, dur: 0.06, vol: 0.14, f: rnd(3500, 5500), q: 1.5 });
      osc({ t, type: 'triangle', f: 880, f2: 1320, dur: 0.25, vol: 0.07, a: 0.03, vib: [7, 20], rev: 0.3 });
      osc({ t, f: 520, f2: 380, dur: 0.06, vol: 0.15 }); osc({ t: t + 0.12, f: 640, f2: 460, dur: 0.06, vol: 0.12 });
    }],
    light: [0.03, t => {
      noise({ t, dur: 0.5, vol: 0.05, a: 0.25, ft: 'highpass', f: 6000, rev: 0.4 });
      [1047, 1319, 1568, 2093].forEach((f, i) => bell(t + i * 0.05, f, 1.0, 0.07, 0.5));
      osc({ t: t + 0.2, f: 4186, dur: 0.5, vol: 0.03, a: 0.05, vib: [8, 40], rev: 0.5 });
    }],
    heal: [0.02, t => {
      [523, 659, 784].forEach(f => osc({ t, f, dur: 0.7, vol: 0.05, a: 0.12, rev: 0.35 }));
      [784, 988, 1175, 1568].forEach((f, i) => osc({ t: t + i * 0.07, type: 'triangle', f, dur: 0.2, vol: 0.09, rev: 0.3 }));
      bell(t + 0.3, 2093, 0.5, 0.05);
    }],
    miss: [0.08, t => {
      noise({ t, dur: 0.22, vol: 0.22, a: 0.03, f: 1600, f2: 350, q: 1.4 });
      osc({ t: t + 0.05, type: 'triangle', f: 420, f2: 260, dur: 0.16, vol: 0.06 });
    }],
    step: [0.15, t => { noise({ t, dur: 0.04, vol: 0.09, ft: 'lowpass', f: rnd(700, 1500), q: 0.7 }); osc({ t, f: 140, f2: 90, dur: 0.04, vol: 0.05 }); }],
    bump: [0.08, t => { thump(t, 120, 55, 0.12, 0.3); noise({ t, dur: 0.06, vol: 0.15, ft: 'lowpass', f: 600 }); }],
    chest: [0.02, t => {
      osc({ t, type: 'sawtooth', f: 120, f2: 190, dur: 0.18, vol: 0.06, lp: 900, vib: [30, 8] });
      thump(t + 0.16, 150, 60, 0.12, 0.3);
      [523, 659, 784, 1047, 1319].forEach((f, i) => bell(t + 0.2 + i * 0.06, f, 0.35, 0.07));
      twinkles(t + 0.5, 3, 0.2, 0.04);
    }],
    item: [0.02, t => { [1047, 1319, 1568].forEach((f, i) => osc({ t: t + i * 0.07, type: 'triangle', f, dur: 0.16, vol: 0.11, rev: 0.2 })); bell(t + 0.21, 2093, 0.5, 0.06); }],
    levelup: [0.01, t => {
      [523, 659, 784, 1047].forEach((f, i) => osc({ t: t + i * 0.08, type: 'square', f, dur: 0.12, vol: 0.07, lp: 2500 }));
      [1047, 1319, 1568].forEach(f => osc({ t: t + 0.34, type: 'square', f, dur: 0.75, vol: 0.05, a: 0.02, lp: 3000, vib: [6, 8], rev: 0.3 }));
      [131, 196, 262].forEach((f, i) => osc({ t: t + i * 0.17, type: 'triangle', f, dur: i === 2 ? 0.7 : 0.18, vol: 0.2 }));
      noise({ t: t + 0.2, dur: 0.4, vol: 0.05, a: 0.2, ft: 'highpass', f: 6000, rev: 0.4 });
      twinkles(t + 0.4, 5, 0.5, 0.05);
    }],
    encounter: [0.03, t => {
      osc({ t, type: 'sawtooth', f: 110, f2: 880, dur: 0.46, vol: 0.1, a: 0.02, lp: 1500 });
      for (let i = 0; i < 8; i++) osc({ t: t + i * 0.05, type: 'square', f: 300 + (i % 2) * 300 + i * 40, dur: 0.05, vol: 0.05, lp: 3000 });
      noise({ t, dur: 0.45, vol: 0.15, a: 0.3, f: 500, f2: 4000, q: 1 });
      const ti = t + 0.47;
      thump(ti, 160, 40, 0.3, 0.55, 0.2);
      noise({ t: ti, dur: 0.25, vol: 0.3, ft: 'lowpass', f: 1200, rev: 0.35 });
      osc({ t: ti, type: 'square', f: 220, dur: 0.2, vol: 0.06, lp: 1500 });
    }],
    faint: [0.04, t => {
      osc({ t, type: 'triangle', f: 520, f2: 130, dur: 0.7, vol: 0.14, vib: [7, 18] });
      osc({ t, f: 260, f2: 65, dur: 0.7, vol: 0.1 });
      noise({ t: t + 0.5, dur: 0.3, vol: 0.1, ft: 'lowpass', f: 800, rev: 0.2 });
    }],
    win: [0.01, t => {
      const at = [0, 0.12, 0.24, 0.36, 0.6, 0.8, 0.92, 1.1];
      [523, 523, 523, 659, 784, 659, 784, 1047].forEach((f, i) => osc({ t: t + at[i], type: 'square', f, dur: 0.14, vol: 0.08, lp: 2800 }));
      [131, 196, 262].forEach((f, i) => osc({ t: t + i * 0.4, type: 'triangle', f, dur: 0.35, vol: 0.18 }));
      bell(t + 1.1, 2093, 0.8, 0.06); twinkles(t + 1.15, 4, 0.4, 0.04);
    }],
    door: [0.05, t => {
      osc({ t, type: 'sawtooth', f: 180, f2: 120, dur: 0.25, vol: 0.06, lp: 1000, vib: [25, 6] });
      thump(t + 0.2, 110, 50, 0.15, 0.35);
      noise({ t: t + 0.2, dur: 0.1, vol: 0.2, ft: 'lowpass', f: 500, rev: 0.2 });
    }],
    push: [0.08, t => {
      noise({ t, dur: 0.35, vol: 0.3, a: 0.05, ft: 'lowpass', f: 350, q: 3 });
      noise({ t: t + 0.05, dur: 0.25, vol: 0.08, f: 1200, f2: 800, q: 2 });
      osc({ t, f: 60, f2: 48, dur: 0.3, vol: 0.15 });
    }],
    puzzle: [0.01, t => {
      [659, 784, 1047, 1319].forEach((f, i) => bell(t + i * 0.1, f, 0.5, 0.08, 0.4));
      [1047, 1319, 1568].forEach(f => osc({ t: t + 0.42, f, dur: 0.8, vol: 0.04, a: 0.05, rev: 0.5 }));
    }],
    sneeze: [0.06, t => {
      osc({ t, type: 'triangle', f: 500, f2: 700, dur: 0.12, vol: 0.06 });
      osc({ t: t + 0.13, type: 'triangle', f: 600, f2: 900, dur: 0.12, vol: 0.07 });
      noise({ t: t + 0.28, dur: 0.18, vol: 0.3, ft: 'highpass', f: 2000 });
      osc({ t: t + 0.3, type: 'triangle', f: 900, dur: 0.12, vol: 0.06 });
    }],
    talk: [0.15, t => osc({ t, type: 'triangle', f: rnd(480, 720), dur: 0.035, vol: 0.045 })],
    star: [0.03, t => { bell(t, 1568, 0.25, 0.07); bell(t + 0.06, 2093, 0.35, 0.07); }],

    // ----- golpes por arma (A3) -----
    // espada: assobio curto + corte metálico que ressoa
    hit_espada: [0.07, t => {
      noise({ t, dur: 0.06, vol: 0.22, a: 0.012, f: 2500, f2: 6000, q: 1.2 });
      const ti = t + 0.04;
      noise({ t: ti, dur: 0.03, vol: 0.45, a: 0.001, ft: 'highpass', f: 3500 });
      thump(ti, 190, 60, 0.14, 0.45);
      osc({ t: ti, type: 'square', f: 520, f2: 300, dur: 0.06, vol: 0.06, lp: 2500 });
      [[1870, 0.09, 0.35], [2960, 0.06, 0.25], [4410, 0.035, 0.15]].forEach(([f, v, d]) => osc({ t: ti, f, dur: d, vol: v, a: 0.001, rev: 0.3 }));
    }],
    // machado: golpe pesado de madeira, estalo e lasquinhas
    hit_machado: [0.07, t => {
      noise({ t, dur: 0.08, vol: 0.2, a: 0.02, f: 700, f2: 1800, q: 1 });
      const ti = t + 0.06;
      thump(ti, 150, 40, 0.24, 0.65);
      noise({ t: ti, dur: 0.05, vol: 0.5, a: 0.001, f: 1100, q: 2.5 });
      osc({ t: ti, type: 'sawtooth', f: 180, f2: 70, dur: 0.12, vol: 0.12, lp: 900 });
      noise({ t: ti + 0.01, dur: 0.25, vol: 0.2, ft: 'lowpass', f: 800, f2: 200, rev: 0.15 });
      for (let i = 0; i < 3; i++) noise({ t: ti + rnd(0.03, 0.13), dur: 0.015, vol: 0.08, f: rnd(2200, 3200), q: 3 });
    }],
    // martelo: PÃ grave de bigorna com um "boing" de desenho animado
    hit_martelo: [0.06, t => {
      const ti = t + 0.03;
      thump(ti, 130, 32, 0.4, 0.8, 0.15);
      osc({ t: ti, type: 'square', f: 95, f2: 55, dur: 0.16, vol: 0.14, lp: 700 });
      [[330, 0.1, 0.35], [830, 0.07, 0.25], [1290, 0.05, 0.15]].forEach(([f, v, d]) => osc({ t: ti, f, dur: d, vol: v, a: 0.001, rev: 0.3 }));
      noise({ t: ti, dur: 0.45, vol: 0.3, a: 0.002, ft: 'lowpass', f: 600, f2: 120, rev: 0.3 });
      osc({ t: ti + 0.08, type: 'triangle', f: 220, f2: 330, dur: 0.25, vol: 0.05, vib: [14, 30] });
    }],
    // lança: zíper rápido subindo e uma estocada fina que tilinta
    hit_lanca: [0.07, t => {
      noise({ t, dur: 0.07, vol: 0.25, a: 0.01, f: 900, f2: 5500, q: 1.6 });
      const ti = t + 0.06;
      noise({ t: ti, dur: 0.02, vol: 0.45, a: 0.001, ft: 'highpass', f: 4500 });
      osc({ t: ti, type: 'triangle', f: 1500, f2: 700, dur: 0.04, vol: 0.1 });
      thump(ti, 220, 80, 0.1, 0.35);
      bell(ti + 0.01, 2349, 0.25, 0.05, 0.3);
    }],
    // varinha: zap mágico descendo com faíscas
    hit_varinha: [0.06, t => {
      osc({ t, f: 2600, f2: 900, dur: 0.12, vol: 0.1, vib: [30, 60] });
      osc({ t, type: 'square', f: 1300, f2: 450, dur: 0.1, vol: 0.04, lp: 3000 });
      thump(t + 0.02, 160, 70, 0.1, 0.3);
      noise({ t, dur: 0.15, vol: 0.06, ft: 'highpass', f: 6000, rev: 0.3 });
      twinkles(t + 0.05, 4, 0.2, 0.05);
    }],
    // dano recebido: abafado, grave e um "ai" descendo (bem diferente do golpe dado)
    hurt: [0.05, t => {
      noise({ t, dur: 0.08, vol: 0.45, a: 0.001, ft: 'lowpass', f: 900, q: 0.7 });
      thump(t, 110, 40, 0.22, 0.6);
      osc({ t, type: 'square', f: 360, f2: 150, dur: 0.2, vol: 0.09, lp: 1200, vib: [22, 15] });
      osc({ t: t + 0.02, type: 'triangle', f: 659, dur: 0.08, vol: 0.08 });
      osc({ t: t + 0.1, type: 'triangle', f: 494, dur: 0.16, vol: 0.08 });
      noise({ t: t + 0.03, dur: 0.2, vol: 0.12, ft: 'lowpass', f: 400, rev: 0.1 });
    }],
    // toque cedo: "tok" de madeira e um "hm?" curioso subindo, sem castigo
    cedo: [0.04, t => {
      osc({ t, type: 'triangle', f: 600, f2: 560, dur: 0.06, vol: 0.06 });
      noise({ t, dur: 0.02, vol: 0.05, f: 1800, q: 3 });
      osc({ t: t + 0.07, f: 520, f2: 640, glide: 0.12, dur: 0.14, vol: 0.05, a: 0.02, rev: 0.2 });
    }],
    // quase: golpe leve e duas notas subindo, encorajando
    quase: [0.03, t => {
      noise({ t, dur: 0.03, vol: 0.25, a: 0.001, f: 2500, q: 0.8 });
      thump(t, 160, 60, 0.12, 0.35);
      osc({ t: t + 0.04, type: 'triangle', f: 784, dur: 0.1, vol: 0.08 });
      osc({ t: t + 0.12, type: 'triangle', f: 988, dur: 0.2, vol: 0.08, rev: 0.2 });
      bell(t + 0.12, 1976, 0.2, 0.03);
    }],
    // combo: arpejo subindo com vento e brilho
    combo: [0.02, t => {
      thump(t, 170, 55, 0.12, 0.3);
      [784, 988, 1175, 1568, 1976].forEach((f, i) => osc({ t: t + i * 0.04, type: 'triangle', f, dur: 0.12, vol: 0.08, rev: 0.15 }));
      noise({ t, dur: 0.25, vol: 0.06, a: 0.1, f: 1000, f2: 6000, q: 1.2 });
      bell(t + 0.2, 2637, 0.4, 0.05, 0.4);
    }],
    // Ataque em Dupla: dois golpes cruzados e um acorde heroico
    dupla: [0.03, t => {
      noise({ t, dur: 0.03, vol: 0.4, a: 0.001, f: 3000, q: 0.8 });
      thump(t, 180, 50, 0.15, 0.45);
      noise({ t: t + 0.02, dur: 0.1, vol: 0.1, a: 0.03, f: 1200, f2: 4000, q: 1.4 });
      noise({ t: t + 0.12, dur: 0.035, vol: 0.45, a: 0.001, f: 2200, q: 0.8 });
      thump(t + 0.12, 150, 40, 0.2, 0.55);
      [523, 659, 784].forEach(f => osc({ t: t + 0.14, type: 'square', f, dur: 0.35, vol: 0.045, lp: 2800, rev: 0.25 }));
      bell(t + 0.16, 1047, 0.4, 0.06); bell(t + 0.2, 1319, 0.4, 0.05);
    }],
    // espadada no campo: só o vento da lâmina (leve, toca muitas vezes)
    swing: [0.1, t => {
      noise({ t, dur: 0.13, vol: 0.18, a: 0.03, f: 700, f2: 3200, q: 1.5 });
      noise({ t: t + 0.05, dur: 0.06, vol: 0.04, ft: 'highpass', f: 5000 });
      osc({ t, type: 'triangle', f: 300, f2: 180, dur: 0.08, vol: 0.03 });
    }],
    // PUF da libertação: nuvem abafada, "pop" e brilho subindo
    liberta: [0.03, t => {
      noise({ t, dur: 0.35, vol: 0.4, a: 0.005, ft: 'lowpass', f: 1500, f2: 300, rev: 0.35 });
      thump(t, 200, 70, 0.15, 0.4);
      osc({ t, f: 300, f2: 900, dur: 0.06, vol: 0.1 });
      osc({ t: t + 0.1, f: 523, f2: 2093, dur: 0.4, vol: 0.06, a: 0.05, vib: [8, 20], rev: 0.4 });
      [1047, 1319, 1568, 2093].forEach((f, i) => bell(t + 0.25 + i * 0.06, f, 0.5, 0.06, 0.4));
      twinkles(t + 0.4, 5, 0.5, 0.04);
    }],
    // medalha: fanfarra curta, brilho metálico e acorde sustentado
    medalha: [0.01, t => {
      noise({ t, dur: 0.6, vol: 0.05, a: 0.2, ft: 'highpass', f: 7000, rev: 0.4 });
      [784, 1047, 1319, 1568].forEach((f, i) => osc({ t: t + i * 0.09, type: 'square', f, dur: 0.14, vol: 0.06, lp: 3000 }));
      [1047, 1319, 1568].forEach(f => osc({ t: t + 0.4, type: 'square', f, dur: 0.8, vol: 0.045, a: 0.02, lp: 3000, vib: [6, 8], rev: 0.3 }));
      bell(t + 0.4, 3136, 1.0, 0.07, 0.5);
      [[262, 0, 0.18], [392, 0.2, 0.18], [523, 0.4, 0.6]].forEach(([f, d, du]) => osc({ t: t + d, type: 'triangle', f, dur: du, vol: 0.16 }));
      twinkles(t + 0.5, 5, 0.6, 0.04);
    }],
  };

  // batida de coração (vida baixa): "tum-tum" grave e abafado
  function heartbeat(t) {
    R = 1;
    osc({ t, f: 70, f2: 44, glide: 0.1, dur: 0.16, vol: 0.28, a: 0.004, lp: 300 });
    noise({ t, dur: 0.05, vol: 0.06, ft: 'lowpass', f: 250 });
    osc({ t: t + 0.17, f: 62, f2: 40, glide: 0.1, dur: 0.14, vol: 0.2, a: 0.004, lp: 260 });
  }
  const lastAt = {};

  const A = {
    musicOn: true, sfxOn: true,
    unlock() {
      if (unlocked) { if (ac && ac.state === 'suspended') ac.resume(); return; }
      try {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        buildGraph();
        unlocked = true;
        if (window.Game && Game.settings) A.applySettings(Game.settings); else applyVolumes();
        if (pendingSong) { const s = pendingSong; pendingSong = null; A.play(s); }
        if (hb.on) hbStart();
      } catch (e) {}
    },
    // completa campos novos nas configurações (saves antigos) e aplica
    normSettings(s) {
      if (s.volMusic == null) s.volMusic = s.music === false ? 0 : 6;
      if (s.volSfx == null) s.volSfx = s.sfx === false ? 0 : 8;
      if (s.volVoice == null) s.volVoice = 10;
      if (!s.voiceMode) s.voiceMode = s.voice === false ? 'off' : 'falas';
      return s;
    },
    applySettings(s) {
      this.normSettings(s);
      vol.music = s.volMusic; vol.sfx = s.volSfx; vol.voice = s.volVoice;
      s.music = vol.music > 0; s.sfx = vol.sfx > 0; s.voice = s.voiceMode !== 'off';
      this.musicOn = s.music; this.sfxOn = s.sfx;
      applyVolumes();
    },
    setVolume(ch, v) { vol[ch] = Math.max(0, Math.min(10, v)); applyVolumes(); },
    getVolume(ch) { return vol[ch]; },
    // abaixa a música enquanto a voz fala
    duck(on) { if (!ac) return; duckGain.gain.setTargetAtTime(on ? 0.3 : 1, ac.currentTime, on ? 0.06 : 0.35); },
    // compatibilidade: tom e ruído simples
    tone(freq, dur, type = 'square', v = 0.3, slide = 0, delay = 0) {
      if (!ac || !this.sfxOn) return; R = 1;
      osc({ t: ac.currentTime + delay, type, f: freq, f2: slide ? Math.max(30, freq + slide) : 0, dur, vol: v });
    },
    noise(dur, v = 0.3, delay = 0, hp = 800) {
      if (!ac || !this.sfxOn) return; R = 1;
      noise({ t: ac.currentTime + delay, dur, vol: v, ft: 'highpass', f: hp });
    },
    has(name) { return !!FX[name]; },
    sfx(name) {
      if (!ac || !this.sfxOn || vol.sfx <= 0) return;
      const fx = FX[name]; if (!fx) return;
      const now = ac.currentTime;
      if (lastAt[name] && now - lastAt[name] < 0.03) return; // evita empilhar o mesmo som
      lastAt[name] = now;
      R = 1 + (Math.random() * 2 - 1) * fx[0];
      try { fx[1](now + 0.005); } catch (e) {}
    },
  };

  // ---------- Música ----------
  // Notação: string de notas "C5 E5 G5 - " (cada token = 1 colcheia; '-' prolonga; '.' pausa)
  // Música com once:true toca uma vez só (sem loop).
  const NOTE = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
  function freq(n) {
    const m = n.match(/^([A-G]#?)(\d)$/); if (!m) return 0;
    return 440 * Math.pow(2, (NOTE[m[1]] + (parseInt(m[2]) + 1) * 12 - 69) / 12);
  }
  function parse(str) { return str.trim().split(/\s+/); }
  const SONGS = window.SONGS = {};
  let current = null, pendingSong = null, timer = null;
  let once = null; // {gain, end}
  // música em loop: estado guardado para pausar/retomar sem perder o lugar
  let loop = null; // {name, song, tracks, len, i, next, step, int}
  let targetInt = 0; // intensidade pedida (0 normal, 1 intensa); aplicada no início do compasso
  const LOOK = 0.3, SLACK = 0.03;
  function scheduleStep(song, tracks, i, t, step, dest, loopOn, hi) {
    for (const tr of tracks) {
      if (tr.hi && !hi) continue;  // camada intensa só com intensidade 1
      if (tr.lo && hi) continue;   // camada calma some na intensa
      const L = tr.notes.length;
      if (!loopOn && i >= L) continue;
      const n = tr.notes[i % L];
      if (n && n !== '-' && n !== '.') {
        let d = 1; while ((loopOn || i + d < L) && tr.notes[(i + d) % L] === '-' && d < 16) d++;
        const f = freq(n) * Math.pow(2, tr.oct);
        if (f) {
          const o = ac.createOscillator(), g = ac.createGain();
          o.type = tr.type; o.frequency.value = f;
          const dur = d * step * 0.92;
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(tr.vol, t + 0.01);
          g.gain.setValueAtTime(tr.vol, t + Math.max(0.02, dur - 0.05));
          g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.02);
        }
      }
    }
    const drums = (hi && song.drumsHi) || song.drums;
    if (drums && (loopOn || i < drums.length)) {
      const dch = drums[i % drums.length];
      if (dch === 'k') A._kick(t, dest); else if (dch === 's') A._snare(t, dest); else if (dch === 'h') A._hat(t, dest);
    }
  }
  function fadeOnce(sec) {
    if (!once) return;
    const o = once; once = null;
    o.gain.gain.setTargetAtTime(0.0001, ac.currentTime, sec / 3);
    setTimeout(() => { try { o.gain.disconnect(); } catch (e) {} }, sec * 1000 + 200);
  }
  function loopTick() {
    if (!loop || !ac) return;
    const L = loop;
    // após segundo plano ou travada: nunca agenda no passado (evita o amontoado de notas)
    L.next = Math.max(L.next, ac.currentTime + SLACK);
    let guard = 0;
    while (L.next < ac.currentTime + LOOK && guard++ < 64) {
      if (L.i % 8 === 0 && L.int !== targetInt) {
        L.int = targetInt;
        L.step = 60 / ((L.int && L.song.bpmHi) || L.song.bpm) / 2;
        if (L.int) A._noiseAt(L.next, 0.7, 0.18, 3000); // prato marcando a virada
      }
      scheduleStep(L.song, L.tracks, L.i, L.next, L.step, musicGain, true, L.int);
      L.i = (L.i + 1) % L.len; L.next += L.step;
    }
  }
  function startLoopTimer() { if (!timer && loop) { timer = setInterval(loopTick, 60); loopTick(); } }
  A.play = function (name) {
    if (current === name) return;
    if (!ac) { pendingSong = name; return; }
    this.stopMusic(); fadeOnce(0.4); current = name; targetInt = 0;
    const song = SONGS[name]; if (!song || !this.musicOn) return;
    const tracks = song.tracks.map(t => ({ notes: parse(t.n), type: t.type, vol: t.vol, oct: t.oct || 0, hi: !!t.hi, lo: !!t.lo }));
    const len = Math.max(...tracks.map(t => t.notes.length));
    const step = 60 / song.bpm / 2;
    if (song.once) {
      // agenda tudo de uma vez num ganho próprio; termina sozinha
      const g = ac.createGain(); g.connect(musicGain);
      const t0 = ac.currentTime + 0.08;
      for (let i = 0; i < len; i++) scheduleStep(song, tracks, i, t0 + i * step, step, g, false, 0);
      once = { gain: g, end: t0 + len * step };
      setTimeout(() => { if (current === name) current = null; }, (len * step + 0.2) * 1000);
      return;
    }
    loop = { name, song, tracks, len, i: 0, next: ac.currentTime + 0.1, step, int: 0 };
    if (!document.hidden) startLoopTimer();
  };
  // 0 = normal, 1 = intensa (chefe com pouca vida). Troca no próximo compasso, sem cortar.
  A.setIntensity = function (v) { targetInt = v ? 1 : 0; };
  A.getIntensity = () => (loop ? loop.int : 0);

  // ---------- Vida baixa: batida de coração em loop ----------
  const hb = { on: false, next: 0, timer: null, period: 0.82 };
  function hbTick() {
    if (!hb.on || !ac) return;
    hb.next = Math.max(hb.next, ac.currentTime + SLACK);
    while (hb.next < ac.currentTime + LOOK) {
      if (A.sfxOn && vol.sfx > 0) { try { heartbeat(hb.next); } catch (e) {} }
      hb.next += hb.period;
    }
  }
  function hbStart() { if (hb.on && ac && !hb.timer && !document.hidden) { hb.next = ac.currentTime + 0.05; hb.timer = setInterval(hbTick, 80); hbTick(); } }
  function hbStop() { if (hb.timer) clearInterval(hb.timer); hb.timer = null; }
  A.lowHp = function (on) {
    on = !!on;
    if (on === hb.on) return;
    hb.on = on;
    if (on) hbStart(); else hbStop();
  };
  A._hbStart = hbStart;

  // ---------- Segundo plano: pausa ao esconder, retoma ao voltar ----------
  document.addEventListener('visibilitychange', () => {
    if (!ac) return;
    if (document.hidden) {
      if (timer) clearInterval(timer); timer = null;
      hbStop();
      try { ac.suspend(); } catch (e) {}
    } else {
      const go = () => { startLoopTimer(); hbStart(); };
      try { const pr = ac.resume(); if (pr && pr.then) pr.then(go, go); else go(); } catch (e) { go(); }
    }
  });
  A._kick = (t, dest = musicGain) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.12); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.15); o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.16); };
  A._noiseAt = (t, dur, v, hp, dest = musicGain) => { const s = ac.createBufferSource(); s.buffer = noiseBuf; const f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp; const g = ac.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(f); f.connect(g); g.connect(dest); s.start(t, Math.random() * 1.5, dur + 0.02); };
  A._snare = (t, dest) => A._noiseAt(t, 0.12, 0.35, 1200, dest);
  A._hat = (t, dest) => A._noiseAt(t, 0.04, 0.15, 6000, dest);
  A.stopMusic = function () {
    if (timer) clearInterval(timer); timer = null; current = null; loop = null; targetInt = 0;
    // música de uma vez só: deixa terminar se falta pouco, senão abaixa rápido
    if (once && ac && once.end - ac.currentTime > 2) fadeOnce(0.25);
  };
  A.current = () => current;

  window.Audio = A;
})();
