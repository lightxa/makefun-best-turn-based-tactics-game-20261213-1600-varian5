// main.js — one long night in three missions: input, turns, specials, win and loss.
import { MISSIONS, KEEPERS, FOES } from './data.js';
import { reachableTiles, shotPreview, applyDamage, unitAt, dist, makeRng, key } from './rules.js';
import { foeActivation } from './ai.js';
import { drawBoard, tileAtPixel } from './render.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);

let state, ui;
function startMission(index, carryHp) {
  const mission = MISSIONS[index];
  const units = [];
  KEEPERS.forEach((k, i) => units.push({ ...k, side: 'keeper', x: mission.keepers[i][0], y: mission.keepers[i][1],
    maxHp: k.hp, hp: carryHp ? Math.min(k.hp, carryHp[i] + 6) : k.hp, moved: false, acted: false }));
  mission.foes.forEach(([kind, x, y]) => { const f = FOES[kind];
    units.push({ ...f, kind, side: 'foe', x, y, maxHp: f.hp, moved: false, acted: false }); });
  state = { mission, missionIndex: index, map: mission.map, units, lampHp: mission.lampHp,
    round: 1, tick: 0, phase: 'player', log: [mission.brief], floaters: [],
    rng: makeRng(20261214 + index * 977) };
  ui = { selected: units[0], moves: reachableTiles(state, units[0]), hover: null, specialMode: false };
  $('missionLine').textContent = mission.title + ' — ' + mission.objective;
  refreshPanel();
}

function logLine(text) { state.log.push(text); refreshPanel(); }
function selectedMoves() {
  ui.moves = ui.selected && !ui.selected.moved && state.phase === 'player'
    ? reachableTiles(state, ui.selected) : null;
}
function select(unit) {
  ui.selected = unit; ui.specialMode = false; selectedMoves(); sfx.select(); refreshPanel();
}
function checkEnd() {
  const foesAlive = state.units.some(u => u.side === 'foe' && u.hp > 0);
  const crewAlive = state.units.some(u => u.side === 'keeper' && u.hp > 0);
  if (!crewAlive || (state.mission.lampHp && state.lampHp <= 0)) {
    state.phase = 'lost'; logLine(state.lampHp <= 0 && state.mission.lampHp
      ? 'The lamp shatters. The reef goes dark.' : 'The last keeper falls into the surf.');
    return true;
  }
  if (!foesAlive) {
    state.phase = state.missionIndex === MISSIONS.length - 1 ? 'dawn' : 'won';
    logLine('The squall breaks. ' + state.mission.title + ' is weathered.');
    sfx.win(); return true;
  }
  return false;
}
function afterAction(unit) {
  unit.acted = true; ui.specialMode = false; selectedMoves(); refreshPanel();
  if (!checkEnd()) {
    const next = state.units.find(u => u.side === 'keeper' && u.hp > 0 && !u.acted);
    if (next) select(next);
  }
}

function keeperAttack(attacker, defender) {
  const shot = shotPreview(state, attacker, defender);
  if (!shot.inRange) { logLine(defender.name + ' is out of ' + attacker.weapon + ' range ' + attacker.range + '.'); return; }
  if (!shot.sight) { logLine('Reef rock blocks the shot — move for a clear line.'); return; }
  if (state.rng() * 100 < shot.chance) {
    sfx.hit();
    logLine(attacker.name + ' hits ' + defender.name + ' for ' + shot.damage + ' (' + shot.chance + '%'
      + (shot.notes.length ? ', ' + shot.notes.join(', ') : '') + ').');
    applyDamage(state, defender, shot.damage, attacker.name);
  } else {
    sfx.miss();
    state.floaters.push({ x: defender.x, y: defender.y, text: 'MISS', color: '#cfe8e2', born: state.tick });
    logLine(attacker.name + ' misses ' + defender.name + ' at ' + shot.chance + '% — '
      + (shot.notes.join(', ') || 'the squall took the shot') + '.');
  }
  afterAction(attacker);
}

function useSpecial(unit, target) {
  if (unit.kind === 'keeper') { // Flare Burst
    let hit = 0;
    for (const foe of state.units.filter(u => u.side === 'foe' && u.hp > 0 && dist(unit, u) <= 2)) {
      applyDamage(state, foe, 4, 'the flare'); hit++;
    }
    logLine('Mara fires a Flare Burst — ' + (hit ? hit + ' foe(s) scorched for 4.' : 'no foe within 2 tiles.'));
  } else if (unit.kind === 'engineer') { // Mend & Trim
    const allies = state.units.filter(u => u.side === 'keeper' && u.hp > 0);
    const weakest = allies.sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    if (state.mission.lampHp && state.lampHp / state.mission.lampHp < weakest.hp / weakest.maxHp) {
      state.lampHp = Math.min(state.mission.lampHp, state.lampHp + 7);
      logLine('Pell trims the wick and shores the tower: lamp +7 HP.');
    } else {
      weakest.hp = Math.min(weakest.maxHp, weakest.hp + 7);
      state.floaters.push({ x: weakest.x, y: weakest.y, text: '+7', color: '#7ee08a', born: state.tick });
      logLine('Pell patches ' + weakest.name + ' up for 7 HP.');
    }
  } else if (unit.kind === 'coxswain' && target) { // Haul In
    const spots = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => ({ x: unit.x + dx, y: unit.y + dy }))
      .filter(p => p.x >= 0 && p.y >= 0 && p.x < 10 && p.y < 8 && !unitAt(state, p.x, p.y)
        && state.map[p.y][p.x] !== '#' && state.map[p.y][p.x] !== 'L');
    if (spots.length) { target.x = spots[0].x; target.y = spots[0].y; }
    logLine('Ivo hauls ' + target.name + ' across the reef with the Rope Hook.');
    applyDamage(state, target, 3, 'the haul');
  } else if (unit.kind === 'diver' && target) { // Undertow
    [unit.x, target.x] = [target.x, unit.x]; [unit.y, target.y] = [target.y, unit.y];
    logLine('Sanna rides the undertow and trades places with ' + target.name + '.');
    applyDamage(state, target, 4, 'the undertow');
  } else return;
  sfx.special(); afterAction(unit);
}

