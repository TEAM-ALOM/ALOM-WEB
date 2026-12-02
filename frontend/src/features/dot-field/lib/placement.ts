import type { ShapeName, Viewport } from './config';
import { FIELD_DRIFT, FIELD_SEED, SHAPE_ORDER } from './config';
import { driftField, placeField } from './field';
import { mulberry } from './random';
import type { ShapeSet } from './shapes';
import { HERO_SPARKLES } from './shapes';

/**
 * 판 하나 안에서 형상의 자리. 가운데(cx, cy)는 판 폭·높이에 대한 비율, w는 판 폭에 대한 형상 폭의 비율.
 * dot은 점 크기의 배율(기본 1)이다. 좁은 자리에 점이 몰려 하얗게 뭉치는 형상은 점을 잘게 한다.
 */
export interface Placement {
  cx: number;
  cy: number;
  w: number;
  dot?: number;
}

/** 판 사각형(문서 기준 CSS px). */
export interface PlateRect {
  top: number;
  height: number;
  width: number;
}

export const PLACEMENTS: Record<Viewport, Record<ShapeName, Placement>> = {
  mobile: {
    logo: { cx: 0.5, cy: 0.47, w: 2.05 },
    orbit: { cx: 0.5, cy: 0.475, w: 1.65 },
    pair: { cx: 0.5, cy: 0.64, w: 0.96 },
    // 기록이 있는 판 셋: 설명과 기록 한 줄 아래의 빈자리 한가운데에 놓는다.
    galaxy: { cx: 0.5, cy: 0.72, w: 0.92 },
    // 로켓은 위아래 글자("데모", "데이") 사이에 선다. 불꽃 끝만 아래 글자 뒤로 내려간다.
    rocket: { cx: 0.5, cy: 0.655, w: 0.68 },
    camp: { cx: 0.5, cy: 0.72, w: 0.9 },
    quote: { cx: 0.3, cy: 0.2, w: 0.7 },
    planet: { cx: 0.52, cy: 0.8, w: 0.8 },
    star: { cx: 0.5, cy: 0.33, w: 0.74 },
  },
  desktop: {
    logo: { cx: 0.46, cy: 0.5, w: 0.94 },
    orbit: { cx: 0.5, cy: 0.52, w: 0.56 },
    pair: { cx: 0.6, cy: 0.5, w: 0.4, dot: 0.72 },
    galaxy: { cx: 0.6, cy: 0.5, w: 0.4 },
    rocket: { cx: 0.6, cy: 0.5, w: 0.4 },
    camp: { cx: 0.6, cy: 0.5, w: 0.4 },
    quote: { cx: 0.2, cy: 0.22, w: 0.34 },
    planet: { cx: 0.7, cy: 0.5, w: 0.4 },
    star: { cx: 0.5, cy: 0.33, w: 0.24 },
  },
};

/** 형상 하나(단위 좌표)를 판 위의 문서 좌표(CSS px)로 옮겨 out에 쓴다. */
export function placeShape(
  unit: Float32Array,
  placement: Placement,
  plate: PlateRect,
  out: Float32Array,
  offset: number,
): void {
  const originX = placement.cx * plate.width;
  const originY = plate.top + placement.cy * plate.height;
  const size = placement.w * plate.width;
  const count = unit.length / 2;
  for (let k = 0; k < count; k++) {
    out[(offset + k) * 2] = originX + (unit[k * 2] ?? 0) * size;
    out[(offset + k) * 2 + 1] = originY + (unit[k * 2 + 1] ?? 0) * size;
  }
}

/**
 * 모든 판의 점 좌표를 버퍼 하나에 판 순서대로 쓴다. 판 i의 점은 [i * n * 2, (i + 1) * n * 2)에 있다.
 * 형상의 점이 n보다 적으면 남는 자리는 배경(흩어진 별)으로 채운다. 배경은 문서가 아니라 화면(screen, CSS px)에 놓인다:
 * 스크롤해도 화면에 머물고, 별마다 제자리(첫 판의 자리) 둘레에서만 판마다 조금씩 다른 곳에 놓인다.
 * plates와 SHAPE_ORDER의 길이가 다르면 짧은 쪽까지만 쓴다.
 */
export function placeAll(
  shapes: ShapeSet,
  viewport: Viewport,
  plates: readonly PlateRect[],
  n: number,
  screen: { width: number; height: number },
): Float32Array {
  const count = Math.min(plates.length, SHAPE_ORDER.length);
  const out = new Float32Array(count * n * 2);
  for (let i = 0; i < count; i++) {
    const name = SHAPE_ORDER[i];
    const plate = plates[i];
    if (!name || !plate) {
      continue;
    }
    const shapeCount = shapes[name].length / 2;
    placeShape(shapes[name], PLACEMENTS[viewport][name], plate, out, i * n);
    if (shapeCount >= n) {
      continue;
    }
    const fieldCount = n - shapeCount;
    const rng = mulberry(FIELD_SEED + i);
    if (i === 0) {
      placeField({ top: 0, ...screen }, rng, out, shapeCount, fieldCount);
    } else {
      const reach = FIELD_DRIFT * Math.min(screen.width, screen.height);
      driftField(out, shapeCount, screen, reach, rng, out, i * n + shapeCount, fieldCount);
    }
  }
  return out;
}

/** 판 번호의 형상에 쓰는 점 크기 배율. 형상이 없는 번호는 1이다. */
export function dotScaleAt(viewport: Viewport, index: number): number {
  const name = SHAPE_ORDER[index];
  return name ? (PLACEMENTS[viewport][name].dot ?? 1) : 1;
}

/** 첫 판의 네 갈래 별이 놓인 자리 [x, y, 반지름](문서 기준 CSS px). 통째로 움직일 때 중심으로 쓴다. */
export function heroSparkles(viewport: Viewport, plate: PlateRect): [number, number, number][] {
  const place = PLACEMENTS[viewport].logo;
  const size = place.w * plate.width;
  return HERO_SPARKLES[viewport].map((sparkle) => [
    place.cx * plate.width + sparkle.at[0] * size,
    plate.top + place.cy * plate.height + sparkle.at[1] * size,
    sparkle.radius * size,
  ]);
}
