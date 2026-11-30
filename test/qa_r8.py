# QA Região 8 (Grutas de Cristal + Mina), começando nos Picos com o estado de quem venceu a r7.
import asyncio, os, sys, json
sys.path.insert(0, os.path.dirname(__file__))
from qa_r89_lib import QA, HELPERS, setup_r8

def say(*a): print(*a, flush=True)

async def main():
    q = QA(); await q.start(5); E = q.ev
    await q.boot(setup_r8()); await q.settle()
    say('inicio', await q.st(), await E("JSON.stringify(Game.p.skillSlots)"))
    # Picos -> Grutas e volta
    await q.goto({'edge': 'e'}); say('-> ', await q.st())
    await q.settle()
    await q.goto({'edge': 'w'}); say('<- ', await q.st())
    await q.goto({'edge': 'e'}); say('-> ', await q.st())
    # Boca da Gruta: gelo do baú 19,2
    await q.talk(19, 3, [0, 1]); await q.wait(600); await q.settle()
    await q.talk(19, 2, [0, 1]); say('escudo cristal', await E("Game.p.inv.filter(i=>i.slot==='escudo').map(i=>i.name)"))
    await q.talk(14, 3, [0, 1]); say('k 14,3 (sem quebrar)', await E("World.map[3][14]"))
    await q.goto({'x': 21, 'y': 9}); say('cristais', await E("Game.p.crystals"))
    await q.goto({'edge': 'e'}); say('vila', await q.st(), 'respawn', await E("JSON.stringify(Game.p.respawn)"))
    await q.talk(5, 11, [0, -1]); say('mae_oi', await E("Game.p.flags.mae_oi"))
    for i in range(3): await q.talk(*(await E("(()=>{const n=World.ents.find(e=>e.id==='toupeira_oculos');return [n.x,n.y]})()")))
    # Laboratório
    await q.goto({'x': 17, 'y': 4}); await q.wait(800); await q.settle(); say('lab', await q.st())
    await E("QA.choiceQ=[0,1]"); await q.talk(10, 4); say('quest_vagas', await E("Game.p.flags.quest_vagas"))
    await q.goto({'x': 11, 'y': 12}); await q.wait(800); await q.settle(); say('saiu lab', await q.st())
    await q.goto({'edge': 'e'}); say('galeria', await q.st())
    await E("QA.dump=()=>JSON.stringify(Game.p)")
    open('/tmp/qa89_galeria.json', 'w').write(await E("JSON.stringify(Game.p)"))
    say('notes', q.notes); say('errs', q.errs)
    await q.close()

asyncio.run(main())
