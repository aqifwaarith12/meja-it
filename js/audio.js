/* Bunyi ringkas yang dijana terus, tanpa fail audio. */
(function () {
  'use strict';
  let ctx, timer, mute = false; try { mute = localStorage.getItem('meja-it-senyap') === '1'; } catch (e) { /* tiada storan */ }
  function tone(f, at, len, vol) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; o.type = 'triangle'; g.gain.setValueAtTime(0, ctx.currentTime + at); g.gain.linearRampToValueAtTime(vol, ctx.currentTime + at + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + len); o.connect(g).connect(ctx.destination); o.start(ctx.currentTime + at); o.stop(ctx.currentTime + at + len + 0.05); }
  const seq = l => { if (mute) return; try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); l.forEach(n => tone(...n)); } catch (e) { /* audio tidak disokong */ } };
  const RING = [[620, 0, 0.35, 0.09], [780, 0, 0.35, 0.07], [620, 0.45, 0.35, 0.09], [780, 0.45, 0.35, 0.07]];
  window.IT.Sound = {
    ticket: () => seq([[660, 0, 0.12, 0.08], [880, 0.1, 0.2, 0.08]]), ok: () => seq([[523, 0, 0.12, 0.08], [659, 0.1, 0.12, 0.08], [784, 0.2, 0.25, 0.08]]), no: () => seq([[220, 0, 0.18, 0.1], [180, 0.15, 0.25, 0.1]]),
    klik: () => seq([[1400, 0, 0.04, 0.05], [900, 0.03, 0.06, 0.05]]),
    ring: () => { clearInterval(timer); seq(RING); timer = setInterval(() => seq(RING), 2600); }, stop: () => clearInterval(timer),
    muted: () => mute, toggle: () => { mute = !mute; if (mute) clearInterval(timer); try { localStorage.setItem('meja-it-senyap', mute ? '1' : '0'); } catch (e) { /* tiada storan */ } }
  };
})();
