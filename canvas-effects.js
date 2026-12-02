/* canvas-effects.js — FX (full-screen background scenes) and Cake (candles + finger cutting) */
const FX = (() => {
  const TAU = Math.PI * 2, R = (a, b) => a + Math.random() * (b - a), PICK = a => a[(Math.random() * a.length) | 0];
  const PAL = ['#ff4d8d', '#ffd700', '#7ad7ff', '#b388ff', '#6bffb0', '#ff9a4d'];
  let cv, ctx, W = 0, H = 0, scene = null, last = 0, glow, stars = [];

  function mkGlow() {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,225,120,.85)'); gr.addColorStop(1, 'rgba(255,200,60,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return c;
  }
  function resize() {
    const d = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    stars = Array.from({ length: Math.round(W * H / 5000) }, () => ({ x: R(0, W), y: R(0, H), r: R(.3, 1.4), p: R(0, TAU), s: R(.5, 2) }));
    if (scene && scene.resize) scene.resize();
  }
  const bgGrad = (a, b, al = 1, ax = 0) => {
    const g = ctx.createLinearGradient(0, 0, W * ax, H); g.addColorStop(0, a); g.addColorStop(1, b);
    ctx.globalAlpha = al; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
  };
  function drawStars(t, a = 1) {
    ctx.fillStyle = '#fff';
    for (const s of stars) { ctx.globalAlpha = a * (.3 + .7 * Math.abs(Math.sin(t * s.s + s.p))); ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 1;
  }
  const setScene = s => { scene = s; s.t = 0; s.init(); };

  /* ---------- balloons (shared) ---------- */
  const newBalloon = y => { const r = R(26, 44); return { x: R(r, W - r), y: y === undefined ? H + r * 2 + R(0, H * .5) : y, r, c: PICK(PAL), vy: R(18, 42), ph: R(0, TAU), a: .55 }; };
  function drawBalloon(b, t) {
    const sx = Math.sin(t * 1.2 + b.ph) * 8, r = b.r;
    ctx.save(); ctx.translate(b.x + sx, b.y); ctx.globalAlpha = b.a;
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1; ctx.beginPath();
    ctx.moveTo(0, r * 1.2 + 4); ctx.bezierCurveTo(-9, r * 1.2 + 26, 9, r * 1.2 + 46, -sx * .4, r * 1.2 + 72); ctx.stroke();
    const g = ctx.createRadialGradient(-r * .35, -r * .4, r * .08, 0, 0, r * 1.15);
    g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.3, b.c); g.addColorStop(1, b.c);
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, r, r * 1.2, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = b.c; ctx.beginPath(); ctx.moveTo(0, r * 1.2 + 6); ctx.lineTo(-5, r * 1.2 + 13); ctx.lineTo(5, r * 1.2 + 13); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(-r * .4, -r * .5, r * .14, r * .26, .6, 0, TAU); ctx.fill();
    ctx.restore();
  }

  /* ---------- Stage 1: particle title ---------- */
  const introS = (() => {
    let ps = [], fs = 60, ly = [0, 0], font = '';
    return {
      t: 0,
      init() {
        const o = document.createElement('canvas'); o.width = W; o.height = H;
        const g = o.getContext('2d'), A = STAGE_TEXT.introTop, B = STAGE_TEXT.introBottom;
        g.font = '900 100px Cinzel, serif';
        const w100 = Math.max(g.measureText(A).width, g.measureText(B).width, 1);
        fs = Math.min(150, W * .9 / w100 * 100);
        font = `900 ${fs}px Cinzel, serif`; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
        ly = [H * .4 - fs * .58, H * .4 + fs * .58];
        g.fillText(A, W / 2, ly[0]); g.fillText(B, W / 2, ly[1]);
        const d = g.getImageData(0, 0, W, H).data, gap = Math.max(3, Math.round(fs / 20)); ps = [];
        for (let y = 0; y < H; y += gap) for (let x = 0; x < W; x += gap)
          if (d[(y * W + x) * 4 + 3] > 140) {
            const a = R(0, TAU), rad = Math.max(W, H) * R(.6, 1);
            ps.push({ tx: x, ty: y, x: W / 2 + Math.cos(a) * rad, y: H / 2 + Math.sin(a) * rad, d: R(0, 1.4), z: gap * R(.8, 1.3) });
          }
      },
      resize() { this.init(); },
      draw(dt, t) {
        bgGrad(THEME_COLORS.midnight, '#1b1450'); drawStars(t);
        const k = Math.min(1, Math.max(0, (t - 3) / 1.2));
        if (k > 0) {
          const gr = ctx.createRadialGradient(W / 2, H * .4, 10, W / 2, H * .4, Math.max(W, H) * .5);
          gr.addColorStop(0, `rgba(255,200,80,${.18 * k})`); gr.addColorStop(1, 'rgba(255,200,80,0)');
          ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
        }
        const rate = Math.min(1, dt * 3.2), sx = t > 2.8 ? ((t - 2.8) % 2.4) / 2.4 * (W + 500) - 250 : -999;
        for (const p of ps) if (t > p.d) { p.x += (p.tx - p.x) * rate; p.y += (p.ty - p.y) * rate; }
        if (t > 2) { ctx.fillStyle = 'rgba(255,77,141,.5)'; for (const p of ps) ctx.fillRect(p.x + 3, p.y + 4, p.z * .7, p.z * .7); } // 3D extrusion
        ctx.globalCompositeOperation = 'lighter';
        for (const p of ps) {
          const f = Math.max(0, 1 - Math.abs(p.x + p.y * .4 - sx) / 90), s = p.z * (1.5 + f * 1.6);
          ctx.globalAlpha = Math.min(1, .55 + f * .45); ctx.drawImage(glow, p.x - s, p.y - s, s * 2, s * 2);
        }
        ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
        if (k > 0) {
          const g = ctx.createLinearGradient(0, ly[0] - fs, 0, ly[1] + fs); g.addColorStop(0, '#fff3b0'); g.addColorStop(1, THEME_COLORS.gold);
          ctx.globalAlpha = .32 * k; ctx.fillStyle = g; ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(STAGE_TEXT.introTop, W / 2, ly[0]); ctx.fillText(STAGE_TEXT.introBottom, W / 2, ly[1]); ctx.globalAlpha = 1;
        }
      }
    };
  })();

  /* ---------- Stages 2-4: dreamy background ---------- */
  const wishS = (() => {
    let bl = [], pe = [], la = [], bo = [], dark = 0, darkT = 0, vib = 0, vibT = 0;
    const petal = init => ({ x: R(0, W), y: init ? R(-H, H) : -20, s: R(5, 10), rot: R(0, TAU), vr: R(-2, 2), vy: R(25, 60), ph: R(0, TAU), c: PICK(['#ffb3d1', '#ff8fb8', '#ffffff', '#ffd1e3']) });
    const lantern = init => ({ x: R(30, W - 30), y: init ? R(0, H) : H + 60, w: R(26, 40), vy: R(10, 22), ph: R(0, TAU), env: Math.random() < .45 });
    return {
      t: 0,
      setDark(v) { darkT = v; }, setVibrant(v) { vibT = v; }, getDark() { return dark; },
      init() {
        dark = darkT = vib = vibT = 0; const m = W < 600;
        bl = Array.from({ length: m ? 7 : 12 }, () => newBalloon(R(0, H)));
        pe = Array.from({ length: m ? 28 : 50 }, () => petal(true));
        la = Array.from({ length: m ? 4 : 7 }, () => lantern(true));
        bo = Array.from({ length: 14 }, () => ({ x: R(0, W), y: R(0, H), r: R(14, 50), ph: R(0, TAU), c: PICK(PAL) }));
      },
      draw(dt, t) {
        bgGrad(THEME_COLORS.midnight, '#1d1654');
        if (vib > .01) bgGrad('#4a1a8c', '#ff6aa0', vib, Math.sin(t * .4) * .8);
        drawStars(t, 1 - vib * .8);
        ctx.globalCompositeOperation = 'lighter';
        for (const b of bo) { ctx.globalAlpha = .05 + .05 * Math.sin(t * .8 + b.ph); ctx.fillStyle = b.c; ctx.beginPath(); ctx.arc(b.x + Math.sin(t * .2 + b.ph) * 20, b.y, b.r, 0, TAU); ctx.fill(); }
        for (const l of la) { l.y -= l.vy * dt; if (l.y < -80) Object.assign(l, lantern(false)); ctx.globalAlpha = .7; ctx.drawImage(glow, l.x - l.w * 2, l.y - l.w * 2, l.w * 4, l.w * 4); }
        ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = .95;
        for (const l of la) {
          const x = l.x + Math.sin(t * .6 + l.ph) * 12, w = l.w;
          if (l.env) {
            ctx.fillStyle = '#ffe9a8'; ctx.fillRect(x - w / 2, l.y - w * .35, w, w * .7);
            ctx.strokeStyle = '#c99700'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x - w / 2, l.y - w * .35); ctx.lineTo(x, l.y + w * .05); ctx.lineTo(x + w / 2, l.y - w * .35); ctx.stroke();
          } else {
            const g = ctx.createLinearGradient(0, l.y - w * .6, 0, l.y + w * .6); g.addColorStop(0, '#ffcf66'); g.addColorStop(1, '#ff8a3d');
            ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - w * .4, l.y - w * .6, w * .8, w * 1.2, 8) : ctx.rect(x - w * .4, l.y - w * .6, w * .8, w * 1.2); ctx.fill();
          }
        }
        ctx.globalAlpha = 1;
        for (const b of bl) { b.y -= b.vy * dt; if (b.y < -b.r * 3) Object.assign(b, newBalloon()); drawBalloon(b, t); }
        for (const p of pe) {
          p.y += p.vy * dt; p.x += Math.sin(t + p.ph) * 22 * dt; p.rot += p.vr * dt; if (p.y > H + 20) Object.assign(p, petal(false));
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.globalAlpha = .8; ctx.fillStyle = p.c; ctx.beginPath(); ctx.ellipse(0, 0, p.s, p.s * .55, 0, 0, TAU); ctx.fill(); ctx.restore();
        }
        ctx.globalAlpha = 1;
        if (dark > .01) { ctx.fillStyle = `rgba(4,4,18,${dark})`; ctx.fillRect(0, 0, W, H); }
        dark += (darkT - dark) * Math.min(1, dt * 1.8); vib += (vibT - vib) * Math.min(1, dt * 1.6);
      }
    };
  })();

  /* ---------- Stage 5: fireworks + poppable balloons ---------- */
  const finaleS = (() => {
    let rk = [], sp = [], pops = [], bl = [], timer = 0;
    function burst(x, y, c) {
      const n = 70, c2 = PICK(PAL);
      for (let i = 0; i < n; i++) {
        const a = TAU * i / n + R(-.05, .05), v = (i % 2 ? R(60, 150) : R(150, 280));
        sp.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, dec: R(.5, .9), c: i % 3 ? c : c2 });
      }
    }
    const launch = () => rk.push({ x: R(W * .1, W * .9), y: H, ty: R(H * .12, H * .5), vy: -R(420, 560), c: PICK(PAL) });
    const popB = b => {
      for (let i = 0; i < 26; i++) pops.push({ x: b.x, y: b.y, vx: R(-170, 170), vy: R(-230, 40), rot: R(0, TAU), vr: R(-8, 8), c: PICK(PAL), life: 1 });
      Sound.balloonPop(); Object.assign(b, newBalloon(), { a: .9 });
    };
    const s = {
      t: 0,
      init() { rk = []; sp = []; pops = []; timer = 0; bl = Array.from({ length: W < 600 ? 6 : 9 }, () => { const b = newBalloon(R(H * .3, H)); b.a = .9; return b; }); },
      tap(x, y) {
        for (const b of bl) {
          const dx = (x - b.x - Math.sin(s.t * 1.2 + b.ph) * 8) / b.r, dy = (y - b.y) / (b.r * 1.2);
          if (dx * dx + dy * dy < 1.4) { popB(b); return; }
        }
        burst(x, y, PICK(PAL)); Sound.pop();
      },
      draw(dt, t) {
        bgGrad(THEME_COLORS.midnight, '#150f3d'); drawStars(t);
        timer -= dt; if (timer <= 0) { launch(); timer = R(.35, .9); }
        ctx.globalCompositeOperation = 'lighter';
        for (const r of rk) { r.y += r.vy * dt; ctx.globalAlpha = 1; ctx.drawImage(glow, r.x - 8, r.y - 8, 16, 16); if (r.y <= r.ty) { r.dead = true; burst(r.x, r.y, r.c); } }
        rk = rk.filter(r => !r.dead);
        ctx.lineCap = 'round'; ctx.lineWidth = 2.2;
        for (const p of sp) {
          p.vy += 90 * dt; p.vx *= .985; p.vy *= .985; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= p.dec * dt;
          ctx.globalAlpha = Math.max(0, p.life); ctx.strokeStyle = p.c; ctx.beginPath(); ctx.moveTo(p.x - p.vx * .035, p.y - p.vy * .035); ctx.lineTo(p.x, p.y); ctx.stroke();
        }
        sp = sp.filter(p => p.life > 0);
        ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
        for (const b of bl) { b.y -= b.vy * dt; if (b.y < -b.r * 3) Object.assign(b, newBalloon(), { a: .9 }); drawBalloon(b, t); }
        for (const p of pops) {
          p.vy += 420 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; p.life -= dt * .8;
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.c; ctx.fillRect(-4, -2, 8, 4); ctx.restore();
        }
        pops = pops.filter(p => p.life > 0); ctx.globalAlpha = 1;
      }
    };
    return s;
  })();

  function frame(ts) {
    requestAnimationFrame(frame);
    const dt = Math.min((ts - last) / 1000 || 0, .05); last = ts;
    if (!scene) return; scene.t += dt; scene.draw(dt, scene.t);
  }

  return {
    init(canvas) { cv = canvas; ctx = cv.getContext('2d'); glow = mkGlow(); resize(); addEventListener('resize', resize); requestAnimationFrame(frame); },
    intro() { setScene(introS); },
    wish(reset) { if (scene !== wishS || reset) setScene(wishS); },
    finale() { setScene(finaleS); },
    setDark: v => wishS.setDark(v), setVibrant: v => wishS.setVibrant(v), getDark: () => wishS.getDark(),
    tap: (x, y) => { if (scene && scene.tap) scene.tap(x, y); }
  };
})();

