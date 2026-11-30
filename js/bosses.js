// Comportamentos dos chefes. Cada função recebe (cena de batalha, inimigo) e executa o turno do chefe.
(function () {
  const wait = s => new Promise(r => Tween.wait(s, r));
  const B = {};

  // Javali Resmungão: avisa a investida; se você defender, ele bate no escudo e fica tonto.
  B.boss_javali = async (sc, e) => {
    const phase = e.turns % 3;
    if (e.charging) {
      e.charging = false;
      await sc.say('O Javali correu com tudo!');
      if (sc.hero.defending) {
        if (sc.enemyAttackAnim) { sc.enemyAttackAnim(e, 'investida', 0.3); await wait(0.3); }
        else { Tween.to(e, { lunge: 1 }, 0.2, 'inQuad'); await wait(0.22); }
        Audio.sfx('block'); Engine.shake = 10;
        if (sc.endEnemyAnim) { sc.endEnemyAnim(e); sc.ringFx(sc.heroPos().x, sc.heroPos().y - 40, '#8ad8ff', 0.35, 34); } else Tween.to(e, { lunge: 0 }, 0.3);
        sc.num(sc.heroPos().x, sc.heroPos().y - 60, 'BONK!', '#8ad8ff');
        e.stunned = 1;
        await sc.say('Ele bateu no escudo e ficou tonto! Ataque agora!');
      } else await sc.enemyHit(e, 2.3, 'INVESTIDA');
      return;
    }
    if (phase === 0) { e.charging = true; Audio.sfx('magic'); await sc.say('Javali: "Grrr! Vou correr!" Defenda!'); return; }
    await sc.enemyHit(e, 1);
  };

  // Cogumelão: com metade da vida se divide em 3. Só o de chapéu brilhante é de verdade.
  B.boss_cogumelao = async (sc, e) => {
    if (!e.split && e.hp <= e.maxhp * 0.5) {
      e.split = true;
      await sc.say('O Cogumelão se dividiu em três!');
      Audio.sfx('magic'); sc.poof(e, ['#ff8ac8', '#ffffff', '#c84a5a']);
      e.removed = true; e.dead = true;
      const real = sc.makeEnemy('cogumelinho', e.lvl, 0);
      Object.assign(real, { maxhp: e.maxhp, hp: e.hp, boss: true, shiny: true, ai: ['boss_cogumelinho'], name: 'Cogumelão', xp: 0, coins: 0, x: e.x });
      const decoys = [1, 2].map(i => { const d = sc.makeEnemy('cogumelinho', e.lvl, i); Object.assign(d, { decoy: true, hp: 1, maxhp: 1, atk: Math.round(d.atk * 0.6), x: e.x, xp: 0, coins: 0 }); return d; });
      const order = [decoys[0], real, decoys[1]].sort(() => Math.random() - 0.5);
      sc.enemies.push(...order); sc.layout();
      order.forEach(o => { o.x = e.x; Tween.to(o, { x: o.tx }, 0.4, 'outBack'); });
      await wait(0.5);
      await sc.say('Só o de chapéu brilhante é o verdadeiro!');
      return;
    }
    if (e.turns % 4 === 0) { await sc.say('O Cogumelão soltou esporos!'); if (Math.random() < 0.5 && !sc.hero.sleep) { sc.hero.sleep = 1; await sc.say('Você ficou com sono...'); return; } }
    await sc.enemyHit(e, 1);
  };
  B.boss_cogumelinho = async (sc, e) => {
    const decoys = sc.alive().filter(o => o.decoy);
    if (e.turns % 3 === 0 && decoys.length < 2) {
      await sc.say('Novos cogumelos de mentira apareceram!');
      for (let i = decoys.length; i < 2; i++) { const d = sc.makeEnemy('cogumelinho', e.lvl, i + 1); Object.assign(d, { decoy: true, hp: 1, maxhp: 1, atk: Math.round(d.atk * 0.6), xp: 0, coins: 0, x: Engine.W + 40 }); sc.enemies.push(d); }
      // embaralha
      const live = sc.enemies.filter(o => !o.removed && !o.dead);
      const others = sc.enemies.filter(o => o.removed || o.dead);
      live.sort(() => Math.random() - 0.5);
      sc.enemies = others.concat(live); sc.layout(); live.forEach(o => Tween.to(o, { x: o.tx }, 0.4));
      await wait(0.45); return;
    }
    if (e.turns % 2 === 0) {
      const live = sc.alive(); if (live.length > 1) {
        await sc.say('Os cogumelos trocaram de lugar!');
        const xs = live.map(o => o.tx); xs.push(xs.shift()); live.forEach((o, i) => { o.tx = xs[i]; Tween.to(o, { x: o.tx }, 0.35); }); await wait(0.4);
      }
    }
    await sc.enemyHit(e, 1);
  };

  // Rei Pinça (região 3): carapaça fechada recebe pouco dano; abre quando ergue as garras.
  B.boss_pinca = async (sc, e) => {
    if (e.charging) { e.charging = false; e.shell = false; await sc.enemyHit(e, 2.2, 'PINÇADA'); e.shell = true; return; }
    if (e.turns % 3 === 0) { e.charging = true; e.shell = false; await sc.say('O Rei Pinça ergueu as garras! A carapaça abriu!'); return; }
    e.shell = true; await sc.enemyHit(e, 1);
  };

  window.Bosses = B;
})();
