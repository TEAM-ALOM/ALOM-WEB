import { pixelRatio, REDUCED_MOTION_QUERY } from '@/common/lib/display';
import { clamp01 } from '@/common/lib/math';
import { onPageScroll, pageScrollTop } from '@/common/lib/scroller';
import { PLATE_SELECTOR } from '@/common/lib/site';

import { buildAttributes } from '../lib/attributes';
import type { DensityMapName, Viewport } from '../lib/config';
import { FIELD_SHARE, INTRO_DELAY_MS, INTRO_DURATION_MS, SETTINGS, viewportFor } from '../lib/config';
import type { SampledMap } from '../lib/density';
import { prepareDensityMap } from '../lib/density';
import type { Follower } from '../lib/follow';
import { follow, followerAt } from '../lib/follow';
import type { DotInk } from '../lib/inks';
import type { ShapeMotions } from '../lib/motion';
import type { PlateMotionFrame, PlateRect } from '../lib/placement';
import { dotScaleAt, heroSparkles, placeAll, placeMotions } from '../lib/placement';
import { flowAt, plateAt, scrollAt } from '../lib/progress';
import type { ShapeSet } from '../lib/shapes';
import { buildShapesWithMotion } from '../lib/shapes';
import { loadDensityMaps } from './densityMaps';
import { printedAt } from './printedAt';
import { readDotInk } from './readInk';
import type { DotRenderer } from './renderer';
import { createDotRenderer } from './renderer';

/** 판이 그림 자리를 따로 비워 두었을 때 그 자리를 알리는 표시 */
const ROOM_SELECTOR = '[data-dot-room]';
/** 점이 글자를 가리지 않게 비워 둘 자리의 표시 */
const CLEAR_SELECTOR = '[data-dot-clear]';
const LOG_PREFIX = '점 캔버스:';

interface DotFieldController {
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
  let follower: Follower | null = null;
  let lastFrame = 0;

  let maps: Record<DensityMapName, SampledMap> | null = null;
  let shapes: { viewport: Viewport; set: ShapeSet; motions: ShapeMotions } | null = null;
  let motionFrames: PlateMotionFrame[] = [];
  let plates: HTMLElement[] = [];
  let tops: number[] = [];
  /** 판마다 걸린 별색(data-ink). 판 순서와 같다. */
  let inks: DotInk[] = [];
  /** 판마다 비워 둘 글자 자리 [가운데 x, 가운데 y, 절반 폭, 절반 높이](문서 좌표) */
  let clears: [number, number, number, number][][] = [];
  let ready = false;
  let viewport: Viewport = viewportFor(window.innerWidth);
  let sparkles: [number, number, number][] = [];
  let fieldStart = 0;
  let cssSize = { width: 0, height: 0, dpr: 0 };
  /** 마지막으로 점을 놓았을 때의 판과 캔버스 배치. 같으면 다시 놓지 않는다. */
  let placedLayout = '';

  const resizeObserver = new ResizeObserver(() => {
    dirty = true;
    schedule();
  });

