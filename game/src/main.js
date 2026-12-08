// Gullwick Harbour Cup: six-a-side harbour soccer against the Night Ferry.
import { MATCH_SECONDS, PITCH, TUNING, VIEW, clamp, unit } from './config.js';
import { createMatch, finishMatch, nearestHomePlayer, playerById, resetKickoff, restartMatch, teamPlayers } from './world.js';
import { consumePresses, createInput, isPressing, isSprinting, moveVector } from './input.js';
import { awayCarrierDecision, moveToward, updateTeamAI } from './ai.js';
import { executePass, executeShot, updateBall } from './actions.js';
import { renderGame } from './render.js';
import { applyShotScene } from './shots.js';
import { playWhistle, unlockAudio } from './audio.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.w; canvas.height = VIEW.h;

const state = createMatch();
const input = createInput(canvas);
const shotName = new URLSearchParams(location.search).get('shot');
const staged = applyShotScene(state, shotName);

function announce(text) { status.textContent = text; }

function controlledPlayer() { return playerById(state, state.controlledId) || nearestHomePlayer(state); }

function updateControlled(dt, presses) {
  const p = controlledPlayer();
  state.controlledId = p.id;
  if (presses.switchPlayer) {
    const others = teamPlayers(state, 0).filter((q) => q.role !== 'GK' && q.id !== p.id)
      .sort((a, b) => Math.hypot(a.x - state.ball.x, a.y - state.ball.y) - Math.hypot(b.x - state.ball.x, b.y - state.ball.y));
    if (others[0]) { state.controlledId = others[0].id; return; }
  }
  const move = moveVector(input);
  const sprint = isSprinting(input) && p.stamina > 0.14;
  const speed = TUNING.playerSpeed * (sprint ? TUNING.sprintBoost : 1);
  if (move.x || move.y) {
    p.x = clamp(p.x + move.x * speed * p.pace * dt, PITCH.x - 20, PITCH.x + PITCH.w + 20);
    p.y = clamp(p.y + move.y * speed * p.pace * dt, PITCH.y - 12, PITCH.y + PITCH.h + 12);
    p.vx = move.x * speed; p.vy = move.y * speed;
    p.facing = Math.atan2(move.y, move.x); p.runPhase += dt * (sprint ? 15 : 11);
    p.stamina = clamp(p.stamina - (sprint ? TUNING.staminaDrain : TUNING.staminaDrain * 0.25) * dt, 0.1, 1);
  } else {
    p.vx *= 0.75; p.vy *= 0.75;
    p.stamina = clamp(p.stamina + TUNING.staminaRegen * dt, 0, 1);
    const aim = unit(input.mouse.x - p.x, input.mouse.y - p.y);
    if (state.ball.owner === p.id) p.facing = Math.atan2(aim.y, aim.x);
  }
  const aim = unit(input.mouse.x - p.x, input.mouse.y - p.y);
  if (state.ball.owner === p.id) {
    if (presses.pass) { executePass(state, p, aim); announce('Pass played'); }
    else if (presses.shoot) { executeShot(state, p, input.mouse, 0.72); announce('Shot away'); }
  } else if (presses.pass && state.ball.owner && playerById(state, state.ball.owner).team === 0) {
    const carrier = playerById(state, state.ball.owner);
    executePass(state, carrier, unit(1, (input.mouse.y - carrier.y) / 500));
  }
}

let awayDecisionTimer = 0;
function updateAwayCarrier(dt) {
  const carrier = playerById(state, state.ball.owner);
  if (!carrier || carrier.team !== 1) return;
  awayDecisionTimer -= dt;
  const decision = awayCarrierDecision(state);
  if (!decision) return;
  if (decision.kind === 'dribble') {
    const weave = Math.sin(state.clock * 2.1 + carrier.id) * 90;
    moveToward(carrier, PITCH.x + 40, clamp(420 + weave, PITCH.y + 60, PITCH.y + PITCH.h - 60), 222, dt);
    carrier.stamina = clamp(carrier.stamina - TUNING.staminaDrain * 0.4 * dt, 0.15, 1);
  } else if (awayDecisionTimer <= 0) {
    awayDecisionTimer = 0.85;
    if (decision.kind === 'shoot') executeShot(state, carrier, decision.target, 0.62);
    else executePass(state, carrier, unit(decision.target.x - carrier.x, decision.target.y - carrier.y));
  }
}

function update(dt) {
  if (input.anyGesture) unlockAudio();
  const presses = consumePresses(input);
  if (presses.pause && state.phase === 'play') state.paused = !state.paused;
  if (state.paused) return;
  if (presses.restart || (state.phase === 'fulltime' && presses.pass)) {
    restartMatch(state); playWhistle(); announce('Rematch kicked off'); return;
  }
  state.crowdPulse = Math.max(0, state.crowdPulse - dt * 0.35);
  state.shake = Math.max(0, state.shake - dt * 16);
  for (const c of state.confetti) {
    c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 130 * dt; c.rot += dt * 7; c.life -= dt;
  }
  state.confetti = state.confetti.filter((c) => c.life > 0 && c.y < VIEW.h + 20);
  state.phaseTime += dt;

  if (state.phase === 'kickoff' || state.phase === 'restart') {
    if (state.phaseTime > 1.15) { state.phase = 'play'; playWhistle(); }
    return;
  }
  if (state.phase === 'goal') {
    if (state.phaseTime > 2.4) {
      if (state.clock >= MATCH_SECONDS) finishMatch(state);
      else { resetKickoff(state, state.banner.includes('GULLWICK') ? 1 : 0); state.banner = 'KICK OFF'; state.subBanner = `${state.score[0]} - ${state.score[1]}`; }
    }
    return;
  }
  if (state.phase === 'fulltime') return;

  state.clock += dt;
  if (state.clock >= MATCH_SECONDS && state.phase === 'play') {
    finishMatch(state); playWhistle(true); announce(state.banner); return;
  }
  updateControlled(dt, presses);
  updateAwayCarrier(dt);
  updateTeamAI(state, dt, isPressing(input));
  updateBall(state, dt);
  if (state.phase === 'goal') announce(state.banner);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  if (!staged) update(dt);
  renderGame(ctx, state, now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
announce('Gullwick Harbour Cup. WASD move, click pass, right-click shoot.');
