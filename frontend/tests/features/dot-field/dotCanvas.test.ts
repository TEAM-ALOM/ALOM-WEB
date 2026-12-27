import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { DotCanvasHooks } from '@/features/dot-field/ui/dotCanvas';
import { createDotCanvas } from '@/features/dot-field/ui/dotCanvas';
import { createDotRenderer } from '@/features/dot-field/ui/renderer';

vi.mock('@/features/dot-field/ui/renderer', () => ({ createDotRenderer: vi.fn() }));

const fakeRenderer = () => ({ resize: vi.fn(), setGeometry: vi.fn(), draw: vi.fn(), dispose: vi.fn() });

let frames: FrameRequestCallback[] = [];
let calm = false;

/** 예약된 프레임을 한 번 돌린다. */
const runFrame = () => {
  const due = frames;
  frames = [];
  due.forEach((frame) => frame(performance.now()));
};

function setup(extra: Partial<DotCanvasHooks> = {}) {
  const canvas = document.createElement('canvas');
  const hooks = {
    logPrefix: '시험:',
    onUnavailable: vi.fn(),
    layout: vi.fn(),
    draw: vi.fn(),
    onStop: vi.fn(),
    ...extra,
  };
  return { canvas, hooks, dots: createDotCanvas(canvas, hooks) };
}

beforeEach(() => {
  frames = [];
  calm = false;
  vi.stubGlobal('requestAnimationFrame', (frame: FrameRequestCallback) => frames.push(frame));
  vi.stubGlobal('cancelAnimationFrame', () => {
    frames = [];
  });
  vi.stubGlobal('matchMedia', () => ({ matches: calm, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe = vi.fn();
      disconnect = vi.fn();
    },
  );
  vi.mocked(createDotRenderer).mockReset().mockImplementation(fakeRenderer);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('createDotCanvas', () => {
  it('처음과 invalidate 뒤에만 자리를 다시 놓고, 이어서 그린다', () => {
    const { hooks, dots } = setup();
    dots?.schedule();
    runFrame();
    runFrame();
    expect(hooks.layout).toHaveBeenCalledTimes(1);
    expect(hooks.draw).toHaveBeenCalledTimes(2);
    dots?.invalidate();
    runFrame();
    expect(hooks.layout).toHaveBeenCalledTimes(2);
  });

  it('준비되기 전에는 그리지 않고, 준비되면 자리부터 놓는다', () => {
    let ready = false;
    const { hooks, dots } = setup({ isReady: () => ready });
    dots?.schedule();
    runFrame();
    expect(hooks.draw).not.toHaveBeenCalled();
    ready = true;
    runFrame();
    expect(hooks.layout).toHaveBeenCalledTimes(1);
    expect(hooks.draw).toHaveBeenCalledTimes(1);
  });

  it('움직임 줄이기이거나 화면 밖이면 한 번만 그린다', () => {
    calm = true;
    setup().dots?.schedule();
    runFrame();
    expect(frames).toHaveLength(0);
    calm = false;
    setup({ isActive: () => false }).dots?.schedule();
    runFrame();
    expect(frames).toHaveLength(0);
  });

  it('컨텍스트를 잃으면 멈추고, 되살아나면 새 렌더러로 자리부터 다시 놓는다', () => {
    const { canvas, hooks, dots } = setup();
    dots?.schedule();
    runFrame();
    canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
    runFrame();
    expect(hooks.draw).toHaveBeenCalledTimes(1);
    expect(frames).toHaveLength(0);
    canvas.dispatchEvent(new Event('webglcontextrestored'));
    runFrame();
    expect(createDotRenderer).toHaveBeenCalledTimes(2);
    expect(hooks.layout).toHaveBeenCalledTimes(2);
    expect(hooks.draw).toHaveBeenCalledTimes(2);
  });

  it('WebGL2가 없으면 조용히, 오류가 나면 이유를 남기고 캔버스를 떼게 한다', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.mocked(createDotRenderer).mockReturnValueOnce(null);
    const missing = setup();
    expect(missing.dots).toBeNull();
    expect(missing.hooks.onUnavailable).toHaveBeenCalledTimes(1);
    expect(log).not.toHaveBeenCalled();
    vi.mocked(createDotRenderer).mockImplementationOnce(() => {
      throw new Error('셰이더 오류');
    });
    const broken = setup();
    expect(broken.dots).toBeNull();
    expect(broken.hooks.onUnavailable).toHaveBeenCalledTimes(1);
    expect(log).toHaveBeenCalledTimes(1);
  });

  it('멈춘 뒤에는 그리지 않고, 정리는 한 번만 하며, 실패로 치지 않는다', () => {
    const { hooks, dots } = setup();
    dots?.schedule();
    dots?.stop();
    dots?.stop();
    dots?.invalidate();
    dots?.fail('늦은 실패', new Error('x'));
    expect(frames).toHaveLength(0);
    expect(hooks.onStop).toHaveBeenCalledTimes(1);
    expect(hooks.onUnavailable).not.toHaveBeenCalled();
  });
});
