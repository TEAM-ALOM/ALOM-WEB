import { clamp01 } from '@/common/lib/math';

import { buildAttributes } from '../lib/attributes';
import type { EmblemName } from '../lib/config';
import { EMBLEM_INTRO_DURATION_MS, EMBLEM_SEED, EMBLEM_SETTINGS, SETTINGS, viewportFor } from '../lib/config';
import { layoutEmblem } from '../lib/emblems';
import { createDotCanvas } from './dotCanvas';
import { readDotInk } from './readInk';

interface EmblemController {
  stop: () => void;
}

/**
 * 반 상세 페이지의 점 그림 하나를 그린다. 홈의 점 캔버스(controller.ts)와 같은 렌더러와 셰이더, 일정(dotCanvas.ts)을 쓰고,
 * 판 둘에 같은 형상을 넣고 scrollY = 0, t = 0으로 그린다. 움직임은 처음 모이는 것과 잔잔한 흔들림, 별의 떠돎뿐이다.
 * 형상을 바꾸는 길은 두지 않는다: 다른 반으로 가면 Next가 페이지를 통째로 다시 올려서 캔버스도 새로 만들어진다.
 * (점이 앞 반의 형상에서 흘러가게 하는 코드가 있었지만 한 번도 실행되지 않았다.)
 * 움직임 줄이기이면 한 번만 그리고, 화면 밖이거나 탭이 가려지면 그리기를 멈춘다.
 * 쓸 수 없으면(WebGL2 없음 등) onUnavailable을 불러 캔버스를 떼게 한다.
 */
export function startEmblem(canvas: HTMLCanvasElement, name: EmblemName, onUnavailable: () => void): EmblemController {
  const startedAt = performance.now();
  // 반 페이지에 걸린 별색. 그림 하나에 판 둘(같은 형상)을 쓰므로 둘 다 같은 색이다.
  const ink = readDotInk(canvas);
  let visible = true;
  let layout: ReturnType<typeof layoutEmblem> | null = null;

  const dots = createDotCanvas(canvas, {
    logPrefix: '엠블럼 캔버스:',
    onUnavailable,
    isActive: () => visible,
    onStop: () => intersection.disconnect(),
    // 캔버스 크기나 화면 폭(모바일/데스크톱)이 바뀌면 점을 다시 놓는다.
    layout: (renderer) => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (width === 0 || height === 0) {
        return;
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
    },
    draw: (renderer, now, calm) => {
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
        inks: [ink, ink],
      });
    },
  });
  const intersection = new IntersectionObserver((entries) => {
    visible = entries.some((entry) => entry.isIntersecting);
    if (visible) {
      dots?.schedule();
    }
  });
  if (!dots) {
    return { stop: () => undefined };
  }
  intersection.observe(canvas);

  // 글꼴이 바뀌면 레이아웃이 움직일 수 있어 준비된 뒤 한 번 더 크기를 읽는다.
  void document.fonts.ready.then(dots.invalidate);
  dots.schedule();

  return { stop: dots.stop };
}
