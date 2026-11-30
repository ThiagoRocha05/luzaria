# Biblioteca de QA (regiões 8-10, copiada da 5-7): joga de verdade por teclado com turbo de frames.
import asyncio, json, os
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file://' + os.path.join(ROOT, 'index.html')

HELPERS = r"""
(() => {
 if (window.QA) return 'ja';
 const QA = window.QA = { log: [], choiceQ: [], forceLose: false, errs: [] };
 const od = UI.dialog, oc = UI.choice, og = UI.gotItem;
 UI.dialog = (s, t, o) => { QA.log.push(['D', World.scr ? World.scr.id : '', s || '', UI.fmt(t)]); return od(s, t, o); };
 UI.gotItem = (t, i, c, s) => { QA.log.push(['G', World.scr ? World.scr.id : '', t, s || '']); return og(t, i, c, s); };
 UI.choice = (p, o, x) => { QA.log.push(['C', World.scr ? World.scr.id : '', p, o.map(a => a.label).join(' / ')]); if (QA.choiceQ.length) { const v = QA.choiceQ.shift(); if (v != null) return Promise.resolve(v); } return oc(p, o, x); };
 ['shop', 'forge'].forEach(k => { const o = Menu[k]; Menu[k] = (...a) => { QA.menu = true; QA.log.push(['M', World.scr.id, k, '']); return o(...a).finally(() => { QA.menu = false; }); }; });
 QA.top = () => { const t = Engine.top(); if (t === World) return 'world'; if (QA.menu) return 'other'; if (t && t.enemies) return 'battle'; if (t && t.overlay) return 'overlay'; return 'other'; };
 QA.idle = () => Engine.top() === World && !World.busy && !World.transition && !World.fade && !World.spiral && !World.player.moving && !World.player.slide;
 QA.st = () => ({ scr: World.scr && World.scr.id, x: World.player.x, y: World.player.y, top: QA.top(), busy: World.busy, idle: QA.idle(), lvl: Game.p.level, hp: Game.p.hp });
 const D = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };
 // simula um passo como World.tryMove (inclui gelo e pulo); retorna [x,y] | 'exit' | null
 QA.sim = (x, y, d, P) => {
   const [dx, dy] = D[d]; let nx = x + dx, ny = y + dy;
   const out = (a, b) => a < 0 || b < 0 || a >= 24 || b >= 13;
   if (out(nx, ny)) return 'exit';
   const ch = World.tileAt(nx, ny);
   if ((ch === 'h' || ch === 'g') && P.abilities.pular) { const lx = nx + dx, ly = ny + dy; const land = World.tileAt(lx, ly); if (land !== null && !World.blocked(lx, ly) && land !== 'g' && land !== 'h') return [lx, ly]; }
   const e = World.entAt(nx, ny, o => o.solid && !o.dead);
   if (e) return null;
   if (World.blocked(nx, ny)) return null;
   // gelo
   let cx = nx, cy = ny, guard = 0;
   while (World.tileAt(cx, cy) === 'i' && !P.abilities.patinar && guard++ < 40) {
     const ax = cx + dx, ay = cy + dy;
     if (out(ax, ay)) return 'exit';
     if (World.blocked(ax, ay)) break;
     cx = ax; cy = ay;
   }
   return [cx, cy];
 };
 QA.warpAt = (x, y) => (World.scr.warps || []).some(w => w.x === x && w.y === y);
 // BFS: alvo {x,y} | {edge:'n|s|e|w'} | {adj:[x,y]} (parar ao lado, virado)
 QA.path = (goal, avoidWarps = true, from = null) => {
   const P = Game.p, sx = from ? from[0] : World.player.x, sy = from ? from[1] : World.player.y;
   const key = (x, y) => x + ',' + y; const prev = {}; prev[key(sx, sy)] = null;
   const q = [[sx, sy]]; const edgeDir = { n: 'u', s: 'd', e: 'r', w: 'l' };
   const isGoal = (x, y) => goal.edge ? false : goal.adj ? (Math.abs(x - goal.adj[0]) + Math.abs(y - goal.adj[1]) === 1 && (goal.from ? (x - goal.adj[0] === goal.from[0] && y - goal.adj[1] === goal.from[1]) : true)) : (x === goal.x && y === goal.y);
   const build = (k, last) => { const out = []; while (prev[k]) { out.unshift(prev[k][1]); k = prev[k][0]; } if (last) out.push(last); return out.join(''); };
   if (isGoal(sx, sy)) return '';
   while (q.length) {
     const [x, y] = q.shift();
     for (const d of 'udlr') {
       const r = QA.sim(x, y, d, P);
       if (r === 'exit') { if (goal.edge && edgeDir[goal.edge] === d) return build(key(x, y), d); continue; }
       if (!r) continue;
       const [nx, ny] = r; const k = key(nx, ny);
       if (k in prev) continue;
       const isTgt = !goal.edge && !goal.adj && nx === goal.x && ny === goal.y;
       if (avoidWarps && QA.warpAt(nx, ny) && !isTgt) continue;
       prev[k] = [key(x, y), d];
       if (isGoal(nx, ny)) return build(k);
       q.push([nx, ny]);
     }
   }
   return null;
 };
 // turbo: frames extras por tick
 QA.turbo = n => { if (QA._tid) clearInterval(QA._tid); if (n > 0) QA._tid = setInterval(() => { for (let i = 0; i < n; i++) Engine.update(); }, 16); };
 QA.key = (code, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code }));
 const ou = Engine.update;
 Engine.update = function () { ou.call(Engine); const r = QA.rel; if (!r) return; r.n++; const p = World.player;
   if (Engine.top() !== World || World.busy || (World.scr && World.scr.id !== r.scr) || p.x !== r.x || p.y !== r.y || p.moving || World.transition || r.n >= 4) { QA.key(r.code, false); QA.rel = null; } };
 // sequência executada quadro a quadro (como uma criança segurando o direcional)
 QA.seq = [];
 const ou2 = Engine.update;
 Engine.update = function () { ou2.call(Engine); if (!QA.seq.length || QA.rel || Engine.top() !== World || World.busy || World.player.moving || World.player.slide || World.transition) return;
   const a = QA.seq.shift(); if (a === 'Z') { QA.key('KeyZ', true); QA.key('KeyZ', false); return; }
   QA.press({ u: 'ArrowUp', d: 'ArrowDown', l: 'ArrowLeft', r: 'ArrowRight' }[a]); };
 QA.press = code => { QA.rel = { code, scr: World.scr.id, x: World.player.x, y: World.player.y, n: 0 }; QA.key(code, true); };
 return 'ok';
})()
"""

