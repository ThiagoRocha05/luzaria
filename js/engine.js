// Núcleo: canvas, escala, loop, entrada (teclado + toque), cenas, save, voz.
(function () {
  const W = 384, H = 216;
  const canvas = document.getElementById('screen');
  const ctx = canvas.getContext('2d');
  canvas.width = W; canvas.height = H;
  ctx.imageSmoothingEnabled = false;

  function resize() {
    const vw = window.innerWidth, vh = window.innerHeight;
    const s = Math.min(vw / W, vh / H);
    canvas.style.width = Math.floor(W * s) + 'px';
    canvas.style.height = Math.floor(H * s) + 'px';
    Engine.scale = s;
  }

  // ---------- Entrada ----------
  const keys = {};
  const pressed = {};
  const KEYMAP = {
    ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
    KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right',
    KeyZ: 'a', Space: 'a', Enter: 'a', KeyX: 'b', Escape: 'b', Backspace: 'b', KeyC: 'menu', KeyM: 'menu',
  };
  window.addEventListener('keydown', e => {
    const k = KEYMAP[e.code]; if (!k) return;
    if (!keys[k]) pressed[k] = true;
    keys[k] = true; e.preventDefault();
    Audio.unlock();
  });
  window.addEventListener('keyup', e => { const k = KEYMAP[e.code]; if (k) keys[k] = false; });

  // Toque: d-pad virtual flutuante à esquerda, botões A/B à direita, toques diretos em UI.
  const touches = {}; // id -> {x,y,startX,startY,role}
  let taps = [];       // toques na tela em coordenadas internas, consumidos pelas cenas
  const pad = { active: false, cx: 0, cy: 0, dx: 0, dy: 0 };
  function toInternal(t) {
    const r = canvas.getBoundingClientRect();
    return { x: (t.clientX - r.left) / r.width * W, y: (t.clientY - r.top) / r.height * H };
  }
  function onStart(e) {
    Audio.unlock();
    for (const t of e.changedTouches) {
      const p = toInternal(t);
      const role = Engine.touchRole(p);
      touches[t.identifier] = { ...p, sx: p.x, sy: p.y, role, time: performance.now() };
      if (role === 'pad') { pad.active = true; pad.cx = p.x; pad.cy = p.y; pad.dx = 0; pad.dy = 0; }
      else if (role === 'a' || role === 'b' || role === 'menu') { pressed[role] = true; keys[role] = true; }
      else taps.push(p);
    }
    e.preventDefault();
  }
  function onMove(e) {
    for (const t of e.changedTouches) {
      const o = touches[t.identifier]; if (!o) continue;
      const p = toInternal(t); o.x = p.x; o.y = p.y;
      if (o.role === 'pad') { pad.dx = p.x - pad.cx; pad.dy = p.y - pad.cy; }
    }
    e.preventDefault();
  }
  function onEnd(e) {
    for (const t of e.changedTouches) {
      const o = touches[t.identifier]; if (!o) continue;
      if (o.role === 'pad') { pad.active = false; pad.dx = pad.dy = 0; }
      else if (o.role === 'a' || o.role === 'b' || o.role === 'menu') keys[o.role] = false;
      delete touches[t.identifier];
    }
    e.preventDefault();
  }
  canvas.addEventListener('touchstart', onStart, { passive: false });
  canvas.addEventListener('touchmove', onMove, { passive: false });
  canvas.addEventListener('touchend', onEnd, { passive: false });
  canvas.addEventListener('touchcancel', onEnd, { passive: false });
  // Mouse vira toque (para testar no PC)
  let mouseDown = false;
  canvas.addEventListener('mousedown', e => { mouseDown = true; onStart({ changedTouches: [{ identifier: 'm', clientX: e.clientX, clientY: e.clientY }], preventDefault() {} }); });
  window.addEventListener('mousemove', e => { if (mouseDown) onMove({ changedTouches: [{ identifier: 'm', clientX: e.clientX, clientY: e.clientY }], preventDefault() {} }); });
  window.addEventListener('mouseup', e => { if (mouseDown) { mouseDown = false; onEnd({ changedTouches: [{ identifier: 'm', clientX: e.clientX, clientY: e.clientY }], preventDefault() {} }); } });

  const Input = {
    held: k => {
      if (keys[k]) return true;
      if (pad.active) {
        const d = 6;
        if (k === 'left') return pad.dx < -d && Math.abs(pad.dx) >= Math.abs(pad.dy) * 0.7;
        if (k === 'right') return pad.dx > d && Math.abs(pad.dx) >= Math.abs(pad.dy) * 0.7;
        if (k === 'up') return pad.dy < -d && Math.abs(pad.dy) >= Math.abs(pad.dx) * 0.7;
        if (k === 'down') return pad.dy > d && Math.abs(pad.dy) >= Math.abs(pad.dx) * 0.7;
      }
      return false;
    },
    pressed: k => !!pressed[k],
    consume: k => { pressed[k] = false; },
    taps: () => taps,
    takeTap(rect) { // retorna true e consome se algum toque caiu no retângulo (área mínima de 44 px reais)
      const m = 44 / (Engine.scale || 1);
      let { x, y, w, h } = rect;
      if (w < m) { x -= (m - w) / 2; w = m; }
      if (h < m) { y -= (m - h) / 2; h = m; }
      for (let i = 0; i < taps.length; i++) {
        const t = taps[i];
        if (t.x >= x && t.x < x + w && t.y >= y && t.y < y + h) { taps.splice(i, 1); return true; }
      }
      return false;
    },
    anyTap() { if (taps.length) { taps.length = 0; return true; } return false; },
    pad,
    usingTouch: false,
  };
  window.addEventListener('touchstart', () => { Input.usingTouch = true; }, { once: true });

  // ---------- Save ----------
  const Save = {
    key: i => 'guardias_save_' + i,
    bakKey: i => 'guardias_save_' + i + '_bak',
    parse(raw) { if (!raw) return null; try { const d = JSON.parse(raw); return d && typeof d === 'object' && d.look ? d : null; } catch (e) { return null; } },
    // lê a principal; se faltar ou estiver corrompida, usa a reserva
    load(i) {
      let raw = null, bak = null;
      try { raw = localStorage.getItem(this.key(i)); bak = localStorage.getItem(this.bakKey(i)); } catch (e) { return null; }
      const d = this.parse(raw) || this.parse(bak);
      return d ? this.fix(d) : null;
    },
    // conserta saves antigos: P.equip aponta para o mesmo objeto de P.inv (por uid)
    fix(P) {
      if (!P || typeof P !== 'object') return P;
      P.inv = Array.isArray(P.inv) ? P.inv.filter(it => it && typeof it === 'object') : [];
      P.equip = P.equip || {}; P.flags = P.flags || {}; P.album = P.album || {}; P.losses = P.losses || {};
      P.bag = P.bag || {}; P.keys = P.keys || {}; P.abilities = P.abilities || {}; P.skills = P.skills || []; P.skillSlots = P.skillSlots || [];
      P.coins = P.coins || 0; P.crystals = P.crystals || 0;
      const byUid = {}; P.inv.forEach(it => { if (it.uid && !byUid[it.uid]) byUid[it.uid] = it; });
      for (const s of ['arma', 'elmo', 'peitoral', 'braceletes', 'botas', 'escudo']) {
        const it = P.equip[s];
        if (!it) { P.equip[s] = null; continue; }
        if (it.uid && byUid[it.uid]) P.equip[s] = byUid[it.uid];
        else { if (!it.uid) it.uid = 'e' + Date.now().toString(36) + s; P.inv.push(it); byUid[it.uid] = it; }
      }
      return P;
    },
    failT: 0,
    // grava na reserva e depois na principal; avisa se não deu
    write(i, data) {
      let json;
      try { json = JSON.stringify(data); } catch (e) { this.fail(); return false; }
      try { localStorage.setItem(this.bakKey(i), json); } catch (e) {}
      try { localStorage.setItem(this.key(i), json); return true; } catch (e) { this.fail(); return false; }
    },
    fail() {
      const now = Date.now(); if (now - this.failT < 20000) return; this.failT = now;
      if (window.UI && UI.toast) UI.toast('Não deu para salvar! Libere espaço.', UI.icon ? UI.icon('salvar') : null, '#e85a5a');
    },
    erase(i) { try { localStorage.removeItem(this.key(i)); localStorage.removeItem(this.bakKey(i)); } catch (e) {} },
    persist() { try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) {} },
    exportCode(data) { try { return 'LUZ1' + btoa(unescape(encodeURIComponent(JSON.stringify(data)))); } catch (e) { return ''; } },
    importCode(code) { try { code = (code || '').trim(); if (!code.startsWith('LUZ1')) return null; const d = JSON.parse(decodeURIComponent(escape(atob(code.slice(4))))); return d && d.look && d.name ? this.fix(d) : null; } catch (e) { return null; } },
    async copy(text) { try { await navigator.clipboard.writeText(text); return true; } catch (e) { window.prompt('Copie o código abaixo:', text); return false; } },
    settings() { try { return JSON.parse(localStorage.getItem('guardias_settings')) || {}; } catch (e) { return {}; } },
    writeSettings(s) { try { localStorage.setItem('guardias_settings', JSON.stringify(s)); } catch (e) {} },
  };

  Save.persist();

  // ---------- Voz ----------
  // Modos: 'off' (desligada), 'falas' (só diálogos e escolhas, padrão), 'tudo'.
  // Regra de "fala" no modo 'falas': Voice.say(texto, pitch, prio)
  //  - prio === 'fala' ou pitch definido (UI.dialog sempre passa pitch);
  //  - texto de escolha (UI.choice monta "pergunta. A, ou, B");
  //  - fora do mundo (título, espelho, nome), onde não há batalha nem avisos.
  // Chamadas sem pitch durante o jogo (batalha, "Você ganhou!") são avisos: só no modo 'tudo'.
  const VOICE_PREFS = [
    [/luciana/i, 100], [/francisca.*(online|natural)/i, 98], [/thalita.*(online|natural)/i, 97],
    [/(online|natural).*(francisca|thalita)/i, 97], [/google.*portugu[eê]s.*brasil/i, 92],
    [/francisca/i, 88], [/thalita/i, 86], [/fernanda/i, 82], [/vit[oó]ria/i, 78], [/raquel|camila/i, 76],
    [/maria/i, 62], [/female|feminin/i, 55],
  ];
  function scoreVoice(v) {
    let sc = /pt[-_]BR/i.test(v.lang) ? 40 : /^pt/i.test(v.lang) ? 10 : -1000;
    for (const [re, n] of VOICE_PREFS) if (re.test(v.name)) { sc += n; break; }
    if (/espeak|compact|robot/i.test(v.name)) sc -= 60;
    if (/(online|natural|neural|premium|enhanced)/i.test(v.name)) sc += 6;
    return sc;
  }
  function cleanText(t) {
    return String(t)
      .replace(/[←-⇿⌀-⏿■-➿⬀-⯿•✓✔]/g, ' ')
      .replace(/[\u{1F000}-\u{1FAFF}]/gu, ' ')
      .replace(/\.{2,}|…/g, ', ')
      .replace(/\+(\d)/g, 'mais $1')
      .replace(/\bx(\d+)\b/gi, '$1 vezes')
      .replace(/[()\[\]{}]/g, ', ')
      .replace(/[*_#~^|<>\\/=@$`"]/g, ' ')
      .replace(/(^|\s)-+(\s|$)/g, ', ')
      .replace(/([!?])[!?]+/g, '$1')
      .replace(/\s*\n+\s*/g, '. ')
      .replace(/\s*([,.!?])(\s*[,.])+/g, '$1')
      .replace(/\s{2,}/g, ' ').trim()
      .replace(/^[,.\s]+/, '').replace(/[,\s]+$/, '');
  }
  const Voice = {
    enabled: true,
    voice: null,
    rate: 1, pitchBase: 1,
    lastKey: '', lastAt: 0, speaking: 0, _poll: null,
    get mode() {
      const s = window.Game && Game.settings;
      if (!s) return this.enabled ? 'falas' : 'off';
      if (s.voice === false) return 'off';
      return s.voiceMode && s.voiceMode !== 'off' ? s.voiceMode : 'falas';
    },
    set mode(m) {
      if (!['off', 'falas', 'tudo'].includes(m)) m = 'falas';
      const s = window.Game && Game.settings;
      if (s) { s.voiceMode = m; s.voice = m !== 'off'; }
      this.enabled = m !== 'off';
      if (m === 'off') this.stop();
    },
    init() {
      if (!('speechSynthesis' in window)) { this.enabled = false; return; }
      const pick = () => {
        const vs = speechSynthesis.getVoices();
        let best = null, bs = -999;
        for (const v of vs) { const sc = scoreVoice(v); if (sc > bs) { bs = sc; best = v; } }
        this.voice = bs > -100 ? best : null;
        // ajuste por motor: vozes neurais soam bem a 1.0; Google/eSpeak ficam melhores um pouco mais lentas
        const n = this.voice ? this.voice.name : '';
        this.rate = /google/i.test(n) ? 0.95 : /espeak/i.test(n) ? 0.9 : /(online|natural|neural)/i.test(n) ? 1.0 : 0.97;
        this.pitchBase = /(online|natural|neural)/i.test(n) ? 1.0 : 1.03;
      };
      pick();
      if (speechSynthesis.addEventListener) speechSynthesis.addEventListener('voiceschanged', pick); else speechSynthesis.onvoiceschanged = pick;
    },
    isFala(text, pitch, prio) {
      if (prio === 'fala') return true;
      if (prio === 'aviso') return false;
      if (pitch !== undefined && pitch !== null) return true;
      if (/, ou, /.test(text)) return true;
      if (window.World && Engine.scenes.indexOf(window.World) < 0) return true;
      return false;
    },
    say(text, pitch, prio) {
      if (!this.enabled || !('speechSynthesis' in window) || text == null) return;
      const mode = this.mode;
      if (mode === 'off') return;
      if (mode === 'falas' && !this.isFala(String(text), pitch, prio)) return;
      const clean = cleanText(text);
      if (!/[a-zà-ú0-9]/i.test(clean)) return;
      // corta fala repetida (mesmo texto em menos de 8 s); letras soltas podem repetir
      const key = clean.toLowerCase().replace(/[^a-zà-ú0-9]/g, '');
      const now = performance.now();
      if (key.length > 2 && key === this.lastKey && now - this.lastAt < 8000) return;
      this.lastKey = key; this.lastAt = now;
      try {
        speechSynthesis.cancel();
        const p = pitch == null ? 1.1 : pitch;
        const vol = window.Audio && Audio.getVolume ? Audio.getVolume('voice') / 10 : 1;
        if (vol <= 0) return;
        // texto longo: divide em frases (evita corte do Chrome e dá pausas naturais)
        const parts = clean.length > 160 ? clean.match(/[^.!?]+[.!?]*/g) : [clean];
        for (const part of parts) {
          const u = new SpeechSynthesisUtterance(part.trim());
          u.lang = 'pt-BR'; if (this.voice) u.voice = this.voice;
          u.rate = this.rate;
          u.pitch = Math.max(0.7, Math.min(1.3, this.pitchBase + (p - 1.1) * 0.5));
          u.volume = vol;
          u.onstart = () => this._duck(true);
          u.onend = u.onerror = () => this._checkEnd();
          speechSynthesis.speak(u);
        }
        this._duck(true);
      } catch (e) {}
    },
    _duck(on) {
      if (window.Audio && Audio.duck) Audio.duck(on);
      if (on && !this._poll) {
        let quiet = 0;
        this._poll = setInterval(() => {
          let busy = false; try { busy = speechSynthesis.speaking || speechSynthesis.pending; } catch (e) {}
          quiet = busy ? 0 : quiet + 1;
          if (quiet >= 2) this._unduck();
        }, 250);
      }
    },
    _checkEnd() { setTimeout(() => { try { if (!speechSynthesis.speaking && !speechSynthesis.pending) this._unduck(); } catch (e) { this._unduck(); } }, 60); },
    _unduck() { if (this._poll) { clearInterval(this._poll); this._poll = null; } if (window.Audio && Audio.duck) Audio.duck(false); },
    stop() { try { speechSynthesis.cancel(); } catch (e) {} this._unduck(); },
  };

  // ---------- Cenas e loop ----------
  const Engine = {
    W, H, ctx, canvas, scale: 1, t: 0, frame: 0,
    scenes: [],
    touchRole: () => 'tap',
    push(s) { this.scenes.push(s); s.enter && s.enter(); },
    pop() { const s = this.scenes.pop(); s && s.exit && s.exit(); const top = this.top(); top && top.resume && top.resume(); return s; },
    replace(s) { while (this.scenes.length) this.pop(); this.push(s); },
    top() { return this.scenes[this.scenes.length - 1]; },
    shake: 0, flash: 0, flashColor: '#fff',
    start() {
      resize(); window.addEventListener('resize', resize);
      let last = performance.now(), acc = 0;
      const step = 1000 / 60;
      const loop = now => {
        acc += Math.min(100, now - last); last = now;
        try { while (acc >= step) { this.update(); acc -= step; } this.render(); } catch (e) { console.error('Erro no loop:', e); acc = 0; }
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    },
    update() {
      this.t += 1 / 60; this.frame++;
      const top = this.top();
      if (top) top.update(1 / 60);
      for (const k in pressed) pressed[k] = false;
      taps.length = 0;
      if (this.shake > 0) this.shake = Math.max(0, this.shake - 0.6);
      if (this.flash > 0) this.flash = Math.max(0, this.flash - 0.06);
      Tween.update(1 / 60);
    },
    render() {
      ctx.save();
      if (this.shake > 0) ctx.translate(Math.round((Math.random() - 0.5) * this.shake), Math.round((Math.random() - 0.5) * this.shake));
      // desenha cenas visíveis (as transparentes deixam ver as de baixo)
      let start = this.scenes.length - 1;
      while (start > 0 && this.scenes[start].overlay) start--;
      for (let i = start; i < this.scenes.length; i++) this.scenes[i].render(ctx);
      ctx.restore();
      if (this.flash > 0) { ctx.globalAlpha = Math.min(1, this.flash); ctx.fillStyle = this.flashColor; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
      Engine.drawTouchControls && Engine.drawTouchControls(ctx);
    },
  };

  // ---------- Tweens simples ----------
  const Tween = {
    list: [],
    to(obj, props, dur, ease = 'outQuad', done) {
      const from = {}; for (const k in props) from[k] = obj[k];
      this.list.push({ obj, from, props, dur, t: 0, ease, done });
    },
    wait(dur, done) { this.list.push({ obj: {}, from: {}, props: {}, dur, t: 0, ease: 'linear', done }); },
    update(dt) {
      for (let i = this.list.length - 1; i >= 0; i--) {
        const tw = this.list[i]; tw.t += dt;
        const p = Math.min(1, tw.t / tw.dur);
        const e = Ease[tw.ease](p);
        for (const k in tw.props) tw.obj[k] = tw.from[k] + (tw.props[k] - tw.from[k]) * e;
        if (p >= 1) { this.list.splice(i, 1); tw.done && tw.done(); }
      }
    },
  };
  const Ease = {
    linear: p => p, outQuad: p => 1 - (1 - p) * (1 - p), inQuad: p => p * p,
    outBack: p => { const c = 1.70158; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); },
    inOut: p => p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2,
  };

  // RNG com seed (para tiles e variações estáveis)
  function hash(x, y, s = 0) {
    let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
    h = (h ^ (h >>> 13)) * 1274126177; h = h ^ (h >>> 16);
    return (h >>> 0) / 4294967296;
  }

  window.Engine = Engine; window.Input = Input; window.Save = Save; window.Voice = Voice;
  window.Tween = Tween; window.Ease = Ease; window.hash = hash;
})();
