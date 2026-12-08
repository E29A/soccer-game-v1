// Rendering: floodlit quayside pitch, crowd stands, readable kits, HUD and banners.
import { AWAY_KIT, GOAL, HOME_KIT, PALETTE, PITCH, VIEW, clamp } from './config.js';
import { clockText, playerById, teamPlayers } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function drawHarbourBackdrop(ctx, state, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  sky.addColorStop(0, '#0e1e2c'); sky.addColorStop(0.55, '#17384a'); sky.addColorStop(1, '#10202c');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Moon, gulls and distant masts over the harbour.
  ctx.fillStyle = '#f3efe2'; ctx.beginPath(); ctx.arc(1186, 52, 24, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#12202b'; ctx.beginPath(); ctx.arc(1176, 46, 21, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(243,239,226,0.75)'; ctx.lineWidth = 2.4;
  for (let i = 0; i < 7; i++) {
    const gx = 150 + i * 145 + Math.sin(t * 0.7 + i) * 10, gy = 42 + (i % 3) * 17;
    ctx.beginPath(); ctx.moveTo(gx - 13, gy); ctx.quadraticCurveTo(gx - 4, gy - 8, gx, gy);
    ctx.quadraticCurveTo(gx + 4, gy - 8, gx + 13, gy); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(10,22,32,0.85)';
  for (const mx of [34, 66, 1214, 1246]) {
    ctx.fillRect(mx, 470, 5, 250);
    ctx.beginPath(); ctx.moveTo(mx + 2, 478); ctx.lineTo(mx + 2, 640); ctx.lineTo(mx + (mx < 640 ? 44 : -40), 640); ctx.closePath(); ctx.fill();
  }
  // Crowd stands top and bottom: dots that bounce harder after a goal.
  const bounce = 1 + state.crowdPulse * 5;
  for (const bandY of [104, 706]) {
    ctx.fillStyle = '#1b2f42'; ctx.fillRect(58, bandY, 1164, 38);
    for (let i = 0; i < 260; i++) {
      const cx = 66 + ((i * 37) % 1148);
      const cy = bandY + 7 + ((i * 13) % 26) + Math.sin(t * 6 + i * 1.7) * bounce * 0.55;
      ctx.fillStyle = ['#ff6b5a', '#7fe0c3', '#ffd166', '#f3efe2', '#7fb2d9'][i % 5];
      ctx.beginPath(); ctx.arc(cx, cy, 3.1, 0, 6.29); ctx.fill();
    }
  }
  // Floodlight glow cones.
  for (const fx of [110, 1170]) {
    const g = ctx.createRadialGradient(fx, 120, 8, fx, 120, 430);
    g.addColorStop(0, 'rgba(255,241,196,0.30)'); g.addColorStop(1, 'rgba(255,241,196,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.fillStyle = '#fff1c4';
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) ctx.fillRect(fx - 22 + c * 16, 108 + r * 13, 11, 8);
  }
}

function drawPitch(ctx) {
  const { x, y, w, h } = PITCH;
  ctx.fillStyle = PALETTE.sand; roundRect(ctx, x - 46, y - 18, w + 92, h + 36, 18); ctx.fill();
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 2 ? PALETTE.grassA : PALETTE.grassB;
    ctx.fillRect(x + (w / 12) * i, y, w / 12 + 1, h);
  }
  // Mowing sheen and worn centre.
  const sheen = ctx.createLinearGradient(x, y, x, y + h);
  sheen.addColorStop(0, 'rgba(255,255,255,0.10)'); sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
  sheen.addColorStop(1, 'rgba(0,0,0,0.14)');
  ctx.fillStyle = sheen; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.chalk; ctx.lineWidth = 4;
  ctx.strokeRect(x, y, w, h);
  ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, 82, 0, 6.29); ctx.stroke();
  ctx.fillStyle = PALETTE.chalk; ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, 5, 0, 6.29); ctx.fill();
  for (const side of [0, 1]) {
    const gx = side === 0 ? x : x + w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(side === 0 ? gx : gx - 168, y + h / 2 - 150, 168, 300); // penalty box
    ctx.strokeRect(side === 0 ? gx : gx - 66, y + h / 2 - 84, 66, 168); // six-yard box
    ctx.beginPath(); ctx.arc(gx + dir * 118, y + h / 2, 5, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(gx + dir * 118, y + h / 2, 62, side === 0 ? -0.95 : Math.PI - 0.95, side === 0 ? 0.95 : Math.PI + 0.95); ctx.stroke();
    // Goal frame and net.
    const netX = side === 0 ? gx - GOAL.depth : gx;
    ctx.fillStyle = 'rgba(243,239,226,0.20)';
    ctx.fillRect(netX, y + h / 2 - GOAL.mouth / 2, GOAL.depth, GOAL.mouth);
    ctx.strokeStyle = 'rgba(243,239,226,0.55)'; ctx.lineWidth = 1.4;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(netX + (GOAL.depth / 4) * i, y + h / 2 - GOAL.mouth / 2);
      ctx.lineTo(netX + (GOAL.depth / 4) * i, y + h / 2 + GOAL.mouth / 2); ctx.stroke();
    }
    for (let i = 1; i < 7; i++) {
      ctx.beginPath(); ctx.moveTo(netX, y + h / 2 - GOAL.mouth / 2 + (GOAL.mouth / 7) * i);
      ctx.lineTo(netX + GOAL.depth, y + h / 2 - GOAL.mouth / 2 + (GOAL.mouth / 7) * i); ctx.stroke();
    }
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6;
    ctx.strokeRect(netX, y + h / 2 - GOAL.mouth / 2, GOAL.depth, GOAL.mouth);
    ctx.strokeStyle = PALETTE.chalk; ctx.lineWidth = 4;
  }
  for (const [cx, cy, a0] of [[x, y, 0], [x + w, y, Math.PI / 2], [x + w, y + h, Math.PI], [x, y + h, -Math.PI / 2]]) {
    ctx.beginPath(); ctx.arc(cx, cy, 20, a0, a0 + Math.PI / 2); ctx.stroke();
  }
}

