# QA r8 parte 4: depois do Golem: ponte, save/reload pela tela de saves, segredos com quebrar, passagem para o céu.
import asyncio, os, sys, json
sys.path.insert(0, os.path.dirname(__file__))
from qa_r89_lib import QA, HELPERS, resume, click

def say(*a): print(*a, flush=True)

async def reload_ui(q):
    await q.ev("QA.turbo(0)"); await q.pg.reload(); await q.wait(1200)
    await click(q, 192, 150); await q.wait(700)
    await click(q, 280, 145); await q.wait(1500)
    await q.ev(HELPERS); await q.ev(f"QA.turbo({q.turbo_n})"); await q.settle()

async def main():
    q = QA(); await q.start(5); E = q.ev
    await resume(q, '/tmp/qa89_pos_golem.json')
    await q.talk(11, 5); say('golem pos', await q.st())
    await E("QA.choiceQ=[0]")
    await q.goto({'x': 11, 'y': 1}, avoid=False); await q.wait(900); await q.settle(60000)
    say('salao', await q.st(), 'arco', await E("Game.p.flags.arco_iris"), 'convite', await E("Game.p.flags.convite_chuvisca"), await E("World.map[6].slice(17,22).join('')"))
    await q.goto({'x': 8, 'y': 6}); await E("Game.save()")
    await reload_ui(q)
    say('apos reload', await q.st(), await E("[Game.p.flags.pedra8,Game.p.abilities.quebrar,Game.p.flags.arco_iris,Game.p.equip.braceletes&&Game.p.equip.braceletes.name]"), await E("World.map[6].slice(17,22).join('')"))
    # vila e cofre
    for _ in range(3): await q.goto({'edge': 'w'})
    say('vila', await q.st())
    await q.talk(8, 2, [0, 1]); say('k cofre', await E("World.map[2][8]"))
    await q.goto({'x': 8, 'y': 1}, avoid=False); await q.wait(900); await q.settle(); say('cofre', await q.st())
    for (x, y) in [(11, 2), (8, 4), (15, 4)]: await q.talk(x, y, [0, 1])
    for (x, y) in [(9, 6), (14, 6), (11, 8)]: await q.goto({'x': x, 'y': y})
    say('martelo', await E("Game.p.inv.some(i=>i.name==='Martelo Quebra-Geodo')"), 'cristais', await E("Game.p.crystals"))
    await q.goto({'x': 11, 'y': 12}, avoid=False); await q.wait(900); await q.settle(); say('volta vila', await q.st())
    await q.goto({'edge': 'w'}); await q.talk(14, 3, [0, 1]); await q.talk(14, 2, [0, 1])
    say('braceletes geodo', await E("Game.p.inv.some(i=>i.name==='Braceletes Brilho-Geodo')"))
    for _ in range(3): await q.goto({'edge': 'e'})
    await q.goto({'edge': 'n'}); say('cantante', await q.st())
    await q.talk(20, 4, [0, 1]); await q.talk(19, 4, [1, 0]); say('couraca', await E("Game.p.inv.some(i=>i.name==='Couraça Geodo')"))
    await q.goto({'edge': 's'}); await q.goto({'edge': 'e'}); say('salao', await q.st())
    await q.goto({'edge': 'e'}); say('-> ceu', await q.st())
    await q.goto({'edge': 'w'}); say('<- grutas', await q.st())
    await q.goto({'edge': 'e'}); say('-> ceu', await q.st(), 'lvl', await E("Game.p.level"))
    open('/tmp/qa89_ceu.json', 'w').write(await E("JSON.stringify(Game.p)"))
    say('notes', q.notes); say('errs', q.errs)
    await q.close()

asyncio.run(main())
