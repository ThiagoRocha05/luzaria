# Perder para o chefe de propósito (vida travada em 1, sem curas) e conferir volta à fonte.
import asyncio, sys
sys.path.insert(0, 'test')
from qa_lib import QA, async_playwright
CASES = {
  'r2': ('/tmp/qa/save_after_r2.json', "delete P.flags.pedra2; delete P.flags.cogumelao_visto; delete P.abilities.cortar; delete P.flags.gancho_r2;", 'raizes:0,-2', 8, 4, 'raizes:0,-3', (11, 8), 'cogumelao'),
  'r3': ('/tmp/qa/save_after_r3.json', "delete P.flags.pedra3; delete P.flags.jacare_visto; delete P.abilities.luz;", 'toca:0,-2', 7, 4, 'toca:0,-3', (11, 7), 'jacare_bocejo'),
  'r4': ('/tmp/qa/save_before_rei.json', "", 'farol:0,-3', 9, 6, 'farol:0,-4', (11, 8), 'rei_pinca'),
}
async def main():
  which = sys.argv[1:]
  q = QA('/tmp/qa/lose.log')
  async with async_playwright() as p:
    await q.start(p); ev = q.ev; L = q.log
    for k in which:
      save, fix, fsc, fx, fy, bsc, (tx, ty), boss = CASES[k]
      await ev(f"Audio.unlock(); Game.settings.voice=false; Game.slot=3; const P=Game.p={open(save).read()}; {fix} P.respawn={{screen:'{fsc}',x:{fx},y:{fy}}}; P.auto=true; Engine.replace(World); World.load('{bsc}',11,11,'up'); 'ok'")
      await q.settle()
      for n in (1, 2, 3):
        await ev(("window._bag=Game.p.bag; Game.p.bag={}; window._sk=Game.p.skillSlots.slice(); Game.p.skillSlots=Game.p.skillSlots.filter(s=>!Data.SKILLS[s].heal); window._lock=true; const l0=(Game.p.losses['"+boss+"']||0); (function f(){ if(window._lock){ if((Game.p.losses['"+boss+"']||0)>l0){window._lock=false; setTimeout(()=>{window._hpAfter=Game.p.hp+'/'+Game.stats().maxhp},1500); return;} if(Game.p.hp>1) Game.p.hp=1; requestAnimationFrame(f);} })(); 0").replace('"+boss+"', boss))
        await q.goto(tx, ty, avoid=True); await q.settle(300)
        await ev("window._lock=false; Game.p.bag=window._bag; Game.p.skillSlots=window._sk; 0")
        await q.settle()
        L(k, "derrota", n, await ev(f"JSON.stringify([World.scr.id,World.player.x,World.player.y,window._hpAfter,Game.p.losses['{boss}']])"))
        if n == 1: await q.shot(f'lose_{k}')
        await ev(f"World.load('{bsc}',11,11,'up')"); await q.settle()
    L('ERRS', q.errs[:10]); await q.b.close()
asyncio.run(main())
