/* audio.js — everything is synthesized with the Web Audio API (no audio files). */
const Sound = (() => {
  let ctx, master, music, noiseBuf, muted = false, started = false;
  const mf = m => 440 * Math.pow(2, (m - 69) / 12);
  // Happy Birthday as [midi note, beats]
  const MELODY = [
    [67,.75],[67,.25],[69,1],[67,1],[72,1],[71,2],
    [67,.75],[67,.25],[69,1],[67,1],[74,1],[72,2],
    [67,.75],[67,.25],[79,1],[76,1],[72,1],[71,1],[69,2],
    [77,.75],[77,.25],[76,1],[72,1],[74,1],[72,2]
  ];

  function init() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 1; master.connect(ctx.destination);
    music = ctx.createGain(); music.gain.value = 0.32; music.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  function unlock() {
    init();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume();
    if (!started) { started = true; loop(); }
  }

  // music-box bell: fundamental + inharmonic partials with fast decay
  function bell(m, t) {
    const f = mf(m);
    [[1, 1, 1.7], [2.76, .22, .5], [5.4, .08, .25]].forEach(([r, a, dec]) => {
      const o = ctx.createOscillator(), e = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f * r;
      e.gain.setValueAtTime(0, t);
      e.gain.linearRampToValueAtTime(.5 * a, t + .004);
      e.gain.exponentialRampToValueAtTime(.0001, t + dec);
      o.connect(e); e.connect(music); o.start(t); o.stop(t + dec + .05);
    });
  }

  function loop() {
    if (!ctx) return;
    let t = ctx.currentTime + .1;
    MELODY.forEach(([m, b]) => { bell(m, t); t += b * .52; });
    setTimeout(loop, (t - ctx.currentTime + 1.6) * 1000);
  }

  function noise(dur, o = {}) {
    if (!ctx) return;
    const { type = 'bandpass', f0 = 1000, f1 = 1000, q = 1, gain = .4, attack = .01, delay = 0 } = o;
    const t = ctx.currentTime + delay;
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const fl = ctx.createBiquadFilter(); fl.type = type; fl.Q.value = q;
    fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(master); s.start(t); s.stop(t + dur + .05);
  }

  function thump(f0, f1, dur, gain) {
    if (!ctx) return;
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .02);
  }

  return {
    unlock,
    toggle() {
      muted = !muted;
      if (master) master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, .05);
      return muted;
    },
    whoosh() { noise(.9, { f0: 250, f1: 3200, q: .8, gain: .3, attack: .35 }); },
    wind() {
      noise(2.4, { f0: 350, f1: 900, q: .5, gain: .55, attack: .6 });
      noise(2.0, { type: 'highpass', f0: 1500, f1: 3000, gain: .12, attack: .5, delay: .1 });
    },
    pop() {
      noise(.14, { type: 'highpass', f0: 1500, f1: 7000, gain: .7, attack: .002 });
      thump(200, 50, .12, .6);
    },
    rustle() {
      for (let i = 0; i < 3; i++)
        noise(.06, { type: 'highpass', f0: 3500 + Math.random() * 2000, f1: 6000, gain: .1, attack: .005, delay: i * .035 + Math.random() * .02 });
    },
    balloonPop() {
      noise(.09, { type: 'highpass', f0: 2500, f1: 9000, gain: .75, attack: .001 });
      thump(140, 45, .1, .5);
    }
  };
})();
