import { describe, expect, it } from 'vitest';

import { SHAPE_ORDER } from '@/features/dot-field/lib/config';
import type { DensityMap } from '@/features/dot-field/lib/density';
import { prepareDensityMap } from '@/features/dot-field/lib/density';
import { buildShapes } from '@/features/dot-field/lib/shapes';

const blob = (width: number, height: number): DensityMap => ({
  width,
  height,
  data: new Uint8Array(width * height).fill(120),
});
const maps = {
  logo: prepareDensityMap(blob(40, 24)),
  alomi: prepareDensityMap(blob(20, 24)),
  dalomi: prepareDensityMap(blob(20, 30)),
};
const N = 1200;

describe('buildShapes', () => {
  const mobile = buildShapes(N, maps, 7, 'mobile');
  const desktop = buildShapes(N, maps, 11, 'desktop');

  it.each(SHAPE_ORDER)('%s: 점 N개를 모두 유한한 좌표로 낸다', (name) => {
    [mobile, desktop].forEach((set) => {
      expect(set[name]).toHaveLength(N * 2);
      set[name].forEach((value) => expect(Number.isFinite(value)).toBe(true));
    });
  });

  it.each(SHAPE_ORDER)('%s: 같은 시드에 같은 결과, 다른 시드에 다른 결과', (name) => {
    expect(buildShapes(N, maps, 7, 'mobile')[name]).toEqual(mobile[name]);
    expect(buildShapes(N, maps, 8, 'mobile')[name]).not.toEqual(mobile[name]);
  });

  it('데스크톱과 모바일의 궤도는 기울기가 다르다', () => {
    expect(buildShapes(N, maps, 7, 'desktop').orbit).not.toEqual(mobile.orbit);
  });

  it('형상은 판 하나에 들어갈 만한 크기다(가로 1 단위 안팎)', () => {
    SHAPE_ORDER.forEach((name) => {
      const max = Math.max(...Array.from(mobile[name], Math.abs));
      expect(max).toBeLessThan(3);
    });
  });
});
