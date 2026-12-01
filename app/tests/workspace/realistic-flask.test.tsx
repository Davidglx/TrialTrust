import { act, render } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { PreloadHelpers } from '../../src/helpers/preload-helpers';
import { PagePreloader } from '../../src/features/preloader/PagePreloader/PagePreloader';
vi.mock('../../src/helpers/preload-helpers', () => ({
  PreloadHelpers: {
    createFlaskScene: vi.fn(),
  },
}));
const dispose = vi.fn();
beforeEach(() => {
  dispose.mockClear();
  vi.mocked(PreloadHelpers.createFlaskScene).mockReset().mockReturnValue({ dispose });
});
it('releases the WebGL context on unmount and recreates a static scene for reduced motion', async () => {
  const view = render(<PagePreloader reduced={false} />);
  await act(async () => {});
  expect(PreloadHelpers.createFlaskScene).toHaveBeenLastCalledWith(
    view.container.querySelector('canvas'),
    false,
    expect.any(Function),
  );
  view.rerender(<PagePreloader reduced />);
  await act(async () => {});
  expect(dispose).toHaveBeenCalledTimes(1);
  expect(PreloadHelpers.createFlaskScene).toHaveBeenLastCalledWith(
    view.container.querySelector('canvas'),
    true,
    expect.any(Function),
  );
  view.unmount();
  expect(dispose).toHaveBeenCalledTimes(2);
});
it('falls back to the lightweight flask when a device cannot create WebGL', async () => {
  vi.mocked(PreloadHelpers.createFlaskScene).mockImplementation(() => {
    throw new Error('WebGL unavailable');
  });
  const complete = vi.fn();
  const view = render(<PagePreloader reduced={false} onComplete={complete} />);
  await act(async () => {});
  expect(complete).toHaveBeenCalledTimes(1);
  expect(view.container.querySelector('canvas')?.hidden).toBe(true);
  expect(view.container.querySelector('svg')).not.toBeNull();
});
it('stops rendering on context loss and keeps an illustration visible', async () => {
  const view = render(<PagePreloader reduced={false} />);
  await act(async () => {});
  const event = new Event('webglcontextlost', { cancelable: true });
  act(() => {
    view.container.querySelector('canvas')!.dispatchEvent(event);
  });
  expect(event.defaultPrevented).toBe(true);
  expect(dispose).toHaveBeenCalledTimes(1);
  expect(view.container.querySelector('canvas')?.hidden).toBe(true);
  view.unmount();
  expect(dispose).toHaveBeenCalledTimes(1);
});
it('does not allocate a GPU scene when the loader unmounts before its module arrives', async () => {
  const view = render(<PagePreloader reduced={false} />);
  view.unmount();
  await act(async () => {});
  expect(PreloadHelpers.createFlaskScene).not.toHaveBeenCalled();
});
it('forwards the scene completion and ignores late callbacks after unmount', async () => {
  const complete = vi.fn();
  const view = render(<PagePreloader reduced={false} onComplete={complete} />);
  await act(async () => {});
  const finish = vi.mocked(PreloadHelpers.createFlaskScene).mock.calls.at(-1)![2]!;
  act(finish);
  expect(complete).toHaveBeenCalledTimes(1);
  view.unmount();
  act(finish);
  expect(complete).toHaveBeenCalledTimes(1);
});