function endTurn() {
  if (state.phase === 'won') {
    const carry = state.units.filter(u => u.side === 'keeper').map(u => Math.max(1, u.hp));
    startMission(state.missionIndex + 1, carry); return;
  }
  if (state.phase !== 'player') return;
  state.phase = 'storm'; ui.moves = null; sfx.storm();
  logLine('— The storm moves (round ' + state.round + ') —');
  const foes = state.units.filter(u => u.side === 'foe' && u.hp > 0);
  let i = 0;
  const step = () => {
    if (checkEnd()) { refreshPanel(); return; }
    if (i >= foes.length) {
      state.round++; state.phase = 'player';
      for (const u of state.units) { u.moved = false; u.acted = false; }
      const first = state.units.find(u => u.side === 'keeper' && u.hp > 0);
      if (first) select(first);
      logLine('Round ' + state.round + ': keepers to act. The beam sweeps on.');
      refreshPanel(); return;
    }
    const foe = foes[i++];
    if (foe.hp > 0) { ui.selected = foe; foeActivation(state, foe, state.rng); refreshPanel(); }
    setTimeout(step, params.has('shot') ? 0 : 520);
  };
  setTimeout(step, params.has('shot') ? 0 : 350);
}

function refreshPanel() {
  $('roundNo').textContent = state.round;
  $('turnOrder').innerHTML = state.units.filter(u => u.hp > 0).map(u =>
    '<span class="chip' + (u.side === 'foe' ? ' foe' : '') + (u.acted ? ' done' : '')
    + (ui.selected === u ? ' now' : '') + '">' + u.glyph + ' ' + u.name.split(' ')[0] + ' ' + u.hp + '♥</span>').join('');
  const u = ui.selected;
  $('unitCard').innerHTML = u ? '<b>' + u.glyph + ' ' + u.name + '</b> · ' + (u.role || u.blurb || '')
    + '<br>HP ' + u.hp + '/' + u.maxHp + ' · Move ' + u.move + ' · ' + u.weapon + ' range ' + u.range + ', dmg ' + u.dmg
    + (u.specialText ? '<br>✦ ' + u.specialText : '')
    + (u.side === 'keeper' ? '<br>' + (u.moved ? 'Moved ✓' : 'Can move') + ' · ' + (u.acted ? 'Acted ✓' : 'Can act') : '')
    : 'Click a keeper on the reef.';
  $('log').innerHTML = state.log.slice(-6).map(s => '• ' + s).join('<br>');
  $('endBtn').textContent = state.phase === 'won' ? 'Sail on to the next mission →'
    : state.phase === 'storm' ? 'The storm is moving…' : 'End turn — storm moves ⛈ (Space)';
  $('endBtn').disabled = state.phase === 'storm' || state.phase === 'lost' || state.phase === 'dawn';
  $('abilityBtn').disabled = !(u && u.side === 'keeper' && !u.acted && state.phase === 'player');
  $('abilityBtn').textContent = u && u.special ? '✦ ' + u.special + ' (Q)' : '✦ Use special ability (Q)';
}

