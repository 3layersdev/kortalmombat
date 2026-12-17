import { describe, it, expect } from 'vitest';
import { canUppercut, uppercutVelocity, launchVelocity, canCancelAttack, bufferedAttackReady, chainDamage, hitReaction, chainContinues, endsChain, COMBAT_TIMING } from './fight-physics';
describe('grounded uppercuts and committed combos',()=>{
 it('keeps a crouched uppercut grounded',()=>expect(uppercutVelocity('RISING UPPERCUT')).toBe(0));
 it('keeps character-specific uppercuts grounded too',()=>expect(uppercutVelocity('Dragon Rise')).toBe(0));
 it('rejects uppercuts in mid-air, during cooldown or recovery',()=>{
  expect(canUppercut(true,0,false)).toBe(true);
  expect(canUppercut(false,0,false)).toBe(false);
  expect(canUppercut(true,1,false)).toBe(false);
  expect(canUppercut(true,0,true)).toBe(false);
 });
 it('never refreshes a launch on an airborne or already-juggled victim',()=>{
  expect(launchVelocity(true,false,0)).toBe(-10);
  expect(launchVelocity(false,true,-8)).toBe(2);
  expect(launchVelocity(false,false,-3)).toBe(2);
 });
 it('allows late connected attack cancels but not whiff or special cancels',()=>{
  expect(canCancelAttack('punch',6,true)).toBe(true);
  expect(canCancelAttack('punch',10,true)).toBe(false);
  expect(canCancelAttack('kick',8,false)).toBe(false);
  expect(canCancelAttack('special',3,true)).toBe(false);
 });
 it('buffers early presses for nine simulation frames only',()=>{
  expect(bufferedAttackReady(9)).toBe(true);expect(bufferedAttackReady(10)).toBe(false);expect(bufferedAttackReady(-1)).toBe(false);
 });
 it('scales follow-up damage and caps final damage even for powerful fighters',()=>{
  expect(chainDamage(10,1,0)).toBe(10);expect(chainDamage(10,1,2)).toBe(7.6);expect(chainDamage(18,1.3,0)).toBe(18);
 });
 it('shortens repeated hit reactions without removing the readable ten-frame minimum',()=>{
  expect(hitReaction(false,0)).toBe(15);expect(hitReaction(true,0)).toBe(22);expect(hitReaction(true,4)).toBe(10);
 });
 it('resets a chain when the defender regains control',()=>{
  expect(chainContinues('hit',0)).toBe(true);expect(chainContinues('idle',10)).toBe(true);expect(chainContinues('block',0)).toBe(false);expect(chainContinues('idle',0)).toBe(false);
 });
 it('ends five-hit chains with a thirty-six-frame escape window',()=>{
  expect(endsChain(4)).toBe(false);expect(endsChain(5)).toBe(true);expect(COMBAT_TIMING.escapeFrames).toBe(36);
 });
});