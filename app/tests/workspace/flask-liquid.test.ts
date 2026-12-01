import { expect, it } from 'vitest';
import { PreloadHelpers } from '../../src/helpers/preload-helpers';
it('conserves the volume transferred from the beaker as the conical flask fills', () => {
  const initial = PreloadHelpers.flaskVolume(0.65);
  const beakerVolume = Math.PI * 0.3 ** 2 * 0.51;
  let previous = 0;
  for (const seconds of [0, 0.25, 1, 2, 3, 8]) {
    const state = PreloadHelpers.flaskPourState(seconds);
    expect(state.level).toBeGreaterThanOrEqual(previous);
    expect(PreloadHelpers.flaskVolume(state.level) + beakerVolume * state.remaining).toBeCloseTo(
      initial + beakerVolume,
      6,
    );
    previous = state.level;
  }
  expect(PreloadHelpers.flaskPourState(-1)).toEqual(PreloadHelpers.flaskPourState(0));
  expect(PreloadHelpers.flaskPourState(8)).toEqual(PreloadHelpers.flaskPourState(3));
  expect(PreloadHelpers.flaskPourState(3).pouring).toBe(false);
  expect(PreloadHelpers.flaskPourState(1).pouring).toBe(true);
});
it('inverts conical volume and clamps liquid to the physical vessel', () => {
  for (const level of [0.12, 0.3, 0.65, 1, 1.37])
    expect(PreloadHelpers.flaskLevel(PreloadHelpers.flaskVolume(level))).toBeCloseTo(level, 6);
  expect(PreloadHelpers.flaskVolume(-2)).toBe(0);
  expect(PreloadHelpers.flaskVolume(20)).toBe(PreloadHelpers.flaskVolume(1.37));
  expect(PreloadHelpers.flaskLevel(-2)).toBeCloseTo(0.12, 6);
  expect(PreloadHelpers.flaskLevel(20)).toBeCloseTo(1.37, 6);
});
it('keeps surface waves bounded while the pour produces a distinct impact ripple', () => {
  for (const time of [0, 0.5, 1.5, 3]) {
    for (const x of [0, 0.08, 0.4]) {
      expect(Math.abs(PreloadHelpers.flaskSurface(x, 0.1, time, true))).toBeLessThan(0.063);
      expect(Math.abs(PreloadHelpers.flaskSurface(x, 0.1, time, false))).toBeLessThan(0.045);
    }
  }
  expect(PreloadHelpers.flaskSurface(0.08, 0, 0.5, true)).not.toBe(
    PreloadHelpers.flaskSurface(0.08, 0, 0.5, false),
  );
  expect(PreloadHelpers.flaskSurface(0.3, 0.1, 0, false)).not.toBe(
    PreloadHelpers.flaskSurface(0.3, 0.1, 1, false),
  );
  expect(Number.isFinite(PreloadHelpers.flaskSurface(0, 0, 0, true))).toBe(true);
});
it('tips the pouring beaker farther as it empties while preserving a horizontal free surface', () => {
  const full = PreloadHelpers.beakerPourState(1),
    half = PreloadHelpers.beakerPourState(0.5),
    empty = PreloadHelpers.beakerPourState(0);
  expect(full.angle).toBeGreaterThan(0);
  expect(half.angle).toBeGreaterThan(full.angle);
  expect(empty.angle).toBeGreaterThan(half.angle);
  expect(empty.angle).toBeLessThan(Math.PI / 2);
  expect(PreloadHelpers.beakerPourState(-1)).toEqual(empty);
  expect(PreloadHelpers.beakerPourState(2)).toEqual(full);
  const y = (x: number) => 0.85 - (x + 0.3) * Math.tan(full.angle);
  const worldY = (x: number) => x * Math.sin(full.angle) + y(x) * Math.cos(full.angle);
  expect(worldY(-0.2)).toBeCloseTo(worldY(0.1), 8);
});
it('stages a complete pour and settles fully before signalling the page reveal', () => {
  expect(PreloadHelpers.flaskPourState(0).pouring).toBe(false);
  expect(PreloadHelpers.flaskPourState(0).motion).toBe(0);
  expect(PreloadHelpers.flaskPourState(0.1).remaining).toBe(1);
  expect(PreloadHelpers.flaskPourState(0.6).flow).toBeGreaterThan(0.9);
  expect(PreloadHelpers.flaskPourState(1.3).remaining).toBe(0);
  expect(PreloadHelpers.flaskPourState(1.3).motion).toBeGreaterThan(
    PreloadHelpers.flaskPourState(1.65).motion,
  );
  const end = PreloadHelpers.flaskPourState(PreloadHelpers.FLASK_ENTRY_DURATION);
  expect(end.motion).toBe(0);
  expect(end.flow).toBe(0);
  expect(end.complete).toBe(true);
  expect(PreloadHelpers.flaskPourState(PreloadHelpers.FLASK_ENTRY_DURATION - 0.01).complete).toBe(
    false,
  );
  for (const edge of [0.18, 1.2, 1.75]) {
    expect(
      Math.abs(
        PreloadHelpers.flaskPourState(edge - 0.0001).level -
          PreloadHelpers.flaskPourState(edge + 0.0001).level,
      ),
    ).toBeLessThan(0.0001);
  }
});
it('preserves source volume with a horizontal surface as the beaker tips', () => {
  for (const [angle, remaining] of [
    [0.45, 1],
    [0.8, 0.8],
    [1.2, 0.3],
  ]) {
    const level = PreloadHelpers.beakerSurfaceLevel(angle, remaining);
    let volume = 0;
    for (let i = 0; i < 64; i++) {
      const x = -0.3 + ((i + 0.5) * 0.6) / 64;
      const height = Math.max(
        0,
        Math.min(0.775, (level - x * Math.sin(angle)) / Math.cos(angle) - 0.075),
      );
      volume += (height * 2 * Math.sqrt(0.3 ** 2 - x * x) * 0.6) / 64;
    }
    expect(volume).toBeCloseTo(Math.PI * 0.3 ** 2 * 0.51 * remaining, 5);
  }
  expect(PreloadHelpers.beakerSurfaceLevel(0.45, -1)).toBe(
    PreloadHelpers.beakerSurfaceLevel(0.45, 0),
  );
  expect(PreloadHelpers.beakerSurfaceLevel(0.45, 2)).toBe(
    PreloadHelpers.beakerSurfaceLevel(0.45, 1),
  );
});
