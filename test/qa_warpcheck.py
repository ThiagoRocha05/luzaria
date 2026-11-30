import asyncio, sys
sys.path.insert(0, 'test')
from qa_lib import QA, async_playwright
async def main():
  q = QA('/tmp/qa/warp.log')
  async with async_playwright() as p:
    await q.start(p); ev = q.ev
    save = open('/tmp/qa/save_after_r2.json').read()
    await ev(f"Audio.unlock(); Game.settings.voice=false; Game.slot=3; Game.p={save}; Engine.replace(World); World.load('raizes:0,-3',11,2,'up'); 'ok'")
    await q.settle(); await ev("QA.step('up')"); await q.pg.wait_for_timeout(1500); await q.settle()
    q.log('warp atalho ->', await ev('JSON.stringify([World.scr.id,World.player.x,World.player.y,Game.p.x,Game.p.y])'))
    await ev("World.load('floresta:3,-1',5,3,'up')"); await q.settle(); await ev("QA.step('up')"); await q.pg.wait_for_timeout(1500); await q.settle()
    q.log('warp toca ->', await ev('JSON.stringify([World.scr.id,World.player.x,World.player.y])'))
    await q.b.close()
asyncio.run(main())
