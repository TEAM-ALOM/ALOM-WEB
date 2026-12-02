import type { ShapeName, Viewport } from './config';
import { SHAPE_ORDER } from './config';
import type { ShapeSet } from './shapes';

/** 판 하나 안에서 형상의 자리. 가운데(cx, cy)는 판 폭·높이에 대한 비율, w는 판 폭에 대한 형상 폭의 비율. */
export interface Placement {
  cx: number;
  cy: number;
  w: number;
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
    mentor: { cx: 0.5, cy: 0.64, w: 0.96 },
    study: { cx: 0.5, cy: 0.64, w: 0.96 },
    seminar: { cx: 0.5, cy: 0.64, w: 0.96 },
    comet: { cx: 0.5, cy: 0.64, w: 0.96 },
    quote: { cx: 0.3, cy: 0.2, w: 0.7 },
    star: { cx: 0.5, cy: 0.33, w: 0.74 },
  },
  desktop: {
    logo: { cx: 0.46, cy: 0.5, w: 0.94 },
    orbit: { cx: 0.5, cy: 0.52, w: 0.56 },
    pair: { cx: 0.6, cy: 0.5, w: 0.4 },
    mentor: { cx: 0.6, cy: 0.5, w: 0.4 },
    study: { cx: 0.6, cy: 0.5, w: 0.4 },
    seminar: { cx: 0.6, cy: 0.5, w: 0.4 },
    comet: { cx: 0.6, cy: 0.5, w: 0.4 },
    quote: { cx: 0.2, cy: 0.22, w: 0.34 },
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
 * plates와 SHAPE_ORDER의 길이가 다르면 짧은 쪽까지만 쓴다.
 */
export function placeAll(shapes: ShapeSet, viewport: Viewport, plates: readonly PlateRect[], n: number): Float32Array {
  const count = Math.min(plates.length, SHAPE_ORDER.length);
  const out = new Float32Array(count * n * 2);
  for (let i = 0; i < count; i++) {
    const name = SHAPE_ORDER[i];
    const plate = plates[i];
    if (name && plate) {
      placeShape(shapes[name], PLACEMENTS[viewport][name], plate, out, i * n);
    }
  }
  return out;
}
