import { describe, expect, it } from 'vitest';

import type { DensityMap } from '@/features/dot-field/lib/density';
import { prepareDensityMap, sampleDensityMap } from '@/features/dot-field/lib/density';
import { mulberry } from '@/features/dot-field/lib/random';

/** 가로 w, 세로 h. 오른쪽 절반(x >= w / 2)만 가중치가 있다. */
function halfMap(width: number, height: number): DensityMap {
  const data = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = width / 2; x < width; x++) {
      data[y * width + x] = 200;
    }
  }
  return { width, height, data };
}

function sample(map: DensityMap, n: number, seed = 1, scale = 1) {
  const out = new Float32Array(n * 2);
  sampleDensityMap(prepareDensityMap(map), n, mulberry(seed), out, 0, scale, 0, 0);
  return out;
}

describe('sampleDensityMap', () => {
  it('n개를 모두 채운다', () => {
    const out = sample(halfMap(20, 10), 500);
    expect(out).toHaveLength(1000);
    out.forEach((value) => expect(Number.isFinite(value)).toBe(true));
  });

  it('절반이 0인 지도에서는 0이 아닌 쪽에만 점이 떨어진다', () => {
    const out = sample(halfMap(20, 10), 2000);
    for (let k = 0; k < 2000; k++) {
      expect(out[k * 2]).toBeGreaterThanOrEqual(0);
    }
  });

  it('경계 상자를 가로 1, 가운데 0으로 정규화한다', () => {
    const out = sample({ width: 10, height: 4, data: new Uint8Array(40).fill(255) }, 4000);
    for (let k = 0; k < 4000; k++) {
      expect(Math.abs(out[k * 2] ?? 9)).toBeLessThanOrEqual(0.5);
      expect(Math.abs(out[k * 2 + 1] ?? 9)).toBeLessThanOrEqual(0.2);
    }
  });

  it('scale과 이동량을 반영한다', () => {
    const map = prepareDensityMap({ width: 4, height: 4, data: new Uint8Array(16).fill(255) });
    const out = new Float32Array(2000);
    sampleDensityMap(map, 1000, mulberry(2), out, 0, 2, 10, -5);
    for (let k = 0; k < 1000; k++) {
      expect(Math.abs((out[k * 2] ?? 0) - 10)).toBeLessThanOrEqual(1);
      expect(Math.abs((out[k * 2 + 1] ?? 0) + 5)).toBeLessThanOrEqual(1);
    }
  });

  it('같은 시드에 같은 결과를 낸다', () => {
    expect(sample(halfMap(20, 10), 300, 4)).toEqual(sample(halfMap(20, 10), 300, 4));
  });

  it('가중치가 큰 곳에 점이 더 많다', () => {
    const data = new Uint8Array(20);
    data.fill(10, 0, 10);
    data.fill(250, 10, 20);
    const out = sample({ width: 20, height: 1, data }, 4000);
    let right = 0;
    for (let k = 0; k < 4000; k++) {
      right += (out[k * 2] ?? 0) >= 0 ? 1 : 0;
    }
    expect(right / 4000).toBeGreaterThan(0.9);
  });
});

describe('prepareDensityMap', () => {
  it('크기가 어긋나거나 비어 있으면 던진다', () => {
    expect(() => prepareDensityMap({ width: 2, height: 2, data: new Uint8Array(3) })).toThrow();
    expect(() => prepareDensityMap({ width: 2, height: 2, data: new Uint8Array(4) })).toThrow(/비어/);
  });
});
