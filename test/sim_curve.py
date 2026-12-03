# Simula o nível da criança ao chegar em cada chefe com a curva de data.js.
# Usa as fórmulas reais (Data.enemyStats com k por diferença de nível, Data.xpToNext, Game.gainXP)
# e os inimigos realmente colocados nas telas de cada região.
# Modelo: em cada região a criança enfrenta PASSES x todos os bichos colocados (bichos 8+ níveis abaixo
# fogem: contam como libertados na espadada, k=0,2), depois os subchefes da região e o chefe.
# Uso: python3 test/sim_curve.py [passes ...]   (padrão: 1.0 1.25 1.5)
import asyncio, json, os, sys
from playwright.async_api import async_playwright

TARGET = [6, 12, 17, 22, 27, 32, 37, 43, 50]
MAIN = ['javali', 'cogumelao', 'jacare_bocejo', 'rei_pinca', 'besouro_rolador', 'dragao_fumaca', 'friozao', 'golem_cristal', 'chuvisca']

JS = """(passes) => {
  const MAIN = %s;
  const P = Game.newPlayer({skin:1,hairColor:3,cloth:4,hair:'trancas',eyes:1},'menina','Sim'); Game.p = P;
  const regs = {};
  for (const id in SCREENS) { const s = SCREENS[id]; const k = s.regionNum; if (!k || k > 9) continue; (regs[k] = regs[k] || []).push(s); }
  const out = [];
  for (let r = 1; r <= 9; r++) {
    const foes = [];
    for (const s of regs[r]) for (const e of (s.enemies || [])) { const d = Data.ENEMIES[e.type]; const lv = e.lvl || d.lvl; for (const t of [e.type].concat(e.group || [])) foes.push([t, lv]); }
    foes.sort((a, b) => a[1] - b[1]); // anda da entrada (bichos mais fracos) para o fundo
    let fights = 0, freed = 0;
    const whole = Math.floor(passes), frac = passes - whole;
    for (let p = 0; p < Math.ceil(passes); p++) {
      const list = p < whole ? foes : foes.filter((_, i) => Math.floor((i + 1) * frac) > Math.floor(i * frac));
      for (const [t, lv] of list) {
        if (P.level >= lv + 8) { Game.gainXP(Data.enemyXP(lv, false, P.level)); freed++; }
        else { Game.gainXP(Data.enemyStats(t, lv).xp); fights++; }
      }
    }
    const subs = Object.keys(Data.ENEMIES).filter(k => Data.ENEMIES[k].boss && Data.ENEMIES[k].region === r && k !== MAIN[r - 1]);
    for (const sb of subs) Game.gainXP(Data.enemyStats(sb).xp);
    const arrive = P.level;
    Game.gainXP(Data.enemyStats(MAIN[r - 1]).xp);
    out.push({ r, boss: MAIN[r - 1], bossLvl: Data.ENEMIES[MAIN[r - 1]].lvl, arrive, after: P.level, fights, freed, subs });
  }
  return out;
}""" % json.dumps(MAIN)

async def main():
    passes = [float(a) for a in sys.argv[1:]] or [1.0, 1.25, 1.5]
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
        pg = await b.new_page()
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file://' + os.path.abspath('index.html')); await pg.wait_for_timeout(600)
        print('xpToNext:', [await pg.evaluate(f'Data.xpToNext({n})') for n in (1, 10, 25, 49)])
        res = {}
        for ps in passes: res[ps] = await pg.evaluate(JS, ps)
        hdr = 'chefe              nív.chefe  alvo  ' + '  '.join(f'x{ps:<5}' for ps in passes)
        print(hdr); print('-' * len(hdr))
        for i in range(9):
            r0 = res[passes[0]][i]
            print(f"{r0['boss']:<18} {r0['bossLvl']:>6}   {TARGET[i]:>4}  " + '  '.join(f"{res[ps][i]['arrive']:>6}" for ps in passes))
        for ps in passes:
            d = [res[ps][i]['arrive'] - TARGET[i] for i in range(9)]
            print(f'x{ps}: desvio do alvo {d}  lutas={sum(x["fights"] for x in res[ps])} libertados={sum(x["freed"] for x in res[ps])}')
        print('ERROS', errs[:3])
        await b.close()
asyncio.run(main())
