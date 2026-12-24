import { describe, expect, it } from 'vitest';
import { formatManeuverDistance, maneuverGuidance } from '../src/guidance';

describe('maneuverGuidance', () => {
  it('describes a departure with a direction and street', () => {
    const result = maneuverGuidance('depart', 'north', 'Main Street');
    expect(result.instruction).toBe('Head north on Main Street');
    expect(result.icon).toBe('🧭');
  });

  it('describes a right turn onto a street', () => {
    const result = maneuverGuidance('turn', 'right', 'Oak Avenue');
    expect(result.instruction).toBe('Turn right onto Oak Avenue');
    expect(result.icon).toBe('➡️');
  });

  it('describes a left turn without a street name', () => {
    const result = maneuverGuidance('turn', 'left', '');
    expect(result.instruction).toBe('Turn left');
    expect(result.icon).toBe('⬅️');
  });

  it('describes a U-turn', () => {
    const result = maneuverGuidance('turn', 'uturn', 'Main Street');
    expect(result.instruction).toBe('Make a U-turn onto Main Street');
  });

  it('describes continuing onto a new street', () => {
    const result = maneuverGuidance('new name', 'straight', 'Oak Avenue');
    expect(result.instruction).toBe('Continue onto Oak Avenue');
    expect(result.icon).toBe('⬆️');
  });

  it('describes a roundabout exit', () => {
    const result = maneuverGuidance('roundabout', null, 'High Street');
    expect(result.instruction).toBe('At the roundabout, take the exit onto High Street');
    expect(result.icon).toBe('🔄');
  });

  it('describes merging', () => {
    const result = maneuverGuidance('merge', 'left', 'Highway 1');
    expect(result.instruction).toBe('Merge left onto Highway 1');
  });

  it('describes taking an off ramp', () => {
    const result = maneuverGuidance('off ramp', null, 'Exit 12');
    expect(result.instruction).toBe('Take the exit onto Exit 12');
  });

  it('describes arrival', () => {
    const result = maneuverGuidance('arrive', null, '');
    expect(result.instruction).toBe('Arrive at your destination');
    expect(result.icon).toBe('🏁');
  });

  it('falls back to a generic instruction for unknown types', () => {
    const result = maneuverGuidance('notification', null, '');
    expect(result.instruction).toBe('Continue');
    expect(result.icon).toBe('⬆️');
  });
});

describe('formatManeuverDistance', () => {
  it('shows "now" for very short distances', () => {
    expect(formatManeuverDistance(5)).toBe('now');
  });

  it('rounds short distances to the nearest ten meters', () => {
    expect(formatManeuverDistance(123)).toBe('in 120 m');
    expect(formatManeuverDistance(800)).toBe('in 800 m');
  });

  it('shows kilometers with one decimal under ten kilometers', () => {
    expect(formatManeuverDistance(1500)).toBe('in 1.5 km');
  });

  it('rounds longer distances to whole kilometers', () => {
    expect(formatManeuverDistance(12400)).toBe('in 12 km');
  });

  it('handles invalid input gracefully', () => {
    expect(formatManeuverDistance(Number.NaN)).toBe('');
    expect(formatManeuverDistance(-5)).toBe('');
  });
});
