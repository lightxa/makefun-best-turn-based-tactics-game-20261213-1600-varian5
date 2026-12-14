// rules.js — movement over the reef, lamp-light, cover, and honest shot maths.
import { COLS, ROWS, TERRAIN } from './data.js';

export const key = (x, y) => x + ',' + y;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const inBounds = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;

// A small seeded generator: every night on the reef is reproducible, never random at load.
export function makeRng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

export function lampTile(state) {
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++)
    if (state.map[y][x] === 'L') return { x, y };
  return { x: 4, y: 3 };
}

// Tiles the beam sweeps: within 3 of the lamp. Standing in light sharpens your aim.
export const inLampLight = (state, x, y) => dist({ x, y }, lampTile(state)) <= 3;

export function unitAt(state, x, y) {
  return state.units.find(u => u.hp > 0 && u.x === x && u.y === y) || null;
}

// Dijkstra over terrain costs; other bodies block the way, rocks and the lamp always do.
export function reachableTiles(state, unit) {
  const best = new Map([[key(unit.x, unit.y), 0]]);
  const frontier = [{ x: unit.x, y: unit.y, cost: 0 }];
  while (frontier.length) {
    frontier.sort((a, b) => a.cost - b.cost);
    const cur = frontier.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cur.x + dx, y = cur.y + dy;
      if (!inBounds(x, y)) continue;
      const cost = cur.cost + TERRAIN[state.map[y][x]].cost;
      if (cost > unit.move) continue;
      const body = unitAt(state, x, y);
      if (body && body !== unit) continue;
      if (best.has(key(x, y)) && best.get(key(x, y)) <= cost) continue;
      best.set(key(x, y), cost);
      frontier.push({ x, y, cost });
    }
  }
  best.delete(key(unit.x, unit.y));
  return best;
}

// Reef rock between shooter and target breaks the shot; wreckage does not, it only covers.
export function hasLineOfSight(state, a, b) {
  let x = a.x, y = a.y;
  const steps = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)) * 2;
  for (let i = 1; i < steps; i++) {
    const px = Math.round(a.x + (b.x - a.x) * i / steps);
    const py = Math.round(a.y + (b.y - a.y) * i / steps);
    if ((px !== x || py !== y) && state.map[py][px] === '#') return false;
    x = px; y = py;
  }
  return true;
}

// The one place hit chance is decided, so the preview and the real shot always agree.
export function shotPreview(state, attacker, defender) {
  const d = dist(attacker, defender);
  const inRange = d >= 1 && d <= attacker.range;
  const sight = hasLineOfSight(state, attacker, defender);
  let chance = 80;
  const notes = [];
  if (inLampLight(state, attacker.x, attacker.y)) { chance += 15; notes.push('+15 lamp-light'); }
  const cover = TERRAIN[state.map[defender.y][defender.x]].cover;
  if (cover) { chance -= cover; notes.push('−' + cover + ' wreckage cover'); }
  if (d === attacker.range && attacker.range > 1) { chance -= 10; notes.push('−10 at max range'); }
  chance = Math.max(25, Math.min(95, chance));
  return { inRange, sight, chance, damage: attacker.dmg, notes,
           lethal: attacker.dmg >= defender.hp };
}

export function applyDamage(state, target, amount, sourceName) {
  target.hp = Math.max(0, target.hp - amount);
  state.floaters.push({ x: target.x, y: target.y, text: '−' + amount, color: '#ff8f8f', born: state.tick });
  if (target.hp === 0) state.log.push(target.name + ' is swept off the reef by ' + sourceName + '.');
  return target.hp === 0;
}
