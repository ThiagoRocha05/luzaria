// Áudio sintetizado (WebAudio): efeitos e música chiptune em loop por região.
(function () {
  let ac = null, master = null, musicGain = null, sfxGain = null;
  let unlocked = false;
  const A = {
    musicOn: true, sfxOn: true,
    unlock() {
      if (unlocked) { if (ac && ac.state === 'suspended') ac.resume(); return; }
      try {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        master = ac.createGain(); master.gain.value = 0.5; master.connect(ac.destination);
        musicGain = ac.createGain(); musicGain.gain.value = 0.22; musicGain.connect(master);
        sfxGain = ac.createGain(); sfxGain.gain.value = 0.6; sfxGain.connect(master);
        unlocked = true;
        if (pendingSong) { const s = pendingSong; pendingSong = null; A.play(s); }
      } catch (e) {}
    },
    tone(freq, dur, type = 'square', vol = 0.3, slide = 0, delay = 0, dest) {
      if (!ac || !this.sfxOn && !dest) return;
      const t = ac.currentTime + delay;
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g); g.connect(dest || sfxGain); o.start(t); o.stop(t + dur + 0.02);
    },
    noise(dur, vol = 0.3, delay = 0, hp = 800) {
      if (!ac || !this.sfxOn) return;
      const t = ac.currentTime + delay;
      const len = Math.floor(ac.sampleRate * dur);
      const buf = ac.createBuffer(1, len, ac.sampleRate); const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const s = ac.createBufferSource(); s.buffer = buf;
      const f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp;
      const g = ac.createGain(); g.gain.value = vol;
      s.connect(f); f.connect(g); g.connect(sfxGain); s.start(t);
    },
    sfx(name) {
      if (!ac) return;
      switch (name) {
        case 'cursor': this.tone(880, 0.05, 'square', 0.12); break;
        case 'ok': this.tone(660, 0.06, 'square', 0.15); this.tone(990, 0.08, 'square', 0.15, 0, 0.05); break;
        case 'back': this.tone(440, 0.07, 'square', 0.12, -120); break;
        case 'hit': this.noise(0.12, 0.35, 0, 600); this.tone(180, 0.12, 'square', 0.25, -100); break;
        case 'crit': this.noise(0.18, 0.4, 0, 400); this.tone(320, 0.2, 'sawtooth', 0.25, -250); this.tone(1200, 0.12, 'square', 0.15, 0, 0.02); break;
        case 'perfect': [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, 0.1, 'square', 0.14, 0, i * 0.04)); break;
        case 'block': this.tone(1400, 0.08, 'triangle', 0.25); this.noise(0.06, 0.2, 0, 3000); break;
        case 'magic': for (let i = 0; i < 6; i++) this.tone(500 + i * 140, 0.09, 'triangle', 0.15, 200, i * 0.04); break;
        case 'fire': this.noise(0.4, 0.3, 0, 300); this.tone(220, 0.35, 'sawtooth', 0.15, 300); break;
        case 'water': for (let i = 0; i < 5; i++) this.tone(900 - i * 90, 0.08, 'sine', 0.2, -200, i * 0.05); break;
        case 'leaf': for (let i = 0; i < 4; i++) this.tone(600 + (i % 2) * 300, 0.07, 'triangle', 0.18, 0, i * 0.06); break;
        case 'light': [1047, 1319, 1568, 2093].forEach((f, i) => this.tone(f, 0.25, 'sine', 0.15, 0, i * 0.06)); break;
        case 'heal': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.15, 'triangle', 0.18, 0, i * 0.08)); break;
        case 'miss': this.tone(300, 0.15, 'triangle', 0.15, -150); break;
        case 'step': this.noise(0.03, 0.04, 0, 2000); break;
        case 'bump': this.tone(90, 0.08, 'square', 0.15); break;
        case 'chest': [392, 523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.12, 'square', 0.13, 0, i * 0.07)); break;
        case 'item': [880, 1109, 1319].forEach((f, i) => this.tone(f, 0.12, 'square', 0.13, 0, i * 0.08)); break;
        case 'levelup': [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.14, 'square', 0.14, 0, i * 0.09)); break;
        case 'encounter': for (let i = 0; i < 10; i++) this.tone(200 + (i % 2) * 400 + i * 40, 0.06, 'square', 0.12, 0, i * 0.045); break;
        case 'faint': this.tone(400, 0.6, 'square', 0.2, -350); break;
        case 'win': [523, 523, 523, 659, 784, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.15, 'square', 0.14, 0, [0, .12, .24, .36, .6, .8, .92, 1.1][i])); break;
        case 'door': this.tone(200, 0.1, 'triangle', 0.2); this.tone(150, 0.15, 'triangle', 0.2, 0, 0.08); break;
        case 'push': this.noise(0.15, 0.15, 0, 200); break;
        case 'puzzle': [659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.14, 'triangle', 0.18, 0, i * 0.1)); break;
        case 'sneeze': this.noise(0.15, 0.25, 0.1, 1500); this.tone(700, 0.08, 'square', 0.1, 400); break;
        case 'talk': this.tone(500 + Math.random() * 200, 0.03, 'square', 0.05); break;
        case 'star': this.tone(1568, 0.08, 'square', 0.1); this.tone(2093, 0.1, 'square', 0.1, 0, 0.06); break;
      }
    },
  };

  // ---------- Música ----------
  // Notação: string de notas "C5 E5 G5 - " (cada token = 1 colcheia; '-' prolonga; '.' pausa)
  const NOTE = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
  function freq(n) {
    const m = n.match(/^([A-G]#?)(\d)$/); if (!m) return 0;
    return 440 * Math.pow(2, (NOTE[m[1]] + (parseInt(m[2]) + 1) * 12 - 69) / 12);
  }
  function parse(str) { return str.trim().split(/\s+/); }
  const SONGS = window.SONGS = {};
  let current = null, pendingSong = null, timer = null;
  A.play = function (name) {
    if (current === name) return;
    if (!ac) { pendingSong = name; return; }
    this.stopMusic(); current = name;
    const song = SONGS[name]; if (!song || !this.musicOn) return;
    const tracks = song.tracks.map(t => ({ notes: parse(t.n), type: t.type, vol: t.vol, oct: t.oct || 0 }));
    const len = Math.max(...tracks.map(t => t.notes.length));
    const step = 60 / song.bpm / 2;
    let i = 0, next = ac.currentTime + 0.1;
    const schedule = () => {
      while (next < ac.currentTime + 0.3) {
        for (const tr of tracks) {
          const n = tr.notes[i % tr.notes.length];
          if (n && n !== '-' && n !== '.') {
            let d = 1; while (tr.notes[(i + d) % tr.notes.length] === '-' && d < 16) d++;
            const f = freq(n) * Math.pow(2, tr.oct);
            if (f) {
              const o = ac.createOscillator(), g = ac.createGain();
              o.type = tr.type; o.frequency.value = f;
              const dur = d * step * 0.92;
              g.gain.setValueAtTime(0.0001, next);
              g.gain.linearRampToValueAtTime(tr.vol, next + 0.01);
              g.gain.setValueAtTime(tr.vol, next + Math.max(0.02, dur - 0.05));
              g.gain.exponentialRampToValueAtTime(0.0001, next + dur);
              o.connect(g); g.connect(musicGain); o.start(next); o.stop(next + dur + 0.02);
            }
          }
        }
        if (song.drums) {
          const dch = song.drums[i % song.drums.length];
          if (dch === 'k') A._kick(next); else if (dch === 's') A._snare(next); else if (dch === 'h') A._hat(next);
        }
        i = (i + 1) % len; next += step;
      }
    };
    schedule(); timer = setInterval(schedule, 60);
  };
  A._kick = t => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.12); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.15); o.connect(g); g.connect(musicGain); o.start(t); o.stop(t + 0.16); };
  A._noiseAt = (t, dur, vol, hp) => { const len = Math.floor(ac.sampleRate * dur); const b = ac.createBuffer(1, len, ac.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len); const s = ac.createBufferSource(); s.buffer = b; const f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp; const g = ac.createGain(); g.gain.value = vol; s.connect(f); f.connect(g); g.connect(musicGain); s.start(t); };
  A._snare = t => A._noiseAt(t, 0.12, 0.35, 1200);
  A._hat = t => A._noiseAt(t, 0.04, 0.15, 6000);
  A.stopMusic = function () { if (timer) clearInterval(timer); timer = null; current = null; };
  A.current = () => current;

  window.Audio = A;
})();
