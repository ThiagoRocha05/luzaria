# QA r10: depois de zerar, entrada da Torre no Vale e subida até o andar 5 (com recarga do save).
import asyncio, os, sys, json
sys.path.insert(0, os.path.dirname(__file__))
from qa_r89_lib import QA, HELPERS, resume, click

def say(*a): print(*a, flush=True)
BLK = "JSON.stringify(World.ents.filter(e=>e.kind==='block').map(m=>[m.x,m.y]))"
CRY = "JSON.stringify(World.ents.filter(e=>e.kind==='crystal').map(m=>[m.x,m.y,m.lit]))"
MIR = "JSON.stringify(World.ents.filter(e=>e.kind==='mirror').map(m=>[m.x,m.y,m.orient]))"

async def pushn(q, x, y, d, n):
    dx, dy = {'u': (0, -1), 'd': (0, 1), 'l': (-1, 0), 'r': (1, 0)}[d]
    for i in range(n):
        if not await q.push(x, y, d): return False
        x += dx; y += dy
    return True

async def warp(q, x, y):
    await q.goto({'x': x, 'y': y}, avoid=False); await q.wait(900); await q.settle()

async def main():
    q = QA(); await q.start(5); E = q.ev
    await resume(q, '/tmp/qa89_zerou.json')
    say('inicio', await q.st())
    await q.talk(15, 2); say('espelho ok')
    await warp(q, 11, 12); say('vale', await q.st())
    say('npcs festa', await E("JSON.stringify(World.ents.filter(e=>e.kind==='npc').map(e=>e.id))"))
    await q.talk(21, 8)
    await q.goto({'edge': 'e'}); await q.settle(); say('campos', await q.st(), 'porteira', await E("!!World.ents.find(e=>e.id==='torre_porteira')"))
    await E("QA.choiceQ=[0]"); await q.talk(14, 5); await q.wait(900); await q.settle(); say('torre', await q.st())
    await q.talk(15, 4); await q.talk(8, 4)
    await warp(q, 11, 11); say('saiu torre', await q.st())
    await E("QA.choiceQ=[0]"); await q.talk(14, 5); await q.wait(900); await q.settle()
    await warp(q, 11, 1); say('andar1', await q.st())
    await q.goto({'x': 11, 'y': 7}); await q.settle(); say('b1', await E("Game.p.flags.torre_b1"))
    await warp(q, 11, 1); say('andar2', await q.st())
    # P2: bloco (5,5) -> placa (8,3); bloco (17,6) cercado de rachaduras -> placa (14,3)
    await pushn(q, 5, 5, 'r', 3); await pushn(q, 8, 5, 'u', 2)
    await q.talk(18, 6, [1, 0]); await q.talk(16, 6, [-1, 0])
    say('k', await E("[World.map[6][16],World.map[6][18]]"))
    await pushn(q, 17, 6, 'l', 3); await pushn(q, 14, 6, 'u', 3); await q.settle()
    say('p2', await E(BLK), await E("Game.p.flags['solved:torre:0,-2']"), await E("World.map[2][11]"))
    await warp(q, 11, 1); say('andar3', await q.st())
    await q.goto({'x': 11, 'y': 7}); await q.settle(); say('b3', await E("Game.p.flags.torre_b3"), 'lvl', await E("Game.p.level"))
    await warp(q, 11, 1); say('andar4', await q.st())
    await q.talk(16, 6, [0, 1]); await q.talk(16, 8, [-1, 0]); await q.talk(16, 4, [0, 1]); await q.settle()
    say('p4', await E(CRY), await E(MIR), await E("Game.p.flags['solved:torre:0,-4']"))
    await warp(q, 11, 1); say('andar5', await q.st())
    await q.goto({'x': 11, 'y': 3}); await q.settle(); say('b5', await E("Game.p.flags.torre_b5"), await E("Game.p.inv.some(i=>i.name==='Espada do Alvorecer')"), 'max', await E("Game.p.flags.torre_max"))
    await q.talk(5, 7)
    await q.shot('/tmp/qa89/andar5.png')
    await E("Game.save()")
    # recarrega e usa o elevador
    await E("QA.turbo(0)"); await q.pg.reload(); await q.wait(1200)
    await click(q, 192, 150); await q.wait(700); await click(q, 280, 145); await q.wait(1500)
    await q.ev(HELPERS); await q.ev("QA.turbo(5)"); await q.settle()
    say('reload', await q.st(), await E("[Game.p.flags.zerou, Game.p.flags.torre_max]"))
    await warp(q, 11, 11); say('desceu', await q.st())
    for _ in range(5):
        if (await q.st())['scr'] == 'torre:0,0': break
        await warp(q, 11, 11)
    say('terreo', await q.st())
    await E("QA.choiceQ=[0]"); await q.talk(8, 4); await q.wait(900); await q.settle(); say('elevador', await q.st())
    say('notes', q.notes); say('errs', q.errs)
    await q.close()

asyncio.run(main())