const Cake = (() => {
  const TAU = Math.PI * 2, R = (a, b) => a + Math.random() * (b - a), PICK = a => a[(Math.random() * a.length) | 0];
  const PAL = ['#ff4d8d', '#ffd700', '#7ad7ff', '#b388ff', '#6bffb0', '#ff9a4d'];
  const COL = [['#ff6fa5', '#ff9cc2'], ['#9d7bff', '#c2b0ff'], ['#ffc933', '#ffe58a']];
  const LIGHT = 1.8, BLOW = LIGHT + 5; // candles lit at 1.8s, blown out 5s later
  let cv, g, W, H, L, raf = 0, last = 0, t = 0, ph = 'idle', cb = {}, fS = [], offs = [], emit = [], smoke = [], path = [];
  let drawing = false, cut = null, ck = 0, glowI = 0, spr = [], drips = [], blown = false, doneB = false, darkSet = false;

  function layout() {
    const cw = Math.min(W * .8, 340), hs = [cw * .28, cw * .24, cw * .2], ws = [cw, cw * .78, cw * .56], base = H * .76;
    let y = base; const tiers = [];
    for (let i = 0; i < 3; i++) { y -= hs[i]; tiers.push({ x: W / 2 - ws[i] / 2, w: ws[i], y, h: hs[i], ry: cw * .035 }); }
    L = { cw, tiers, cx: W / 2, topY: tiers[2].y, base };
    spr = tiers.map(t => Array.from({ length: Math.round(t.w / 7) }, () => ({ x: R(8, t.w - 8), y: R(t.ry * 1.5, t.h - 6), a: R(0, Math.PI), c: PICK(PAL) })));
    drips = tiers.map(t => { const a = []; for (let x = 10; x < t.w - 10; x += R(18, 30)) a.push({ x, l: R(8, t.h * .5), w: R(8, 12) }); return a; });
  }
  function resize() {
    const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
    cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); layout();
  }
  const candleX = i => L.cx + (i - 2) * L.tiers[2].w * .19;

  function drawCake() {
    g.fillStyle = '#e9e6ff'; g.beginPath(); g.ellipse(L.cx, L.base + 4, L.cw * .62, L.cw * .07, 0, 0, TAU); g.fill();
    L.tiers.forEach((t, i) => {
      const gr = g.createLinearGradient(t.x, 0, t.x + t.w, 0); gr.addColorStop(0, COL[i][0]); gr.addColorStop(.5, COL[i][1]); gr.addColorStop(1, COL[i][0]);
      g.fillStyle = gr; g.beginPath(); g.moveTo(t.x, t.y); g.lineTo(t.x, t.y + t.h);
      g.ellipse(t.x + t.w / 2, t.y + t.h, t.w / 2, t.ry, 0, Math.PI, 0, true); g.lineTo(t.x + t.w, t.y); g.closePath(); g.fill();
      spr[i].forEach(s => { g.save(); g.translate(t.x + s.x, t.y + s.y); g.rotate(s.a); g.fillStyle = s.c; g.fillRect(-3, -1, 6, 2.2); g.restore(); });
      g.fillStyle = '#fff7fb';
      drips[i].forEach(d => { g.fillRect(t.x + d.x - d.w / 2, t.y, d.w, d.l); g.beginPath(); g.arc(t.x + d.x, t.y + d.l, d.w / 2, 0, TAU); g.fill(); });
      g.beginPath(); g.ellipse(t.x + t.w / 2, t.y, t.w / 2, t.ry, 0, 0, TAU); g.fill();
    });
    const m = L.tiers[1]; let fs = m.h * .6;
    g.font = `${fs}px "Great Vibes", cursive`;
    while (g.measureText(BIRTHDAY_NAME).width > m.w * .86 && fs > 10) { fs *= .92; g.font = `${fs}px "Great Vibes", cursive`; }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 2; g.strokeStyle = 'rgba(90,50,0,.7)'; g.fillStyle = THEME_COLORS.gold;
    g.strokeText(BIRTHDAY_NAME, L.cx, m.y + m.h / 2 + m.ry * .5); g.fillText(BIRTHDAY_NAME, L.cx, m.y + m.h / 2 + m.ry * .5);
  }

  function drawCandles() {
    const y0 = L.topY + 3, h = 34 * ck;
    for (let i = 0; i < 5; i++) {
      const x = candleX(i), gr = g.createLinearGradient(x - 4, 0, x + 4, 0); gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#ffd9ea');
      g.fillStyle = gr; g.fillRect(x - 4, y0 - h, 8, h);
      g.fillStyle = THEME_COLORS.rose; for (let s = 0; s < h - 4; s += 8) g.fillRect(x - 4, y0 - h + s + 2, 8, 3.5);
      g.fillStyle = '#333'; g.fillRect(x - .6, y0 - h - 5, 1.2, 5);
    }
  }

  function flame(x, y, s, i) {
    const fl = 1 + .12 * Math.sin(t * 14 + i * 2) + .08 * Math.sin(t * 23 + i), h = 22 * s * fl, w = 7 * s;
    g.save(); g.globalCompositeOperation = 'lighter';
    const gl = g.createRadialGradient(x, y - h * .5, 0, x, y - h * .5, 34 * s); gl.addColorStop(0, 'rgba(255,190,80,.5)'); gl.addColorStop(1, 'rgba(255,150,40,0)');
    g.fillStyle = gl; g.fillRect(x - 40, y - 60, 80, 80);
    g.globalCompositeOperation = 'source-over';
    const fg = g.createLinearGradient(0, y - h, 0, y); fg.addColorStop(0, '#fff7b0'); fg.addColorStop(.5, '#ffb830'); fg.addColorStop(1, '#ff6a00');
    g.fillStyle = fg; g.beginPath(); g.moveTo(x, y - h); g.bezierCurveTo(x + w * 1.6, y - h * .3, x + w, y, x, y); g.bezierCurveTo(x - w, y, x - w * 1.6, y - h * .3, x, y - h); g.fill();
    g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(x, y - h * .25, w * .35, h * .22, 0, 0, TAU); g.fill();
    g.restore();
  }

  function drawCut() {
    const e = 1 - Math.pow(1 - cut.k, 3), d = e * 30;
    [1, -1].forEach(s => {
      g.save(); g.beginPath();
      cut.poly[s > 0 ? 0 : 1].forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y));
      g.closePath(); g.clip();
      g.translate(cut.n.x * d * s, cut.n.y * d * s);
      g.translate(L.cx, L.base); g.rotate(s * e * .045); g.translate(-L.cx, -L.base);
      drawCake(); g.restore();
    });
  }

  function drawTrail(now) {
    if (path.length < 2) return;
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round';
    for (let i = 1; i < path.length; i++) {
      const k = Math.max(0, 1 - (now - path[i].t) / 1100); if (k <= 0) continue;
      g.beginPath(); g.moveTo(path[i - 1].x, path[i - 1].y); g.lineTo(path[i].x, path[i].y);
      g.strokeStyle = `rgba(255,205,60,${.6 * k})`; g.lineWidth = 16 * k + 2; g.stroke();
      g.strokeStyle = `rgba(255,255,255,${k})`; g.lineWidth = 3 * k + .5; g.stroke();
    }
    g.restore();
  }

  function update(dt) {
    t += dt;
    if (!darkSet && t > .5) { darkSet = true; FX.setDark(.93); }
    ck = Math.min(1, Math.max(0, (t - .6) / 1.1));
    const ign = Math.min(1, Math.max(0, (t - LIGHT) / .6));
    if (!blown && t > BLOW) { blown = true; Sound.wind(); for (let i = 0; i < 5; i++) offs[i] = t + .15 * i; }
    let sum = 0;
    for (let i = 0; i < 5; i++) {
      if (blown && t > offs[i]) {
        fS[i] = Math.max(0, fS[i] - dt * 6); emit[i] -= dt;
        if (t < offs[i] + 1.2 && emit[i] <= 0) { emit[i] = .05; smoke.push({ x: candleX(i) + R(-2, 2), y: L.topY - ck * 34 - 8, vx: R(-8, 8), vy: -R(28, 50), r: R(2, 4), a: .5 }); }
      }
      sum += fS[i];
    }
    glowI = ign * sum / 5;
    if (blown && !doneB && t > BLOW + 1.3) { doneB = true; FX.setDark(0); FX.setVibrant(1); ph = 'ready'; if (cb.onBlow) cb.onBlow(); }
    for (const s of smoke) { s.x += s.vx * dt + Math.sin(t * 3 + s.y * .05) * .3; s.y += s.vy * dt; s.r += dt * 13; s.a -= dt * .28; }
    smoke = smoke.filter(s => s.a > 0);
    if (cut) cut.k = Math.min(1, cut.k + dt / .9);
  }

  function render() {
    g.clearRect(0, 0, W, H);
    if (cut) drawCut(); else { drawCake(); drawCandles(); }
    const dk = FX.getDark();
    if (dk > .01 && !cut) {
      const cy = L.topY - 30, fl = .95 + .05 * Math.sin(t * 17);
      g.save(); g.globalCompositeOperation = 'source-atop';
      const gr = g.createRadialGradient(L.cx, cy, 10, L.cx, cy, L.cw * .95 * fl);
      gr.addColorStop(0, `rgba(0,0,10,${dk * .85 * (1 - glowI * .95)})`); gr.addColorStop(1, `rgba(2,2,16,${dk * .9})`);
      g.fillStyle = gr; g.fillRect(0, 0, W, H); g.restore();
      g.save(); g.globalCompositeOperation = 'lighter';
      const wg = g.createRadialGradient(L.cx, cy, 0, L.cx, cy, L.cw * .9 * fl); wg.addColorStop(0, `rgba(255,170,70,${.3 * glowI})`); wg.addColorStop(1, 'rgba(255,170,70,0)');
      g.fillStyle = wg; g.fillRect(0, 0, W, H); g.restore();
    }
    if (!cut && t > LIGHT) for (let i = 0; i < 5; i++) if (fS[i] > .01) flame(candleX(i), L.topY - ck * 34 - 5, fS[i] * Math.min(1, (t - LIGHT) / .6), i);
    for (const s of smoke) { g.fillStyle = `rgba(210,210,225,${Math.max(0, s.a)})`; g.beginPath(); g.arc(s.x, s.y, s.r, 0, TAU); g.fill(); }
    drawTrail(performance.now());
  }

  function loop(ts) { raf = requestAnimationFrame(loop); const dt = Math.min((ts - last) / 1000 || 0, .05); last = ts; update(dt); render(); }

  function finish() {
    const a = path[0], b = path[path.length - 1];
    const inside = path.filter(p => Math.abs(p.x - L.cx) < L.cw / 2 && p.y > L.topY - 20 && p.y < L.base).length;
    if (Math.hypot(b.x - a.x, b.y - a.y) < 70 || inside < 3) { if (cb.onRetry) cb.onRetry(); setTimeout(() => { path = []; }, 900); return; }
    ph = 'sliced'; cv.classList.remove('cutting');
    const pts = path.filter((p, i) => i % 2 === 0 || i === path.length - 1), n0 = pts.length;
    const ext = (p, q) => { const dx = p.x - q.x, dy = p.y - q.y, l = Math.hypot(dx, dy) || 1; return { x: p.x + dx / l * 2500, y: p.y + dy / l * 2500 }; };
    const s = ext(pts[0], pts[Math.min(2, n0 - 1)]), e = ext(pts[n0 - 1], pts[Math.max(0, n0 - 3)]);
    const line = [s, ...pts, e], dx = e.x - s.x, dy = e.y - s.y, l = Math.hypot(dx, dy) || 1, n = { x: -dy / l, y: dx / l };
    const far = (p, m) => ({ x: p.x + n.x * 4000 * m, y: p.y + n.y * 4000 * m });
    cut = { k: 0, n, poly: [[...line, far(e, 1), far(s, 1)], [...line, far(e, -1), far(s, -1)]] };
    if (cb.onCut) cb.onCut();
  }

  return {
    init(canvas) {
      cv = canvas; g = cv.getContext('2d'); resize(); addEventListener('resize', resize);
      const pt = e => ({ x: e.clientX, y: e.clientY, t: performance.now() });
      cv.addEventListener('pointerdown', e => { if (ph !== 'cut') return; drawing = true; path = [pt(e)]; cv.setPointerCapture(e.pointerId); });
      cv.addEventListener('pointermove', e => { if (drawing) path.push(pt(e)); });
      const end = e => { if (!drawing) return; drawing = false; path.push(pt(e)); finish(); };
      cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    },
    start(callbacks) {
      cancelAnimationFrame(raf); cb = callbacks; t = 0; ph = 'light'; fS = [1, 1, 1, 1, 1]; offs = []; emit = [0, 0, 0, 0, 0];
      smoke = []; path = []; cut = null; ck = 0; glowI = 0; blown = doneB = darkSet = drawing = false;
      cv.classList.remove('cutting'); layout(); last = performance.now(); raf = requestAnimationFrame(loop);
    },
    enableCut() { ph = 'cut'; cv.classList.add('cutting'); },
    stop() { cancelAnimationFrame(raf); if (g) g.clearRect(0, 0, W, H); ph = 'idle'; if (cv) cv.classList.remove('cutting'); }
  };
})();