def setup_js(level, flags, abilities, extra=''):
    return f"""
Audio.unlock(); Game.settings.voice=false; Game.settings.music=false; Game.slot=3;
Game.p=Game.newPlayer({{skin:1,hairColor:3,cloth:4,hair:'trancas',eyes:1}},'menina','Luna');
const P=Game.p; P.level={level}; P.hearts=4; P.coins=400; P.crystals=6; P.bag={{maca:3,pao:3,antidoto:2,pocao:1}};
for (const f of {json.dumps(flags)}) P.flags[f]=true;
for (const a of {json.dumps(abilities)}) P.abilities[a]=true;
P.skills=Object.keys(Data.SKILLS).filter(k=>Data.SKILLS[k].lvl<=P.level).sort((a,b)=>Data.SKILLS[a].lvl-Data.SKILLS[b].lvl);
P.skillSlots=P.skills.slice(0,4);
const M=Data.makeEquip;
P.equip.arma=M('arma','prata',{{type:'espada',name:'Espada de Folha-Prata',ability:'cortar',unique:true,rarity:3,elem:'planta'}});
P.equip.elmo=M('elmo','prata',{{name:'Elmo-Lanterna',ability:'luz',unique:true,rarity:3}});
P.equip.braceletes=M('braceletes','prata',{{name:'Braceletes de Concha',ability:'empurrar',unique:true,rarity:3,elem:'agua'}});
P.equip.peitoral=M('peitoral','prata',{{rarity:2}}); P.equip.botas=M('botas','prata',{{rarity:2}}); P.equip.escudo=M('escudo','prata',{{rarity:2}});
P.inv=Object.values(P.equip).slice();
P.hp=Game.stats().maxhp; P.auto=true;
{extra}
'ok'"""


