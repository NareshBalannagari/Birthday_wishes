/* main.js — stage flow, UI wiring, confetti */
(() => {
  const $ = id => document.getElementById(id), T = STAGE_TEXT;
  const fmt = s => s.replace(/\{name\}/g, BIRTHDAY_NAME);
  let cur = 0, wish = '', timers = [], scrollP = 0, maxH = 300, viewH = 300, lastRustle = 0;
  const later = (f, ms) => timers.push(setTimeout(f, ms));
  const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };

  /* theme + text from config.js */
  const root = document.documentElement.style;
  root.setProperty('--midnight', THEME_COLORS.midnight);
  root.setProperty('--gold', THEME_COLORS.gold);
  root.setProperty('--rose', THEME_COLORS.rose);
  document.title = `Happy Birthday ${BIRTHDAY_NAME}`;
  const setText = { introSub: fmt(T.introSubtitle), soundHint: T.introHint, wishHeading: T.wishHeading, scrollHint: T.scrollHint, fHint: T.finaleHint,
    fHead: T.finaleHeading, fName: BIRTHDAY_NAME, fLbl: T.finaleWishLabel, replay: T.replay, wishNext: T.next, cakeNext: T.next, scrollNext: T.next };
  Object.keys(setText).forEach(id => { $(id).textContent = setText[id]; });
  $('wishInput').placeholder = T.wishPlaceholder;

  /* audio unlock on first interaction (capture so it runs before button handlers) */
  ['pointerup', 'touchend', 'mousedown', 'keydown', 'click'].forEach(ev => document.addEventListener(ev, () => { Sound.unlock(); $('soundHint').style.opacity = 0; }, true));
  $('mute').addEventListener('click', () => { const m = Sound.toggle(); $('mute').textContent = m ? '🔇' : '🔊'; $('mute').setAttribute('aria-label', m ? 'Unmute' : 'Mute'); });

  /* stage manager */
  function go(n, quiet) {
    if (cur) $('s' + cur).classList.remove('active');
    if (cur && !quiet) Sound.whoosh();
    cur = n; $('s' + n).classList.add('active');
    [null, e1, e2, e3, e4, e5][n]();
  }

  function e1() {
    FX.intro(); Cake.stop();
    const s = $('s1'); s.classList.remove('run'); $('introSub').classList.remove('show'); void s.offsetWidth; s.classList.add('run');
    later(() => $('introSub').classList.add('show'), 3300);
    later(() => go(2), 8000);
  }

  function e2() {
    FX.wish(true); Cake.stop();
    $('wishInput').value = ''; $('wishNext').disabled = true;
    $('panel').classList.remove('fold'); const env = $('env'); env.className = 'env';
    if (window.confetti && confetti.reset) confetti.reset();
  }
  $('wishInput').addEventListener('input', () => { $('wishNext').disabled = $('wishInput').value.trim().length < 1; });
  $('wishNext').addEventListener('click', () => {
    wish = $('wishInput').value.trim(); if (!wish) return;
    $('wishNext').disabled = true; Sound.whoosh();
    $('panel').classList.add('fold');                       // wish folds up…
    later(() => $('env').classList.add('show'), 450);       // …into a golden envelope
    later(() => $('env').classList.add('closed'), 1000);
    later(() => { Sound.whoosh(); $('env').classList.add('fly'); }, 1700); // floats into the sky
    later(() => go(3), 3300);
  });

  function e3() {
    FX.wish();
    const cap = $('cakeCaption'); cap.textContent = T.cakeWishing; cap.classList.remove('hide'); $('cakeNext').classList.add('hidden');
    Cake.start({
      onBlow() { cap.textContent = T.cakeCut; Cake.enableCut(); },
      onRetry() { cap.textContent = T.cakeRetry; },
      onCut() { cap.classList.add('hide'); partyBlast(); later(() => $('cakeNext').classList.remove('hidden'), 3000); }
    });
  }

  function partyBlast() {
    const cf = window.confetti; Sound.pop(); later(Sound.pop, 260);
    if (!cf) return;
    const colors = [THEME_COLORS.gold, THEME_COLORS.rose, '#7ad7ff', '#b388ff', '#6bffb0', '#ff9a4d', '#ffffff'];
    const base = { particleCount: 90, spread: 55, startVelocity: 62, gravity: .95, ticks: 300, zIndex: 60, scalar: 1.1, colors };
    const poppers = () => { cf({ ...base, angle: 60, origin: { x: 0, y: 1 } }); cf({ ...base, angle: 120, origin: { x: 1, y: 1 } }); };
    poppers(); later(poppers, 260);
    const end = Date.now() + 2600;
    (function rain() {
      cf({ particleCount: 7, angle: 270, spread: 90, startVelocity: 16, gravity: .7, ticks: 420, zIndex: 60, scalar: 1.1, colors, origin: { x: Math.random(), y: -.05 } });
      if (Date.now() < end) requestAnimationFrame(rain);
    })();
  }

  /* Stage 4 — parchment */
  function setP(p) {
  scrollP = Math.max(0, Math.min(1, p));
  const travel = scrollP * maxH;                    // how far the user has scrolled, in px
  const open = Math.min(travel, viewH);             // parchment height (stops at screen limit)
  $('sheet').style.height = open + 'px';
  $('scrollTxt').style.transform = `translateY(${-Math.max(0, travel - viewH)}px)`; // text moves up after that
  $('rollp').style.height = (6 + (1 - open / viewH) * 38) + 'px';
  $('scrollHint').style.opacity = scrollP > .04 ? 0 : 1;
  $('scrollNext').disabled = scrollP < .995;
 }
  function nudge(d) {
    const before = scrollP; setP(scrollP + d);
    if (scrollP !== before && performance.now() - lastRustle > 110) { lastRustle = performance.now(); Sound.rustle(); }
  }
  function e4() {
  FX.wish(); FX.setDark(.3); Cake.stop();
  const tx = $('scrollTxt'), sh = $('sheet'); tx.textContent = CUSTOM_MESSAGE;
  tx.style.fontSize = Math.min(innerWidth * .2,30) + 'px';
  tx.style.transform = 'translateY(0)'; sh.style.height = 'auto';
  maxH = sh.scrollHeight;                           // full height of the message
  viewH = Math.min(maxH, innerHeight * .6);         // visible parchment height
  setP(0);
}
  const s4 = $('s4'); let ty = null;
  s4.addEventListener('wheel', e => { e.preventDefault(); nudge(e.deltaY / (maxH * 1.8 + 300)); }, { passive: false });
  s4.addEventListener('touchstart', e => { ty = e.touches[0].clientY; }, { passive: true });
  s4.addEventListener('touchmove', e => { e.preventDefault(); const y = e.touches[0].clientY; if (ty !== null) nudge((ty - y) / (maxH * 1.1)); ty = y; }, { passive: false });
  addEventListener('keydown', e => {
    if (cur !== 4) return;
    if (['ArrowDown', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); nudge(.04); }
    if (['ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); nudge(-.04); }
  });

  function e5() {
    FX.finale(); Cake.stop();
    $('fWish').textContent = '“' + wish + '”';
  }
  $('s5').addEventListener('pointerdown', e => { if (!e.target.closest('button')) FX.tap(e.clientX, e.clientY); });

  $('cakeNext').addEventListener('click', () => go(4));
  $('scrollNext').addEventListener('click', () => go(5));
  $('replay').addEventListener('click', () => { clearTimers(); wish = ''; go(1); });

  /* boot: wait (briefly) for fonts so the canvas text uses Cinzel / Great Vibes */
  const fonts = document.fonts ? Promise.all([document.fonts.load('900 60px Cinzel'), document.fonts.load('40px "Great Vibes"'), document.fonts.load('16px Poppins')]).catch(() => 0) : Promise.resolve();
  Promise.race([fonts, new Promise(r => setTimeout(r, 1800))]).then(() => {
    FX.init($('bg')); Cake.init($('cake')); go(1, true);
  });
})();
