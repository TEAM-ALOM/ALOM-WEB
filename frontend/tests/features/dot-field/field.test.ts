import { describe, expect, it } from 'vitest';

import { mulberry } from '@/common/lib/random';
import { FIELD_DRIFT, SHAPE_ORDER } from '@/features/dot-field/lib/config';
import type { FieldPlate } from '@/features/dot-field/lib/field';
import { driftField, placeField, placeSky, skyStarCount } from '@/features/dot-field/lib/field';
import type { PlateRect } from '@/features/dot-field/lib/placement';
import { placeAll } from '@/features/dot-field/lib/placement';
import type { ShapeSet } from '@/features/dot-field/lib/shapes';

const PLATE: FieldPlate = { top: 2000, height: 900, width: 1440 };
const COUNT = 1000;

function build(seed: number): Float32Array {
  const out = new Float32Array(COUNT * 2);
  placeField(PLATE, mulberry(seed), out, 0, COUNT);
  return out;
}

describe('placeField', () => {
  it('모든 점이 판 안에 있다', () => {
    const points = build(1);
    for (let k = 0; k < COUNT; k++) {
      expect(points[k * 2]).toBeGreaterThanOrEqual(0);
      expect(points[k * 2]).toBeLessThanOrEqual(PLATE.width);
      expect(points[k * 2 + 1]).toBeGreaterThanOrEqual(PLATE.top);
      expect(points[k * 2 + 1]).toBeLessThanOrEqual(PLATE.top + PLATE.height);
    }
  });

  it('시드가 같으면 같고 다르면 다르다', () => {
    expect(build(1)).toEqual(build(1));
    expect(build(1)).not.toEqual(build(2));
  });

  it('판 전체에 고르게 흩어진다: 네 구역에 비슷하게 들어간다', () => {
    const points = build(3);
    const quarters = [0, 0, 0, 0];
    for (let k = 0; k < COUNT; k++) {
      const right = (points[k * 2] ?? 0) > PLATE.width / 2 ? 1 : 0;
      const lower = (points[k * 2 + 1] ?? 0) > PLATE.top + PLATE.height / 2 ? 2 : 0;
      quarters[right + lower] = (quarters[right + lower] ?? 0) + 1;
    }
    quarters.forEach((count) => {
      expect(count).toBeGreaterThan(COUNT * 0.2);
      expect(count).toBeLessThan(COUNT * 0.3);
    });
  });

  it('offset 앞자리는 건드리지 않는다', () => {
    const out = new Float32Array(8);
    placeField(PLATE, mulberry(1), out, 2, 2);
    expect([out[0], out[1], out[2], out[3]]).toEqual([0, 0, 0, 0]);
    expect(out[5]).toBeGreaterThanOrEqual(PLATE.top);
  });
});

describe('placeSky', () => {
  const SKY = { width: 1440, height: 900 };

  it('하늘이 어느 각도로 돌아도 화면이 비지 않고, 화면에 보이는 별의 수도 비슷하다', () => {
    const visible = 1000;
    const count = skyStarCount(visible, SKY);
    const points = new Float32Array(count * 2);
    placeSky(SKY, mulberry(9), points, 0, count);
    [0, 0.5, 1.2, Math.PI / 2, 2.6].forEach((turn) => {
      const quarters = [0, 0, 0, 0];
      for (let k = 0; k < count; k++) {
        const x = (points[k * 2] ?? 0) - SKY.width / 2;
        const y = (points[k * 2 + 1] ?? 0) - SKY.height / 2;
        const rx = x * Math.cos(turn) - y * Math.sin(turn);
        const ry = x * Math.sin(turn) + y * Math.cos(turn);
        if (Math.abs(rx) <= SKY.width / 2 && Math.abs(ry) <= SKY.height / 2) {
          const quarter = (rx > 0 ? 1 : 0) + (ry > 0 ? 2 : 0);
          quarters[quarter] = (quarters[quarter] ?? 0) + 1;
        }
      }
      quarters.forEach((inside) => {
        expect(inside).toBeGreaterThan(visible * 0.2);
        expect(inside).toBeLessThan(visible * 0.3);
      });
    });
  });
});

describe('driftField', () => {
  const SCREEN = { width: 1440, height: 900 };
  const REACH = 200;

  function drift(seed: number): { before: Float32Array; after: Float32Array } {
    const before = new Float32Array(COUNT * 2);
    placeField({ top: 0, ...SCREEN }, mulberry(seed), before, 0, COUNT);
    const after = new Float32Array(COUNT * 2);
    driftField(before, 0, REACH, mulberry(seed + 1), after, 0, COUNT);
    return { before, after };
  }

  it('별마다 앞 자리에서 reach 안으로만 옮겨 간다', () => {
    const { before, after } = drift(5);
    let moved = 0;
    for (let k = 0; k < COUNT; k++) {
      const x = after[k * 2] ?? -1;
      const y = after[k * 2 + 1] ?? -1;
      const distance = Math.hypot(x - (before[k * 2] ?? 0), y - (before[k * 2 + 1] ?? 0));
      expect(distance).toBeLessThanOrEqual(REACH + 1e-3);
      moved += distance;
    }
    // 제자리에 머물지 않는다: 평균 이동 거리가 reach의 3분의 1을 넘는다.
    expect(moved / COUNT).toBeGreaterThan(REACH / 3);
  });

  it('시드가 같으면 같다', () => {
    expect(drift(5).after).toEqual(drift(5).after);
  });
});

describe('placeAll의 배경', () => {
  const shapeCount = 4;
  const n = 40;
  const shapes = Object.fromEntries(SHAPE_ORDER.map((name) => [name, new Float32Array(shapeCount * 2)])) as ShapeSet;
  const plates: PlateRect[] = SHAPE_ORDER.map((_, i) => ({ top: i * 1600, height: 1600, width: 400 }));
  const screen = { width: 400, height: 800 };
  const out = placeAll(shapes, 'mobile', plates, n, screen);
  const star = (i: number, k: number): [number, number] => [out[(i * n + k) * 2] ?? -1, out[(i * n + k) * 2 + 1] ?? -1];

  it('형상의 점이 n보다 적으면 남는 자리는 화면을 덮는 하늘의 별로 채운다: 어느 판이든 문서가 아니라 화면 둘레에 있다', () => {
    SHAPE_ORDER.forEach((_, i) => {
      for (let k = shapeCount; k < n; k++) {
        const [x, y] = star(i, k);
        const radius =
          Math.hypot(screen.width, screen.height) / 2 + FIELD_DRIFT * Math.min(screen.width, screen.height);
        expect(Math.hypot(x - screen.width / 2, y - screen.height / 2)).toBeLessThanOrEqual(radius + 1e-3);
      }
    });
  });

  it('별은 제자리 둘레에서만 옮겨 다닌다: 어느 두 판 사이든 조금만 움직인다', () => {
    const reach = FIELD_DRIFT * Math.min(screen.width, screen.height);
    let moved = 0;
    for (let i = 0; i < SHAPE_ORDER.length; i++) {
      for (let j = i + 1; j < SHAPE_ORDER.length; j++) {
        for (let k = shapeCount; k < n; k++) {
          const [x, y] = star(i, k);
          const [px, py] = star(j, k);
          const distance = Math.hypot(x - px, y - py);
          expect(distance).toBeLessThanOrEqual(2 * reach + 1e-3);
          moved += distance;
        }
      }
    }
    expect(moved).toBeGreaterThan(0);
  });
});
