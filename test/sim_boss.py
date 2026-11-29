import asyncio, sys, json
from playwright.async_api import async_playwright
# uso: sim_boss.py tipo nivel material
async def main():
    t, lvl, mat = sys.argv[1], int(sys.argv[2]), sys.argv[3]
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files'])
        pg = await b.new_page(viewport={'width': 768, 'height': 432})
        await pg.goto('file://' + __import__('os').path.abspath('index.html')); await pg.wait_for_timeout(600)
        await pg.evaluate(f"""Audio.unlock(); Game.settings.voice=false; Game.slot=3; Game.p=Game.newPlayer({{skin:1,hairColor:3,cloth:4,hair:'trancas',eyes:1}},'menina','Luna');
          const P=Game.p; P.flags.intro=1; P.flags.pipoca=1; P.auto=true; P.level={lvl}; P.bag={{maca:2}};
          for (const id in Data.SKILLS) if (Data.SKILLS[id].lvl<= {lvl}) P.skills.push(id); P.skillSlots=P.skills.slice(0,4);
          for (const s of ['arma','elmo','peitoral','braceletes','botas','escudo']) P.equip[s]=Data.makeEquip(s,'{mat}',{{type:'espada'}});
          P.hp=Game.stats().maxhp; Engine.replace(World); World.load('vale:0,0',4,6,'down'); window.R=null; window.T0=performance.now();
          WorldAPI.battle([{{type:'{t}'}}]).then(r=>{{window.R=r; window.T1=performance.now();}});
          setInterval(()=>{{ const s=Engine.top(); if (s && s.turn) window.TURN=s.turn; }}, 200);""")
        for i in range(120):
            await pg.wait_for_timeout(1000)
            r = await pg.evaluate("window.R")
            if r: break
        res = await pg.evaluate("JSON.stringify({R:window.R, turns:window.TURN, secs:Math.round((window.T1-window.T0)/1000), hp:Game.p.hp, max:Game.stats().maxhp})")
        print(t, lvl, mat, res)
        await b.close()
asyncio.run(main())
