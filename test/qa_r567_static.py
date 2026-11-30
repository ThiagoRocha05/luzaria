# Checagens estáticas das regiões 5-7: bordas, warps, entidades em sólido, sprites, textos.
import asyncio, re, os, sys, json
sys.path.insert(0, os.path.dirname(__file__))
from qa_r567_lib import QA, ROOT

JS = r"""
(() => {
 const out = [];
 const ids = Object.keys(SCREENS).filter(k => /^(deserto|casa_oasis|piramide|vulcao|forja_couraca|cratera|picos|geleira)/.test(k) || k==='costa:3,0' || k==='grutas:0,0');
 const S = new Set(['#', 'T', '~', 'o', 'h', 'x', 'H', 'W', '%', 'Y', 'c', 'g', 'k', 'w']);
 const ENT = 'CSFBbI_LKRuMZ*$';
 const pass = ch => !S.has(ch);
 const nb = (id, dx, dy) => { const [a, c] = id.split(':'); const [x, y] = c.split(',').map(Number); return `${a}:${x + dx},${y + dy}`; };
 for (const id of ids) {
   const s = SCREENS[id]; const m = s.map;
   const edges = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] };
   for (const [e, [dx, dy]] of Object.entries(edges)) {
     const cells = [];
     for (let i = 0; i < (dx ? 13 : 24); i++) { const x = dx ? (dx < 0 ? 0 : 23) : i, y = dy ? (dy < 0 ? 0 : 12) : i; if (pass(m[y][x]) && !ENT.includes(m[y][x])) cells.push([x, y]); }
     if (!cells.length) continue;
     let ex = s.exits && s.exits[e]; const tgt = ex || nb(id, dx, dy);
     if (!SCREENS[tgt]) { out.push(`BORDA aberta sem tela: ${id} lado ${e} -> ${tgt} em ${JSON.stringify(cells)}`); continue; }
     const t = SCREENS[tgt].map;
     for (const [x, y] of cells) {
       const tx = dx ? (dx > 0 ? 0 : 23) : x, ty = dy ? (dy > 0 ? 0 : 12) : y;
       if (!pass(t[ty][tx])) out.push(`BORDA ${id} ${e} (${x},${y}) -> ${tgt} (${tx},${ty}) é '${t[ty][tx]}'`);
     }
     // reciprocidade
     const back = { n: 's', s: 'n', e: 'w', w: 'e' }[e];
     const tb = (SCREENS[tgt].exits && SCREENS[tgt].exits[back]) || nb(tgt, -dx, -dy);
     if (tb !== id) out.push(`VOLTA ${id} ${e}-> ${tgt}, mas ${tgt} ${back}-> ${tb}`);
   }
   for (const w of s.warps || []) {
     const T = SCREENS[w.to]; if (!T) { out.push(`WARP ${id} -> ${w.to} inexistente`); continue; }
     const ch = T.map[w.ty][w.tx]; if (!pass(ch) || ENT.includes(ch)) out.push(`WARP ${id} (${w.x},${w.y}) -> ${w.to} (${w.tx},${w.ty}) nasce em '${ch}'`);
     const back = (T.warps || []).find(b => b.x === w.tx && b.y === w.ty); if (back) out.push(`WARP ${id} -> nasce em cima de outro warp em ${w.to} (${w.tx},${w.ty})`);
   }
   for (const n of s.npcs || []) { const ch = m[n.y] && m[n.y][n.x]; if (!pass(ch)) out.push(`NPC ${n.id} em sólido '${ch}' ${id} (${n.x},${n.y})`); if (n.sprite && !(window.Creatures && Creatures.defs[n.sprite])) out.push(`SPRITE ausente ${n.sprite} (${id})`); }
   for (const e of s.enemies || []) { const ch = m[e.y][e.x]; if (!pass(ch)) out.push(`INIMIGO ${e.type} em sólido '${ch}' ${id} (${e.x},${e.y})`); if (!Data.ENEMIES[e.type]) out.push('INIMIGO sem dados ' + e.type); if (!(Creatures.defs[e.type])) out.push(`SPRITE inimigo ausente ${e.type}`); }
   for (const k in (s.at || {})) { const [x, y] = k.split(',').map(Number); const ch = m[y][x]; if (!ENT.includes(ch) && !(s.npcs||[]).some(n=>n.x===x&&n.y===y)) out.push(`AT ${id} ${k} aponta para '${ch}' (sem entidade)`); }
   if (s.music && !(window.SONGS && SONGS[s.music])) out.push(`MUSICA ausente ${s.music} em ${id}`);
   if (!Tiles.BIOMES[s.biome]) out.push(`BIOMA ausente ${s.biome} em ${id}`);
 }
 for (const t of ['escaravelho_rei','besouro_rolador','dragao_fumaca','friozao','lince_neve','chuvisca','sami','camelo','ferreira_lava','ieti','pinguim','toupeira','pedrinha_brasa','tartaruga_lava','morcego_neve','salamandra']) if (!Creatures.defs[t]) out.push('SPRITE ausente ' + t);
 for (const i of ['sol','agua','fugir','coracao','estrela','cristal','mochila','chave','chave_g']) { try { UI.icon(i); } catch (e) { out.push('ICONE erro ' + i); } }
 return out;
})()
"""

async def main():
    q = QA(); await q.start(0)
    await q.ev("Audio.unlock(); Game.p=Game.newPlayer({skin:1,hairColor:3,cloth:4,hair:'trancas',eyes:1},'menina','Luna'); 1")
    for l in await q.ev(JS): print(l)
    print('ERRS', q.errs[:10])
    await q.close()
    # textos
    for f in ['r5_deserto.js', 'r6_vulcao.js', 'r7_picos.js']:
        src = open(os.path.join(ROOT, 'js/regions', f), encoding='utf8').read()
        for i, line in enumerate(src.split('\n'), 1):
            for m in re.finditer(r"(?:say\([^,]*,\s*|pipoca\(|hero\(|S\(|text:\s*|say\()'([^']{2,})'", line):
                t = m.group(1)
                n = len(re.sub(r'\{[^}]*\}', 'X', t).split())
                if n > 12: print(f'TEXTO>12 {f}:{i} ({n}) {t}')

asyncio.run(main())
