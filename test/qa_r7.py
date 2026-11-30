# QA Região 7 (Picos Gelados + Caverna de Gelo), continuando o save da região 6.
import asyncio, os, sys, json
sys.path.insert(0, os.path.dirname(__file__))
from qa_r567_lib import QA, HELPERS

def say(*a): print(*a, flush=True)
LOG = []

async def seq_to(q, segs):
    """segs: lista de (goal, face, press) -> monta sequência quadro a quadro a partir da posição atual."""
    pos = None; acts = []
    for goal, face, z in segs:
        p = await q.ev(f"QA.path({json.dumps(goal)}, true, {json.dumps(pos)})")
        if p is None: return None
        acts += list(p)
        # posição final
        pos = await q.ev(f"(()=>{{let x={pos[0] if pos else 'World.player.x'},y={pos[1] if pos else 'World.player.y'};for(const d of {json.dumps(p)}){{const r=QA.sim(x,y,d,Game.p);x=r[0];y=r[1];}}return [x,y];}})()")
        if face: acts.append(face)
        if z: acts.append('Z')
    return acts

async def main():
    q = QA(); await q.start(5)
    P = open('/tmp/qa_after_r6.json').read()
    await q.ev(f"Audio.unlock(); Game.settings.voice=false; Game.settings.music=false; Game.slot=3; Game.p={P}; Game.p.auto=true; Engine.replace(World); World.load(Game.p.screen,Game.p.x,Game.p.y,'right'); 1")
    await q.ev(HELPERS); await q.ev("QA.turbo(5)")
    await q.settle(); E = q.ev
    say('inicio', await q.st(), 'abil', await E("JSON.stringify(Game.p.abilities)"))
    # 1. Trilha Nevada
    await q.talk(18, 3, [0, 1]); await q.settle(); say('gelo derretido', await E("!World.ents.some(e=>e.kind==='ice')"))
    await q.talk(18, 2, [0, 1]); say('gorro', await E("Game.p.inv.some(i=>i.name==='Gorro de Brasa')"))
    await q.goto({'edge': 'e'}); say('2 vila', await q.st(), 'respawn', await E("JSON.stringify(Game.p.respawn)"))
    ok = await q.talk(15, 10); say('patinho', ok, await E("Game.p.flags.patinho_oi"), await q.st())
    await q.goto({'x': 15, 'y': 7}); say('saiu do gelo', await q.st())
    await q.talk(20, 5)
    # 3. Iéti
    await q.goto({'edge': 'n'}); say('3 encosta', await q.st())
    await E("QA.choiceQ=[0]"); await q.talk(8, 2, [0, 1]); say('quest_ieti', await E("Game.p.flags.quest_ieti"))
    await q.talk(7, 4, [0, 1]); await q.settle(); say('tocha ieti', await E("!!Game.p.flags['solved:picos:1,-1']"))
    await q.goto({'edge': 's'}); await q.talk(15, 10); say('cachecol', await E("Game.p.flags.ieti_cachecol"))
    await q.goto({'x': 15, 'y': 7}); await q.goto({'edge': 'n'})
    await E("QA.choiceQ=[0]"); await q.talk(8, 2, [0, 1]); say('ieti corajoso', await E("[Game.p.flags.ieti_corajoso, Game.p.inv.some(i=>i.name==='Luvas-Abraço do Iéti')]"))
    await q.goto({'edge': 's'}); await q.goto({'edge': 'e'}); say('4 lago', await q.st())
    # 4. Lago Congelado
    await q.push(3, 3, 'r')
    await q.talk(10, 2, [0, 1]); await q.wait(200); say('alavanca reset', await E("JSON.stringify(World.ents.filter(e=>e.kind==='block').map(b=>[b.x,b.y]))"))
    for x in [3, 4, 5, 6, 7]: await q.push(x, 3, 'r')
    await q.push(15, 9, 'd'); await q.push(15, 10, 'd'); await q.settle()
    say('lago solved', await E("!!Game.p.flags['solved:picos:2,0']"), await E("World.map[4][15]"))
    await q.talk(15, 2, [0, 1]); say('aurora', await E("Game.p.inv.some(i=>i.name==='Braceletes Aurora')"))
    await q.talk(21, 9); say('morcego', await E("[Game.p.flags.morcego_visto, Game.p.flags.morcego_amigo]"))
    await q.goto({'edge': 'e'}); say('5 desfiladeiro', await q.st())
    await q.goto({'x': 12, 'y': 6}); await q.settle(); say('avalanche', await E("Game.p.flags.avalanche"), await E("World.ents.filter(e=>e.kind==='ice').length"), await q.st())
    await q.talk(15, 1, [0, 1]); say('botas coelho', await E("Game.p.inv.some(i=>i.name==='Botas Pé-de-Coelho')"))
    await q.goto({'edge': 'e'}); say('6 cume', await q.st(), 'lvl', await E("Game.p.level"))
    await q.goto({'x': 11, 'y': 2}); await q.settle(); say('7 saguao', await q.st())
    await q.goto({'edge': 'w'}); say('8 pista', await q.st())
    # pista: checa travas (todo estado alcançável consegue voltar à saída?)
    trap = await E("""(()=>{const P=Game.p; const key=(x,y)=>x+','+y; const seen={}; const q=[[World.player.x,World.player.y]]; seen[key(...q[0])]=1; const all=[];
      while(q.length){const [x,y]=q.shift(); all.push([x,y]); for(const d of 'udlr'){const r=QA.sim(x,y,d,P); if(!r||r==='exit')continue; const k=key(r[0],r[1]); if(!seen[k]){seen[k]=1;q.push(r);}}}
      const stuck=all.filter(([x,y])=>QA.path({edge:'e'},true,[x,y])===null); return {n:all.length, stuck}; })()""")
    say('pista estados', trap)
    ok = await q.talk(5, 1, [0, 1]); say('chave pista', ok, await E("JSON.stringify(Game.p.keys)"), await q.st())
    await q.goto({'edge': 'e'}); await q.talk(11, 0, [0, 1]); say('porta', await E("!World.ents.some(e=>e.kind==='lockdoor')"))
    await q.goto({'edge': 'n'}); say('9 corredor', await q.st())
    if await E("!!World.ents.find(e=>e.id==='morc_amigo')"): await q.talk(8, 6)
    await q.talk(13, 2, [0, 1]); await q.settle(); await q.talk(13, 1, [0, 1]); say('elmo lareira', await E("Game.p.inv.some(i=>i.name==='Elmo Lareira')"))
    await q.goto({'edge': 'e'}); say('10 tochas', await q.st())
    # tochas com timer: sem turbo, sequência quadro a quadro
    await E("World.ents=World.ents.filter(e=>e.kind!=='enemy')")  # inimigos fora para medir só o tempo
    await E("QA.turbo(0)")
    acts = await seq_to(q, [({'adj': [3, 3], 'from': [1, 0]}, 'l', True), ({'adj': [20, 3], 'from': [-1, 0]}, 'r', True), ({'adj': [20, 10], 'from': [-1, 0]}, 'r', True), ({'adj': [3, 10], 'from': [1, 0]}, 'l', True)])
    say('acoes', len(acts) if acts else None)
    t0 = await E("Engine.t"); first = None
    await E(f"QA.seq={json.dumps(acts)}")
    for _ in range(600):
        await q.wait(100)
        lit = await E("World.ents.filter(e=>e.kind==='torch'&&e.lit).length")
        if lit and first is None: first = await E("Engine.t")
        if await E("!QA.seq.length && QA.idle()") or await E("!!Game.p.flags['solved:geleira:1,-1']"): break
    await q.settle()
    say('tochas', await E("!!Game.p.flags['solved:geleira:1,-1']"), 'tempo desde 1a tocha', round((await E("Engine.t")) - (first or 0), 1), 'timer', await E("World._tt"))
    await E("QA.turbo(5)")
    if not await E("!!Game.p.flags['solved:geleira:1,-1']"):
        await E("World.ents.forEach(e=>{if(e.kind==='torch')e.lit=true}); World.checkPuzzle()"); await q.settle()
    await q.goto({'edge': 'n'}); say('11 lince', await q.st(), 'lvl', await E("Game.p.level"))
    await q.goto({'x': 11, 'y': 7}); await q.settle(150000); say('lince', await E("[Game.p.flags.g_sub, Game.p.level]"), await q.st())
    await q.talk(11, 1, [0, 1]); say('chave grande', await E("JSON.stringify(Game.p.keys)"))
    await q.goto({'edge': 'w'}); await q.talk(6, 6); say('respawn', await E("JSON.stringify(Game.p.respawn)"))
    await q.talk(11, 0, [0, 1]); await q.goto({'edge': 'n'}); say('12 trono', await q.st(), 'lvl', await E("Game.p.level"))
    await E("QA.forceLose=true"); await q.goto({'x': 11, 'y': 9}); await q.settle(150000)
    await E("QA.forceLose=false"); await q.settle()
    say('apos derrota', await q.st(), await E("JSON.stringify(Game.p.losses)"))
    await q.goto({'edge': 'n'})
    lv = await E("Game.p.level")
    await q.goto({'x': 11, 'y': 9}); await q.settle(240000)
    say('friozao nivel', lv, await E("[Game.p.flags.pedra7, Game.p.abilities.patinar, Game.p.equip.botas.name, Game.p.level]"), await q.st())
    LOG.extend(await E("QA.log"))
    await E("Game.save()"); await q.reload()
    await E("Game.slot=3; Game.p=Save.load(3); Engine.replace(World); World.load(Game.p.screen,Game.p.x,Game.p.y,Game.p.dir); 1")
    await q.settle(); say('reload', await q.st(), await E("[Game.p.flags.pedra7, Game.p.abilities.patinar, World.map[2][11]]"))
    await q.shot('/tmp/qa7_trono.png')
    await E("QA.choiceQ=[0]"); await q.talk(11, 5); await q.settle(); say('escorregar', await q.st())
    await q.goto({'edge': 'e'}); say('13 grutas', await q.st())
    await q.shot('/tmp/qa7_grutas.png')
    await q.goto({'edge': 'w'}); say('13b volta', await q.st())
    await q.goto({'edge': 'e'}); say('13c', await q.st())
    LOG.extend(await E("QA.log"))
    # alcance com patins (teleporte só para checar caminho)
    await E("World.load('picos:0,0',0,6,'right')"); await q.settle(); say('lago entrada c/ patins', await E("QA.path({adj:[9,3]})"))
    await E("World.load('picos:2,1',11,0,'down')"); await q.settle(); say('gruta eco c/ patins', await E("QA.path({adj:[11,8],from:[0,-1]})"), await E("QA.path({adj:[5,3]})"))
    await q.dump('/tmp/qa_after_r7.json')
    json.dump(LOG, open('/tmp/qa_r7_log.json', 'w'), ensure_ascii=False, indent=0)
    say('NOTES', q.notes); say('ERRS', q.errs[:20])
    await q.close()

asyncio.run(main())
