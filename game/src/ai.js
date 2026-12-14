// ai.js — the storm's simple, readable brain: close in, prefer the wounded, bite the lamp.
import { dist, lampTile, reachableTiles, shotPreview, applyDamage } from './rules.js';

function pickTarget(state, foe) {
  const keepers = state.units.filter(u => u.side === 'keeper' && u.hp > 0);
  if (!keepers.length) return null;
  // Brutes and the Warden go for the lamp when it is close; the rest hunt keepers.
  const lamp = lampTile(state);
  if (state.lampHp > 0 && (foe.kind === 'brute' || foe.kind === 'warden') && dist(foe, lamp) <= foe.move + foe.range)
    return { x: lamp.x, y: lamp.y, name: 'the lamp', isLamp: true, hp: state.lampHp };
  return keepers.sort((a, b) =>
    (dist(foe, a) + a.hp * 0.35) - (dist(foe, b) + b.hp * 0.35))[0];
}

// One foe's whole activation: step to the best reachable tile, then strike if it can.
export function foeActivation(state, foe, rng) {
  const target = pickTarget(state, foe);
  if (!target) return;
  const tiles = reachableTiles(state, foe);
  let bestTile = { x: foe.x, y: foe.y }, bestScore = Infinity;
  for (const k of tiles.keys()) {
    const [x, y] = k.split(',').map(Number);
    const probe = { ...foe, x, y };
    const canHit = dist(probe, target) <= foe.range && dist(probe, target) >= 1;
    const score = dist(probe, target) * 10 - (canHit ? 100 : 0)
      - (state.map[y][x] === 'W' ? 6 : 0); // raiders like cover too
    if (score < bestScore) { bestScore = score; bestTile = { x, y }; }
  }
  foe.x = bestTile.x; foe.y = bestTile.y;
  const d = dist(foe, target);
  if (d < 1 || d > foe.range) { state.log.push(foe.name + ' splashes closer through the squall.'); return; }
  if (target.isLamp) {
    state.lampHp = Math.max(0, state.lampHp - foe.dmg);
    state.floaters.push({ x: target.x, y: target.y, text: '−' + foe.dmg + ' LAMP', color: '#ffb35c', born: state.tick });
    state.log.push(foe.name + ' hammers the lamp tower for ' + foe.dmg + '! Lamp ' + state.lampHp + ' HP.');
    return;
  }
  const shot = shotPreview(state, foe, target);
  if (!shot.sight) { state.log.push(foe.name + ' loses ' + target.name + ' behind the reef rock.'); return; }
  if (rng() * 100 < shot.chance) {
    state.log.push(foe.name + ' hits ' + target.name + ' with ' + foe.weapon + ' (' + shot.chance + '%).');
    applyDamage(state, target, foe.dmg, foe.name);
  } else {
    state.floaters.push({ x: target.x, y: target.y, text: 'MISS', color: '#cfe8e2', born: state.tick });
    state.log.push(foe.name + ' misses ' + target.name + ' — ' + (shot.notes.join(', ') || 'the squall took it') + '.');
  }
}
