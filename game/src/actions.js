// Ball actions: weighted passing, rising shots, tackling, possession and out-of-bounds.
import { GOAL, PITCH, TUNING, clamp, dist, unit } from './config.js';
import { awardGoal, playerById, resetKickoff, teamPlayers } from './world.js';
import { playCrowdGoal, playKick, playPost, playTackle, playWhistle } from './audio.js';

export function bestPassTarget(state, passer, aim) {
  const mates = teamPlayers(state, passer.team).filter((p) => p.id !== passer.id && p.role !== 'GK');
  let best = null, bestScore = -Infinity;
  for (const m of mates) {
    const to = unit(m.x - passer.x, m.y - passer.y);
    const alignment = to.x * aim.x + to.y * aim.y;
    const forward = passer.team === 0 ? (m.x - passer.x) / PITCH.w : (passer.x - m.x) / PITCH.w;
    const openness = Math.min(...teamPlayers(state, 1 - passer.team).map((o) => dist(o, m))) / 220;
    const score = alignment * 2.4 + forward * 0.8 + clamp(openness, 0, 1) * 0.7 - dist(passer, m) / 900;
    if (score > bestScore) { bestScore = score; best = m; }
  }
  return best;
}

export function executePass(state, passer, aim) {
  const target = bestPassTarget(state, passer, aim);
  if (!target) return false;
  // Lead the receiver into space so the pass travels to where they will be.
  const lead = 0.32;
  const tx = target.x + target.vx * lead, ty = target.y + target.vy * lead;
  const dir = unit(tx - passer.x, ty - passer.y);
  const tired = passer.stamina < 0.25 ? 0.78 : 1;
  state.ball.owner = null;
  state.ball.x = passer.x + dir.x * 26; state.ball.y = passer.y + dir.y * 26;
  state.ball.vx = dir.x * TUNING.passSpeed * tired;
  state.ball.vy = dir.y * TUNING.passSpeed * tired;
  state.ball.z = 0; state.ball.vz = 0; state.ball.lastTouch = passer.team;
  passer.kickCooldown = 0.45; passer.facing = Math.atan2(dir.y, dir.x);
  state.stats.passes[passer.team] += 1;
  if (passer.team === 0) state.controlledId = target.id;
  playKick(0.35);
  return true;
}

export function executeShot(state, shooter, aim, charge = 0.65) {
  const goalX = shooter.team === 0 ? PITCH.x + PITCH.w + GOAL.depth : PITCH.x - GOAL.depth;
  const corner = aim.y < 420 ? 420 - GOAL.mouth / 2 + 22 : 420 + GOAL.mouth / 2 - 22;
  const dir = unit(goalX - shooter.x, corner - shooter.y);
  const tired = shooter.stamina < 0.25 ? 0.8 : 1;
  const power = (0.62 + charge * 0.55) * tired;
  state.ball.owner = null;
  state.ball.x = shooter.x + dir.x * 26; state.ball.y = shooter.y + dir.y * 26;
  state.ball.vx = dir.x * TUNING.shotSpeed * power;
  state.ball.vy = dir.y * TUNING.shotSpeed * power;
  state.ball.vz = 150 + charge * 190; // the shot rises, then dips
  state.ball.lastTouch = shooter.team;
  shooter.kickCooldown = 0.6; shooter.facing = Math.atan2(dir.y, dir.x);
  state.stats.shots[shooter.team] += 1;
  playKick(0.5 + charge * 0.5);
}

export function tryTackles(state, dt) {
  const owner = playerById(state, state.ball.owner);
  if (!owner) return;
  for (const p of state.players) {
    p.tackleCooldown = Math.max(0, p.tackleCooldown - dt);
    if (p.team === owner.team || p.tackleCooldown > 0) continue;
    if (dist(p, owner) < TUNING.tackleRange && p.stamina > 0.18) {
      const success = p.role === 'GK' ? 0.9 : 0.62;
      p.tackleCooldown = TUNING.stealCooldown;
      if (Math.random() < success) {
        state.ball.owner = p.id; state.ball.lastTouch = p.team;
        owner.stamina = clamp(owner.stamina - 0.05, 0, 1);
        if (p.team === 0) state.controlledId = p.id;
        playTackle();
        return;
      }
      p.stamina = clamp(p.stamina - 0.06, 0.1, 1);
    }
  }
}

