import asyncio, os, json
from playwright.async_api import async_playwright
JS = r"""
(() => {
 const out=[]; const S=SCREENS; const SOL=Tiles.SOLID;
 const ents='CSFBbIL_KRuMZ*$';
 const ids=Object.keys(S).filter(id=>/^(floresta|raizes|pantano|toca|costa|farol|casa_gugu|toca_nozinho|casa_porto)/.test(id));
 const walk=(s,x,y)=>{ const r=s.map[y]; if(!r) return false; const c=r[x]; if(c===undefined) return false; if(SOL.has(c)) return false; if('CSFBbILKRMZ*'.includes(c)) return false; return true; };
 for(const id of ids){ const s=S[id];
   if(s.map.length!==13||s.map.some(r=>r.length!==24)) out.push('SIZE '+id);
   for(const [d,dx,dy] of [['n',0,-1],['s',0,1],['w',-1,0],['e',1,0]]){
     const cells=[]; for(let i=0;i<(dx?13:24);i++){ const x=dx?(dx<0?0:23):i, y=dx?i:(dy<0?0:12); if(walk(s,x,y)) cells.push(i);} 
     if(!cells.length) continue;
     const [a,c]=id.split(':'); const [X,Y]=c.split(',').map(Number);
     const nid=(s.exits&&s.exits[d])||`${a}:${X+dx},${Y+dy}`;
     const n=S[nid];
     if(!n){ out.push(`OPEN-EDGE-NO-NEIGHBOR ${id} ${d} cells=${cells} -> ${nid}`); continue; }
     const bad=cells.filter(i=>{ const x=dx?(dx<0?23:0):i, y=dx?i:(dy<0?12:0); return !walk(n,x,y); });
     if(bad.length) out.push(`EDGE-MISMATCH ${id} ${d} -> ${nid} cells landing blocked: ${bad}`);
     // reverse
     const rd={n:'s',s:'n',w:'e',e:'w'}[d]; const [a2,c2]=nid.split(':'); const [X2,Y2]=c2.split(',').map(Number);
     const back=(n.exits&&n.exits[rd])||`${a2}:${X2-dx},${Y2-dy}`;
     if(back!==id) out.push(`NONRECIPROCAL ${id} ${d}-> ${nid}, back goes ${back}`);
   }
   for(const w of (s.warps||[])){ const t=S[w.to]; if(!t){out.push('WARP-NOSCREEN '+id+' '+w.to);continue;} if(!walk(t,w.tx,w.ty)) out.push(`WARP-LAND-SOLID ${id}(${w.x},${w.y}) -> ${w.to}(${w.tx},${w.ty}) '${t.map[w.ty][w.tx]}'`); if((t.warps||[]).some(v=>v.x===w.tx&&v.y===w.ty)) out.push('WARP-LANDS-ON-WARP '+id);}
   for(const k in (s.at||{})){ const [x,y]=k.split(',').map(Number); const ch=s.map[y][x]; const a=s.at[k]; if((a.loot||a.big)&&ch!=='C'&&ch!=='K') out.push(`AT-LOOT-NOT-CHEST ${id} ${k} '${ch}'`); if(a.item&&ch!=='$') out.push(`AT-ITEM-NOT-$ ${id} ${k} '${ch}'`); if(a.text&&ch!=='S') out.push(`AT-TEXT-NOT-SIGN ${id} ${k} '${ch}'`); if(a.lit!==undefined&&ch!=='R') out.push(`AT-LIT-NOT-TORCH ${id} ${k} '${ch}'`); if(a.blockOnly&&ch!=='_') out.push(`AT-BLOCKONLY ${id} ${k} '${ch}'`);}
   for(const e of (s.enemies||[])){ const ch=s.map[e.y][e.x]; if(SOL.has(ch)||'CSFBbILKRMZ*'.includes(ch)) out.push(`ENEMY-IN-SOLID ${id} ${e.type} (${e.x},${e.y}) '${ch}'`);}
   for(const n of (s.npcs||[])){ const ch=s.map[n.y][n.x]; if(SOL.has(ch)) out.push(`NPC-IN-SOLID ${id} ${n.id} (${n.x},${n.y}) '${ch}'`);}
   for(const t of (s.triggers||[])) for(let y=t.y;y<t.y+(t.h||1);y++){} 
 }
 return out.join('\n');
})()
"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--allow-file-access-from-files'])
    pg=await b.new_page(); errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: errs.append(m.type+': '+m.text) if m.type in('error','warning') else None)
    await pg.goto('file://'+os.path.abspath('index.html')); await pg.wait_for_timeout(800)
    print(await pg.evaluate(JS)); print('ERRS',errs); await b.close()
asyncio.run(main())
