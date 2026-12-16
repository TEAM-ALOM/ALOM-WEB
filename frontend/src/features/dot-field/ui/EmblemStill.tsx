'use client';

import { useEffect, useRef } from 'react';

import { pixelRatio, REDUCED_MOTION_QUERY } from '@/common/lib/display';
import { easeOutCubic } from '@/common/lib/math';
import { lcg } from '@/common/lib/random';

import type { EmblemName } from '../lib/config';
import { isEmblemName } from '../lib/config';
import { buildEmblem, buildNotFoundMark } from '../lib/emblems';
import { INK_MODE, INK_SHARE, inkRoll } from '../lib/inks';
import { readDotInk } from './readInk';

// 반 엠블럼과 404 화면의 표시를 그리는 가만히 있는 그림. WebGL 없이 2D 캔버스에 그려서 한 화면에 여러 장을 놓아도 가볍다.
// 화면에 들어오면 흩어져 있던 점이 한 번 모여 그림이 되고, 그 뒤로는 다시 그리지 않는다.
/** 점 하나가 맡는 넓이(CSS px²)와 점 수의 범위 */
const AREA_PER_DOT = 36;
const DOTS_MIN = 700;
const DOTS_MAX = 2200;
/** 그림이 캔버스의 짧은 변에서 차지하는 비율 */
const FILL = 0.86;
/** 404 표시가 캔버스의 폭에서 차지하는 비율. 가로로 긴 그림이라 폭에 맞춘다. */
const WIDE_FILL = 0.98;
/** 404 표시는 획이 가늘어서 점이 적으면 숫자가 끊겨 보인다. 점 하나가 맡는 넓이를 줄여 더 촘촘히 찍는다. */
const NOT_FOUND_AREA_PER_DOT = 15;
const NOT_FOUND_DOTS_MAX = 7000;
/** 모이는 데 걸리는 시간(ms)과, 점마다 늦게 출발하는 가장 긴 비율 */
const GATHER_MS = 900;
const MAX_DELAY = 0.35;
/** 진하기를 이만큼의 단계로 나눠, 단계마다 진하기를 한 번만 바꾼다. */
const ALPHA_STEPS = 8;
/** 반지름 r인 동그라미와 넓이가 같은 네모의 한 변은 r·√π다. */
const SQUARE_PER_RADIUS = Math.sqrt(Math.PI);
/** 점 하나의 값 네 칸: 출발 자리 x·y(0..1), 늦는 정도, 반지름(px) */
const STRIDE = 4;

/** 그릴 형상: 반 엠블럼이거나 404 화면의 표시(4, 행성, 4) */
type StillShape = EmblemName | 'not-found';