function drawPlayer(ctx, state, p) {
  const kit = p.team === 0 ? HOME_KIT : AWAY_KIT;
  const controlled = p.id === state.controlledId;
  const owner = state.ball.owner === p.id;
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath(); ctx.ellipse(p.x + 3, p.y + 17, 17, 6, 0, 0, 6.29); ctx.fill();
  if (controlled) {
    ctx.strokeStyle = PALETTE.mint; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(p.x, p.y, 29 + Math.sin(p.runPhase * 0.6) * 1.6, 0, 6.29); ctx.stroke();
    ctx.fillStyle = PALETTE.mint;
    ctx.beginPath(); ctx.moveTo(p.x - 9, p.y - 42); ctx.lineTo(p.x + 9, p.y - 42); ctx.lineTo(p.x, p.y - 31); ctx.closePath(); ctx.fill();
  }
  if (owner && !controlled) {
    ctx.strokeStyle = 'rgba(255,209,102,0.9)'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(p.x, p.y, 28, 0, 6.29); ctx.stroke();
  }
  // Legs in stride, then striped shirt disc, head and number.
  const stride = Math.sin(p.runPhase) * 9;
  ctx.strokeStyle = kit.shorts; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(p.x, p.y + 8); ctx.lineTo(p.x + Math.cos(p.facing) * stride - 6, p.y + 20);
  ctx.moveTo(p.x, p.y + 8); ctx.lineTo(p.x - Math.cos(p.facing) * stride + 6, p.y + 20);
  ctx.stroke();
  ctx.save();
  ctx.beginPath(); ctx.arc(p.x, p.y, 20, 0, 6.29); ctx.clip();
  ctx.fillStyle = kit.shirt; ctx.fillRect(p.x - 21, p.y - 21, 42, 42);
  ctx.fillStyle = kit.stripe;
  if (p.team === 0) { ctx.fillRect(p.x - 14, p.y - 21, 9, 42); ctx.fillRect(p.x + 5, p.y - 21, 9, 42); }
  else { ctx.fillRect(p.x - 21, p.y - 21, 42, 10); ctx.fillRect(p.x - 21, p.y + 12, 42, 6); }
  ctx.restore();
  ctx.strokeStyle = 'rgba(16,32,44,0.85)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(p.x, p.y, 20, 0, 6.29); ctx.stroke();
  ctx.fillStyle = '#f2c49b'; ctx.beginPath(); ctx.arc(p.x, p.y - 2, 7.2, 0, 6.29); ctx.fill();
  ctx.fillStyle = p.team === 0 ? '#5b341f' : '#18222e';
  ctx.beginPath(); ctx.arc(p.x, p.y - 4.5, 7.2, Math.PI, 6.29); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), p.x, p.y + 10.5);
  // Stamina arc under the ring.
  ctx.strokeStyle = 'rgba(16,32,44,0.55)'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.arc(p.x, p.y, 25, Math.PI * 0.18, Math.PI * 0.82); ctx.stroke();
  ctx.strokeStyle = p.stamina > 0.28 ? PALETTE.mint : PALETTE.coral;
  ctx.beginPath(); ctx.arc(p.x, p.y, 25, Math.PI * 0.18, Math.PI * (0.18 + 0.64 * clamp(p.stamina, 0, 1))); ctx.stroke();
}

// Dashed gold lane to the furthest-forward teammate: shaping a move, made visible.
function drawPassLane(ctx, state) {
  const owner = playerById(state, state.ball.owner);
  if (!owner || owner.team !== 0 || state.phase !== 'play') return;
  const target = teamPlayers(state, 0).filter((q) => q.id !== owner.id && q.role !== 'GK')
    .sort((a, b) => (b.x - a.x))[0];
  if (!target) return;
  ctx.strokeStyle = 'rgba(255,209,102,0.85)'; ctx.lineWidth = 3; ctx.setLineDash([9, 8]);
  ctx.beginPath(); ctx.moveTo(state.ball.x, state.ball.y); ctx.lineTo(target.x, target.y); ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(target.x, target.y, 27, 0, 6.29); ctx.stroke();
}