  function applyCanvasSize(): void {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const dpr = pixelRatio();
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
    inks = plates.map(readDotInk);
    const scrolled = pageScrollTop();
    const rects: PlateRect[] = plates.map((plate) => {
      const rect = plate.getBoundingClientRect();
      const room = plate.querySelector(ROOM_SELECTOR)?.getBoundingClientRect();
      return {
        top: rect.top + scrolled,
        height: rect.height,
        width: rect.width,
        ...(room && room.height > 0 ? { room: { top: room.top + scrolled, height: room.height } } : {}),
      };
    });
    clears = plates.map((plate) =>
      Array.from(plate.querySelectorAll(CLEAR_SELECTOR), (element) => element.getBoundingClientRect())
        .filter((rect) => rect.width > 0)
        .map((rect) => [
          rect.left + rect.width / 2,
          rect.top + scrolled + rect.height / 2,
          rect.width / 2,
          rect.height / 2,
        ]),
    );
    // 크기 변경 이벤트는 놓인 자리가 그대로여도 온다(폰의 주소창, 앱 안 브라우저의 위아래 띠가 움직일 때 잇달아 온다).
    // 판과 캔버스가 그대로면 모든 점의 자리를 다시 계산하지 않는다.
    const layout = JSON.stringify([rects, canvas.clientWidth, canvas.clientHeight, window.innerWidth]);
    if (layout === placedLayout) {
      return;
    }
    placedLayout = layout;
    tops = rects.map((rect) => rect.top);
    viewport = viewportFor(window.innerWidth);
    const settings = SETTINGS[viewport];
    if (shapes?.viewport !== viewport) {
      // 점의 일부는 형상이 아니라 화면에 머무는 배경(흩어진 별)이 된다. placeAll이 남는 자리를 채운다.
      fieldStart = settings.count - Math.round(settings.count * FIELD_SHARE);
      const built = buildShapesWithMotion(fieldStart, maps, settings.shapeSeed, viewport);
      shapes = { viewport, set: built.shapes, motions: built.motions };
    }
    const first = rects[0];
    if (first) {
      sparkles = heroSparkles(viewport, first);
    }
    const motions = placeMotions(shapes.motions, viewport, rects, settings.count);
    motionFrames = motions.frames;
    renderer.setGeometry({
      positions: placeAll(shapes.set, viewport, rects, settings.count, {
        width: canvas.clientWidth,
        height: canvas.clientHeight,
      }),
      motions: motions.values,
      attributes: buildAttributes(settings.count, settings),
      pointCount: settings.count,
      fieldStart,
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
    const goal = plateAt(tops, pageScrollTop());
    if (goal === null) {
      return;
    }
    // 점은 스크롤을 바로 따르지 않고 조금 늦게 뒤따른다(글자가 먼저 자리를 잡고 점이 모인다).
    // 모양만 늦추고 화면 위치는 실제 스크롤로 그리면, 판이 넘어갈 때 점이 옛 판과 함께 화면 밖으로 나갔다가 돌아온다.
    // 그래서 뒤따르는 스크롤 위치 하나로 모양과 화면 위치를 함께 정한다.
    // 첫 등장이 끝나기 전과 움직임 줄이기에서는 뒤따르지 않는다.
    const gathered = now >= introStart + INTRO_DURATION_MS;
    follower = follower && !calm && gathered ? follow(follower, goal, (now - lastFrame) / 1000) : followerAt(goal);
    lastFrame = now;
    const trailing = scrollAt(tops, follower.value);
    const flow = flowAt(tops, trailing);
    if (!flow) {
      return;
    }
    // 글자는 점과 달리 뒤처지지 않으므로 실제 스크롤로 화면 자리를 잡는다.
    const scrolled = pageScrollTop();
    renderer.draw({
      from: flow.from,
      t: flow.t,
      scrollY: trailing,
      time: (now - startedAt) / 1000,
      intro: calm ? 1 : clamp01((now - introStart) / INTRO_DURATION_MS),
      amplitude: calm ? 0 : SETTINGS[viewport].amplitude,
      wander: calm ? 0 : SETTINGS[viewport].wander,
      dotScale: [dotScaleAt(viewport, flow.from), dotScaleAt(viewport, flow.from + 1)],
      motion: calm ? 0 : 1,
      motionFrames: [motionFrames[flow.from], motionFrames[flow.from + 1]],
      // 네 갈래 별은 첫 판에만 있다. 다른 판을 그릴 때는 넘기지 않는다.
      sparkles: calm || flow.from !== 0 ? [] : sparkles,
      clears: [...(clears[flow.from] ?? []), ...(clears[flow.from + 1] ?? [])].map(
        ([x, y, w, h]) => [x, y - scrolled, w, h] as const,
      ),
      inks: [inks[flow.from], inks[flow.from + 1]],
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
    placedLayout = '';
    lost = false;
    dirty = true;
    schedule();
  };

  const offScroll = onPageScroll(onScroll);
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
    offScroll();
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
    // 첫 화면 글자가 다 찍힌 뒤에 모인다. 이미 다 찍혔으면 잠깐 쉬고 바로 모인다.
    introStart = Math.max(performance.now() + INTRO_DELAY_MS, printedAt(document.querySelector(PLATE_SELECTOR)));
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
