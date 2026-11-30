import asyncio, sys
from playwright.async_api import async_playwright
async def main():
    t, lvl, mat = sys.argv[1], int(sys.argv[2]), sys.argv[3]
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
        pg = await b.new_page(viewport={'width': 768, 'height': 432})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        import os; await pg.goto('file://' + os.path.abspath('index.html')); await pg.wait_for_timeout(600)
        await pg.evaluate(f"""Audio.unlock(); Game.settings.voice=false; Game.slot=3; Game.p=Game.newPlayer({{skin:1,hairColor:3,cloth:4,hair:'trancas',eyes:1}},'menina','Luna');
          const P=Game.p; P.flags.intro=1; P.flags.pipoca=1; P.auto=true; P.level={lvl}; P.bag={{maca:2}};
          for (const id in Data.SKILLS) if (Data.SKILLS[id].lvl<= {lvl}) P.skills.push(id); P.skillSlots=P.skills.slice(0,4);
          for (const s of ['arma','elmo','peitoral','braceletes','botas','escudo']) P.equip[s]=Data.makeEquip(s,'{mat}',{{type:'espada'}});
          P.hp=Game.stats().maxhp; Engine.replace(World); World.load('vale:0,0',4,6,'down'); window.R=null; window.MINHP=P.hp;
          WorldAPI.battle([{{type:'{t}'}}]).then(r=>{{window.R=r;}});
          setInterval(()=>{{ const s=Engine.top(); if (s && s.turn) window.TURN=s.turn; window.MINHP=Math.min(window.MINHP, Game.p.hp); }}, 100);""")
        for i in range(150):
            await pg.wait_for_timeout(1000)
            if await pg.evaluate("window.R"): break
            await pg.evaluate("if (World.busy===false || Engine.scenes.length>1) { window.dispatchEvent(new KeyboardEvent('keydown',{code:'Enter'})); setTimeout(()=>window.dispatchEvent(new KeyboardEvent('keyup',{code:'Enter'})),50); }")
        print(t, lvl, mat, await pg.evaluate("JSON.stringify({R:window.R, turns:window.TURN, minhp:window.MINHP, max:Game.stats().maxhp})"), errs[:3])
        await b.close()
asyncio.run(main())
