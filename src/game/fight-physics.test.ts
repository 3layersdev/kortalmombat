import { describe, it, expect } from 'vitest';
import { canUppercut, uppercutVelocity, launchVelocity, canCancelAttack } from './fight-physics';
describe('grounded uppercuts and committed combos',()=>{
 it('keeps a crouched uppercut grounded',()=>expect(uppercutVelocity('RISING UPPERCUT')).toBe(0));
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
});