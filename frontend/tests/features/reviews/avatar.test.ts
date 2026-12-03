import { describe, expect, it } from 'vitest';

import { AVATAR_BOX, AVATAR_VARIANTS, avatarDots, avatarPath, seedOf } from '@/features/reviews/lib/avatar';

const variants = Array.from({ length: AVATAR_VARIANTS }, (_, index) => index);

describe('seedOf', () => {
  it('같은 글자는 같은 시드, 다른 글자는 다른 시드가 된다', () => {
    expect(seedOf('spring-김O균')).toBe(seedOf('spring-김O균'));
    expect(seedOf('spring-김O균')).not.toBe(seedOf('spring-홍O기'));
  });
});

describe('avatarDots', () => {
  it.each(variants)('모습 %i: 모든 점이 칸 안에 있다', (variant) => {
    const points = avatarDots(seedOf('react-지O구'), variant);
    expect(points.length).toBeGreaterThan(800);
    points.forEach((value) => {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(AVATAR_BOX);
    });
  });

  it.each(variants)('모습 %i: 두 눈 자리는 비어 있어 얼굴로 읽힌다', (variant) => {
    const points = avatarDots(seedOf('react-지O구'), variant);
    let inEyes = 0;
    for (let k = 0; k < points.length; k += 2) {
      const x = points[k] ?? 0;
      const y = points[k + 1] ?? 0;
      if (Math.hypot(x - 42.5, y - 49) < 2 || Math.hypot(x - 57.5, y - 49) < 2) {
        inEyes++;
      }
    }
    expect(inEyes).toBe(0);
  });

  it('다섯 모습이 서로 다르게 생겼다: 머리 위와 옆에 찍힌 점의 자리가 다르다', () => {
    // 머리(가운데 원) 바깥의 위쪽 절반에 있는 점을 굵은 칸으로 세어 견준다.
    const outline = (variant: number): string => {
      const points = avatarDots(11, variant);
      const cells = new Set<string>();
      for (let k = 0; k < points.length; k += 2) {
        const x = points[k] ?? 0;
        const y = points[k + 1] ?? 0;
        if (y < 45 && Math.hypot(x - 50, y - 50) > 23) {
          cells.add(`${Math.floor(x / 10)}-${Math.floor(y / 10)}`);
        }
      }
      return [...cells].sort().join(' ');
    };
    expect(new Set(variants.map(outline)).size).toBe(AVATAR_VARIANTS);
  });

  it('시드가 같으면 같고 다르면 다르다', () => {
    expect(avatarDots(11, 1)).toEqual(avatarDots(11, 1));
    expect(avatarDots(11, 1)).not.toEqual(avatarDots(12, 1));
  });
});

describe('avatarPath', () => {
  it('점마다 작은 네모 하나를 그린다', () => {
    const path = avatarPath(11, 0);
    expect(path.match(/M/g)).toHaveLength(avatarDots(11, 0).length / 2);
    expect(path).not.toContain('NaN');
  });
});
