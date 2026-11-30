# QA r9 parte 1: Ponte das Nuvens até o Jardim Suspenso (antes da Rainha).
import asyncio, os, sys, json
sys.path.insert(0, os.path.dirname(__file__))
from qa_r89_lib import QA, HELPERS, resume

def say(*a): print(*a, flush=True)
MIR = "JSON.stringify(World.ents.filter(e=>e.kind==='mirror').map(m=>[m.x,m.y,m.orient]))"
BLK = "JSON.stringify(World.ents.filter(e=>e.kind==='block').map(m=>[m.x,m.y]))"
CRY = "JSON.stringify(World.ents.filter(e=>e.kind==='crystal').map(m=>[m.x,m.y,m.lit]))"
TOR = "JSON.stringify(World.ents.filter(e=>e.kind==='torch').map(m=>[m.x,m.y,m.lit]))"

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
    await resume(q, '/tmp/qa89_ceu.json')
    say('ponte', await q.st())
    await q.goto({'x': 2, 'y': 9}); say('fita1', await E("JSON.stringify(Game.p.keys)"))
    await q.goto({'x': 19, 'y': 9})
    await q.talk(20, 2); say('botas vento', await E("Game.p.inv.some(i=>i.name==='Botas Pé-de-Vento')"))
    await q.goto({'edge': 'e'}); say('jardim', await q.st(), 'respawn', await E("JSON.stringify(Game.p.respawn)"))
    await q.talk(13, 4); say('princesa', await E("Game.p.flags.princesa_oi"), await E("Game.p.bag.pena"))
    await E("QA.choiceQ=[0]"); await q.talk(4, 9); say('quest_fitas', await E("Game.p.flags.quest_fitas"))
    await q.goto({'edge': 'e'}); say('escadaria', await q.st())
    await q.goto({'x': 8, 'y': 10})
    await q.talk(7, 2, [0, 1]); await q.talk(16, 2, [0, 1]); await q.talk(16, 4, [1, 0]); await q.wait(700); await q.settle()
    say('cry', await E(CRY), await E(MIR), 'solved', await E("Game.p.flags['solved:ceu:2,0']"))
    await q.goto({'edge': 'n'}); say('ilha', await q.st())
    await q.goto({'x': 3, 'y': 3}); say('fita2', await E("JSON.stringify(Game.p.keys)"))
    await E("QA.choiceQ=[0]"); await q.talk(4, 6); say('gotinha', await E("Game.p.flags.gotinha_amiga"))
    await q.talk(19, 3, [0, 1]); await q.wait(700); await q.settle(); await q.goto({'x': 19, 'y': 1}); say('hearts', await E("Game.p.hearts"))
    await q.goto({'edge': 's'}); await q.goto({'edge': 'e'}); say('portao', await q.st())
    await q.talk(3, 2, [0, 1]); await q.talk(2, 2, [1, 0])
    await q.push(20, 2, 'u'); await q.talk(21, 2, [-1, 0])
    await q.talk(4, 9, [1, 0])
    await q.talk(22, 10, [-1, 0]); await q.settle()
    say('tochas', await E(TOR), 'solved', await E("Game.p.flags['solved:ceu:3,0']"), await E("World.map[4].slice(11,13).join('')"))
    await warp(q, 11, 1); say('saguao', await q.st())
    await q.goto({'edge': 'w'}); say('granizo', await q.st())
    await pushn(q, 5, 4, 'r', 3); await q.talk(21, 1); await q.settle(); say('alavanca', await E(BLK))
    await pushn(q, 5, 4, 'r', 3); await pushn(q, 8, 4, 'd', 5)
    await pushn(q, 18, 4, 'l', 3); await pushn(q, 15, 4, 'd', 5); await q.settle()
    say('blk', await E(BLK), 'solved', await E("Game.p.flags['solved:castelo:-1,0']"))
    await q.talk(11, 2, [0, 1]); await q.talk(2, 11, [1, 0]); await q.goto({'x': 1, 'y': 11}); say('keys', await E("JSON.stringify(Game.p.keys)"))
    await q.goto({'edge': 'e'}); await q.goto({'edge': 'e'}); say('espelhos', await q.st())
    await q.talk(7, 2, [0, 1]); await q.talk(14, 2, [-1, 0]); await q.talk(14, 4, [-1, 0]); await q.wait(700); await q.settle(); await q.talk(14, 9, [0, -1]); await q.settle()
    say('cry', await E(CRY), await E(MIR), 'solved', await E("Game.p.flags['solved:castelo:1,0']"))
    await q.talk(20, 1, [0, 1]); say('keys', await E("JSON.stringify(Game.p.keys)"))
    # volta para a Nuvenzinha
    await q.goto({'edge': 'w'}); await warp(q, 11, 12); say('fora', await q.st())
    await q.goto({'edge': 'w'}); await q.goto({'edge': 'w'})
    await q.talk(*(await E("(()=>{const n=World.ents.find(e=>e.id==='nuvenzinha');return n?[n.x,n.y]:[4,9]})()")))
    say('nuv corajosa', await E("Game.p.flags.nuvenzinha_corajosa"), await E("Game.p.inv.some(i=>i.name==='Escudo Algodão-Doce')"))
    await q.goto({'edge': 'e'}); await q.goto({'edge': 'e'}); await warp(q, 11, 1)
    await q.talk(11, 1, [0, 1]); await q.goto({'edge': 'n'}); say('guardas', await q.st())
    await q.goto({'x': 11, 'y': 6}); await q.settle(); say('guardas_ok', await E("Game.p.flags.guardas_ok"), await E("Game.p.inv.some(i=>i.name==='Lança Raio-de-Sol')"))
    await q.talk(11, 1, [0, 1]); await q.goto({'edge': 'n'}); say('tochas', await q.st())
    await q.talk(19, 3, [-1, 0]); await q.talk(2, 9, [1, 0]); await pushn(q, 3, 6, 'r', 11); await pushn(q, 14, 6, 'd', 2); await q.settle()
    say('tor', await E(TOR), 'solved', await E("Game.p.flags['solved:castelo:0,-2']"))
    await q.talk(5, 2, [0, 1]); say('keys', await E("JSON.stringify(Game.p.keys)"))
    await q.goto({'edge': 'n'}); say('jardim suspenso', await q.st())
    await q.talk(14, 8); await q.talk(7, 6)
    say('lvl', await E("Game.p.level"), 'kind', await E("Game.p.kindness"), 'amigos', await E("JSON.stringify(Object.keys(Game.p.flags).filter(f=>/amig|corajos|done|solta/.test(f)))"))
    open('/tmp/qa89_pre_rainha.json', 'w').write(await E("JSON.stringify(Game.p)"))
    say('notes', q.notes); say('errs', q.errs)
    await q.close()

asyncio.run(main())
