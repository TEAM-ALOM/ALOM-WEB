import type { Rng } from '@/common/lib/random';

/** 회색조 밀도 지도. data는 행 우선, 값이 클수록 점이 많이 떨어진다. */
export interface DensityMap {
  width: number;
  height: number;
  data: Uint8Array;
}

export interface SampledMap {
  width: number;
  height: number;
  /** 누적합. cdf[i]는 0..i 픽셀 가중치의 합이다. */
  cdf: Float64Array;
  total: number;
}

export function prepareDensityMap({ width, height, data }: DensityMap): SampledMap {
  if (data.length !== width * height) {
    throw new Error(`밀도 지도 크기가 맞지 않는다: ${width}x${height} != ${data.length}`);
  }
  const cdf = new Float64Array(data.length);
  let acc = 0;
  data.forEach((value, i) => {
    acc += value;
    cdf[i] = acc;
  });
  if (acc <= 0) {
    throw new Error('밀도 지도가 비어 있다(가중치 합이 0)');
  }
  return { width, height, cdf, total: acc };
}

/**
 * 지도에서 점 n개를 뽑아 out[(offset + k) * 2 ...]에 쓴다. 지도 전체가 형상의 경계 상자다.
 * 가로를 1로 정규화한 뒤 scale을 곱하고 (dx, dy)만큼 옮긴다. 중심이 (0, 0)이다.
 * 층화 추출이라 점이 위에서 아래 순서로 나온다.
 */
export function sampleDensityMap(
  map: SampledMap,
  n: number,
  rng: Rng,
  out: Float32Array,
  offset: number,
  scale: number,
  dx: number,
  dy: number,
): void {
  const { width, height, cdf, total } = map;
  const last = cdf.length - 1;
  for (let k = 0; k < n; k++) {
    // cdf가 target보다 처음 커지는 픽셀이라 가중치 0인 픽셀은 절대 걸리지 않는다.
    const target = ((k + rng()) / n) * total;
    let lo = 0;
    let hi = last;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if ((cdf[mid] ?? 0) <= target) {
        lo = mid + 1;
      } else {
        hi = mid;
      }
    }
    const px = (lo % width) + rng();
    const py = Math.floor(lo / width) + rng();
    out[(offset + k) * 2] = (px / width - 0.5) * scale + dx;
    out[(offset + k) * 2 + 1] = (py / width - (height / width) * 0.5) * scale + dy;
  }
}
