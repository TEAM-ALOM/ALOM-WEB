'use client';

import type { CSSProperties } from 'react';
import { useEffect, useRef } from 'react';

import { pixelRatio, REDUCED_MOTION_QUERY } from '../lib/display';
import { lcg } from '../lib/random';
import { onPageScroll, pageScrollTop } from '../lib/scroller';

// 모든 페이지 뒤에 깔리는 밤하늘. 레이아웃에 한 번만 놓여 페이지를 옮겨도 같은 별이 그대로 남는다.
// 그래서 홈의 점 그림에서 하위 페이지로 넘어갈 때 우주가 끊기지 않는다.
// 별은 한 번만 그려 이어 붙는 무늬(배경 그림)로 깔고, 움직임은 모두 그 무늬를 옮기는 것으로 낸다(계속 다시 그리지 않는다).
// - 반짝임: 겹마다 서로 다른 박자로 흐리게 했다 밝힌다.
// - 흐름: 겹마다 서로 다른 빠르기와 방향으로 천천히 흘러간다. 가만히 있으면 화면에 묻은 먼지처럼 보였다.
// - 스크롤: 내용보다 훨씬 느리게, 먼 겹일수록 덜 따라 올라간다. 내용 뒤 멀리 있는 것으로 읽힌다.
// 세 겹: 멀수록 작고 흐리고 많으며, 느리게 흐르고 스크롤을 덜 따라온다.
const LAYERS = [
  {
    seed: 523,
    areaPerStar: 2400,
    limit: [140, 560],
    size: [0.35, 0.45],
    glow: [0.14, 0.34],
    breathe: 'motion-safe:animate-[star-breathe_13s_ease-in-out_-6s_infinite_alternate]',
    drift: 'motion-safe:animate-[star-drift_420s_linear_infinite]',
    span: 'w-full',
    parallax: 0.015,
  },
  {
    seed: 211,
    areaPerStar: 5200,
    limit: [70, 300],
    size: [0.5, 0.8],
    glow: [0.22, 0.5],
    breathe: 'motion-safe:animate-[star-breathe_7s_ease-in-out_infinite_alternate]',
    drift: 'motion-safe:animate-[star-drift-diagonal_240s_linear_infinite]',
    span: 'w-[200%]',
    parallax: 0.04,
  },
  {
    seed: 977,
    areaPerStar: 9500,
    limit: [40, 160],
    size: [0.6, 1.15],
    glow: [0.3, 0.6],
    breathe: 'motion-safe:animate-[star-breathe_11s_ease-in-out_-4s_infinite_alternate]',
    drift: 'motion-safe:animate-[star-drift_150s_linear_infinite]',
    span: 'w-full',
    parallax: 0.09,
  },
] as const;
type Layer = (typeof LAYERS)[number];
/** 창 크기를 바꾸는 동안에는 기다렸다가 멈춘 뒤에 한 번만 다시 그린다(ms). 그릴 때마다 화면 크기 그림 석 장을 PNG로 만든다. */
const REDRAW_WAIT_MS = 150;

/** 화면 한 장 크기의 별 무늬를 그려 그림 주소로 돌려준다. 그릴 수 없으면 null. */
function drawTile(width: number, height: number, layer: Layer, color: string): Promise<string | null> {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context || width === 0 || height === 0) {
    return Promise.resolve(null);
  }
  const ratio = pixelRatio();
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.fillStyle = color;
  const random = lcg(layer.seed);
  const [fewest, most] = layer.limit;
  const count = Math.min(most, Math.max(fewest, Math.round((width * height) / layer.areaPerStar)));
  for (let index = 0; index < count; index++) {
    const x = random() * width;
    const y = random() * height;
    const depth = random();
    // 대부분은 작고 흐리고, 드물게 크고 밝은 별이 섞인다.
    context.globalAlpha = layer.glow[0] + depth ** 2 * layer.glow[1];
    context.beginPath();
    context.arc(x, y, layer.size[0] + depth ** 3 * layer.size[1], 0, Math.PI * 2);
    context.fill();
  }
  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob ? URL.createObjectURL(blob) : null)));
}

