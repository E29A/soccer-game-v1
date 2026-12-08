// Gullwick Harbour Cup: pitch geometry, kits and match tuning in one place.
export const VIEW = { w: 1280, h: 800 };
export const PITCH = { x: 96, y: 150, w: 1088, h: 540 };
export const GOAL = { depth: 34, mouth: 150 };
export const MATCH_SECONDS = 180; // three real minutes shown as a 90-minute clock
export const HOME_KIT = { name: 'GULLWICK', shirt: '#ff6b5a', stripe: '#fff3df', shorts: '#20304a', socks: '#fff3df', trim: '#ffd166' };
export const AWAY_KIT = { name: 'NIGHT FERRY', shirt: '#1d2f52', stripe: '#7fe0c3', shorts: '#7fe0c3', socks: '#1d2f52', trim: '#7fe0c3' };
export const PALETTE = {
  sky: '#12202b', sea: '#17384a', sand: '#d9c39a', grassA: '#1e7a4f', grassB: '#186845',
  chalk: '#f3efe2', ink: '#10202c', coral: '#ff6b5a', mint: '#7fe0c3', gold: '#ffd166',
};
export const FORMATION = [
  { role: 'GK', x: 0.045, y: 0.50, pace: 0.82 },
  { role: 'DF', x: 0.20, y: 0.24, pace: 0.94 },
  { role: 'DF', x: 0.20, y: 0.76, pace: 0.94 },
  { role: 'MF', x: 0.38, y: 0.50, pace: 1.00 },
  { role: 'FW', x: 0.56, y: 0.28, pace: 1.06 },
  { role: 'FW', x: 0.56, y: 0.72, pace: 1.06 },
];
export const TUNING = {
  playerSpeed: 238, sprintBoost: 1.42, ballFriction: 0.32, dribbleGap: 24,
  passSpeed: 560, shotSpeed: 760, tackleRange: 34, stealCooldown: 0.9,
  staminaDrain: 0.16, staminaRegen: 0.075,
};
export function pitchPoint(fx, fy) {
  return { x: PITCH.x + fx * PITCH.w, y: PITCH.y + fy * PITCH.h };
}
export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
export function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
export function unit(dx, dy) {
  const m = Math.hypot(dx, dy) || 1;
  return { x: dx / m, y: dy / m };
}
