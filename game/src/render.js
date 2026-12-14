// render.js — painting the reef at night: tiles, lamp beam, keepers, storm-things, overlays.
import { COLS, ROWS } from './data.js';
import { inLampLight, lampTile } from './rules.js';

export const TILE = 72, OX = 16, OY = 12;
export const tileAtPixel = (px, py) => ({
  x: Math.floor((px - OX) / TILE), y: Math.floor((py - OY) / TILE),
});

const TILE_COLORS = { '.': '#14506e', '~': '#0b3552', '#': '#3d4a52', 'W': '#5d4a2f', 'S': '#8a7a52', 'L': '#6b5320' };

function drawTile(ctx, state, x, y) {
  const t = state.map[y][x], px = OX + x * TILE, py = OY + y * TILE;
  ctx.fillStyle = TILE_COLORS[t];
  ctx.fillRect(px, py, TILE, TILE);
  // Deterministic speckle so water and sand never look flat or flicker between frames.
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  for (let i = 0; i < 3; i++) {
    const sx = px + ((x * 37 + y * 17 + i * 23) % 58) + 6;
    const sy = py + ((x * 13 + y * 41 + i * 19) % 58) + 6;
    ctx.fillRect(sx, sy, t === '~' ? 12 : 5, 2);
  }
  if (t === '#') { // jagged reef rock
    ctx.fillStyle = '#57666e';
    ctx.beginPath();
    ctx.moveTo(px + 8, py + 62); ctx.lineTo(px + 24, py + 22); ctx.lineTo(px + 40, py + 44);
    ctx.lineTo(px + 52, py + 14); ctx.lineTo(px + 66, py + 62); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8f2f0'; ctx.fillRect(px + 20, py + 58, 32, 4); // foam at its foot
  }
  if (t === 'W') { // broken hull planks: cover you can read at a glance
    ctx.strokeStyle = '#a87f45'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(px + 10, py + 56); ctx.lineTo(px + 62, py + 22); ctx.stroke();
    ctx.strokeStyle = '#7d5c30';
    ctx.beginPath(); ctx.moveTo(px + 12, py + 34); ctx.lineTo(px + 58, py + 58); ctx.stroke();
    ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 11px Georgia'; ctx.fillText('COVER', px + 14, py + 14);
  }
  if (inLampLight(state, x, y)) { ctx.fillStyle = 'rgba(255,205,90,0.16)'; ctx.fillRect(px, py, TILE, TILE); }
  ctx.strokeStyle = 'rgba(6,24,36,0.55)'; ctx.lineWidth = 1;
  ctx.strokeRect(px + .5, py + .5, TILE - 1, TILE - 1);
}

