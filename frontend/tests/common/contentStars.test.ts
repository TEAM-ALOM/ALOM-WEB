import { describe, expect, it } from 'vitest';

import { pickPoints } from '@/common/lib/contentStars';

const WIDTH = 40;
const HEIGHT = 20;

/** 검은 바탕 위에, 왼쪽 절반은 흰색, 오른쪽 절반은 어두운 회색(밝기 약 1/5)으로 칠한 그림. 맨 위 다섯 줄은 비워 둔다. */
function picture(): Uint8ClampedArray {
  const data = new Uint8ClampedArray(WIDTH * HEIGHT * 4);
  for (let y = 5; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const value = x < WIDTH / 2 ? 255 : 51;
      data.set([value, value, value, 255], (y * WIDTH + x) * 4);
    }
  }
  return data;
}

describe('pickPoints', () => {
  it('바라는 수만큼(±15%) 고르고, 빈 곳에는 놓지 않는다', () => {
    const points = pickPoints(picture(), WIDTH, 600, 0);

    expect(points.length).toBeGreaterThan(510);
    expect(points.length).toBeLessThan(690);
    points.forEach(([x, y]) => {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(WIDTH);
      expect(y).toBeGreaterThanOrEqual(5);
      expect(y).toBeLessThan(HEIGHT);
    });
  });

  it('바탕과 많이 다른 곳에 더 많이 놓는다(밝기 차이에 비례)', () => {
    const points = pickPoints(picture(), WIDTH, 1200, 0);
    const bright = points.filter(([x]) => x < WIDTH / 2).length;
    const dim = points.length - bright;

    // 밝기 차이가 5배다. 걸음이 조금씩 달라서 넉넉하게 본다.
    expect(bright / dim).toBeGreaterThan(3.5);
    expect(bright / dim).toBeLessThan(7);
  });

  it('밝은 바탕에서는 어두운 곳에 놓는다', () => {
    const points = pickPoints(picture(), WIDTH, 600, 255);

    // 흰 곳은 바탕과 같아서 별이 없다.
    expect(points.every(([x]) => x >= WIDTH / 2)).toBe(true);
  });

  it('고를 것이 없으면 빈 배열이다', () => {
    expect(pickPoints(new Uint8ClampedArray(WIDTH * HEIGHT * 4), WIDTH, 100, 0)).toEqual([]);
    expect(pickPoints(picture(), WIDTH, 0, 0)).toEqual([]);
  });
});
