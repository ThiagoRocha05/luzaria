// valida mapas: tamanhos e saídas
global.window = global; const S = {};
global.registerRegion = (d, scr) => { for (const k in scr) S[k] = Object.assign({ region: d.id }, scr[k]); };
global.Data = { makeEquip: () => ({}) }; global.UI = {}; global.Gfx = {};
for (const f of process.argv.slice(2)) require(require('path').resolve(f));
let bad = 0;
const SOLID = new Set('#T~ohxH%Ycg'.split(''));
for (const id in S) {
  const m = S[id].map;
  if (m.length !== 13) { console.log(id, 'linhas', m.length); bad++; }
  m.forEach((r, i) => { if (r.length !== 24) { console.log(id, 'linha', i, 'tem', r.length, JSON.stringify(r)); bad++; } });
  const [area, c] = id.split(':'); const [x, y] = c.split(',').map(Number);
  const ex = S[id].exits || {};
  const dirs = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] };
  for (const d in dirs) {
    const nid = ex[d] || `${area}:${x + dirs[d][0]},${y + dirs[d][1]}`;
    const edge = d === 'n' ? m[0].split('') : d === 's' ? m[12].split('') : m.map(r => r[d === 'w' ? 0 : 23]);
    const open = edge.map((ch, i) => SOLID.has(ch) ? -1 : i).filter(i => i >= 0);
    if (!S[nid]) { if (open.length && !(S[id].map && id.startsWith('casa'))) console.log(`AVISO ${id}: borda ${d} aberta em ${open} sem tela vizinha (${nid})`); continue; }
    const m2 = S[nid].map; const opp = { n: 's', s: 'n', w: 'e', e: 'w' }[d];
    const edge2 = opp === 'n' ? m2[0].split('') : opp === 's' ? m2[12].split('') : m2.map(r => r[opp === 'w' ? 0 : 23]);
    for (const i of open) if (SOLID.has(edge2[i])) console.log(`AVISO ${id} -> ${nid}: posição ${i} aberta aqui mas sólida lá ('${edge2[i]}')`);
  }
  (S[id].warps || []).forEach(w => { if (!S[w.to]) { console.log(id, 'warp para tela inexistente', w.to); bad++; } });
}
console.log(Object.keys(S).length, 'telas;', bad ? bad + ' erros' : 'ok');
