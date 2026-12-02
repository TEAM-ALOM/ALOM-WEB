import { buildAttributes } from '../lib/attributes';
import type { EmblemName } from '../lib/config';
import { EMBLEM_INTRO_DURATION_MS, EMBLEM_SEED, EMBLEM_SETTINGS, MAX_DPR, SETTINGS, viewportFor } from '../lib/config';
import { layoutEmblem } from '../lib/emblems';
import { clamp01 } from '../lib/math';
import type { DotRenderer } from './renderer';
import { createDotRenderer } from './renderer';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
const LOG_PREFIX = '엠블럼 캔버스:';

export interface EmblemController {
  stop: () => void;
}

/**
 * 반 상세 페이지의 점 그림 하나를 그린다. 점 캔버스(controller.ts)와 같은 렌더러와 셰이더를 쓰고,
 * 같은 형상을 판 둘로 넣어(from = to) t = 0, scrollY = 0으로 그린다. 첫 등장 뒤에는 잔잔한 움직임과 별의 떠돎뿐이다.
 * 움직임 줄이기이면 한 번만 그리고, 화면 밖이거나 탭이 가려지면 그리기를 멈춘다.
 * 쓸 수 없으면(WebGL2 없음 등) onUnavailable을 불러 캔버스를 떼게 한다.
 */
export function startEmblem(canvas: HTMLCanvasElement, name: EmblemName, onUnavailable: () => void): EmblemController {
  let renderer: DotRenderer | null;
  try {
    renderer = createDotRenderer(canvas);
  } catch (error) {
    console.error(`${LOG_PREFIX} 렌더러를 만들지 못했다`, error);
    onUnavailable();
    return { stop: () => undefined };
  }
  if (!renderer) {
    onUnavailable();
    return { stop: () => undefined };
  }

  const motionQuery = window.matchMedia(REDUCED_MOTION_QUERY);
  const startedAt = performance.now();

  let stopped = false;
  let lost = false;
  let calm = motionQuery.matches;
  let visible = true;
  let raf = 0;
  let dirty = true;
  let layout: ReturnType<typeof layoutEmblem> | null = null;
  let cssSize = { width: 0, height: 0, dpr: 0 };

  const resizeObserver = new ResizeObserver(() => {
    dirty = true;
    schedule();
  });
  const intersection = new IntersectionObserver((entries) => {
    visible = entries.some((entry) => entry.isIntersecting);
    if (visible) {
      schedule();
    }
  });

  /** 캔버스 크기나 화면 폭(모바일/데스크톱)이 바뀌면 점을 다시 놓는다. */
  function rebuild(): void {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!renderer || width === 0 || height === 0) {
      return;
    }
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    if (width !== cssSize.width || height !== cssSize.height || dpr !== cssSize.dpr) {
      cssSize = { width, height, dpr };
      renderer.resize(width, height, dpr);
    }
    const viewport = viewportFor(window.innerWidth);
    const { count, fieldShare } = EMBLEM_SETTINGS[viewport];
    layout = layoutEmblem(name, width, height, count, fieldShare, EMBLEM_SEED);
    renderer.setGeometry({
      positions: layout.positions,
      attributes: buildAttributes(count, SETTINGS[viewport]),
      pointCount: count,
      fieldStart: layout.fieldStart,
    });
  }

  function render(now: number): void {
    if (!renderer || lost) {
      return;
    }
    if (dirty) {
      dirty = false;
      rebuild();
    }
    if (!layout) {
      return;
    }
    const settings = SETTINGS[viewportFor(window.innerWidth)];
    renderer.draw({
      from: 0,
      t: 0,
      scrollY: 0,
      time: (now - startedAt) / 1000,
      intro: calm ? 1 : clamp01((now - startedAt) / EMBLEM_INTRO_DURATION_MS),
      amplitude: calm ? 0 : settings.amplitude,
      wander: calm ? 0 : settings.wander,
      sparkles: calm ? [] : layout.sparkles,
    });
  }

  function tick(now: number): void {
    raf = 0;
    render(now);
    if (!calm && visible && !document.hidden && !lost && !stopped) {
      schedule();
    }
  }

  function schedule(): void {
    if (!raf && !stopped) {
      raf = requestAnimationFrame(tick);
    }
  }

  const onVisibility = () => {
    if (!document.hidden) {
      schedule();
    }
  };
  const onMotionChange = () => {
    calm = motionQuery.matches;
    schedule();
  };
  const onContextLost = (event: Event) => {
    event.preventDefault();
    lost = true;
  };
  const onContextRestored = () => {
    renderer?.dispose();
    try {
      renderer = createDotRenderer(canvas);
    } catch (error) {
      console.error(`${LOG_PREFIX} 컨텍스트를 되살리지 못했다`, error);
      renderer = null;
    }
    if (!renderer) {
      shutdown();
      onUnavailable();
      return;
    }
    cssSize = { width: 0, height: 0, dpr: 0 };
    lost = false;
    dirty = true;
    schedule();
  };

  document.addEventListener('visibilitychange', onVisibility);
  motionQuery.addEventListener('change', onMotionChange);
  canvas.addEventListener('webglcontextlost', onContextLost);
  canvas.addEventListener('webglcontextrestored', onContextRestored);
  resizeObserver.observe(canvas);
  intersection.observe(canvas);

  function shutdown(): void {
    stopped = true;
    cancelAnimationFrame(raf);
    raf = 0;
    resizeObserver.disconnect();
    intersection.disconnect();
    document.removeEventListener('visibilitychange', onVisibility);
    motionQuery.removeEventListener('change', onMotionChange);
    canvas.removeEventListener('webglcontextlost', onContextLost);
    canvas.removeEventListener('webglcontextrestored', onContextRestored);
    renderer?.dispose();
    renderer = null;
  }

  // 글꼴이 바뀌면 레이아웃이 움직일 수 있어 준비된 뒤 한 번 더 크기를 읽는다.
  void document.fonts.ready.then(() => {
    if (!stopped) {
      dirty = true;
      schedule();
    }
  });
  schedule();

  return { stop: shutdown };
}