/** 화면 전체에 고정된 별 배경. 입력을 받지 않고 글자(main, z-10) 아래에 깔린다. */
export function SpaceBackdrop() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) {
      return undefined;
    }
    const sheets = Array.from(host.querySelectorAll<HTMLElement>('[data-star-sheet]'));
    const tiles = Array.from(host.querySelectorAll<HTMLElement>('[data-star-tile]'));
    const color = getComputedStyle(host).color;
    let urls: string[] = [];
    let alive = true;
    let tileHeight = 0;
    /** 몇 번째 그리기인지. 그리는 사이에 새로 시작한 것이 있으면 먼저 시작한 쪽은 결과를 버린다. */
    let round = 0;
    let redrawTimer = 0;

    const draw = async () => {
      const mine = ++round;
      const width = host.clientWidth;
      const height = host.clientHeight;
      const next = await Promise.all(LAYERS.map((layer) => drawTile(width, height, layer, color)));
      // 늦게 끝난 옛 크기의 무늬가 새 것을 덮어쓰지 않게 한다.
      if (!alive || mine !== round) {
        next.forEach((url) => url && URL.revokeObjectURL(url));
        return;
      }
      tiles.forEach((tile, index) => {
        const url = next[index];
        tile.style.backgroundImage = url ? `url(${url})` : '';
        tile.style.backgroundSize = `${width}px ${height}px`;
      });
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls = next.filter((url) => url !== null);
      tileHeight = height;
    };
    void draw();

    // 폭이 바뀔 때만 다시 그린다. 높이는 lvh라 모바일 주소창이 드나들어도 바뀌지 않는다.
    let lastWidth = window.innerWidth;
    const onResize = () => {
      if (window.innerWidth !== lastWidth) {
        lastWidth = window.innerWidth;
        window.clearTimeout(redrawTimer);
        redrawTimer = window.setTimeout(() => void draw(), REDRAW_WAIT_MS);
      }
    };

    // 스크롤한 만큼 조금씩 올린다. 무늬 한 장 높이를 넘으면 처음으로 돌아가는데, 이어 붙는 무늬라 티가 나지 않는다.
    // 스크롤에 묶인 CSS 움직임을 쓸 수 있는 브라우저에서는 CSS가 맡는다(globals.css의 star-parallax). 이것은 그 기능이 없을 때만 돈다.
    const still = window.matchMedia(REDUCED_MOTION_QUERY);
    const byCss = typeof CSS !== 'undefined' && CSS.supports?.('animation-timeline', 'scroll()') === true;
    let frame = 0;
    const shift = () => {
      frame = 0;
      if (byCss || tileHeight === 0 || still.matches) {
        return;
      }
      sheets.forEach((sheet, index) => {
        const offset = (pageScrollTop() * (LAYERS[index]?.parallax ?? 0)) % tileHeight;
        sheet.style.translate = `0 ${(-offset).toFixed(2)}px`;
      });
    };
    const onScroll = () => {
      if (!byCss) {
        frame ||= requestAnimationFrame(shift);
      }
    };

    window.addEventListener('resize', onResize);
    const offScroll = onPageScroll(onScroll);
    return () => {
      alive = false;
      window.clearTimeout(redrawTimer);
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', onResize);
      offScroll();
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-0 h-screen-tall overflow-hidden text-ink"
    >
      {LAYERS.map((layer) => (
        // 스크롤로 옮기는 겹(data-star-sheet)과 반짝이는 겹을 나눈다. 둘 다 CSS 움직임이라 한 요소에 두면 서로 덮어쓴다.
        <div
          key={layer.seed}
          data-star-sheet=""
          style={{ '--star-parallax': layer.parallax } as CSSProperties}
          className="absolute inset-0 will-change-transform"
        >
          <div className={`absolute inset-0 ${layer.breathe}`}>
            {/* 흐름으로 한 장, 스크롤로 한 장까지 밀려도 비지 않게 세로 세 장 크기로 깐다. 옆으로도 흐르는 겹만 가로 두 장이다. */}
            <div data-star-tile="" className={`absolute top-0 left-0 h-[300%] ${layer.span} ${layer.drift}`} />
          </div>
        </div>
      ))}
    </div>
  );
}