canvas.addEventListener('mousemove', e => {
  const r = canvas.getBoundingClientRect();
  ui.hover = tileAtPixel((e.clientX - r.left) * 920 / r.width, (e.clientY - r.top) * 600 / r.height);
  const foe = unitAt(state, ui.hover.x, ui.hover.y);
  const u = ui.selected;
  if (u && u.side === 'keeper' && foe && foe.side === 'foe') {
    const s = shotPreview(state, u, foe);
    $('preview').innerHTML = s.inRange && s.sight
      ? '<b>' + u.weapon + ' → ' + foe.name + '</b>: ' + s.damage + ' dmg, ' + s.chance + '% to hit'
        + (s.notes.length ? ' (' + s.notes.join(', ') + ')' : '') + (s.lethal ? ' · <b>LETHAL</b>' : '')
      : foe.name + ': ' + (!s.sight ? 'reef rock blocks the line of sight.' : 'out of range ' + u.range + ' (distance ' + dist(u, foe) + ').');
  } else if (ui.specialMode && foe && foe.side === 'foe') {
    $('preview').textContent = 'Special target: ' + foe.name + ' at distance ' + dist(u, foe) + ' (needs ≤ 3). Click to unleash.';
  }
});
canvas.addEventListener('click', e => {
  if (state.phase !== 'player') return;
  const r = canvas.getBoundingClientRect();
  const t = tileAtPixel((e.clientX - r.left) * 920 / r.width, (e.clientY - r.top) * 600 / r.height);
  const clicked = unitAt(state, t.x, t.y);
  const u = ui.selected;
  if (clicked && clicked.side === 'keeper') { select(clicked); return; }
  if (!u || u.side !== 'keeper' || u.acted) return;
  if (clicked && clicked.side === 'foe') {
    if (ui.specialMode) {
      if (dist(u, clicked) <= 3) useSpecial(u, clicked);
      else logLine(clicked.name + ' is too far for ' + u.special + ' (needs ≤ 3).');
    } else keeperAttack(u, clicked);
    return;
  }
  if (!u.moved && ui.moves && ui.moves.has(key(t.x, t.y))) {
    u.x = t.x; u.y = t.y; u.moved = true; sfx.move();
    logLine(u.name + ' picks a path over the reef ' + (state.map[t.y][t.x] === 'W' ? 'into wreckage cover.' : 'to new ground.'));
    selectedMoves(); refreshPanel();
  }
});
$('endBtn').addEventListener('click', endTurn);
$('abilityBtn').addEventListener('click', () => {
  const u = ui.selected;
  if (!u || u.acted || state.phase !== 'player') return;
  if (u.kind === 'keeper' || u.kind === 'engineer') useSpecial(u, null);
  else { ui.specialMode = true; logLine(u.name + ' readies ' + u.special + ' — click a foe within 3 tiles.'); }
});
window.addEventListener('keydown', e => {
  if (e.code === 'Space') { e.preventDefault(); endTurn(); }
  else if (e.key === 'q' || e.key === 'Q') $('abilityBtn').click();
  else if (e.key === 'r' || e.key === 'R')
    startMission(state.phase === 'dawn' ? 0 : state.missionIndex, null);
  else if (e.key === 'Tab') {
    e.preventDefault();
    const crew = state.units.filter(u => u.side === 'keeper' && u.hp > 0 && !u.acted);
    if (crew.length) select(crew[(crew.indexOf(ui.selected) + 1) % crew.length]);
  }
});

// Deterministic screenshot presets: real game states, posed for the dossier cover and shots.
function poseShot(name) {
  if (name === 'play') {
    startMission(1, [12, 15, 10, 13]);
    state.round = 3;
    const [mara, ivo, pell, sanna] = state.units;
    mara.x = 6; mara.y = 3; mara.hp = 11; ivo.x = 2; ivo.y = 4; ivo.hp = 14;
    pell.x = 5; pell.y = 5; pell.hp = 9; sanna.x = 7; sanna.y = 4; sanna.hp = 12;
    state.units[4].x = 7; state.units[4].y = 3; state.units[4].hp = 6;
    state.units[5].x = 1; state.units[5].y = 3; state.units[5].hp = 15;
    state.lampHp = 14;
    state.log.push('Mara hits Wreck Raider for 6 (95%, +15 lamp-light).', 'Reef Brute hammers the lamp tower for 8!');
    select(mara); ui.hover = { x: 7, y: 3 };
    const s = shotPreview(state, mara, state.units[4]);
    $('preview').innerHTML = '<b>Beam Lance → Wreck Raider</b>: ' + s.damage + ' dmg, ' + s.chance + '% to hit (+15 lamp-light) · <b>LETHAL</b>';
  } else if (name === 'storm') {
    startMission(2, [14, 16, 12, 14]);
    state.round = 4; state.lampHp = 17;
    const [mara, ivo, pell, sanna] = state.units;
    mara.x = 6; mara.y = 4; ivo.x = 3; ivo.y = 5; pell.x = 5; pell.y = 3; sanna.x = 7; sanna.y = 5;
    state.units[4].hp = 21; state.units[4].x = 8; state.units[4].y = 4;
    state.log.push('The Storm Warden calls the squall down on the reef.', 'Sanna rides the undertow and trades places with Storm Sprite.');
    select(sanna);
  } else if (name === 'dawn') {
    startMission(2, [11, 13, 9, 12]);
    state.phase = 'dawn'; state.round = 7; state.lampHp = 9;
    for (const u of state.units) if (u.side === 'foe') u.hp = 0;
    state.log.push('The Warden breaks apart into rain. Dawn touches the lamp glass.');
    ui.moves = null; ui.selected = null; refreshPanel();
  } else { // cover: mission 1, Mara selected, move overlay and range ring showing
    startMission(0, null);
    state.log.push('Mara Vane takes the gallery watch. Raiders on the reef!');
    select(state.units[0]);
  }
}
poseShot(params.get('shot') || 'cover');
if (!params.has('shot')) startMission(0, null);

function frame() { state.tick++; drawBoard(ctx, state, ui); requestAnimationFrame(frame); }
frame();
