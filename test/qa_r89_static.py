# Checagem estática r8-r10: destinos de warp e bordas entre telas.
import asyncio, os, sys, json
sys.path.insert(0, os.path.dirname(__file__))
from qa_r89_lib import QA
JS = r"""
(() => {
  const S = SCREENS, out = [], SOL = Tiles.SOLID;
  const pass = (s, x, y) => { const ch = s.map[y] && s.map[y][x]; if (ch == null) return false; if (ch === 'w') return 'w'; if (SOL.has(ch)) return false; if ('CSFBbILRMZ*K'.includes(ch)) return false; return true; };
  const ids = Object.keys(S).filter(k => /^(grutas|lab_coruja|mina|ceu|castelo|torre)/.test(k) || k === 'picos:4,0');
  for (const id of ids) {
    const s = S[id];
    for (const w of (s.warps || [])) { if (!S[w.to]) out.push(`${id}: warp para tela inexistente ${w.to}`); else if (!pass(S[w.to], w.tx, w.ty)) out.push(`${id}: warp (${w.x},${w.y}) -> ${w.to} (${w.tx},${w.ty}) cai em '${S[w.to].map[w.ty][w.tx]}'`); }
    const nb = (d) => { const ex = s.exits && s.exits[d]; if (ex) return ex; const [a, c] = id.split(':'); const [x, y] = c.split(',').map(Number); const D = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] }[d]; return `${a}:${x + D[0]},${y + D[1]}`; };
    for (const d of ['n', 's', 'e', 'w']) {
      const to = nb(d); if (!S[to]) continue; const t = S[to];
      for (let i = 0; i < (d === 'n' || d === 's' ? 24 : 13); i++) {
        const [ax, ay, bx, by] = d === 'n' ? [i, 0, i, 12] : d === 's' ? [i, 12, i, 0] : d === 'w' ? [0, i, 23, i] : [23, i, 0, i];
        const a = pass(s, ax, ay), b = pass(t, bx, by);
        if (a && !b) out.push(`${id} borda ${d} (${ax},${ay}) livre -> ${to} (${bx},${by}) '${t.map[by][bx]}'`);
      }
    }
  }
  return out;
})()
"""
async def main():
    q = QA(); await q.start(0)
    for l in await q.ev(JS): print(l)
    print('errs', q.errs); await q.close()
asyncio.run(main())
