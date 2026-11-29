import { barVerdict } from '../src/checks/TakeRunner';
import type { BarResult } from '../src/audio/performance';

const bar = (p: Partial<BarResult>): BarResult => ({ bar: 1, chord: 'Em', prevChord: null, expectedFrame: 0, onsetFrame: 100, offsetMs: 0, chordResult: null, extraStrums: 0, status: 'green', messages: [], ...p });

describe('live bar verdicts', () => {
  it('names each kind of bar in plain words', () => {
    expect(barVerdict(bar({})).word).toBe('Solid');
    expect(barVerdict(bar({ status: 'amber', offsetMs: 90 })).word).toBe('A bit late');
    expect(barVerdict(bar({ status: 'amber', offsetMs: -90 })).word).toBe('A bit early');
    expect(barVerdict(bar({ status: 'amber', offsetMs: 10, messages: ['Bar 1 (Em): The 3rd string is muted. Arch your finger.'] }))).toEqual({ word: 'Messy', detail: 'The 3rd string is muted. Arch your finger.' });
    expect(barVerdict(bar({ status: 'red', offsetMs: 400 })).word).toBe('Struggling');
    expect(barVerdict(bar({ status: 'red', onsetFrame: null, offsetMs: null })).detail).toMatch(/No strum heard/);
  });
});

import { consistentOffset } from '../src/audio/performance';
describe('microphone delay hint', () => {
  const bars = (offs: (number | null)[]) => offs.map((o, i) => ({ bar: i + 1, chord: 'E', prevChord: null, expectedFrame: 0, onsetFrame: o === null ? null : 1, offsetMs: o, chordResult: null, extraStrums: 0, status: 'amber' as const, messages: [] }));
  it('spots strums all late by the same amount (delay), not uneven playing', () => {
    expect(consistentOffset(bars([140, 150, 135, 160, 145, 138]))).toBe(145);
    expect(consistentOffset(bars([-90, -85, -100, -95]))).toBe(-90);
    expect(consistentOffset(bars([20, -30, 10, 40, -15]))).toBeNull();        // on time
    expect(consistentOffset(bars([60, 210, 90, 180, 130, 40, 170, 110, 150, 120]))).toBe(130); // wobbly, but always late on average
    expect(consistentOffset(bars([150, -40, 300, 20, 90, -120]))).toBeNull(); // uneven: that's the player
    expect(consistentOffset(bars([150, 150, null]))).toBeNull();              // too little to go on
  });
});
