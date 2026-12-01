import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { PreloadHelpers } from '../../src/helpers/preload-helpers';
const graphics = vi.hoisted(() => ({
  renders: vi.fn(),
  dispose: vi.fn(),
  forceContextLoss: vi.fn(),
  resize: vi.fn(),
  environmentDispose: vi.fn(),
  roomDispose: vi.fn(),
  generatorDispose: vi.fn(),
}));
vi.mock('three', async (original) => {
  const real = await original<typeof import('three')>();
  return {
    ...real,
    WebGLRenderer: class {
      setClearColor() {}
      setPixelRatio() {}
      setSize = graphics.resize;
      render = graphics.renders;
      dispose = graphics.dispose;
      forceContextLoss = graphics.forceContextLoss;
    },
    PMREMGenerator: class {
      fromScene() {
        return { texture: new real.Texture(), dispose: graphics.environmentDispose };
      }
      dispose = graphics.generatorDispose;
    },
  };
});
vi.mock('three/addons/environments/RoomEnvironment.js', () => ({
  RoomEnvironment: class {
    dispose = graphics.roomDispose;
  },
}));
let frame: FrameRequestCallback;
let clock = 0;
let resize: ResizeObserverCallback;
let hidden = false;
beforeEach(() => {
  vi.clearAllMocks();
  hidden = false;
  clock = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => clock);
  vi.spyOn(document, 'hidden', 'get').mockImplementation(() => hidden);
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    createRadialGradient: () => ({ addColorStop: vi.fn() }),
    fillRect: vi.fn(),
  } as unknown as CanvasRenderingContext2D);
  vi.stubGlobal(
    'requestAnimationFrame',
    vi.fn((callback: FrameRequestCallback) => {
      frame = callback;
      return 1;
    }),
  );
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: ResizeObserverCallback) {
        resize = callback;
      }
      observe() {}
      disconnect() {}
    },
  );
});
afterEach(() => vi.restoreAllMocks());
function scene() {
  return graphics.renders.mock.calls.at(-1)![0] as THREE.Scene;
}
function advance(milliseconds: number) {
  clock = milliseconds;
  frame(milliseconds);
}
it('builds real glass and liquid geometry, transfers volume, settles, and disposes graphics', () => {
  const canvas = document.createElement('canvas');
  Object.defineProperties(canvas, { clientWidth: { value: 340 }, clientHeight: { value: 370 } });
  const complete = vi.fn();
  const disposeGeometry = vi.spyOn(THREE.BufferGeometry.prototype, 'dispose');
  const handle = PreloadHelpers.createFlaskScene(canvas, false, complete);
  const meshes = scene().children.filter(
    (object): object is THREE.Mesh => object instanceof THREE.Mesh,
  );
  expect(meshes.filter((mesh) => mesh.geometry instanceof THREE.LatheGeometry)).toHaveLength(1);
  const stream = meshes.find(
    (mesh) =>
      mesh.geometry instanceof THREE.CylinderGeometry &&
      mesh.geometry.parameters.radialSegments === 12,
  )!;
  const surface = meshes.find((mesh) => mesh.geometry instanceof THREE.RingGeometry)!;
  const height = () => surface.geometry.getAttribute('position').getY(0);
  const initial = height();
  expect(stream.visible).toBe(false);
  advance(650);
  expect(stream.visible).toBe(true);
  expect(height()).toBeGreaterThan(initial);
  for (const mesh of meshes)
    for (const coordinate of mesh.geometry.getAttribute('position').array)
      expect(Number.isFinite(coordinate)).toBe(true);
  advance(1900);
  expect(stream.visible).toBe(false);
  expect(complete).toHaveBeenCalledTimes(1);
  const heights = surface.geometry.getAttribute('position');
  for (let i = 0; i < heights.count; i++)
    expect(heights.getY(i)).toBeCloseTo(PreloadHelpers.flaskPourState(1.9).level, 6);
  resize([], {} as ResizeObserver);
  expect(graphics.resize).toHaveBeenLastCalledWith(340, 370, false);
  handle.dispose();
  expect(disposeGeometry).toHaveBeenCalled();
  expect(graphics.dispose).toHaveBeenCalledTimes(1);
  expect(graphics.forceContextLoss).toHaveBeenCalledTimes(1);
  expect(graphics.environmentDispose).toHaveBeenCalledTimes(1);
  expect(graphics.roomDispose).toHaveBeenCalledTimes(1);
  expect(graphics.generatorDispose).toHaveBeenCalledTimes(1);
});
it('renders a settled static scene for reduced motion without requiring a 2D shadow context', () => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  const handle = PreloadHelpers.createFlaskScene(document.createElement('canvas'), true);
  expect(graphics.renders).toHaveBeenCalledTimes(1);
  expect(requestAnimationFrame).not.toHaveBeenCalled();
  expect(graphics.resize).toHaveBeenCalledWith(1, 1, false);
  handle.dispose();
});
it('pauses in a hidden tab and resumes the existing sequence instead of restarting it', () => {
  const handle = PreloadHelpers.createFlaskScene(document.createElement('canvas'), false);
  advance(10);
  expect(graphics.renders).toHaveBeenCalledTimes(1);
  advance(500);
  hidden = true;
  document.dispatchEvent(new Event('visibilitychange'));
  advance(5000);
  expect(graphics.renders).toHaveBeenCalledTimes(2);
  hidden = false;
  document.dispatchEvent(new Event('visibilitychange'));
  advance(5050);
  const stream = scene().children.find(
    (object) =>
      object instanceof THREE.Mesh &&
      object.geometry instanceof THREE.CylinderGeometry &&
      object.geometry.parameters.radialSegments === 12,
  ) as THREE.Mesh;
  expect(stream.visible).toBe(true);
  advance(6500);
  expect(stream.visible).toBe(false);
  handle.dispose();
});
