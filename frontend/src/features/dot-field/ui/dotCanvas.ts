import { pixelRatio, REDUCED_MOTION_QUERY } from '@/common/lib/display';

import type { DotRenderer } from './renderer';
import { createDotRenderer } from './renderer';

export interface DotCanvasHooks {
  /** console.error 앞에 붙일 이름 */
  logPrefix: string;
  /** 쓸 수 없을 때(WebGL2 없음, 셰이더 오류, 준비 실패) 불러 캔버스를 떼게 한다. */
  onUnavailable: () => void;
  /** 점의 자리를 다시 놓는다. 처음 그릴 때와 invalidate() 뒤에 draw보다 먼저 불린다. */
  layout: (renderer: DotRenderer) => void;
  /** 한 프레임을 그린다. calm이면 움직임 줄이기 설정이다. */
  draw: (renderer: DotRenderer, now: number, calm: boolean) => void;
  /** 그릴 준비가 됐는지. 없으면 처음부터 그린다. */
  isReady?: () => boolean;
  /** 이어서 그려도 되는지(화면 안에 있는지 등). 없으면 늘 이어서 그린다. */
  isActive?: () => boolean;
  /** 움직임 줄이기 설정이 바뀌었을 때 */
  onCalmChange?: (calm: boolean) => void;
  /** 그래픽 컨텍스트를 되살린 뒤. 새 렌더러는 비어 있으므로 놓아 둔 자리의 기억을 지운다. */
  onRestored?: () => void;
  /** 멈출 때 이 캔버스만의 리스너와 관찰자를 정리한다. */
  onStop?: () => void;
}

export interface DotCanvas {
  isStopped: () => boolean;
  /** 다음 프레임을 예약한다. 이미 예약돼 있으면 아무것도 하지 않는다. */
  schedule: () => void;
  /** 자리를 다시 놓고 그리게 한다. */
  invalidate: () => void;
  /** 이유를 남기고 멈춘 뒤 캔버스를 떼게 한다. 이미 멈췄으면 아무것도 하지 않는다. */
  fail: (message: string, error: unknown) => void;
  /** rAF, 리스너, GL 자원을 모두 정리한다. 여러 번 불러도 된다. */
  stop: () => void;
}

/**
 * 점 캔버스가 언제 그릴지를 맡는다: 프레임 예약, 크기 맞추기, 탭이 가려졌을 때 멈추기, 움직임 줄이기, 컨텍스트 복구, 정리.
 * 무엇을 그릴지는 hooks가 정한다(홈은 controller.ts, 반 페이지는 emblemController.ts).
 * WebGL2가 없는 것은 의도된 경우라 조용히, 그 밖의 실패는 console.error를 남긴다. 쓸 수 없으면 null을 돌려준다.
 */
export function createDotCanvas(canvas: HTMLCanvasElement, hooks: DotCanvasHooks): DotCanvas | null {
  function open(message: string): DotRenderer | null {
    try {
      return createDotRenderer(canvas);
    } catch (error) {
      console.error(`${hooks.logPrefix} ${message}`, error);
      return null;
    }
  }

  let renderer = open('렌더러를 만들지 못했다');
  if (!renderer) {
    hooks.onUnavailable();
    return null;
  }

  const motionQuery = window.matchMedia(REDUCED_MOTION_QUERY);
  let calm = motionQuery.matches;
  let stopped = false;
  let lost = false;
  let dirty = true;
  let raf = 0;
  let cssSize = { width: 0, height: 0, dpr: 0 };

  function fitSize(target: DotRenderer): void {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const dpr = pixelRatio();
    if (width !== cssSize.width || height !== cssSize.height || dpr !== cssSize.dpr) {
      cssSize = { width, height, dpr };
      target.resize(width, height, dpr);
    }
  }

  function render(now: number): void {
    if (!renderer || lost || hooks.isReady?.() === false) {
      return;
    }
    if (dirty) {
      dirty = false;
      fitSize(renderer);
      hooks.layout(renderer);
    }
    hooks.draw(renderer, now, calm);
  }

  function tick(now: number): void {
    raf = 0;
    render(now);
    // 움직임 줄이기 설정이거나 탭이 가려져 있으면 이어서 그리지 않는다. 스크롤·리사이즈가 다시 깨운다.
    if (!calm && !document.hidden && !lost && !stopped && hooks.isActive?.() !== false) {
      schedule();
    }
  }

  function schedule(): void {
    if (!raf && !stopped) {
      raf = requestAnimationFrame(tick);
    }
  }

  function invalidate(): void {
    dirty = true;
    schedule();
  }

  const onVisibility = () => {
    if (!document.hidden) {
      schedule();
    }
  };
  const onMotionChange = () => {
    calm = motionQuery.matches;
    hooks.onCalmChange?.(calm);
    schedule();
  };
  const onContextLost = (event: Event) => {
    event.preventDefault();
    lost = true;
  };
  const onContextRestored = () => {
    renderer?.dispose();
    renderer = open('컨텍스트를 되살리지 못했다');
    if (!renderer) {
      stop();
      hooks.onUnavailable();
      return;
    }
    cssSize = { width: 0, height: 0, dpr: 0 };
    lost = false;
    hooks.onRestored?.();
    invalidate();
  };
  const resizeObserver = new ResizeObserver(invalidate);

  document.addEventListener('visibilitychange', onVisibility);
  motionQuery.addEventListener('change', onMotionChange);
  canvas.addEventListener('webglcontextlost', onContextLost);
  canvas.addEventListener('webglcontextrestored', onContextRestored);
  resizeObserver.observe(canvas);

  function stop(): void {
    if (stopped) {
      return;
    }
    stopped = true;
    cancelAnimationFrame(raf);
    raf = 0;
    resizeObserver.disconnect();
    document.removeEventListener('visibilitychange', onVisibility);
    motionQuery.removeEventListener('change', onMotionChange);
    canvas.removeEventListener('webglcontextlost', onContextLost);
    canvas.removeEventListener('webglcontextrestored', onContextRestored);
    hooks.onStop?.();
    renderer?.dispose();
    renderer = null;
  }

  function fail(message: string, error: unknown): void {
    if (stopped) {
      return;
    }
    console.error(`${hooks.logPrefix} ${message}`, error);
    stop();
    hooks.onUnavailable();
  }

  return { isStopped: () => stopped, schedule, invalidate, fail, stop };
}
