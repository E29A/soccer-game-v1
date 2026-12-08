// Match state: two six-a-side teams, the ball, clock, score and set-piece resets.
import { FORMATION, MATCH_SECONDS, PITCH, pitchPoint } from './config.js';

let nextId = 1;
function makePlayer(team, slot) {
  const home = team === 0 ? pitchPoint(slot.x, slot.y) : pitchPoint(1 - slot.x, slot.y);
  return {
    id: nextId++, team, role: slot.role, number: FORMATION.indexOf(slot) + 1,
    x: home.x, y: home.y, homeX: home.x, homeY: home.y, vx: 0, vy: 0,
    facing: team === 0 ? 0 : Math.PI, pace: slot.pace, stamina: 1,
    kickCooldown: 0, tackleCooldown: 0, runPhase: Math.random() * 6.28,
  };
}

export function createMatch() {
  nextId = 1;
  const players = [];
  for (const team of [0, 1]) for (const slot of FORMATION) players.push(makePlayer(team, slot));
  const state = {
    players,
    ball: { x: 640, y: 420, vx: 0, vy: 0, z: 0, vz: 0, owner: null, lastTouch: 0, spin: 0 },
    score: [0, 0], clock: 0, phase: 'kickoff', phaseTime: 0,
    banner: 'GULLWICK HARBOUR CUP', subBanner: 'WASD move - click pass - right-click shoot',
    controlledId: null, charge: 0, chargeKind: null, stats: { shots: [0, 0], passes: [0, 0], possession: [0, 0] },
    confetti: [], crowdPulse: 0, shake: 0, paused: false, difficulty: 1,
  };
  resetKickoff(state, 0);
  return state;
}

export function playerById(state, id) { return state.players.find((p) => p.id === id) || null; }
export function teamPlayers(state, team) { return state.players.filter((p) => p.team === team); }

export function resetKickoff(state, teamWithBall) {
  for (const p of state.players) {
    p.x = p.homeX; p.y = p.homeY; p.vx = 0; p.vy = 0;
    p.facing = p.team === 0 ? 0 : Math.PI;
  }
  const centre = pitchPoint(0.5, 0.5);
  state.ball.x = centre.x; state.ball.y = centre.y;
  state.ball.vx = 0; state.ball.vy = 0; state.ball.z = 0; state.ball.vz = 0;
  const taker = teamPlayers(state, teamWithBall).find((p) => p.role === 'MF');
  taker.x = centre.x + (teamWithBall === 0 ? -26 : 26); taker.y = centre.y;
  state.ball.owner = taker.id; state.ball.lastTouch = teamWithBall;
  state.controlledId = teamWithBall === 0 ? taker.id : nearestHomePlayer(state).id;
  state.phase = 'kickoff'; state.phaseTime = 0; state.charge = 0; state.chargeKind = null;
}

export function nearestHomePlayer(state) {
  let best = null, bestD = Infinity;
  for (const p of teamPlayers(state, 0)) {
    if (p.role === 'GK') continue;
    const d = Math.hypot(p.x - state.ball.x, p.y - state.ball.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

export function matchMinute(state) {
  return Math.min(90, Math.floor((state.clock / MATCH_SECONDS) * 90));
}
export function clockText(state) {
  const mins = matchMinute(state);
  const secs = Math.floor(((state.clock / MATCH_SECONDS) * 90 - mins) * 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function awardGoal(state, team) {
  state.score[team] += 1;
  state.phase = 'goal'; state.phaseTime = 0; state.crowdPulse = 1; state.shake = 7;
  state.banner = team === 0 ? 'GOAL! GULLWICK!' : 'GOAL - NIGHT FERRY';
  state.subBanner = `${state.score[0]} - ${state.score[1]}  ·  the harbour crowd goes wild`;
  for (let i = 0; i < 130; i++) {
    state.confetti.push({
      x: 140 + Math.random() * 1000, y: 90 + Math.random() * 60,
      vx: -70 + Math.random() * 140, vy: 40 + Math.random() * 150,
      life: 1.6 + Math.random() * 1.4, hue: ['#ff6b5a', '#7fe0c3', '#ffd166', '#f3efe2'][i % 4],
      size: 4 + Math.random() * 6, rot: Math.random() * 6.28,
    });
  }
}

export function finishMatch(state) {
  state.phase = 'fulltime'; state.phaseTime = 0;
  const [a, b] = state.score;
  state.banner = a > b ? 'GULLWICK LIFT THE CUP!' : a < b ? 'NIGHT FERRY WIN IT' : 'HONOURS EVEN AT THE HARBOUR';
  state.subBanner = `Full time ${a} - ${b}  ·  press R or click REMATCH`;
}

export function restartMatch(state) {
  const fresh = createMatch();
  Object.assign(state, fresh);
  state.banner = 'GULLWICK HARBOUR CUP';
  state.subBanner = 'WASD move - click pass - right-click shoot';
}
export { PITCH };
