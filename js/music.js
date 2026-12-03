// Trilha sonora de "Luzaria e as Pedras do Sol"
// Preenche window.SONGS (criado em audio.js). Cada token = 1 colcheia; '-' prolonga; '.' pausa.
(function () {
  const S = window.SONGS;
  const PC = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const nn = m => PC[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);

  // Acorde por nome: "D", "Bm" escrito "Bm", "F#m", "A#"... (só sustenidos)
  function chord(name) {
    const m = name.match(/^([A-G]#?)(m?)$/);
    if (!m) throw new Error('acorde invalido: ' + name);
    const minor = m[2] === 'm';
    return { root: PC.indexOf(m[1]), third: minor ? 3 : 4, seventh: minor ? 10 : 11 };
  }
  // Gera uma voz a partir de acordes (1 por compasso de 8 colcheias) e um padrão de 8 tokens.
  // Tokens: 1 3 5 7 8 (tônica oitava acima) 3h 5h (oitava acima) 5l (quinta abaixo) '-' '.'
  function voice(chords, pattern, oct) {
    const pat = pattern.trim().split(/\s+/);
    return chords.trim().split(/\s+/).map(cn => {
      const c = chord(cn);
      const base = (oct + 1) * 12 + c.root;
      const iv = { 1: 0, 3: c.third, 5: 7, 7: c.seventh, 8: 12, '3h': c.third + 12, '5h': 19, '5l': -5 };
      return pat.map(t => (t === '-' || t === '.') ? t : nn(base + iv[t])).join(' ');
    }).join(' ');
  }
  const rep = (s, n) => s.repeat(n);
  const bars = arr => arr.join(' ');

  // ---------- TÍTULO: épica e esperançosa (Ré maior) ----------
  const titleC = 'D A Bm G D A G A G A F#m Bm G A D D';
  S.title = {
    bpm: 120,
    tracks: [
      { type: 'square', vol: 0.13, n: bars([
        'D5 - A4 D5 F#5 - E5 D5', 'E5 - - C#5 A4 - - .', 'B4 - D5 F#5 B5 - A5 F#5', 'G5 - - - F#5 E5 D5 B4',
        'A4 - D5 - F#5 - A5 -', 'G5 F#5 E5 - C#5 - A4 -', 'B4 - D5 G5 F#5 - E5 D5', 'E5 - - - - - . .',
        'D5 - G5 - B5 - A5 G5', 'A5 - E5 - C#5 - E5 -', 'F#5 - A5 - C#6 - B5 A5', 'B5 - - - F#5 - D5 -',
        'G5 - B5 - D6 - B5 G5', 'A5 - C#6 - E6 - C#6 A5', 'D6 - - - A5 - F#5 -', 'D5 - - - . . . .']) },
      { type: 'sawtooth', vol: 0.05, n: voice(titleC, '3 5 8 5 3 5 8 5', 4) },
      { type: 'triangle', vol: 0.22, n: voice(titleC, '1 . 1 5 8 . 5 .', 2) },
      { type: 'square', vol: 0.06, n: voice(titleC, '1 - - - 3 - - -', 4) },
    ],
    drums: rep('khshkksh', 16),
  };

  // ---------- VALE: pradaria alegre (Sol maior) ----------
  const valeC = 'G C G D G C D G Em C G D C D G G';
  S.vale = {
    bpm: 132,
    tracks: [
      { type: 'triangle', vol: 0.2, n: bars([
        'B4 D5 G5 - F#5 G5 D5 -', 'E5 - G5 E5 C5 - . .', 'D5 B4 G4 B4 D5 - G5 -', 'F#5 - E5 D5 A4 - . .',
        'B4 D5 G5 - A5 B5 G5 -', 'C6 - B5 A5 G5 - E5 -', 'D5 - F#5 A5 C6 - A5 F#5', 'G5 - - - . . . .',
        'E5 - G5 - B5 - G5 E5', 'C5 - E5 G5 E5 - C5 -', 'B4 - D5 G5 B5 - A5 G5', 'A5 - - F#5 D5 - . .',
        'E5 F#5 G5 - E5 - C5 -', 'D5 E5 F#5 - A5 - D6 -', 'B5 - G5 - D5 - B4 -', 'G4 - - - . . . .']) },
      { type: 'square', vol: 0.06, n: voice(valeC, '. 3 5 . . 3 5 .', 4) },
      { type: 'triangle', vol: 0.2, n: voice(valeC, '1 . 5 . 3h . 5 .', 2) },
    ],
    drums: rep('k.h.s.h.', 16),
  };

  // ---------- VILA: aconchegante (Fá maior) ----------
  const vilaC = 'F Dm A# C F Dm Gm C A# C Am Dm A# C F F';
  S.vila = {
    bpm: 100,
    tracks: [
      { type: 'square', vol: 0.1, n: bars([
        'A4 - C5 - F5 - E5 F5', 'D5 - - - A4 - . .', 'D5 - F5 - A#5 - A5 G5', 'G5 - - - E5 - C5 -',
        'C5 - F5 - A5 - G5 F5', 'F5 E5 D5 - A4 - D5 -', 'D5 - A#4 - G4 - A#4 D5', 'C5 - - - . . . .',
        'F5 - D5 - F5 - A#5 -', 'G5 - E5 - G5 - C6 -', 'A5 - G5 - E5 - C5 -', 'D5 - F5 - A5 - - .',
        'A#5 - A5 - G5 - F5 -', 'E5 - G5 - E5 - C5 -', 'F5 - - - A4 - C5 -', 'F5 - - - . . . .']) },
      { type: 'sine', vol: 0.12, n: voice(vilaC, '1 - 3 - 5 - 3 -', 4) },
      { type: 'triangle', vol: 0.2, n: voice(vilaC, '1 . . 5l 1 . 5 .', 2) },
    ],
    drums: rep('k...s..h', 16),
  };

  // ---------- FLORESTA: misteriosa e suave (Mi menor) ----------
  const florC = 'Em C Am B Em C D B Am Em C B Am D Em Em';
  S.floresta = {
    bpm: 84,
    tracks: [
      { type: 'sine', vol: 0.18, n: bars([
        'E5 - - G5 F#5 - B4 -', 'C5 - - E5 D5 - G4 -', 'A4 - C5 - E5 - D5 C5', 'B4 - - - D#5 - F#5 -',
        'G5 - - F#5 E5 - B4 -', 'E5 - - D5 C5 - G4 -', 'F#4 - A4 - D5 - C5 A4', 'B4 - - - . . . .',
        'C6 - B5 A5 E5 - - -', 'G5 - F#5 E5 B4 - - -', 'E5 - G5 - C6 - B5 G5', 'F#5 - - - D#5 - B4 -',
        'A4 - C5 E5 A5 - G5 E5', 'F#5 - - A5 D5 - C5 -', 'B4 - - - G4 - - -', 'E4 - - - . . . .']) },
      { type: 'triangle', vol: 0.08, n: voice(florC, '1 5 3h 8 1 5 3h 8', 4) },
      { type: 'sine', vol: 0.16, n: voice(florC, '1 - - - 5l - - -', 2) },
    ],
    drums: rep('k......h', 16),
  };

  // ---------- COSTA: praia, balanço caribenho (Lá maior) ----------
  const costaC = 'A D E A A D E A F#m D E A D E A A';
  S.costa = {
    bpm: 112,
    tracks: [
      { type: 'square', vol: 0.11, n: bars([
        'C#5 - E5 . A5 - E5 C#5', '. D5 F#5 - A5 - F#5 .', 'E5 - G#5 . B5 - G#5 E5', '. A5 - E5 C#5 - . .',
        'C#5 E5 A5 . C#6 - B5 A5', 'F#5 - A5 . D6 - A5 F#5', 'E5 - B4 . G#5 - B5 -', 'A5 - - . . . . .',
        'F#5 . F#5 A5 - C#6 - A5', 'F#5 . F#5 A5 - D6 - A5', 'G#5 . G#5 B5 - E6 - B5', 'A5 - - C#6 - - A5 -',
        'F#5 - A5 . D6 - C#6 B5', 'B5 - G#5 . E5 - G#5 B5', 'A5 - E5 . C#5 - E5 -', 'A4 - - . . . . .']) },
      { type: 'sine', vol: 0.12, n: voice(costaC, '. 3h 5 . 3h 5 . 3h', 4) },
      { type: 'triangle', vol: 0.22, n: voice(costaC, '1 . . 5 . 5 8 .', 2) },
    ],
    drums: rep('k.hk.hs.', 16),
  };

  // ---------- DESERTO: Ré frígio dominante, alegre ----------
  const desC = 'D D# D Gm D D# Cm D Gm Cm D D# Gm Cm D D';
  S.deserto = {
    bpm: 126,
    tracks: [
      { type: 'square', vol: 0.11, n: bars([
        'D5 D#5 F#5 - G5 F#5 D#5 D5', 'D#5 - G5 - A#5 - G5 -', 'A5 G5 F#5 G5 A5 - F#5 -', 'G5 - A#5 - A5 G5 F#5 G5',
        'D5 - F#5 A5 D6 - C6 A#5', 'A#5 - G5 - D#5 - G5 -', 'G5 F#5 D#5 - C5 - D#5 F#5', 'D5 - - - . . . .',
        'G5 - A#5 - D6 - C6 A#5', 'C6 - - A#5 G5 - D#5 -', 'F#5 - A5 - D6 - A5 F#5', 'G5 - - - D#5 - . .',
        'D5 D#5 F#5 G5 A#5 - A5 G5', 'D#5 - G5 - C6 - A#5 A5', 'A5 G5 F#5 D#5 D5 - F#5 -', 'D5 - - - . . . .']) },
      { type: 'sawtooth', vol: 0.05, n: voice(desC, '. 3 5 . . 3 5 3', 4) },
      { type: 'triangle', vol: 0.22, n: voice(desC, '1 . 8 . 1 1 8 .', 2) },
    ],
    drums: rep('k.sk.ks.', 16),
  };

  // ---------- PICOS: neve cristalina (Mi maior, triangle e sine) ----------
  const picC = 'E B C#m A E B A B A B G#m C#m A B E E';
  S.picos = {
    bpm: 96,
    tracks: [
      { type: 'sine', vol: 0.17, n: bars([
        'G#5 - B5 - E6 - D#6 B5', 'D#6 - - - B5 - F#5 -', 'E5 - G#5 - C#6 - B5 G#5', 'A5 - - - C#6 - E6 -',
        'E6 - D#6 - B5 - G#5 -', 'F#5 - B5 - D#6 - F#6 -', 'E6 - C#6 - A5 - C#6 -', 'B5 - - - . . . .',
        'C#6 - B5 A5 E5 - A5 -', 'D#6 - C#6 B5 F#5 - B5 -', 'B5 - G#5 - D#6 - B5 -', 'C#6 - - - G#5 - E5 -',
        'A5 - C#6 - E6 - C#6 A5', 'B5 - D#6 - F#6 - D#6 B5', 'E6 - - - B5 - G#5 -', 'E5 - - - . . . .']) },
      { type: 'triangle', vol: 0.07, n: voice(picC, '1 5 8 5 3h 5 8 5', 5) },
      { type: 'sine', vol: 0.16, n: voice(picC, '1 - - - 5 - - -', 2) },
      { type: 'triangle', vol: 0.09, n: voice(picC, '3 - - - 5 - - -', 4) },
    ],
    drums: rep('h...h.h.', 16),
  };

  // ---------- CAVERNA: masmorra tensa, não assustadora (Dó menor) ----------
  const cavC = 'Cm Cm G# G Cm Cm A# G Fm Cm G# G Fm G Cm Cm';
  S.caverna = {
    bpm: 108,
    tracks: [
      { type: 'square', vol: 0.1, n: bars([
        'C5 - . D#5 - . G5 -', 'F#5 - G5 - D#5 - D5 -', 'C5 - . D#5 - . G#5 -', 'G5 - - - B4 - D5 -',
        'C5 - . D#5 - . G5 -', 'C6 - A#5 G5 G#5 - G5 -', 'F5 - D5 - A#4 - D5 F5', 'D5 - B4 - G4 - . .',
        'F5 - G#5 - C6 - G#5 -', 'G5 - D#5 - C5 - D#5 -', 'D#5 - G#5 - C6 - D#6 -', 'D6 - - - B5 - G5 -',
        'G#5 - G5 - F5 - D#5 -', 'D5 - F5 - B4 - D5 -', 'C5 - - - G4 - - -', 'C5 - - - . . . .']) },
      { type: 'sawtooth', vol: 0.07, n: voice(cavC, '1 . 1 . 1 . 5 .', 2) },
      { type: 'triangle', vol: 0.12, n: voice(cavC, '3 - - - 5 - - -', 4) },
    ],
    drums: rep('k..k..s.', 16),
  };

  // ---------- CÉU: castelo nas nuvens, mágica (Lá# maior) ----------
  const ceuC = 'A# Gm D# F A# Gm D# F Cm F Dm Gm D# F A# A#';
  S.ceu = {
    bpm: 92,
    tracks: [
      { type: 'sine', vol: 0.17, n: bars([
        'D5 - F5 - A#5 - A5 F5', 'G5 - - - D5 - A#4 -', 'D#5 - G5 - A#5 - D6 -', 'C6 - - - A5 - F5 -',
        'F5 - A#5 - D6 - C6 A#5', 'A#5 - A5 G5 D5 - G5 -', 'G5 - F5 D#5 A#4 - D#5 G5', 'F5 - - - . . . .',
        'D#5 - G5 - C6 - A#5 G5', 'A5 - - F5 C5 - F5 -', 'F5 - A5 - D6 - C6 A5', 'A#5 - - - G5 - D5 -',
        'D#5 - G5 - A#5 - D#6 -', 'D6 - C6 - A5 - F5 -', 'A#5 - - - F5 - D5 -', 'A#4 - - - . . . .']) },
      { type: 'triangle', vol: 0.08, n: voice(ceuC, '1 3 5 7 8 7 5 3', 4) },
      { type: 'triangle', vol: 0.18, n: voice(ceuC, '1 - - 5l 1 - 5 -', 2) },
      { type: 'square', vol: 0.05, n: voice(ceuC, '. . 3h . . . 5h .', 4) },
    ],
    drums: rep('h...k...', 16),
  };

  // ---------- BATTLE: batalha comum, enérgica (Lá menor) ----------
  // A (16 compassos) + B heroica em Dó (16) + ponte staccato (8) = 40 compassos, ~60 s de loop.
  const batC = 'Am Am F G Am Am F E Dm Am F G Dm E Am E' +
    ' F G Em Am F G E E Dm Em F G Am G F E' +
    ' Dm Dm E E Dm Dm E E';
  S.battle = {
    bpm: 160,
    tracks: [
      { type: 'square', vol: 0.12, n: bars([
        // A
        'A5 - E5 A5 C6 - B5 A5', 'G5 A5 - E5 - . E5 G5', 'A5 - F5 A5 C6 - D6 C6', 'B5 - G5 - D5 - G5 B5',
        'A5 - E5 A5 C6 - E6 -', 'D6 C6 B5 A5 - . A5 B5', 'C6 - A5 - F5 - A5 C6', 'B5 - G#5 - E5 - B4 -',
        'D5 - F5 - A5 - D6 -', 'C6 - B5 - A5 - E5 -', 'F5 - A5 - C6 - F6 -', 'D6 - B5 - G5 - B5 -',
        'A5 - D6 - F6 - E6 D6', 'E6 - B5 - G#5 - B5 -', 'A5 - E5 - C5 - E5 -', 'B4 - E5 - G#5 - B5 -',
        // B
        'C6 - A5 - F5 - A5 C6', 'D6 - B5 - G5 - B5 D6', 'E6 - D6 B5 G5 - E5 G5', 'A5 - - - E5 - A5 -',
        'F5 G5 A5 - C6 - A5 F5', 'G5 A5 B5 - D6 - B5 G5', 'G#5 - B5 - E6 - D6 B5', 'G#5 - - - E5 - . .',
        'F5 - A5 - D6 - C6 A5', 'G5 - B5 - E6 - D6 B5', 'A5 - C6 - F6 - E6 C6', 'D6 - - B5 G5 - D6 -',
        'E6 - C6 - A5 - C6 E6', 'D6 - B5 - G5 - B5 D6', 'C6 - A5 - F5 - A5 C6', 'B5 - G#5 - E5 - G#5 B5',
        // ponte
        'D5 . D5 F5 . F5 A5 .', 'D6 . C6 . A5 . F5 .', 'E5 . E5 G#5 . G#5 B5 .', 'E6 . D6 . B5 . G#5 .',
        'F5 . F5 A5 . A5 D6 .', 'F6 . E6 . D6 . A5 .', 'G#5 - B5 - D6 - E6 -', 'E6 - - - B5 - G#5 B5']) },
      { type: 'sawtooth', vol: 0.05, n: voice(batC, '5 . 3h 3h . 5 . 3h', 4) },
      { type: 'triangle', vol: 0.22, n: voice(batC, '1 8 1 8 1 8 1 8', 2) },
    ],
    drums: rep('khskkhsh', 16) + rep('k.hsk.hs', 16) + rep('k.k.s.s.', 6) + 'kkskkkss' + 'ssssssss',
  };

  // ---------- BOSS: chefe, intensa (Fá# menor) ----------
  // A (16) + B (16) + ponte (8) = 40 compassos, ~56 s. Camada intensa (hi) para vida baixa.
  const bossC = 'F#m D E C# F#m D E C# Bm C#m D E Bm D C# C#' +
    ' D E C#m F#m D E C# C# Bm C#m D E F#m E D C#' +
    ' Bm Bm C# C# Bm Bm C# C#';
  S.boss = {
    bpm: 172, bpmHi: 180,
    tracks: [
      { type: 'square', vol: 0.12, n: bars([
        // A
        'F#5 - F#5 A5 - F#5 C#6 -', 'D6 - C#6 - A5 - F#5 -', 'E5 - E5 G#5 - E5 B5 -', 'C#6 - - - F5 - G#5 -',
        'F#5 A5 C#6 F#6 - E6 C#6 A5', 'D6 - A5 - F#5 - A5 D6', 'E6 - B5 - G#5 - E5 G#5', 'F5 - G#5 - C#6 - - -',
        'B5 - - D6 C#6 - B5 -', 'G#5 - - B5 A5 - G#5 -', 'A5 - F#5 - D5 - F#5 A5', 'B5 - G#5 - E5 - G#5 B5',
        'D6 - C#6 - B5 - A5 -', 'F#5 - A5 - D6 - F#6 -', 'F6 - - - C#6 - G#5 -', 'F5 - G#5 - C#6 - - -',
        // B
        'A5 - F#5 - D6 - A5 F#5', 'B5 - G#5 - E6 - B5 G#5', 'C#6 - E6 - G#5 - E6 C#6', 'F#6 - - - C#6 - A5 -',
        'D6 C#6 A5 - F#5 - A5 D6', 'E6 D6 B5 - G#5 - B5 E6', 'F6 - G#6 - F6 - C#6 -', 'G#5 - F5 - C#5 - . .',
        'D6 - B5 - F#5 - B5 D6', 'E6 - C#6 - G#5 - C#6 E6', 'F#6 - D6 - A5 - D6 F#6', 'G#6 - - - E6 - B5 -',
        'F#6 - C#6 - A5 - F#5 -', 'G#5 - B5 - E6 - G#6 -', 'F#6 - D6 - A5 - F#5 -', 'F5 - G#5 - C#6 - - -',
        // ponte
        'B4 . B4 D5 . D5 F#5 .', 'B5 . A5 . F#5 . D5 .', 'C#5 . C#5 F5 . F5 G#5 .', 'C#6 . B5 . G#5 . F5 .',
        'D5 . D5 F#5 . F#5 B5 .', 'D6 . C#6 . B5 . F#5 .', 'F5 - G#5 - C#6 - F6 -', 'G#6 - - - F6 - C#6 -']) },
      { type: 'sawtooth', vol: 0.08, n: voice(bossC, '1 1 8 1 1 8 1 8', 2) },
      { type: 'square', vol: 0.05, lo: true, n: voice(bossC, '3 5 3 5 3 5 3 5', 4) },
      // camada intensa: arpejo rápido no agudo + contracanto grave em quintas
      { type: 'square', vol: 0.045, hi: true, n: voice(bossC, '1 3 5 8 3h 8 5 3', 5) },
      { type: 'sawtooth', vol: 0.05, hi: true, n: voice(bossC, '5l 5l 1 5l 5l 1 5l 1', 3) },
    ],
    drums: rep('kkshkksh', 16) + rep('k.skk.sh', 16) + rep('k.k.s.s.', 6) + 'kkskkkss' + 'ssssssss',
    drumsHi: rep('kkskksks', 38) + 'kkssssss' + 'ssssssss',
  };

  // ---------- CHUVISCA: chefe final, dramática e melancólica (Ré menor) ----------
  const chuC = 'Dm A# Gm A Dm A# C A A# C Dm Dm Gm A Dm A';
  S.chuvisca = {
    bpm: 140,
    tracks: [
      { type: 'square', vol: 0.11, n: bars([
        'D5 - - - F5 - A5 -', 'A#5 - - A5 G5 - F5 -', 'G5 - - A#5 D6 - C6 A#5', 'A5 - - - C#5 - E5 -',
        'F5 - E5 D5 A5 - F5 D5', 'D6 - C6 A#5 F5 - D5 -', 'E5 - G5 - C6 - A#5 G5', 'A5 - - - - - . .',
        'D6 - - - C6 - A#5 -', 'C6 - - - A#5 - A5 -', 'A5 - F5 - D5 - F5 A5', 'D6 - - - - - . .',
        'A#5 - A5 - G5 - D5 -', 'C#6 - - - E6 - A5 -', 'D6 - A5 - F5 - D5 -', 'C#5 - E5 - A5 - - -']) },
      { type: 'sine', vol: 0.1, n: voice(chuC, '1 3 5 8 5 3 1 3', 4) },
      { type: 'triangle', vol: 0.22, n: voice(chuC, '1 . 1 8 1 . 5 .', 2) },
      { type: 'sawtooth', vol: 0.05, lo: true, n: voice(chuC, '1 - - - 3 - - -', 4) },
      // camada intensa (vida baixa): arpejo agudo e baixo pulsante
      { type: 'square', vol: 0.045, hi: true, n: voice(chuC, '1 5 8 5 3h 5 8 5', 5) },
      { type: 'sawtooth', vol: 0.06, hi: true, n: voice(chuC, '1 1 8 1 1 8 1 1', 2) },
    ],
    bpmHi: 148,
    drums: rep('k.hsk.ks', 16),
    drumsHi: rep('kkhskkss', 15) + 'kkssssss',
  };

  // ---------- VICTORY: fanfarra curta (Dó maior, 24 colcheias) ----------
  S.victory = {
    bpm: 150, once: true, // toca uma vez, sem loop
    tracks: [
      { type: 'square', vol: 0.14, n: 'G4 C5 E5 G5 - E5 G5 - C6 - - - A5 - B5 - C6 - - - . . . .' },
      { type: 'square', vol: 0.07, n: 'E4 . E4 . G4 . E4 . A4 . A4 . B4 . D5 . E5 - - - . . . .' },
      { type: 'triangle', vol: 0.22, n: 'C3 . C3 . G2 . C3 . F2 . F2 . G2 . G2 . C3 - - - . . . .' },
    ],
    drums: 'k.h.k.h.k.h.ksssk.......',
  };

  // ---------- FINAL: créditos, emocionante (Dó maior) ----------
  const finC = 'C G Am Em F C Dm G F G Em Am Dm G C C';
  S.final = {
    bpm: 88,
    tracks: [
      { type: 'square', vol: 0.11, n: bars([
        'E5 - - - G5 - C6 -', 'B5 - - - G5 - D5 -', 'C5 - E5 - A5 - G5 E5', 'G5 - - - . . E5 G5',
        'A5 - - - C6 - A5 -', 'G5 - E5 - C5 - E5 -', 'F5 - E5 - D5 - A4 -', 'B4 - - - D5 - G5 -',
        'A5 - - C6 F6 - E6 C6', 'D6 - - B5 G5 - D6 -', 'E6 - - D6 B5 - G5 -', 'C6 - - B5 A5 - E5 -',
        'F5 - A5 - D6 - C6 A5', 'B5 - D6 - G6 - F6 D6', 'E6 - - - - - - -', 'C6 - - - . . . .']) },
      { type: 'sine', vol: 0.1, n: voice(finC, '1 5 8 5 3h 5 8 5', 4) },
      { type: 'triangle', vol: 0.2, n: voice(finC, '1 - 5 - 8 - 5 -', 2) },
      { type: 'sawtooth', vol: 0.05, n: voice(finC, '3 - - - 5 - - -', 4) },
    ],
    drums: rep('k...s...', 16),
  };

  // ---------- ESPELHO: criação de personagem, caixinha de música (Si maior) ----------
  const espC = 'B G#m E F# B G#m E F# E F# D#m G#m E F# B B';
  S.espelho = {
    bpm: 104,
    tracks: [
      { type: 'sine', vol: 0.15, n: bars([
        'D#6 - F#6 - B6 - F#6 D#6', 'D#6 - - - B5 - G#5 -', 'G#5 - B5 - E6 - D#6 E6', 'F#6 - - - C#6 - A#5 -',
        'B5 - D#6 - F#6 - G#6 F#6', 'D#6 - B5 - G#5 - B5 D#6', 'E6 - D#6 - C#6 - B5 G#5', 'A#5 - - - . . . .',
        'G#6 - - - E6 - B5 -', 'A#6 - - - F#6 - C#6 -', 'F#6 - D#6 - A#5 - D#6 -', 'D#6 - - - B5 - G#5 -',
        'B5 - E6 - G#6 - E6 B5', 'A#5 - C#6 - F#6 - A#6 -', 'B6 - - - F#6 - D#6 -', 'B5 - - - . . . .']) },
      { type: 'triangle', vol: 0.06, n: voice(espC, '1 5 8 5 3h 5 8 5', 4) },
      { type: 'sine', vol: 0.12, n: voice(espC, '1 - - - 5 - - -', 3) },
    ],
  };
})();
