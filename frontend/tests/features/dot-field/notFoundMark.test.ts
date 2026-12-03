import { describe, expect, it } from 'vitest';

import { buildNotFoundMark, NOT_FOUND_MARK } from '@/features/dot-field/lib/emblems';

const N = 4000;

describe('buildNotFoundMark', () => {
  const points = buildNotFoundMark(N, 404);
  const xs = Array.from({ length: N }, (_, index) => points[index * 2] ?? NaN);
  const ys = Array.from({ length: N }, (_, index) => points[index * 2 + 1] ?? NaN);

  it('시드가 같으면 같은 그림이다', () => {
    expect(buildNotFoundMark(N, 404)).toEqual(points);
  });

  it('점이 전부 가로 1, 세로 height인 틀 안에 든다(먼지 몇 개만 조금 넘는다)', () => {
    const inside = xs.filter((x, index) => Math.abs(x) <= 0.5 && Math.abs(ys[index] ?? 1) <= NOT_FOUND_MARK.height / 2);

    expect(xs.every(Number.isFinite) && ys.every(Number.isFinite)).toBe(true);
    expect(inside.length / N).toBeGreaterThan(0.995);
  });

  it('가운데에 행성, 양쪽에 4가 같은 수로 놓인다', () => {
    const { digit, planetReach, planetShare } = NOT_FOUND_MARK;
    const edge = digit.offset - digit.width / 2 - 0.04;
    const left = xs.filter((x) => x < -edge).length;
    const right = xs.filter((x) => x > edge).length;
    const middle = xs.filter((x) => Math.abs(x) <= planetReach + 0.01).length;

    expect(middle / N).toBeCloseTo(planetShare, 1);
    expect(Math.abs(left - right)).toBeLessThanOrEqual(2);
  });

  it('행성의 고리는 4에 닿지 않는다', () => {
    const { digit, planetShare } = NOT_FOUND_MARK;
    // 앞쪽 planetShare만큼이 행성의 점이다. 그 점들이 4의 안쪽 가장자리를 넘지 않는지 좌표로 본다.
    const planet = xs.slice(0, Math.round(N * planetShare));

    expect(Math.max(...planet.map(Math.abs))).toBeLessThan(digit.offset - digit.width / 2);
  });
});
