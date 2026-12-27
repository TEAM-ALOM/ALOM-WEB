import { rotate } from '@/common/lib/math';
import type { Rng } from '@/common/lib/random';
import { gauss } from '@/common/lib/random';

export type Point = readonly [number, number];
export type PointMaker = (rng: Rng) => Point;

/** 목록의 앞에서부터 count개를 maker로 채운다. 채운 뒤의 다음 자리를 돌려준다. */
export function fill(out: Float32Array, start: number, count: number, maker: PointMaker, rng: Rng): number {
  for (let k = 0; k < count; k++) {
    const [x, y] = maker(rng);
    out[(start + k) * 2] = x;
    out[(start + k) * 2 + 1] = y;
  }
  return start + count;
}

/** 네 갈래 별(astroid)의 안쪽에서 고르게 뽑은 점. 반지름 1. */
function astroidPoint(rng: Rng): Point {
  for (;;) {
    const u = rng() * 2 - 1;
    const v = rng() * 2 - 1;
    if (Math.pow(Math.abs(u), 2 / 3) + Math.pow(Math.abs(v), 2 / 3) <= 1) {
      return [u, v];
    }
  }
}

export const starAt =
  (cx: number, cy: number, radius: number, tilt = 12): PointMaker =>
  (rng) => {
    const [u, v] = astroidPoint(rng);
    const [x, y] = rotate(u * radius, v * radius, tilt);
    return [cx + x, cy + y];
  };

export const dustAround =
  (spreadX: number, spreadY = spreadX): PointMaker =>
  (rng) => [gauss(rng) * spreadX, gauss(rng) * spreadY];

export const DEG = Math.PI / 180;