function collectLooseBall(state) {
  if (state.ball.owner) return;
  const speed = Math.hypot(state.ball.vx, state.ball.vy);
  for (const p of state.players) {
    if (p.kickCooldown > 0) continue;
    const reach = p.role === 'GK' ? 40 : 30;
    if (dist(p, state.ball) < reach && state.ball.z < 46) {
      if (speed > 620 && p.role !== 'GK' && Math.random() < 0.55) continue; // too hot to control
      state.ball.owner = p.id; state.ball.lastTouch = p.team;
      state.ball.vx = 0; state.ball.vy = 0; state.ball.z = 0; state.ball.vz = 0;
      if (p.team === 0) state.controlledId = p.id;
      return;
    }
  }
}

export function updateBall(state, dt) {
  const b = state.ball;
  for (const p of state.players) p.kickCooldown = Math.max(0, p.kickCooldown - dt);
  const owner = playerById(state, b.owner);
  if (owner) {
    state.stats.possession[owner.team] += dt;
    const ahead = TUNING.dribbleGap + Math.hypot(owner.vx, owner.vy) * 0.035;
    b.x = owner.x + Math.cos(owner.facing) * ahead;
    b.y = owner.y + Math.sin(owner.facing) * ahead;
    b.z = 0; b.spin += dt * 6;
    tryTackles(state, dt);
    return;
  }
  b.x += b.vx * dt; b.y += b.vy * dt;
  b.z = Math.max(0, b.z + b.vz * dt); b.vz -= 620 * dt;
  if (b.z === 0) b.vz = Math.abs(b.vz) > 90 ? -b.vz * 0.38 : 0;
  const drag = Math.exp(-TUNING.ballFriction * dt * (b.z > 2 ? 0.35 : 1));
  b.vx *= drag; b.vy *= drag; b.spin += dt * Math.hypot(b.vx, b.vy) * 0.02;

  const mouthTop = 420 - GOAL.mouth / 2, mouthBottom = 420 + GOAL.mouth / 2;
  const inMouth = b.y > mouthTop && b.y < mouthBottom;
  // Posts: ping back into play.
  for (const px of [PITCH.x, PITCH.x + PITCH.w]) {
    for (const py of [mouthTop, mouthBottom]) {
      if (Math.hypot(b.x - px, b.y - py) < 13) { b.vx = -b.vx * 0.72; b.vy = (b.y - py) * 6; playPost(); }
    }
  }
  if (b.x > PITCH.x + PITCH.w + 8 && inMouth) { awardGoal(state, 0); playCrowdGoal(); playWhistle(); return; }
  if (b.x < PITCH.x - 8 && inMouth) { awardGoal(state, 1); playCrowdGoal(); playWhistle(); return; }
  if (b.y < PITCH.y - 6 || b.y > PITCH.y + PITCH.h + 6) return restartFromTouchline(state, 'Throw-in');
  if (b.x < PITCH.x - 6 || b.x > PITCH.x + PITCH.w + 6) {
    return restartFromTouchline(state, b.lastTouch === 0 ? 'Goal kick' : 'Corner');
  }
  collectLooseBall(state);
}

function restartFromTouchline(state, label) {
  const team = 1 - state.ball.lastTouch;
  const spot = {
    x: clamp(state.ball.x, PITCH.x + 60, PITCH.x + PITCH.w - 60),
    y: clamp(state.ball.y, PITCH.y + 46, PITCH.y + PITCH.h - 46),
  };
  const taker = teamPlayers(state, team).filter((p) => p.role !== 'GK')
    .sort((a, b) => dist(a, spot) - dist(b, spot))[0];
  taker.x = spot.x; taker.y = spot.y;
  state.ball.x = spot.x; state.ball.y = spot.y;
  state.ball.vx = 0; state.ball.vy = 0; state.ball.z = 0; state.ball.vz = 0;
  state.ball.owner = taker.id; state.ball.lastTouch = team;
  if (team === 0) state.controlledId = taker.id;
  state.banner = label.toUpperCase();
  state.subBanner = team === 0 ? 'Gullwick ball' : 'Night Ferry ball';
  state.phase = 'restart'; state.phaseTime = 0;
  playWhistle();
}
export { resetKickoff };
