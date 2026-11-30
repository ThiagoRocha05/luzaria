# QA r8: a cena da ponte (entrada por warp) deixa a criança andar no meio da animação?
import asyncio, os, sys, json
sys.path.insert(0, os.path.dirname(__file__))
from qa_r89_lib import QA, HELPERS, resume
async def main():
    q = QA(); await q.start(0); E = q.ev
    await resume(q, '/tmp/qa89_pos_golem.json')
    await q.ev("QA.turbo(0)")
    await E("QA.choiceQ=[0]; World.player.x=11; World.player.y=2; World.player.px=176; World.player.py=32")
    await E("World.player.dir='up'"); await q.goto({'x': 11, 'y': 1}, avoid=False)
    free = []; moved = None
    for i in range(400):
        s = await E("({scr:World.scr.id, top:QA.top(), busy:World.busy, arco:!!Game.p.flags.arco_iris, x:World.player.x, y:World.player.y, fade:!!World.fade})")
        if s['scr'] == 'grutas:4,0' and s['top'] == 'world' and not s['busy'] and not s['fade'] and not s['arco']:
            free.append(i)
            if moved is None:
                await E("QA.key('ArrowDown',true)"); await q.wait(300); await E("QA.key('ArrowDown',false)")
                moved = await E("[World.player.x,World.player.y,!!Game.p.flags.arco_iris]")
        if s['top'] == 'overlay': await q.tap('KeyZ')
        if s['arco'] and s['top'] == 'world' and not s['busy']: break
        await q.wait(60)
    print('livre durante a cena (iterações):', len(free), 'andou para', moved, 'final', await E("[World.player.x,World.player.y,Game.p.flags.arco_iris]"))
    print('errs', q.errs)
    await q.close()
asyncio.run(main())