class QA:
    def __init__(self):
        self.errs = []
        self.notes = []

    async def start(self, turbo=5):
        self.pw = await async_playwright().start()
        self.b = await self.pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'])
        self.pg = await self.b.new_page(viewport={'width': 1152, 'height': 648})
        self.pg.on('pageerror', lambda e: self.errs.append('PAGEERROR ' + str(e)))
        self.pg.on('console', lambda m: self.errs.append(m.type + ': ' + m.text) if m.type in ('error', 'warning') else None)
        await self.pg.goto(URL)
        await self.pg.wait_for_timeout(700)
        self.turbo_n = turbo

    async def boot(self, setup):
        await self.ev(setup)
        await self.ev(HELPERS)
        await self.ev(f"QA.turbo({self.turbo_n})")

    async def reload(self):
        await self.ev("QA.turbo(0)")
        await self.pg.reload(); await self.pg.wait_for_timeout(800)
        await self.ev(HELPERS)
        await self.ev(f"QA.turbo({self.turbo_n})")

    async def ev(self, js):
        return await self.pg.evaluate(js)

    async def st(self):
        return await self.ev("QA.st()")

    async def wait(self, ms):
        await self.pg.wait_for_timeout(ms)

    async def tap(self, code):
        await self.ev(f"QA.key('{code}',true)"); await self.wait(40); await self.ev(f"QA.key('{code}',false)")

    async def settle(self, maxms=60000, quiet=False):
        """Resolve diálogos/batalhas até o mundo ficar livre."""
        t = 0; battles = 0
        while t < maxms:
            s = await self.ev("({top:QA.top(), idle:QA.idle(), fl:QA.forceLose})")
            if s['top'] == 'world' and s['idle']:
                await self.wait(60)
                s2 = await self.ev("({top:QA.top(), idle:QA.idle()})")
                if s2['top'] == 'world' and s2['idle']:
                    return battles
            if s['top'] == 'battle':
                await self.ev("Engine.top().auto=true; if (QA.forceLose) { Game.p.hp=Math.min(Game.p.hp,1); delete Game.p.bag.pena; }")
                await self.wait(120); t += 120
                if not hasattr(self, '_inb') or not self._inb: battles += 1
                self._inb = True
                continue
            self._inb = False
            if s['top'] == 'overlay':
                await self.tap('KeyZ'); await self.wait(60); t += 100; continue
            if s['top'] == 'other':
                # menu/loja: sai com B
                await self.tap('KeyX'); await self.wait(100); t += 140; continue
            await self.wait(50); t += 50
        self.notes.append('settle timeout ' + json.dumps(await self.st()))
        return battles

    async def step(self, d):
        code = {'u': 'ArrowUp', 'd': 'ArrowDown', 'l': 'ArrowLeft', 'r': 'ArrowRight'}[d]
        await self.ev(f"QA.press('{code}')")
        t = 0
        while t < 3000:
            await self.wait(25); t += 25
            if await self.ev("!QA.rel"): break
        await self.settle()
        return await self.st()

    async def face(self, d):
        # vira sem andar (precisa de algo sólido na frente)
        await self.step(d)

    async def goto(self, goal, tries=30, avoid=True):
        """goal: dict {x,y} | {edge} | {adj:[x,y], from:[dx,dy]}"""
        start_scr = (await self.st())['scr']
        for _ in range(tries * 10):
            s = await self.st()
            if goal.get('edge') and s['scr'] != start_scr:
                return True
            if 'x' in goal and (s['x'], s['y']) == (goal['x'], goal['y']):
                return True
            if goal.get('adj') and s['scr'] == start_scr:
                ax, ay = goal['adj']
                if abs(s['x'] - ax) + abs(s['y'] - ay) == 1 and (not goal.get('from') or (s['x'] - ax, s['y'] - ay) == tuple(goal['from'])):
                    return True
            if s['scr'] != start_scr and not goal.get('edge'):
                self.notes.append(f'goto saiu da tela {start_scr} -> {s["scr"]} buscando {goal}')
                return False
            p = await self.ev(f"QA.path({json.dumps(goal)}, {str(avoid).lower()})")
            if p is None:
                # talvez um inimigo bloqueando: espera e tenta
                await self.wait(400)
                p = await self.ev(f"QA.path({json.dumps(goal)}, {str(avoid).lower()})")
                if p is None:
                    self.notes.append(f'SEM CAMINHO em {s["scr"]} de {(s["x"], s["y"])} para {goal}')
                    return False
            if p == '':
                return True
            await self.step(p[0])
        self.notes.append(f'goto desistiu {goal} em {await self.st()}')
        return False

    async def talk(self, x, y, frm=None):
        g = {'adj': [x, y]}
        if frm: g['from'] = frm
        ok = await self.goto(g)
        s = await self.st()
        d = 'u' if s['y'] > y else 'd' if s['y'] < y else 'l' if s['x'] > x else 'r'
        await self.step(d)  # vira
        await self.tap('KeyZ'); await self.wait(80)
        await self.settle()
        return ok

    async def push(self, bx, by, d):
        dx, dy = {'u': (0, -1), 'd': (0, 1), 'l': (-1, 0), 'r': (1, 0)}[d]
        for _ in range(4):
            if not await self.ev(f"World.ents.some(e=>e.kind==='block'&&e.x==={bx}&&e.y==={by})"):
                self.notes.append(f'push: sem bloco em {(bx, by)}'); return False
            ok = await self.goto({'x': bx - dx, 'y': by - dy})
            if not ok: continue
            await self.step(d)
            await self.wait(150)
            if await self.ev(f"World.ents.some(e=>e.kind==='block'&&e.x==={bx+dx}&&e.y==={by+dy})") or await self.ev(f"!World.ents.some(e=>e.kind==='block'&&e.x==={bx}&&e.y==={by})"):
                return True
        info = await self.ev(f"JSON.stringify([World.tileAt({bx+dx},{by+dy}), World.entAt({bx+dx},{by+dy}) && World.entAt({bx+dx},{by+dy}).kind, World.player.x, World.player.y, World.ents.filter(e=>e.kind==='enemy').map(e=>[e.type,e.x,e.y])])")
        self.notes.append(f'push falhou {(bx, by, d)} {info}')
        return False

    async def shot(self, path):
        await self.pg.screenshot(path=path)

    async def dump(self, path):
        P = await self.ev("JSON.stringify(Game.p)")
        open(path, 'w').write(P)

    async def close(self):
        try: await self.ev("window.QA && QA.turbo(0)")
        except Exception: pass
        await self.b.close(); await self.pw.stop()


