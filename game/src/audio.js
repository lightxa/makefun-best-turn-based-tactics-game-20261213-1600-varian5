// audio.js — tiny synthesized cues: a lamp hum of bells, thuds, and storm noise. No files.
let ctx = null;
function ensure() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type, gain, slideTo) {
  const ac = ensure(); if (!ac) return;
  const osc = ac.createOscillator(), g = ac.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  g.gain.setValueAtTime(gain, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  osc.connect(g).connect(ac.destination); osc.start(); osc.stop(ac.currentTime + dur);
}
export const sfx = {
  select: () => tone(660, .08, 'sine', .05),
  move: () => tone(220, .14, 'triangle', .06, 160),
  hit: () => { tone(140, .2, 'square', .07, 70); tone(880, .1, 'sine', .04); },
  miss: () => tone(520, .16, 'sine', .04, 300),
  special: () => { tone(523, .16, 'sine', .06); setTimeout(() => tone(784, .22, 'sine', .06), 90); },
  storm: () => tone(90, .5, 'sawtooth', .05, 55),
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, .3, 'sine', .06), i * 130)),
};