function drawBall(ctx, state) {
  const b = state.ball;
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath(); ctx.ellipse(b.x + 2, b.y + 8, 11 - Math.min(5, b.z * 0.03), 4, 0, 0, 6.29); ctx.fill();
  const lift = Math.min(30, b.z * 0.16);
  const r = 10.5 + lift * 0.08;
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(b.x, b.y - lift, r, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#20304a'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = PALETTE.coral;
  for (let i = 0; i < 5; i++) {
    const a = b.spin + (i / 5) * 6.29;
    ctx.beginPath(); ctx.arc(b.x + Math.cos(a) * r * 0.58, b.y - lift + Math.sin(a) * r * 0.58, r * 0.24, 0, 6.29); ctx.fill();
  }
  ctx.fillStyle = '#20304a'; ctx.beginPath(); ctx.arc(b.x, b.y - lift, r * 0.3, 0, 6.29); ctx.fill();
}

function drawScoreboard(ctx, state) {
  ctx.fillStyle = 'rgba(13,26,36,0.92)'; roundRect(ctx, 318, 16, 644, 72, 14); ctx.fill();
  ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 2.4; roundRect(ctx, 318, 16, 644, 72, 14); ctx.stroke();
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.coral; ctx.font = '900 27px system-ui, sans-serif'; ctx.textAlign = 'right';
  ctx.fillText('GULLWICK', 548, 43);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 42px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(`${state.score[0]} - ${state.score[1]}`, 640, 43);
  ctx.fillStyle = PALETTE.mint; ctx.font = '900 27px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('NIGHT FERRY', 732, 43);
  ctx.fillStyle = PALETTE.gold; ctx.font = '800 21px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(`HARBOUR CUP  ·  ${clockText(state)}`, 640, 74);
  // Possession ribbon.
  const total = Math.max(0.001, state.stats.possession[0] + state.stats.possession[1]);
  const share = state.stats.possession[0] / total;
  ctx.fillStyle = PALETTE.coral; ctx.fillRect(408, 92, 464 * share, 6);
  ctx.fillStyle = '#2c4a7c'; ctx.fillRect(408 + 464 * share, 92, 464 * (1 - share), 6);
}

function drawBanner(ctx, state) {
  if (!['kickoff', 'goal', 'restart', 'fulltime'].includes(state.phase)) return;
  const big = state.phase === 'goal' || state.phase === 'fulltime';
  ctx.fillStyle = big ? 'rgba(13,26,36,0.88)' : 'rgba(13,26,36,0.78)';
  roundRect(ctx, 290, big ? 300 : 338, 700, big ? 168 : 112, 20); ctx.fill();
  ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 3; roundRect(ctx, 290, big ? 300 : 338, 700, big ? 168 : 112, 20); ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff'; ctx.font = `900 ${big ? 52 : 40}px system-ui, sans-serif`;
  ctx.fillText(state.banner, 640, big ? 356 : 378);
  ctx.fillStyle = PALETTE.mint; ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillText(state.subBanner, 640, big ? 414 : 420);
  if (state.phase === 'fulltime') {
    const poss = Math.round(100 * state.stats.possession[0] / Math.max(0.001, state.stats.possession[0] + state.stats.possession[1]));
    ctx.fillStyle = '#f3efe2'; ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText(`Shots ${state.stats.shots[0]}-${state.stats.shots[1]}   Passes ${state.stats.passes[0]}-${state.stats.passes[1]}   Possession ${poss}%`, 640, 448);
  }
}

function drawControlsHint(ctx, state) {
  ctx.fillStyle = 'rgba(13,26,36,0.86)'; roundRect(ctx, 238, 756, 804, 34, 10); ctx.fill();
  ctx.fillStyle = '#f3efe2'; ctx.font = '700 17px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('WASD move · mouse aim · CLICK pass · RIGHT-CLICK shoot · SHIFT sprint · SPACE press · TAB switch', 640, 774);
  if (state.chargeKind) {
    ctx.fillStyle = 'rgba(13,26,36,0.85)'; roundRect(ctx, 520, 716, 240, 24, 8); ctx.fill();
    ctx.fillStyle = state.charge > 0.82 ? PALETTE.coral : PALETTE.gold;
    ctx.fillRect(526, 722, 228 * clamp(state.charge, 0, 1), 12);
  }
}

export function renderGame(ctx, state, t) {
  ctx.save();
  if (state.shake > 0.2) ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  drawHarbourBackdrop(ctx, state, t);
  drawPitch(ctx);
  drawPassLane(ctx, state);
  const sorted = [...state.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, state, p);
  drawBall(ctx, state);
  for (const c of state.confetti) {
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot);
    ctx.fillStyle = c.hue; ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
    ctx.restore();
  }
  drawScoreboard(ctx, state);
  drawBanner(ctx, state);
  drawControlsHint(ctx, state);
  if (state.paused) {
    ctx.fillStyle = 'rgba(10,20,28,0.62)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.fillStyle = '#ffffff'; ctx.font = '900 54px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.fillText('PAUSED', 640, 400);
  }
  ctx.restore();
}
export { playerById };