def setup_r8():
    """Estado de quem acaba de vencer os Picos (r7): nível 38, pedra1-7, tudo menos quebrar, equipamento de ouro."""
    flags = ['intro', 'pipoca'] + [f'pedra{i}' for i in range(1, 8)] + ['raposa_amiga', 'quest_pintinhos_done', 'lobinho_amigo', 'ieti_corajoso', 'gaivota_solta', 'avalanche', 'chuv_canta']
    abil = ['pular', 'cortar', 'luz', 'empurrar', 'refletir', 'fogo', 'patinar']
    return f"""
Audio.unlock(); Game.settings.voice=false; Game.settings.music=false; Game.slot=3;
Game.p=Game.newPlayer({{skin:1,hairColor:3,cloth:4,hair:'trancas',eyes:1}},'menina','Luna');
const P=Game.p; P.level=38; P.hearts=7; P.coins=900; P.crystals=4; P.kindness=12; P.bag={{maca:2,pao:4,antidoto:2,pocao:2,pena:1}};
for (const f of {json.dumps(flags)}) P.flags[f]=true;
for (const a of {json.dumps(abil)}) P.abilities[a]=true;
P.skills=[]; P.skillSlots=[];
Object.keys(Data.SKILLS).filter(k=>Data.SKILLS[k].lvl<=P.level).sort((a,b)=>Data.SKILLS[a].lvl-Data.SKILLS[b].lvl).forEach(k=>Game.learnSkill(k));
const M=Data.makeEquip;
P.equip.arma=M('arma','ouro',{{type:'espada',rarity:3,elem:'fogo'}});
P.equip.elmo=M('elmo','ouro',{{rarity:2}});
P.equip.peitoral=M('peitoral','ouro',{{name:'Peitoral de Magma',elem:'fogo',ability:'fogo',unique:true,rarity:3}});
P.equip.braceletes=M('braceletes','ouro',{{rarity:2}});
P.equip.botas=M('botas','cristal',{{name:'Botas de Gelo',ability:'patinar',unique:true,rarity:3,elem:'agua'}});
P.equip.escudo=M('escudo','ouro',{{name:'Escudo do Sol',ability:'refletir',unique:true,rarity:3,elem:'sol'}});
P.inv=Object.values(P.equip).slice();
P.hp=Game.stats().maxhp; P.auto=true;
P.respawn={{screen:'picos:4,0',x:15,y:6}};
Engine.replace(World); World.load('picos:4,0',21,6,'right');
'ok'"""

async def click(q, x, y):
    """toque (mouse) em coordenadas internas 384x216"""
    r = await q.ev("(()=>{const r=Engine.canvas.getBoundingClientRect();return [r.left,r.top,r.width/384]})()")
    await q.pg.mouse.click(r[0] + x * r[2], r[1] + y * r[2])

async def resume(q, path, screen=None, x=None, y=None):
    P = open(path).read()
    tail = f"World.load('{screen}',{x},{y},'down');" if screen else "World.load(Game.p.screen,Game.p.x,Game.p.y,Game.p.dir);"
    await q.ev(f"Audio.unlock(); Game.settings.voice=false; Game.settings.music=false; Game.slot=3; Game.p={P}; Game.p.auto=true; Engine.replace(World); {tail} 1")
    await q.ev(HELPERS); await q.ev(f"QA.turbo({q.turbo_n})")
    await q.settle()