function Still({ shape, seed, most = DOTS_MAX }: { shape: StillShape; seed: number; most?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    // willReadFrequently: 페이지를 떠날 때 이 그림을 읽어 별로 흩날린다(contentStars). GPU에 올려 두면 열한 장을
    // 한꺼번에 읽어 오느라 누르는 순간 화면이 멈춘다. 작은 그림이라 CPU에서 그려도 가볍다.
    const context = canvas?.getContext('2d', { willReadFrequently: true });
    if (!canvas || !context) {
      return undefined;
    }
    const still = window.matchMedia(REDUCED_MOTION_QUERY).matches;
    const style = getComputedStyle(canvas);
    const color = style.color;
    // 별색이 걸린 페이지면 점 절반을 그 색으로 찍는다(점 캔버스와 같은 점이 고른다). 섞는 별색(mix)은 이 그림에 쓰지 않는다.
    const spot = readDotInk(canvas).mode === INK_MODE.spot ? style.getPropertyValue('--color-accent').trim() : '';
    let width = 0;
    let height = 0;
    let count = 0;
    let unit: Float32Array = new Float32Array(0);
    /** 점마다 다른 출발 자리와 늦는 정도, 크기. 프레임마다 다시 뽑지 않게 한 번 만들어 둔다. */
    let traits: Float32Array = new Float32Array(0);
    /** 진하기 단계마다 흰 점 묶음, 그 뒤에 같은 수의 별색 점 묶음 */
    const buckets: number[][] = Array.from({ length: ALPHA_STEPS * 2 }, () => []);
    let frame = 0;
    let startedAt = 0;
    /** 아직 화면에 들어온 적이 없으면 false. 들어오면 한 번 모인다. */
    let seen = still || typeof IntersectionObserver === 'undefined';

    const layout = () => {
      const ratio = pixelRatio();
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      if (width === 0 || height === 0) {
        return;
      }
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      const area = shape === 'not-found' ? NOT_FOUND_AREA_PER_DOT : AREA_PER_DOT;
      count = Math.min(most, Math.max(DOTS_MIN, Math.round((width * height) / area)));
      unit = shape === 'not-found' ? buildNotFoundMark(count, seed) : buildEmblem(shape, count, seed);
      const random = lcg(seed);
      traits = new Float32Array(count * STRIDE);
      for (let index = 0; index < count; index++) {
        traits[index * STRIDE] = random();
        traits[index * STRIDE + 1] = random();
        traits[index * STRIDE + 2] = random() * MAX_DELAY;
        traits[index * STRIDE + 3] = 0.5 + random() ** 3 * 0.8;
      }
    };

    const draw = (now: number) => {
      frame = 0;
      startedAt ||= now;
      const progress = still ? 1 : Math.min(1, (now - startedAt) / GATHER_MS);
      const size = shape === 'not-found' ? width * WIDE_FILL : Math.min(width, height) * FILL;
      context.clearRect(0, 0, width, height);
      buckets.forEach((bucket) => (bucket.length = 0));
      for (let index = 0; index < count; index++) {
        const at = index * STRIDE;
        const delay = traits[at + 2] ?? 0;
        const t = easeOutCubic(Math.min(1, Math.max(0, (progress - delay) / (1 - MAX_DELAY))));
        const fromX = (traits[at] ?? 0) * width;
        const fromY = (traits[at + 1] ?? 0) * height;
        const toX = width / 2 + (unit[index * 2] ?? 0) * size;
        const toY = height / 2 + (unit[index * 2 + 1] ?? 0) * size;
        // 모일수록 진해진다. 진하기가 비슷한 점끼리 묶는다.
        const step = Math.min(ALPHA_STEPS - 1, Math.floor(t * ALPHA_STEPS));
        const inked = spot !== '' && inkRoll(index) < INK_SHARE;
        buckets[step + (inked ? ALPHA_STEPS : 0)]?.push(
          fromX + (toX - fromX) * t,
          fromY + (toY - fromY) * t,
          traits[at + 3] ?? 1,
        );
      }
      buckets.forEach((bucket, slot) => {
        if (bucket.length === 0) {
          return;
        }
        const step = slot % ALPHA_STEPS;
        context.fillStyle = slot < ALPHA_STEPS ? color : spot;
        context.globalAlpha = 0.25 + (0.65 * (step + 1)) / ALPHA_STEPS;
        // 동그라미(arc) 대신 넓이가 같은 네모를 찍는다. 점이 몇 픽셀이라 모양 차이는 거의 안 보이고,
        // 열한 장이 모이는 동안 arc가 스크롤 중 스크립트 시간의 대부분을 차지했다.
        for (let k = 0; k < bucket.length; k += 3) {
          const side = (bucket[k + 2] ?? 1) * SQUARE_PER_RADIUS;
          context.fillRect((bucket[k] ?? 0) - side / 2, (bucket[k + 1] ?? 0) - side / 2, side, side);
        }
      });
      context.globalAlpha = 1;
      if (progress < 1) {
        frame = requestAnimationFrame(draw);
      }
    };
    const schedule = () => {
      if (!frame && seen) {
        frame = requestAnimationFrame(draw);
      }
    };

    const resizeObserver = new ResizeObserver(() => {
      layout();
      schedule();
    });
    resizeObserver.observe(canvas);
    const intersection =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver(
            (entries) => {
              if (!seen && entries.some((entry) => entry.isIntersecting)) {
                seen = true;
                schedule();
              }
            },
            { threshold: 0.25 },
          );
    intersection?.observe(canvas);
    layout();
    schedule();

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersection?.disconnect();
    };
  }, [shape, seed, most]);

  return <canvas ref={canvasRef} aria-hidden="true" className="block h-full w-full text-ink" />;
}

/** slug에 해당하는 엠블럼의 작은 그림. 형상이 없는 slug면 빈 자리만 남긴다. className으로 크기를 정한다. */
export function EmblemStill({ slug, className = '' }: { slug: string; className?: string }) {
  return (
    <span aria-hidden="true" className={`pointer-events-none block ${className}`}>
      {isEmblemName(slug) && <Still shape={slug} seed={slug.length * 7919 + 31} />}
    </span>
  );
}

/**
 * 404 화면의 표시. 4와 고리 행성과 4를 한 장에 점으로 찍는다. 폭은 className으로 정하고 높이는 비율로 따라온다.
 * 숫자를 글자로 두지 않는 까닭: 인쇄한 글자와 점 그림이 나란히 있으면 따로 논다.
 */
export function NotFoundMark({ className = '' }: { className?: string }) {
  return (
    <span aria-hidden="true" className={`pointer-events-none block aspect-[100/44] ${className}`}>
      <Still shape="not-found" seed={404} most={NOT_FOUND_DOTS_MAX} />
    </span>
  );
}
