import { buildAttributes } from '../lib/attributes';
import type { DensityMapName, Viewport } from '../lib/config';
import { INTRO_DELAY_MS, INTRO_DURATION_MS, MAX_DPR, SETTINGS, viewportFor } from '../lib/config';
import type { SampledMap } from '../lib/density';
import { prepareDensityMap } from '../lib/density';
import { clamp01 } from '../lib/math';
import type { PlateRect } from '../lib/placement';
import { placeAll, PLACEMENTS } from '../lib/placement';
import { flowAt } from '../lib/progress';
import type { ShapeSet } from '../lib/shapes';
import { buildShapes } from '../lib/shapes';
import { loadDensityMaps } from './densityMaps';
import type { DotRenderer } from './renderer';
import { createDotRenderer } from './renderer';

const PLATE_SELECTOR = 'section[data-plate]';
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
const LOG_PREFIX = '점 캔버스:';

export interface DotFieldController {
  /** rAF, 관찰자, 리스너, GL 자원을 모두 정리한다. 여러 번 불러도 된다. */
  stop: () => void;
}

/**
 * 캔버스에 점을 붙이고 스크롤과 시간에 맞춰 그린다. 위치 계산은 셰이더가 하고, 여기는 일정만 맡는다.
 * 쓸 수 없을 때(WebGL2 없음, 지도 실패, 셰이더 오류)는 onUnavailable을 불러 캔버스를 떼게 한다.
 * WebGL2가 없는 것은 의도된 경우라 조용히, 그 밖의 실패는 console.error를 남긴다.
 */
export function startDotField(canvas: HTMLCanvasElement, onUnavailable: () => void): DotFieldController {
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
  let raf = 0;
  let dirty = true;
  let introStart = Infinity;

  let maps: Record<DensityMapName, SampledMap> | null = null;
  let shapes: { viewport: Viewport; set: ShapeSet } | null = null;
  let plates: HTMLElement[] = [];
  let tops: number[] = [];
  let ready = false;
  let viewport: Viewport = viewportFor(window.innerWidth);
  let origin: readonly [number, number] = [0, 0];
  let cssSize = { width: 0, height: 0, dpr: 0 };

  const resizeObserver = new ResizeObserver(() => {
    dirty = true;
    schedule();
  });

  function applyCanvasSize(): void {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    if (renderer && (width !== cssSize.width || height !== cssSize.height || dpr !== cssSize.dpr)) {
      cssSize = { width, height, dpr };
      renderer.resize(width, height, dpr);
    }
  }

  /** 판의 실제 위치를 다시 읽어 모든 점 좌표를 새로 올린다. */
  function rebuild(): void {
    if (!renderer || !maps) {
      return;
    }
    plates = Array.from(document.querySelectorAll<HTMLElement>(PLATE_SELECTOR));
    const rects: PlateRect[] = plates.map((plate) => {
      const rect = plate.getBoundingClientRect();
      return { top: rect.top + window.scrollY, height: rect.height, width: rect.width };
    });
    tops = rects.map((rect) => rect.top);
    viewport = viewportFor(window.innerWidth);
    const settings = SETTINGS[viewport];
    if (shapes?.viewport !== viewport) {
      shapes = { viewport, set: buildShapes(settings.count, maps, settings.shapeSeed, viewport) };
    }
    const first = rects[0];
    if (first) {
      const place = PLACEMENTS[viewport].logo;
      origin = [place.cx * first.width, first.top + place.cy * first.height];
    }
    renderer.setGeometry({
      positions: placeAll(shapes.set, viewport, rects, settings.count),
      attributes: buildAttributes(settings.count, settings),
      pointCount: settings.count,
    });
  }

  function render(now: number): void {
    if (!renderer || lost || !ready) {
      return;
    }
    if (dirty) {
      dirty = false;
      applyCanvasSize();
      rebuild();
    }
    const flow = flowAt(tops, window.scrollY);
    if (!flow) {
      return;
    }
    renderer.draw({
      from: flow.from,
      t: flow.t,
      scrollY: window.scrollY,
      time: (now - startedAt) / 1000,
      intro: calm ? 1 : clamp01((now - introStart) / INTRO_DURATION_MS),
      origin,
      amplitude: calm ? 0 : SETTINGS[viewport].amplitude,
    });
  }

  function tick(now: number): void {
    raf = 0;
    render(now);
    // 움직임 줄이기 설정이거나 탭이 가려져 있으면 이어서 그리지 않는다. 스크롤·리사이즈가 다시 깨운다.
    if (!calm && !document.hidden && !lost && !stopped) {
      schedule();
    }
  }

  function schedule(): void {
    if (!raf && !stopped) {
      raf = requestAnimationFrame(tick);
    }
  }

  const onScroll = () => schedule();
  const onResize = () => {
    dirty = true;
    schedule();
  };
  const onVisibility = () => {
    if (!document.hidden) {
      schedule();
    }
  };
  const onMotionChange = () => {
    calm = motionQuery.matches;
    if (!calm && introStart === Infinity) {
      introStart = performance.now();
    }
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

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize);
  document.addEventListener('visibilitychange', onVisibility);
  motionQuery.addEventListener('change', onMotionChange);
  canvas.addEventListener('webglcontextlost', onContextLost);
  canvas.addEventListener('webglcontextrestored', onContextRestored);
  resizeObserver.observe(canvas);

  function shutdown(): void {
    stopped = true;
    cancelAnimationFrame(raf);
    raf = 0;
    resizeObserver.disconnect();
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onResize);
    document.removeEventListener('visibilitychange', onVisibility);
    motionQuery.removeEventListener('change', onMotionChange);
    canvas.removeEventListener('webglcontextlost', onContextLost);
    canvas.removeEventListener('webglcontextrestored', onContextRestored);
    renderer?.dispose();
    renderer = null;
  }

  async function prepare(): Promise<void> {
    try {
      const loaded = await loadDensityMaps();
      maps = {
        logo: prepareDensityMap(loaded.logo),
        alomi: prepareDensityMap(loaded.alomi),
        dalomi: prepareDensityMap(loaded.dalomi),
      };
    } catch (error) {
      if (!stopped) {
        console.error(`${LOG_PREFIX} 밀도 지도를 불러오지 못했다`, error);
        shutdown();
        onUnavailable();
      }
      return;
    }
    // 글꼴이 바뀌면 글자 크기가 달라져 판 높이가 변한다. 자리를 잡기 전에 기다린다.
    await document.fonts.ready;
    if (stopped) {
      return;
    }
    plates.forEach((plate) => resizeObserver.unobserve(plate));
    Array.from(document.querySelectorAll<HTMLElement>(PLATE_SELECTOR)).forEach((plate) =>
      resizeObserver.observe(plate),
    );
    ready = true;
    dirty = true;
    introStart = performance.now() + INTRO_DELAY_MS;
    schedule();
  }

  void prepare().catch((error: unknown) => {
    if (!stopped) {
      console.error(`${LOG_PREFIX} 준비하지 못했다`, error);
      shutdown();
      onUnavailable();
    }
  });

  return { stop: shutdown };
}
