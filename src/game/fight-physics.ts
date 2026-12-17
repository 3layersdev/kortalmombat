// Simulation rules are expressed in 60 Hz frames, not rendering milliseconds.
export const COMBAT_TIMING = { buffer: 9, lightCancel: 6, heavyCancel: 8, uppercutRecovery: 32, uppercutCooldown: 42, maxChain: 5, escapeFrames: 36 } as const;
export function canUppercut(grounded: boolean, cooldown: number, busy: boolean) {
  return grounded && cooldown === 0 && !busy;
}
export function uppercutVelocity(kind: 'RISING UPPERCUT' | string) {
  // Uppercuts extend upward, but the attacking fighter keeps their feet planted.
  void kind;
  return 0;
}
export function launchVelocity(grounded: boolean, alreadyLaunched: boolean, current: number) {
  return grounded && !alreadyLaunched ? -10 : Math.max(current, 2);
}
export function canCancelAttack(act: string, remaining: number, connected: boolean) {
  return (act === 'punch' || act === 'kick') && connected && remaining > 0 && remaining <= (act === 'punch' ? COMBAT_TIMING.lightCancel : COMBAT_TIMING.heavyCancel);
}
export function bufferedAttackReady(age: number) { return age >= 0 && age <= COMBAT_TIMING.buffer; }
export function chainDamage(base: number, power: number, previousHits: number) {
  return Math.min(18, Math.max(0, base * power * Math.max(.35, 1 - previousHits * .12)));
}
export function hitReaction(heavy: boolean, previousHits: number) {
  return Math.max(10, (heavy ? 22 : 15) - previousHits * 3);
}
export function chainContinues(act: string, frozen: number) { return act === 'hit' || frozen > 0; }
export function endsChain(hits: number) { return hits >= COMBAT_TIMING.maxChain; }