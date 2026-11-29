// Fonte bitmap desenhada por código, com acentos do português.
// Cada glifo: linhas a partir da linha do topo das maiúsculas. '#' = pixel.
// Célula: 2 linhas acima (acentos de maiúsculas), 7 de corpo, 2 de descendente.
(function () {
  const G = {};
  const def = (ch, s) => { G[ch] = s.split('/'); };
  // Maiúsculas
  def('A', '.###./#...#/#...#/#####/#...#/#...#/#...#');
  def('B', '####./#...#/#...#/####./#...#/#...#/####.');
  def('C', '.###./#...#/#..../#..../#..../#...#/.###.');
  def('D', '####./#...#/#...#/#...#/#...#/#...#/####.');
  def('E', '#####/#..../#..../####./#..../#..../#####');
  def('F', '#####/#..../#..../####./#..../#..../#....');
  def('G', '.###./#...#/#..../#.###/#...#/#...#/.####');
  def('H', '#...#/#...#/#...#/#####/#...#/#...#/#...#');
  def('I', '###/.#./.#./.#./.#./.#./###');
  def('J', '..###/...#./...#./...#./#..#./#..#./.##..');
  def('K', '#...#/#..#./#.#../##.../#.#../#..#./#...#');
  def('L', '#..../#..../#..../#..../#..../#..../#####');
  def('M', '#...#/##.##/#.#.#/#.#.#/#...#/#...#/#...#');
  def('N', '#...#/##..#/#.#.#/#..##/#...#/#...#/#...#');
  def('O', '.###./#...#/#...#/#...#/#...#/#...#/.###.');
  def('P', '####./#...#/#...#/####./#..../#..../#....');
  def('Q', '.###./#...#/#...#/#...#/#.#.#/#..#./.##.#');
  def('R', '####./#...#/#...#/####./#.#../#..#./#...#');
  def('S', '.####/#..../#..../.###./....#/....#/####.');
  def('T', '#####/..#../..#../..#../..#../..#../..#..');
  def('U', '#...#/#...#/#...#/#...#/#...#/#...#/.###.');
  def('V', '#...#/#...#/#...#/#...#/#...#/.#.#./..#..');
  def('W', '#...#/#...#/#...#/#.#.#/#.#.#/##.##/#...#');
  def('X', '#...#/#...#/.#.#./..#../.#.#./#...#/#...#');
  def('Y', '#...#/#...#/.#.#./..#../..#../..#../..#..');
  def('Z', '#####/....#/...#./..#../.#.../#..../#####');
  // Minúsculas
  def('a', '//.###./....#/.####/#...#/.####');
  def('b', '#..../#..../####./#...#/#...#/#...#/####.');
  def('c', '//.####/#..../#..../#..../.####');
  def('d', '....#/....#/.####/#...#/#...#/#...#/.####');
  def('e', '//.###./#...#/#####/#..../.####');
  def('f', '..##/.#../####/.#../.#../.#../.#..');
  def('g', '//.####/#...#/#...#/#...#/.####/....#/.###.');
  def('h', '#..../#..../####./#...#/#...#/#...#/#...#');
  def('i', '#//#/#/#/#/#');
  def('j', '..#//..#/..#/..#/..#/..#/#.#/.#.');
  def('k', '#.../#.../#..#/#.#./##../#.#./#..#');
  def('l', '#./#./#./#./#./#./.#');
  def('m', '//##.#./#.#.#/#.#.#/#.#.#/#.#.#');
  def('n', '//####./#...#/#...#/#...#/#...#');
  def('o', '//.###./#...#/#...#/#...#/.###.');
  def('p', '//####./#...#/#...#/#...#/####./#..../#....');
  def('q', '//.####/#...#/#...#/#...#/.####/....#/....#');
  def('r', '//#.##/##../#.../#.../#...');
  def('s', '//.####/#..../.###./....#/####.');
  def('t', '.#../.#../####/.#../.#../.#../..##');
  def('u', '//#...#/#...#/#...#/#...#/.####');
  def('v', '//#...#/#...#/#...#/.#.#./..#..');
  def('w', '//#...#/#.#.#/#.#.#/#.#.#/.#.#.');
  def('x', '//#...#/.#.#./..#../.#.#./#...#');
  def('y', '//#...#/#...#/#...#/#...#/.####/....#/.###.');
  def('z', '//#####/...#./..#../.#.../#####');
  // Dígitos
  def('0', '.###./#...#/#..##/#.#.#/##..#/#...#/.###.');
  def('1', '.#./##./.#./.#./.#./.#./###');
  def('2', '.###./#...#/....#/...#./..#../.#.../#####');
  def('3', '####./....#/....#/.###./....#/....#/####.');
  def('4', '#...#/#...#/#...#/#####/....#/....#/....#');
  def('5', '#####/#..../#..../####./....#/....#/####.');
  def('6', '.###./#..../#..../####./#...#/#...#/.###.');
  def('7', '#####/....#/...#./..#../..#../..#../..#..');
  def('8', '.###./#...#/#...#/.###./#...#/#...#/.###.');
  def('9', '.###./#...#/#...#/.####/....#/....#/.###.');
  // Pontuação e símbolos
  def('.', '//////#');
  def(',', '//////#/#');
  def('!', '#/#/#/#/#//#');
  def('?', '.###./#...#/....#/...#./..#..//..#..');
  def(':', '//#///#');
  def(';', '//#///#/#');
  def('-', '///###');
  def('+', '/.#./.#./###/.#./.#.');
  def('/', '....#/...#./...#./..#../.#.../.#.../#....');
  def("'", '#/#');
  def('"', '#.#/#.#');
  def('(', '.#/#./#./#./#./#./.#');
  def(')', '#./.#/.#/.#/.#/.#/#.');
  def('%', '##..#/##.#./...#./..#../.#.../.#.##/#..##');
  def('=', '//####//####');
  def('x', G.x.join('/'));
  def('♥', '/.#.#./#####/#####/.###./..#..');
  def('★', '..#../..#../#####/.###./.#.#./#...#');
  def('▶', '#.../##../###./####/###./##../#...');
  def('◀', '...#/..##/.###/####/.###/..##/...#');
  def('▲', '//..#../.###./#####');
  def('▼', '//#####/.###./..#..');
  def('…', '//////#.#.#');
  def('•', '///.##/.##');
  def('✓', '//....#/...##/#.##./###../.#...');

  // Acentos: [linha relativa, padrão]
  const ACC = {
    acute: ['...#.', '..#..'], grave: ['.#...', '..#..'],
    circ: ['..#..', '.#.#.'], tilde: ['.##.#', '#..#.'], uml: ['.#.#.', '.....'],
  };
  const lowerAcc = { 'á': ['a', 'acute'], 'à': ['a', 'grave'], 'â': ['a', 'circ'], 'ã': ['a', 'tilde'],
    'é': ['e', 'acute'], 'ê': ['e', 'circ'], 'ó': ['o', 'acute'], 'ô': ['o', 'circ'], 'õ': ['o', 'tilde'],
    'ú': ['u', 'acute'], 'ü': ['u', 'uml'] };
  const upperAcc = { 'Á': ['A', 'acute'], 'À': ['A', 'grave'], 'Â': ['A', 'circ'], 'Ã': ['A', 'tilde'],
    'É': ['E', 'acute'], 'Ê': ['E', 'circ'], 'Í': ['I', 'acute'], 'Ó': ['O', 'acute'], 'Ô': ['O', 'circ'],
    'Õ': ['O', 'tilde'], 'Ú': ['U', 'acute'] };

  // Glifo final: {w, rows: array de 11 strings (linha 0..10 da célula)}
  const FONT = {};
  const build = (rowsFromTop, offset) => {
    const w = Math.max(...rowsFromTop.map(r => r.length), 1);
    const rows = new Array(11).fill('');
    rowsFromTop.forEach((r, i) => { rows[i + offset] = r; });
    return { w, rows };
  };
  for (const ch in G) FONT[ch] = build(G[ch], 2);
  const center = (pat, w) => {
    // recorta/centraliza um padrão de 5 colunas na largura w
    const off = Math.floor((5 - w) / 2);
    return pat.substr(Math.max(0, off), w).padEnd(w, '.');
  };
  for (const ch in lowerAcc) {
    const [base, a] = lowerAcc[ch];
    const g = build(G[base], 2);
    g.rows[2] = center(ACC[a][0], g.w); g.rows[3] = center(ACC[a][1], g.w);
    FONT[ch] = g;
  }
  FONT['í'] = build(['.#', '#.', '#.', '#.', '#.', '#.', '#.'], 2);
  for (const ch in upperAcc) {
    const [base, a] = upperAcc[ch];
    const g = build(G[base], 2);
    g.rows[0] = center(ACC[a][0], g.w); g.rows[1] = center(ACC[a][1], g.w);
    FONT[ch] = g;
  }
  FONT['ç'] = build(G['c'], 2); FONT['ç'].rows[9] = '..#..'; FONT['ç'].rows[10] = '.##..';
  FONT['Ç'] = build(G['C'], 2); FONT['Ç'].rows[9] = '..#..'; FONT['Ç'].rows[10] = '.##..';
  FONT[' '] = { w: 3, rows: new Array(11).fill('') };

  // Cache de glifos rasterizados por cor
  const cache = {};
  function glyphCanvas(ch, color) {
    const key = ch + color;
    if (cache[key]) return cache[key];
    const g = FONT[ch] || FONT['?'];
    const c = document.createElement('canvas');
    c.width = g.w; c.height = 11;
    const x = c.getContext('2d');
    x.fillStyle = color;
    g.rows.forEach((r, y) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') x.fillRect(i, y, 1, 1); });
    cache[key] = c;
    return c;
  }

  const Font = {
    LINE: 12,
    width(text) {
      let w = 0;
      for (const ch of text) w += ((FONT[ch] || FONT['?']).w) + 1;
      return Math.max(0, w - 1);
    },
    // desenha texto; shadow = cor da sombra (opcional)
    draw(ctx, text, x, y, color = '#fff', shadow = null, scale = 1) {
      x = Math.round(x); y = Math.round(y);
      let cx = x;
      for (const ch of text) {
        const g = FONT[ch] || FONT['?'];
        if (shadow) ctx.drawImage(glyphCanvas(ch, shadow), cx + scale, y + scale, g.w * scale, 11 * scale);
        ctx.drawImage(glyphCanvas(ch, color), cx, y, g.w * scale, 11 * scale);
        cx += (g.w + 1) * scale;
      }
      return cx - x;
    },
    drawCentered(ctx, text, cx, y, color, shadow, scale = 1) {
      this.draw(ctx, text, cx - (this.width(text) * scale) / 2, y, color, shadow, scale);
    },
    // quebra de linha por largura em pixels
    wrap(text, maxW) {
      const out = [];
      for (const para of text.split('\n')) {
        let line = '';
        for (const word of para.split(' ')) {
          const t = line ? line + ' ' + word : word;
          if (this.width(t) > maxW && line) { out.push(line); line = word; } else line = t;
        }
        out.push(line);
      }
      return out;
    },
  };
  window.Font = Font;
})();
