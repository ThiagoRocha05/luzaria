# QA r8 parte 3: Mina das Mil Cores até o Golem, ponte e segredos com quebrar.
import asyncio, os, sys, json
sys.path.insert(0, os.path.dirname(__file__))
from qa_r89_lib import QA, HELPERS, resume

def say(*a): print(*a, flush=True)
MIR = "JSON.stringify(World.ents.filter(e=>e.kind==='mirror').map(m=>[m.x,m.y,m.orient]))"
BLK = "JSON.stringify(World.ents.filter(e=>e.kind==='block').map(m=>[m.x,m.y]))"
CRY = "JSON.stringify(World.ents.filter(e=>e.kind==='crystal').map(m=>[m.x,m.y,m.lit]))"

async def pushn(q, x, y, d, n):
    dx, dy = {'u': (0, -1), 'd': (0, 1), 'l': (-1, 0), 'r': (1, 0)}[d]
    for i in range(n):
        if not await q.push(x, y, d): return False
        x += dx; y += dy
    return True

async def main():
    q = QA(); await q.start(5); E = q.ev
    await resume(q, '/tmp/qa89_salao.json')
    await q.goto({'x': 10, 'y': 2}, avoid=False); await q.wait(900); await q.settle(); say('mina', await q.st())
    await q.talk(11, 0, [0, 1]); say('porta sem chave', await E("World.ents.some(e=>e.kind==='lockdoor')"))
    await q.goto({'edge': 'w'}); say('tochas', await q.st())
    for (x, y) in [(4, 1), (18, 1), (4, 10), (19, 10)]:
        await q.talk(x, y)
    await q.settle(); say('solved -1,0', await E("Game.p.flags['solved:mina:-1,0']"), await E("World.map[2][11]"))
    await q.talk(11, 1, [0, 1]); say('chave', await E("JSON.stringify(Game.p.keys)"))
    await q.goto({'edge': 'e'}); await q.goto({'edge': 'e'}); say('gelo/pedras', await q.st())
    await q.talk(6, 6, [0, -1]); await q.wait(600); await q.settle()
    await q.push(6, 3, 'd'); say('blk', await E(BLK))
    await q.talk(12, 10); await q.settle(); say('alavanca', await E(BLK))
    ok = await pushn(q, 6, 3, 'd', 7); say('p1', ok, await E(BLK))
    await q.talk(18, 5, [0, -1]); await q.wait(600); await q.settle()
    ok = await pushn(q, 18, 3, 'd', 7); say('p2', ok, await E(BLK))
    await q.talk(13, 9, [-1, 0]); await q.wait(600); await q.settle()
    ok = await pushn(q, 13, 8, 'd', 3); say('p3', ok, await E(BLK))
    await q.settle(); say('solved 1,0', await E("Game.p.flags['solved:mina:1,0']"))
    await q.talk(13, 1, [0, 1]); say('escudo prisma', await E("Game.p.inv.some(i=>i.name==='Escudo Prisma')"))
    await q.goto({'edge': 'w'}); await q.talk(11, 0, [0, 1]); say('porta', await E("World.ents.some(e=>e.kind==='lockdoor')"))
    await q.goto({'edge': 'n'}); say('prismas', await q.st())
    await q.talk(8, 2, [0, 1]); await q.talk(15, 2, [0, 1]); await q.talk(8, 8, [0, -1])
    await q.push(14, 8, 'd'); await q.settle(); say('cry', await E(CRY), await E("Game.p.flags['solved:mina:0,-1']"))
    await q.goto({'edge': 'n'}); say('arena', await q.st())
    await q.goto({'x': 11, 'y': 8}); await q.settle(); say('sub', await E("Game.p.flags.m8_sub"))
    await q.talk(11, 1, [0, 1]); say('chave grande', await E("JSON.stringify(Game.p.keys)"))
    await q.goto({'edge': 'w'}); say('ninho', await q.st())
    await q.talk(14, 3); await q.talk(6, 6); say('golen presente', await E("Game.p.flags.golen_presente"), 'respawn', await E("JSON.stringify(Game.p.respawn)"))
    await q.talk(11, 0, [0, 1]); await q.goto({'edge': 'n'}); say('trono', await q.st(), 'lvl', await E("Game.p.level"))
    open('/tmp/qa89_trono.json', 'w').write(await E("JSON.stringify(Game.p)"))
    # perder de propósito
    await E("QA.forceLose=true"); await q.goto({'x': 11, 'y': 9}); await q.settle(); await E("QA.forceLose=false"); await q.settle()
    say('apos derrota', await q.st(), 'pedra8', await E("Game.p.flags.pedra8"))
    # vencer no AUTO
    if (await q.st())['scr'] == 'mina:-1,-3':
        await q.goto({'x': 11, 'y': 9})
    else:
        await q.goto({'edge': 'n'}); await q.goto({'x': 11, 'y': 9})
    await q.settle(90000)
    say('apos golem', await q.st(), 'pedra8', await E("Game.p.flags.pedra8"), 'quebrar', await E("Game.p.abilities.quebrar"), await E("Game.p.inv.some(i=>i.name==='Braceletes de Cristal')"), 'lvl', await E("Game.p.level"))
    say('log golem', await E("JSON.stringify(QA.log.filter(l=>/Golem|cristal|quase/i.test(l[3]||l[2])).slice(-12))"))
    open('/tmp/qa89_pos_golem.json', 'w').write(await E("JSON.stringify(Game.p)"))
    say('notes', q.notes); say('errs', q.errs)
    await q.close()

asyncio.run(main())
