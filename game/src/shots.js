// Screenshot scenes (?shot=cover|play|goal|end): real match states staged for the camera.
import { awardGoal, finishMatch, playerById, teamPlayers } from './world.js';

function place(state, team, number, x, y, facing = 0) {
  const p = teamPlayers(state, team).find((q) => q.number === number);
  p.x = x; p.y = y; p.facing = facing; p.stamina = 0.55 + (number % 4) * 0.12;
  return p;
}

function stageAttack(state) {
  // Gullwick break down the right with the whole pitch, both goals and both teams visible.
  place(state, 0, 1, 150, 420, 0); place(state, 0, 2, 360, 300, 0.3); place(state, 0, 3, 380, 560, -0.2);
  place(state, 0, 4, 610, 470, -0.4); place(state, 0, 5, 830, 300, 0.15);
  const carrier = place(state, 0, 6, 760, 500, -0.55);
  place(state, 1, 1, 1132, 420, Math.PI); place(state, 1, 2, 950, 320, 2.8); place(state, 1, 3, 980, 560, -2.9);
  place(state, 1, 4, 820, 430, 2.6); place(state, 1, 5, 560, 250, 2.9); place(state, 1, 6, 540, 610, -2.8);
  state.ball.owner = carrier.id; state.ball.lastTouch = 0;
  state.ball.x = carrier.x + 22; state.ball.y = carrier.y - 12;
  state.controlledId = carrier.id;
  state.score = [2, 1]; state.clock = 118;
  state.stats = { shots: [7, 5], passes: [34, 29], possession: [66, 52] };
  state.phase = 'play'; state.banner = ''; state.subBanner = '';
}

export function applyShotScene(state, name) {
  if (!name) return false;
  stageAttack(state);
  if (name === 'cover') return true;
  if (name === 'play') {
    // A weighted pass travelling to the winger, charge ring full of intent.
    const passer = playerById(state, state.ball.owner);
    state.ball.owner = null;
    state.ball.x = 812; state.ball.y = 408; state.ball.vx = 420; state.ball.vy = -190; state.ball.z = 18;
    state.controlledId = teamPlayers(state, 0).find((p) => p.number === 5).id;
    state.charge = 0.72; state.chargeKind = 'pass';
    passer.facing = -0.42;
    return true;
  }
  if (name === 'goal') {
    state.ball.owner = null; state.ball.x = 1168; state.ball.y = 392; state.ball.z = 12;
    state.score = [1, 1];
    awardGoal(state, 0);
    state.phaseTime = 0.4;
    return true;
  }
  if (name === 'end') {
    state.clock = 180; state.score = [3, 2];
    finishMatch(state);
    return true;
  }
  return false;
}
