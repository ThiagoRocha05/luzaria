# QA Região 5 (Deserto Dourado + Pirâmide do Sol), jogando por teclado.
import asyncio, os, sys, json
sys.path.insert(0, os.path.dirname(__file__))
from qa_r567_lib import QA, setup_js

FLAGS = ['intro', 'pipoca', 'pedra1', 'pedra2', 'pedra3', 'pedra4', 'mare_baixa', 'mare_subiu']
ABIL = ['pular', 'cortar', 'luz', 'empurrar']

def say(*a): print(*a, flush=True)

async def main():
    q = QA(); await q.start(5)
    await q.boot(setup_js(22, FLAGS, ABIL, "P.respawn={screen:'costa:3,0',x:18,y:6}; Engine.replace(World); World.load('costa:3,0',18,6,'right');"))
    await q.settle()
    E = q.ev
    # ---- 1. Costa -> Deserto e volta
    await q.goto({'edge': 'e'}); say('1a', await q.st())
    await q.step('r'); await q.step('r')
    say('intro flag', await E("Game.p.flags.r5_intro"))
    await q.goto({'edge': 'w'}); say('1b volta', await q.st())
    await q.goto({'edge': 'e'}); say('1c', await q.st())
    # espelho sem refletir
    await q.talk(6, 2, [0, 1]); say('espelho orient', await E("World.ents.find(e=>e.kind==='mirror').orient"))
    await q.goto({'edge': 'e'}); say('2 oasis', await q.st(), 'respawn', await E("JSON.stringify(Game.p.respawn)"))
    # ---- 2. Oásis
    await q.talk(19, 8); say('quest_sami', await E("Game.p.flags.quest_sami"))
    await q.talk(7, 4)
    # ---- 3. Dunas Cantantes
    await q.goto({'edge': 's'}); say('3 dunas', await q.st())
    await q.goto({'x': 4, 'y': 4}); say('errou ordem, pressOrder', await E("JSON.stringify(World.pressOrder)"), await E("World.ents.filter(e=>e.kind==='sunflower').map(e=>e.pressed)"))
    for (x, y) in [(20, 3), (12, 9), (4, 4)]:
        await q.goto({'x': x, 'y': y}); await q.wait(100)
        say('  flor', (x, y), await E("JSON.stringify(World.pressOrder)"))
    await q.settle()
    say('solved dunas', await E("Game.p.flags['solved:deserto:1,1']"), 'tile', await E("World.map[8][4]"))
    hearts0 = await E("Game.p.hearts")
    await q.goto({'x': 4, 'y': 10}); await q.settle()
    say('coracao', hearts0, '->', await E("Game.p.hearts"))
    # pisar de novo numa flor depois de resolvido
    # ---- 4. Cânion
    await q.goto({'edge': 'e'}); say('4 canion', await q.st())
    await q.talk(15, 4, [0, 1]); say('espinho cortado', await E("World.map[4][15]"))
    await q.goto({'x': 15, 'y': 3}); await q.settle(); say('agua', await E("JSON.stringify(Game.p.keys)"))
    await q.goto({'x': 9, 'y': 6}); await q.settle(); say('lagarto', await E("[Game.p.flags.lagarto_feito, Game.p.flags.lagarto_amigo]"))
    await q.push(2, 3, 'u'); await q.push(2, 2, 'u')
    await q.talk(3, 1, [0, 1]); say('bau duna', await E("Game.p.flags['chest:deserto:2,1:3,1']"))
    await q.goto({'x': 6, 'y': 10}); await q.step('u'); await q.settle(); say('cristais', await E("Game.p.crystals"))
    # ---- 5. Voltar à Sami
    await q.goto({'edge': 'w'}); await q.goto({'edge': 'n'}); say('5 oasis', await q.st())
    await q.talk(19, 8); say('sami_done', await E("[Game.p.flags.sami_done, Game.p.flags.flor_brotou, Game.p.equip.elmo.name]"))
    await q.shot('/tmp/qa5_oasis.png')
    # ---- 6. Mar de Areia
    await q.goto({'edge': 'e'}); say('6 mar', await q.st())
    await q.step('r'); await q.settle(); say('tempestade', await E("Game.p.flags.tempestade"), await E("World.map[4][11]+World.map[1][11]"))
    await q.goto({'x': 11, 'y': 4}); await q.settle(); say('piramide', await q.st())
    # ---- 7. Pirâmide
    await q.goto({'edge': 'e'}); say('7 areias', await q.st())
    await q.push(11, 7, 'r'); say('bloco movido', await E("JSON.stringify(World.ents.filter(e=>e.kind==='block').map(b=>[b.x,b.y]))"))
    await q.talk(2, 10, [0, 1]); await q.wait(200); say('alavanca reset', await E("JSON.stringify(World.ents.filter(e=>e.kind==='block').map(b=>[b.x,b.y]))"))
    await q.push(5, 4, 'l'); await q.push(4, 4, 'u'); await q.push(4, 3, 'u')
    for x in range(11, 20): await q.push(x, 7, 'r')
    for y in [7, 6, 5, 4]: await q.push(20, y, 'u')
    await q.settle()
    say('placas', await E("World.ents.filter(e=>e.kind==='plate').map(p=>p.pressed)"), 'solved', await E("Game.p.flags['solved:piramide:1,0']"))
    await q.talk(13, 2, [0, 1]); say('chave', await E("JSON.stringify(Game.p.keys)"))
    await q.goto({'edge': 'w'}); await q.goto({'edge': 'n'}); say('7b corredor', await q.st())
    await q.talk(11, 1, [0, 1]); say('porta aberta', await E("!World.ents.some(e=>e.kind==='lockdoor')"), await E("JSON.stringify(Game.p.keys)"))
    if await E("!!World.ents.find(e=>e.id==='lag_amigo')"):
        await q.talk(6, 7); say('lagarto presente', await E("Game.p.crystals"))
    await q.goto({'edge': 'n'}); say('8 hieroglifos', await q.st())
    await q.talk(7, 2, [0, 1]); say('alav errada solved?', await E("!!Game.p.flags['solved:piramide:0,-2']"))
    await q.talk(7, 2, [0, 1])
    await q.talk(3, 2, [0, 1]); await q.talk(16, 2, [0, 1]); await q.settle()
    say('hieroglifos solved', await E("!!Game.p.flags['solved:piramide:0,-2']"), await E("World.map[6][22]"))
    await q.goto({'edge': 'e'}); say('9 ninho', await q.st(), 'lvl', await E("Game.p.level"))
    lv = await E("Game.p.level")
    await q.goto({'x': 11, 'y': 6}); await q.settle(120000)
    say('escaravelho', await E("[Game.p.flags.escaravelho_livre, Game.p.level, Game.p.hp]"), await q.st())
    if not await E("!!Game.p.flags.escaravelho_livre"):
        say('PERDEU para o Escaravelho no nivel', lv)
    else:
        await q.talk(20, 6); say('chave grande', await E("JSON.stringify(Game.p.keys)"))
    await q.dump('/tmp/qa_r5_mid.json')
    await q.goto({'edge': 'w'}); await q.goto({'edge': 'n'}); say('10 fonte', await q.st())
    await q.talk(8, 5, [0, 1]); say('respawn', await E("JSON.stringify(Game.p.respawn)"))
    await q.talk(11, 1, [0, 1]); say('porta grande aberta', await E("!World.ents.some(e=>e.kind==='lockdoor')"))
    await q.goto({'edge': 'n'}); say('11 rolador', await q.st(), 'lvl', await E("Game.p.level"))
    # perder de propósito
    await E("QA.forceLose=true")
    await q.goto({'x': 11, 'y': 8}); await q.settle(120000)
    await E("QA.forceLose=false"); await q.settle()
    say('apos derrota', await q.st(), await E("[Game.p.hp, Game.stats().maxhp, JSON.stringify(Game.p.losses)]"))
    await q.goto({'edge': 'n'})
    lvR = await E("Game.p.level")
    await q.goto({'x': 11, 'y': 8}); await q.settle(180000)
    say('rolador nivel', lvR, 'pedra5', await E("[Game.p.flags.pedra5, Game.p.abilities.refletir, Game.p.equip.escudo.name, Game.p.skills.includes('raio_sol'), JSON.stringify(Game.p.skillSlots), Game.p.level]"), await q.st())
    await q.settle()
    await q.shot('/tmp/qa5_pos_rolador.png')
    # ---- 12. Save + reload
    await E("Game.save()")
    snap = await E("JSON.stringify({s:Game.p.screen,x:Game.p.x,y:Game.p.y,f:Object.keys(Game.p.flags).length,a:Game.p.abilities,eq:Game.p.equip.escudo.name})")
    await q.reload()
    await E("Game.slot=3; Game.p=Save.load(3); Engine.replace(World); World.load(Game.p.screen,Game.p.x,Game.p.y,Game.p.dir); 1")
    await q.settle()
    snap2 = await E("JSON.stringify({s:Game.p.screen,x:Game.p.x,y:Game.p.y,f:Object.keys(Game.p.flags).length,a:Game.p.abilities,eq:Game.p.equip.escudo.name})")
    say('save antes', snap); say('save depois', snap2)
    # ---- 13. Espelho da entrada
    await q.goto({'edge': 'w'}); say('13 portal', await q.st())
    await q.talk(6, 2, [0, 1]); await q.settle()
    say('cristal entrada', await E("Game.p.flags['solved:deserto:0,0']"), await E("World.map[2][12]"))
    await q.talk(12, 1, [0, 1]); say('sandalias', await E("Game.p.inv.some(i=>i.name==='Sandálias do Vento Quente')"))
    # ---- 14. Portão do Sol
    await q.goto({'edge': 'e'}); await q.goto({'edge': 'e'}); await q.goto({'edge': 'e'}); say('14 portao', await q.st())
    for (x, y) in [(3, 9), (12, 9), (12, 2)]:
        await q.talk(x, y, [0, 1])
    await q.settle()
    say('portao', await E("Game.p.flags['solved:deserto:3,0']"), await E("[World.map[5][21],World.map[6][21]]"), await E("JSON.stringify(World.beams)"))
    await q.goto({'edge': 'e'}); say('15 vulcao', await q.st())
    await q.goto({'edge': 'w'}); say('15b volta', await q.st())
    await q.goto({'edge': 'e'}); say('15c', await q.st())
    await q.dump('/tmp/qa_after_r5.json')
    json.dump(await E("QA.log"), open('/tmp/qa_r5_log.json', 'w'), ensure_ascii=False, indent=0)
    say('NOTES', q.notes)
    say('ERRS', q.errs[:20])
    await q.close()

asyncio.run(main())
