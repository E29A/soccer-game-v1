// Team AI: formation zones that shift with the ball, pressing, marking and goalkeeping.
import { PITCH, TUNING, clamp, dist } from './config.js';
import { playerById, teamPlayers } from './world.js';

export function moveToward(p, tx, ty, speed, dt) {
  const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
  if (d < 4) { p.vx *= 0.7; p.vy *= 0.7; return; }
  const step = Math.min(d, speed * p.pace * (0.72 + p.stamina * 0.28) * dt);
  p.x += (dx / d) * step; p.y += (dy / d) * step;
  p.vx = (dx / d) * speed; p.vy = (dy / d) * speed;
  p.facing = Math.atan2(dy, dx); p.runPhase += dt * 11;
}

function zoneTarget(state, p) {
  const ballPull = (state.ball.x - 640) / PITCH.w;
  const attack = p.team === 0 ? 1 : -1;
  const owner = playerById(state, state.ball.owner);
  const weHaveIt = owner && owner.team === p.team;
  let x = p.homeX + ballPull * 300 * attack * attack;
  x += attack * (weHaveIt ? 70 : -46);
  let y = p.homeY + (state.ball.y - 420) * 0.22;
  if (p.role === 'FW' && weHaveIt) y += (p.homeY < 420 ? -34 : 34); // stretch the pitch wide
  return { x: clamp(x, PITCH.x + 26, PITCH.x + PITCH.w - 26), y: clamp(y, PITCH.y + 24, PITCH.y + PITCH.h - 24) };
}

export function updateGoalkeeper(state, p, dt) {
  const goalX = p.team === 0 ? PITCH.x + 30 : PITCH.x + PITCH.w - 30;
  const threat = clamp((p.team === 0 ? (state.ball.x - PITCH.x) : (PITCH.x + PITCH.w - state.ball.x)) / 420, 0, 1);
  const comeOut = (1 - threat) * 46;
  const tx = goalX + (p.team === 0 ? comeOut : -comeOut);
  const ty = clamp(420 + (state.ball.y - 420) * 0.62, 420 - 92, 420 + 92);
  moveToward(p, tx, ty, 235, dt);
}

export function updateTeamAI(state, dt, pressHeld) {
  const owner = playerById(state, state.ball.owner);
  for (const team of [0, 1]) {
    const mates = teamPlayers(state, team)
      .filter((p) => p.role !== 'GK' && p.id !== state.ball.owner)
      .sort((a, b) => dist(a, state.ball) - dist(b, state.ball));
    mates.forEach((p, rank) => {
      if (team === 0 && p.id === state.controlledId) return;
      const defending = owner && owner.team !== team;
      const loose = !owner;
      if (p.role === 'GK') return;
      if ((defending || loose) && rank === 0) {
        // Nearest defender presses the carrier; home press button sends a second man.
        moveToward(p, state.ball.x, state.ball.y, team === 1 ? 224 : 232, dt);
        p.stamina = clamp(p.stamina - TUNING.staminaDrain * dt * 0.7, 0.12, 1);
      } else if (defending && rank === 1 && (team === 1 || pressHeld)) {
        const carrier = owner;
        moveToward(p, carrier.x + (team === 0 ? 54 : -54), carrier.y + (p.y < carrier.y ? -42 : 42), 216, dt);
        p.stamina = clamp(p.stamina - TUNING.staminaDrain * dt, 0.12, 1);
      } else {
        const z = zoneTarget(state, p);
        moveToward(p, z.x, z.y, 176, dt);
        p.stamina = clamp(p.stamina + TUNING.staminaRegen * dt, 0, 1);
      }
    });
    for (const p of teamPlayers(state, team)) if (p.role === 'GK') updateGoalkeeper(state, p, dt);
  }
}

// Away team on the ball: dribble at goal, pass when pressed, shoot in range.
export function awayCarrierDecision(state) {
  const carrier = playerById(state, state.ball.owner);
  if (!carrier || carrier.team !== 1) return null;
  const goal = { x: PITCH.x, y: 420 };
  const nearestHome = Math.min(...teamPlayers(state, 0).map((p) => dist(p, carrier)));
  if (dist(carrier, goal) < 330 && Math.abs(carrier.y - 420) < 210) return { kind: 'shoot', target: goal };
  if (nearestHome < 92) {
    const open = teamPlayers(state, 1)
      .filter((p) => p.id !== carrier.id && p.role !== 'GK')
      .sort((a, b) => (Math.min(...teamPlayers(state, 0).map((h) => dist(h, b))) - Math.min(...teamPlayers(state, 0).map((h) => dist(h, a)))))[0];
    if (open) return { kind: 'pass', target: open };
  }
  return { kind: 'dribble', target: goal };
}
