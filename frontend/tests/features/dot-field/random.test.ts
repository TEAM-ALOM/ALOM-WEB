import { describe, expect, it } from 'vitest';

import { gauss, mulberry } from '@/features/dot-field/lib/random';

const take = (rng: () => number, n: number) => Array.from({ length: n }, rng);

describe('mulberry', () => {
  it('같은 시드는 같은 수열을 낸다', () => {
    expect(take(mulberry(7), 50)).toEqual(take(mulberry(7), 50));
  });

  it('다른 시드는 다른 수열을 낸다', () => {
    expect(take(mulberry(7), 5)).not.toEqual(take(mulberry(8), 5));
  });

  it('값이 [0, 1)에 든다', () => {
    take(mulberry(1), 2000).forEach((value) => {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    });
  });
});

describe('gauss', () => {
  it('시드에 대해 결정적이고 유한하다', () => {
    const a = take(() => gauss(mulberry(3)), 3);
    expect(a).toEqual(take(() => gauss(mulberry(3)), 3));
    a.forEach((value) => expect(Number.isFinite(value)).toBe(true));
  });

  it('평균이 0에 가깝다', () => {
    const rng = mulberry(5);
    const mean = take(() => gauss(rng), 5000).reduce((sum, value) => sum + value, 0) / 5000;
    expect(Math.abs(mean)).toBeLessThan(0.1);
  });
});
