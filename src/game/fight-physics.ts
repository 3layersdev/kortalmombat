// Simulation rules are expressed in 60 Hz frames, not rendering milliseconds.
export const COMBAT_TIMING = { buffer: 9, lightCancel: 6, heavyCancel: 8, uppercutRecovery: 32, uppercutCooldown: 42 } as const;
export function canUppercut(grounded: boolean, cooldown: number, busy: boolean) {
  return grounded && cooldown === 0 && !busy;
}
export function uppercutVelocity(kind: 'RISING UPPERCUT' | string) {
  // The universal crouching uppercut stands up; only bespoke rising specials hop.
  return kind === 'RISING UPPERCUT' ? 0 : -6;
}
export function launchVelocity(grounded: boolean, alreadyLaunched: boolean, current: number) {
  return grounded && !alreadyLaunched ? -10 : Math.max(current, 2);
}
export function canCancelAttack(act: string, remaining: number, connected: boolean) {
  return (act === 'punch' || act === 'kick') && connected && remaining <= (act === 'punch' ? COMBAT_TIMING.lightCancel : COMBAT_TIMING.heavyCancel);
}