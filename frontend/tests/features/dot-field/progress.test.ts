import { describe, expect, it } from 'vitest';

import { flowAt } from '@/features/dot-field/lib/progress';

const TOPS = [0, 1000, 2000, 3000];

describe('flowAt', () => {
  it('판이 둘 미만이면 null', () => {
    expect(flowAt([], 0)).toBeNull();
    expect(flowAt([0], 0)).toBeNull();
  });

  it('판 위에 멈춰 있으면 t는 0이다', () => {
    expect(flowAt(TOPS, 0)).toEqual({ from: 0, t: 0 });
    expect(flowAt(TOPS, 1000)).toEqual({ from: 1, t: 0 });
  });

  it('구간 사상: 0.08에서 0, 0.92에서 1, 가운데는 0.5', () => {
    expect(flowAt(TOPS, 80)?.t).toBeCloseTo(0, 10);
    expect(flowAt(TOPS, 500)?.t).toBeCloseTo(0.5, 10);
    expect(flowAt(TOPS, 920)?.t).toBeCloseTo(1, 10);
  });

  it('구간 밖은 0과 1에 머문다', () => {
    expect(flowAt(TOPS, 50)?.t).toBe(0);
    expect(flowAt(TOPS, 960)?.t).toBe(1);
  });

  it('경계에서 다음 쌍으로 넘어간다', () => {
    expect(flowAt(TOPS, 999)).toMatchObject({ from: 0, t: 1 });
    expect(flowAt(TOPS, 1000)).toMatchObject({ from: 1, t: 0 });
  });

  it('첫 판 위(음수)는 0, 마지막 판 너머는 마지막 쌍의 1이다', () => {
    expect(flowAt(TOPS, -300)).toEqual({ from: 0, t: 0 });
    expect(flowAt(TOPS, 3000)).toEqual({ from: 2, t: 1 });
    expect(flowAt(TOPS, 9000)).toEqual({ from: 2, t: 1 });
  });

  it('판 높이가 서로 달라도 쌍마다 간격으로 나눈다', () => {
    const uneven = [0, 2000, 2844];
    expect(flowAt(uneven, 1000)?.t).toBeCloseTo(0.5, 10);
    expect(flowAt(uneven, 2422)).toMatchObject({ from: 1 });
    expect(flowAt(uneven, 2422)?.t).toBeCloseTo(0.5, 10);
  });
});
