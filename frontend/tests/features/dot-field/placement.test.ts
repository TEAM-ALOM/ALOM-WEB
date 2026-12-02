import { describe, expect, it } from 'vitest';

import { SHAPE_ORDER } from '@/features/dot-field/lib/config';
import type { PlateRect } from '@/features/dot-field/lib/placement';
import { dotScaleAt, placeAll, PLACEMENTS, placeShape } from '@/features/dot-field/lib/placement';
import type { ShapeSet } from '@/features/dot-field/lib/shapes';

describe('placeShape', () => {
  it('x = cx·폭, y = 판 top + cy·판 높이, 크기 = w·폭', () => {
    const unit = new Float32Array([0, 0, 0.5, 0.25]);
    const out = new Float32Array(4);
    placeShape(unit, { cx: 0.5, cy: 0.4, w: 0.8 }, { top: 1000, height: 900, width: 400 }, out, 0);

    expect(out[0]).toBeCloseTo(200);
    expect(out[1]).toBeCloseTo(1000 + 360);
    expect(out[2]).toBeCloseTo(200 + 0.5 * 320);
    expect(out[3]).toBeCloseTo(1360 + 0.25 * 320);
  });

  it('offset 자리부터 쓴다', () => {
    const out = new Float32Array(6);
    placeShape(new Float32Array([1, 1]), { cx: 0, cy: 0, w: 1 }, { top: 0, height: 10, width: 10 }, out, 2);
    expect([out[0], out[1], out[2], out[3]]).toEqual([0, 0, 0, 0]);
    expect([out[4], out[5]]).toEqual([10, 10]);
  });

  it('판 높이가 100svh보다 커도 비율은 판 높이를 따른다', () => {
    const out = new Float32Array(2);
    placeShape(new Float32Array([0, 0]), { cx: 0, cy: 0.5, w: 1 }, { top: 0, height: 2000, width: 390 }, out, 0);
    expect(out[1]).toBe(1000);
  });
});

describe('placeAll', () => {
  const n = 3;
  const shapes = Object.fromEntries(SHAPE_ORDER.map((name) => [name, new Float32Array(n * 2)])) as ShapeSet;
  const plates: PlateRect[] = SHAPE_ORDER.map((_, i) => ({ top: i * 800, height: 800, width: 400 }));
  const screen = { width: 400, height: 800 };

  it('모든 판의 점을 판 순서대로 버퍼 하나에 쓴다', () => {
    const out = placeAll(shapes, 'mobile', plates, n, screen);
    expect(out).toHaveLength(SHAPE_ORDER.length * n * 2);
    SHAPE_ORDER.forEach((name, i) => {
      const place = PLACEMENTS.mobile[name];
      expect(out[i * n * 2]).toBeCloseTo(place.cx * 400);
      expect(out[i * n * 2 + 1]).toBeCloseTo(i * 800 + place.cy * 800);
    });
  });

  it('판이 짧으면 있는 판까지만 쓴다', () => {
    expect(placeAll(shapes, 'desktop', plates.slice(0, 2), n, screen)).toHaveLength(2 * n * 2);
  });

  it('점 크기 배율은 형상에 정해 둔 값이고, 정하지 않았거나 형상이 없는 번호는 1이다', () => {
    const pair = SHAPE_ORDER.indexOf('pair');
    expect(dotScaleAt('desktop', pair)).toBe(PLACEMENTS.desktop.pair.dot);
    expect(dotScaleAt('desktop', 0)).toBe(1);
    expect(dotScaleAt('desktop', SHAPE_ORDER.length)).toBe(1);
  });

  it('모든 형상에 두 화면의 자리가 있다', () => {
    SHAPE_ORDER.forEach((name) => {
      expect(PLACEMENTS.mobile[name].w).toBeGreaterThan(0);
      expect(PLACEMENTS.desktop[name].w).toBeGreaterThan(0);
    });
  });
});