function drawLamp(ctx, state) {
  const l = lampTile(state), cx = OX + l.x * TILE + TILE / 2, cy = OY + l.y * TILE + TILE / 2;
  const sweep = state.tick * 0.012;
  for (const off of [0, Math.PI]) { // the rotating beam, drawn under the units
    const grad = ctx.createRadialGradient(cx, cy, 6, cx, cy, TILE * 3.4);
    grad.addColorStop(0, 'rgba(255,220,130,0.34)'); grad.addColorStop(1, 'rgba(255,220,130,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, TILE * 3.4, sweep + off - .32, sweep + off + .32); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#e8e2d2'; // striped tower
  ctx.fillRect(cx - 13, cy - 8, 26, 34);
  ctx.fillStyle = '#b3402e'; ctx.fillRect(cx - 13, cy + 2, 26, 8); ctx.fillRect(cx - 13, cy + 18, 26, 8);
  ctx.fillStyle = state.lampHp === 0 && state.mission.lampHp ? '#555' : '#ffe9a8';
  ctx.beginPath(); ctx.arc(cx, cy - 16, 11, 0, 7); ctx.fill();
  ctx.strokeStyle = '#2b2b2b'; ctx.strokeRect(cx - 12, cy - 28, 24, 24);
  if (state.mission.lampHp) {
    ctx.fillStyle = '#000a'; ctx.fillRect(cx - 24, cy + 28, 48, 7);
    ctx.fillStyle = '#ffb35c'; ctx.fillRect(cx - 23, cy + 29, 46 * state.lampHp / state.mission.lampHp, 5);
  }
}

function drawUnit(ctx, state, u, ui) {
  const cx = OX + u.x * TILE + TILE / 2, cy = OY + u.y * TILE + TILE / 2 - 4;
  const spent = u.side === 'keeper' && u.acted;
  ctx.globalAlpha = spent ? 0.45 : 1;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 24, 22, 7, 0, 0, 7); ctx.fill();
  // Distinct silhouettes: keepers are round oilskin discs, foes are spiked storm shapes.
  ctx.fillStyle = u.color; ctx.strokeStyle = u.trim; ctx.lineWidth = 3;
  ctx.beginPath();
  if (u.side === 'keeper') ctx.arc(cx, cy, 23, 0, 7);
  else for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 17 : 26;
    const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#10222e'; ctx.font = 'bold 24px Georgia'; ctx.textAlign = 'center';
  ctx.fillText(u.glyph, cx, cy + 8);
  ctx.font = 'bold 10.5px Georgia'; ctx.fillStyle = '#fff';
  ctx.shadowColor = '#000'; ctx.shadowBlur = 3;
  ctx.fillText(u.name.split(' ')[0].toUpperCase(), cx, cy + 38);
  ctx.shadowBlur = 0; ctx.textAlign = 'left';
  ctx.fillStyle = '#000a'; ctx.fillRect(cx - 22, cy - 34, 44, 6);
  ctx.fillStyle = u.hp / u.maxHp > .35 ? '#7ee08a' : '#ff8f8f';
  ctx.fillRect(cx - 21, cy - 33, 42 * Math.max(0, u.hp) / u.maxHp, 4);
  if (ui.selected === u) {
    ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, 30 + Math.sin(state.tick * .15) * 2, 0, 7); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawSideNote(ctx, state) {
  const x = OX + COLS * TILE + 14;
  ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 15px Georgia';
  ctx.fillText('OBJECTIVE', x, 34);
  ctx.fillStyle = '#eaf4f2'; ctx.font = '14px Georgia';
  const words = state.mission.objective.split(' ');
  let line = '', yy = 56;
  for (const w of words) {
    if ((line + w).length > 17) { ctx.fillText(line, x, yy); yy += 19; line = ''; }
    line += w + ' ';
  }
  ctx.fillText(line, x, yy);
  const foes = state.units.filter(u => u.side === 'foe' && u.hp > 0).length;
  const crew = state.units.filter(u => u.side === 'keeper' && u.hp > 0).length;
  ctx.font = 'bold 15px Georgia'; ctx.fillStyle = '#ff9e9e';
  ctx.fillText('☠ Foes left: ' + foes, x, yy + 42);
  ctx.fillStyle = '#7ee08a'; ctx.fillText('⚓ Crew up: ' + crew + '/4', x, yy + 66);
  if (state.mission.lampHp) { ctx.fillStyle = '#ffb35c'; ctx.fillText('🗼 Lamp: ' + state.lampHp + ' HP', x, yy + 90); }
  ctx.fillStyle = '#9fc4bd'; ctx.font = '12.5px Georgia';
  ['Gold wash = lamp-light', '+15% to hit from it.', '', 'Wreckage = cover,', '−25% to be hit there.', '', 'Deep channel costs 2.', 'Reef rock blocks shots.'].forEach((s, i) =>
    ctx.fillText(s, x, yy + 132 + i * 17));
}

export function drawBoard(ctx, state, ui) {
  ctx.clearRect(0, 0, 920, 600);
  const sea = ctx.createLinearGradient(0, 0, 0, 600);
  sea.addColorStop(0, '#0d3a55'); sea.addColorStop(1, '#07202f');
  ctx.fillStyle = sea; ctx.fillRect(0, 0, 920, 600);
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTile(ctx, state, x, y);
  // Move overlay first, then the attack-range ring, so neither hides the board.
  if (ui.moves) for (const k of ui.moves.keys()) {
    const [x, y] = k.split(',').map(Number);
    ctx.fillStyle = 'rgba(126,224,138,0.34)';
    ctx.fillRect(OX + x * TILE + 4, OY + y * TILE + 4, TILE - 8, TILE - 8);
    ctx.strokeStyle = '#7ee08a'; ctx.strokeRect(OX + x * TILE + 4.5, OY + y * TILE + 4.5, TILE - 9, TILE - 9);
  }
  if (ui.selected && !ui.selected.acted) {
    const u = ui.selected;
    ctx.strokeStyle = 'rgba(255,110,110,0.85)'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
    ctx.strokeRect(OX + (u.x - u.range) * TILE, OY + (u.y - u.range) * TILE,
      TILE * (u.range * 2 + 1), TILE * (u.range * 2 + 1));
    ctx.setLineDash([]);
    ctx.fillStyle = '#ff9e9e'; ctx.font = 'bold 12px Georgia';
    ctx.fillText(u.weapon + ' range ' + u.range, OX + (u.x - u.range) * TILE + 4, OY + (u.y - u.range) * TILE - 5);
  }
  drawLamp(ctx, state);
  for (const u of state.units) if (u.hp > 0) drawUnit(ctx, state, u, ui);
  if (ui.hover && ui.hover.x >= 0 && ui.hover.x < COLS && ui.hover.y >= 0 && ui.hover.y < ROWS) {
    ctx.strokeStyle = '#ffffffcc'; ctx.lineWidth = 2;
    ctx.strokeRect(OX + ui.hover.x * TILE + 2, OY + ui.hover.y * TILE + 2, TILE - 4, TILE - 4);
  }
  ctx.font = 'bold 17px Georgia'; ctx.textAlign = 'center';
  for (const f of state.floaters) {
    const age = state.tick - f.born;
    if (age > 55) continue;
    ctx.globalAlpha = 1 - age / 55; ctx.fillStyle = f.color;
    ctx.fillText(f.text, OX + f.x * TILE + TILE / 2, OY + f.y * TILE + 8 - age * .5);
  }
  ctx.globalAlpha = 1; ctx.textAlign = 'left';
  drawSideNote(ctx, state);
  if (state.phase === 'won' || state.phase === 'lost' || state.phase === 'dawn') {
    ctx.fillStyle = 'rgba(4,16,24,0.72)'; ctx.fillRect(0, 190, 920, 190);
    ctx.textAlign = 'center';
    ctx.fillStyle = state.phase === 'lost' ? '#ff8f8f' : '#ffd98a';
    ctx.font = 'bold 52px Georgia';
    ctx.fillText(state.phase === 'lost' ? 'THE LIGHT GOES OUT'
      : state.phase === 'dawn' ? '☀ DAWN — THE REEF IS SAFE' : 'MISSION CLEAR', 460, 262);
    ctx.fillStyle = '#eaf4f2'; ctx.font = '19px Georgia';
    ctx.fillText(state.phase === 'lost' ? 'Press R to relight and try the mission again.'
      : state.phase === 'dawn' ? 'Three missions weathered. The ships pass safe. Press R to play the night again.'
      : 'Crew mended +6. Click End Turn for the next mission.', 460, 302);
    ctx.textAlign = 'left';
  }
}
