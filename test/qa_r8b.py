# QA r8 parte 2: Galeria dos Espelhos, Lago Escuro, Lago Cantante, Salão.
import asyncio, os, sys, json
sys.path.insert(0, os.path.dirname(__file__))
from qa_r89_lib import QA, HELPERS, resume

def say(*a): print(*a, flush=True)
MIR = "JSON.stringify(World.ents.filter(e=>e.kind==='mirror').map(m=>[m.x,m.y,m.orient]))"
BLK = "JSON.stringify(World.ents.filter(e=>e.kind==='block').map(m=>[m.x,m.y]))"
CRY = "JSON.stringify(World.ents.filter(e=>e.kind==='crystal').map(m=>[m.x,m.y,m.lit]))"

async def main():
    q = QA(); await q.start(5); E = q.ev
    await resume(q, '/tmp/qa89_galeria.json')
    say('galeria', await q.st())
    await q.push(5, 2, 'u'); say('B', await E(BLK))
    await q.talk(9, 2, [0, 1]); say('mir', await E(MIR), await E(CRY))
    # alavanca de recomeçar
    await q.talk(21, 4); await q.settle(); say('apos alavanca', await E(BLK), await E(MIR))
    await q.push(5, 2, 'u'); await q.talk(9, 2, [0, 1])
    await q.talk(15, 2, [0, 1]); await q.wait(600); await q.settle()
    await q.talk(19, 2, [0, 1]); say('cry2', await E(CRY))
    await q.talk(6, 4); say('tocha', await E("World.ents.filter(e=>e.kind==='torch'&&e.lit).length"))
    await q.talk(12, 10); await q.talk(12, 8, [-1, 0])
    await q.push(15, 8, 'd'); await q.settle()
    say('cry3', await E(CRY), 'solved', await E("Game.p.flags['solved:grutas:2,0']"), 'acesa', await E("Game.p.flags.grutas_acesa"), await E("World.map[6][23]"))
    await q.talk(22, 11); say('vaga_a', await E("Game.p.flags.vaga_a"))
    await q.goto({'edge': 'e'}); say('lago escuro', await q.st())
    say('caminho vaga_b', await E("QA.path({adj:[12,10]})"), 'pickup', await E("QA.path({x:10,y:10})"))
    await q.goto({'x': 10, 'y': 10}); say('cristais', await E("Game.p.crystals"))
    await q.talk(11, 10, [0, -1]); say('lanca', await E("Game.p.inv.some(i=>i.name==='Lança Estalactite')"))
    await q.talk(2, 10, [1, 0]); await q.wait(600); await q.settle(); await q.talk(1, 10, [1, 0]); say('bau 1,10', await E("Game.p.flags['chest:grutas:3,0:1,10']"))
    await q.goto({'edge': 'n'}); say('lago cantante', await q.st())
    await q.talk(5, 4, [1, 0]); await q.wait(600); await q.settle(); await q.goto({'x': 4, 'y': 4}); say('hearts', await E("Game.p.hearts"))
    await q.talk(21, 1); say('vaga_c', await E("Game.p.flags.vaga_c"))
    await E("QA.choiceQ=[0]"); await q.talk(9, 8); await q.settle(); say('golen', await E("Game.p.flags.golen_amigo"), await E("Game.p.crystals"))
    await q.goto({'edge': 's'}); await q.goto({'edge': 'e'}); say('salao', await q.st())
    await q.goto({'edge': 'w'}); await q.goto({'edge': 'w'}); await q.goto({'edge': 'w'}); say('vila', await q.st())
    await q.goto({'x': 17, 'y': 4}); await q.wait(800); await q.settle()
    await E("QA.choiceQ=[1]"); await q.talk(10, 4); say('vagas', await E("[Game.p.flags.vaga_a,Game.p.flags.vaga_b,Game.p.flags.vaga_c,Game.p.flags.quest_vagas_done]"))
    await q.goto({'x': 11, 'y': 12}); await q.wait(800); await q.settle()
    for _ in range(3): await q.goto({'edge': 'e'})
    say('salao', await q.st(), 'lvl', await E("Game.p.level"))
    open('/tmp/qa89_salao.json', 'w').write(await E("JSON.stringify(Game.p)"))
    say('notes', q.notes); say('errs', q.errs)
    await q.close()

asyncio.run(main())
