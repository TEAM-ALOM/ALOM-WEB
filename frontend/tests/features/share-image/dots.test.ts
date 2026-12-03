import { describe, expect, it } from 'vitest';

import { dotsSvg, placePoints, scatterPoints } from '@/features/share-image/lib/dots';

describe('scatterPoints', () => {
  it('영역 안에 count개를 흩고 시드가 같으면 같은 자리다', () => {
    const points = scatterPoints(200, 1200, 630, 7);

    expect(points).toHaveLength(400);
    for (let k = 0; k < 200; k++) {
      expect(points[k * 2]).toBeGreaterThanOrEqual(0);
      expect(points[k * 2]).toBeLessThan(1200);
      expect(points[k * 2 + 1]).toBeGreaterThanOrEqual(0);
      expect(points[k * 2 + 1]).toBeLessThan(630);
    }
    expect(scatterPoints(200, 1200, 630, 7)).toEqual(points);
    expect(scatterPoints(200, 1200, 630, 8)).not.toEqual(points);
  });
});

describe('placePoints', () => {
  it('단위 좌표를 중심과 배율에 맞춰 옮긴다', () => {
    const placed = placePoints(new Float32Array([0, 0, 0.5, -0.5]), 900, 315, 400);

    expect(Array.from(placed)).toEqual([900, 315, 1100, 115]);
  });
});

describe('dotsSvg', () => {
  it('점마다 네모 하나를 path 하나에 모아 그린다', () => {
    const svg = dotsSvg([10, 20, 30, 40], 100, 50, 2);

    expect(svg).toContain('viewBox="0 0 100 50"');
    expect(svg.match(/<path/g)).toHaveLength(1);
    expect(svg).toContain('M9.0 19.0h2v2h-2z');
    expect(svg).toContain('M29.0 39.0h2v2h-2z');
  });

  it('점이 없으면 빈 path를 그린다', () => {
    expect(dotsSvg([], 100, 50, 2)).toContain('d=""');
  });
});
