import type { Rng } from '@/common/lib/random';
import { gauss } from '@/common/lib/random';

import type { Viewport } from '../config';
import type { SampledMap } from '../density';
import { sampleDensityMap } from '../density';
import type { Point } from './points';
import { fill, starAt } from './points';

/**
 * 1 hero 둘레: 로고 옆 빈자리에 놓는 네 갈래 별. 단위는 로고 가로 폭이고 로고 중심이 (0, 0)이다.
 * 판 안의 빈자리에 들어오도록 화면 비율별로 따로 잡았다. 판 전체에 흩어진 별은 배경(field.ts)이 맡는다.
 */
const HERO_SPARKLES: Record<Viewport, readonly { at: Point; radius: number }[]> = {
  mobile: [
    { at: [0.25, 0.26], radius: 0.042 },
    { at: [-0.27, -0.2], radius: 0.022 },
  ],
  desktop: [
    { at: [0.435, 0.015], radius: 0.028 },
    { at: [-0.334, -0.037], radius: 0.018 },
    { at: [-0.075, 0.25], radius: 0.014 },
  ],
};
/** 로고 윤곽에서 이만큼(표준편차) 흩어진 먼지 */
const HERO_HALO_SPREAD = 0.028;

/** 1 hero: 크롬 로고와 그 둘레. 점 90(로고) / 6(윤곽 먼지) / 4(네 갈래 별). */
export function buildLogo(n: number, map: SampledMap, viewport: Viewport, rng: Rng): Float32Array {
  const out = new Float32Array(n * 2);
  const nHalo = Math.round(n * 0.06);
  const nSparkle = Math.round(n * 0.04);
  const nLogo = n - nHalo - nSparkle;
  sampleDensityMap(map, nLogo, rng, out, 0, 1, 0, 0);

  // 윤곽 먼지: 로고에서 뽑은 점을 조금씩 흩는다. 로고 모양을 따라 옅게 번진다.
  sampleDensityMap(map, nHalo, rng, out, nLogo, 1, 0, 0);
  for (let k = nLogo; k < nLogo + nHalo; k++) {
    out[k * 2] = (out[k * 2] ?? 0) + gauss(rng) * HERO_HALO_SPREAD;
    out[k * 2 + 1] = (out[k * 2 + 1] ?? 0) + gauss(rng) * HERO_HALO_SPREAD;
  }

  // 네 갈래 별: 넓이에 비례해 점을 나눠 밀도를 맞춘다.
  const sparkles = HERO_SPARKLES[viewport];
  const area = sparkles.reduce((sum, sparkle) => sum + sparkle.radius * sparkle.radius, 0);
  let next = nLogo + nHalo;
  sparkles.forEach((sparkle, index) => {
    const left = nLogo + nHalo + nSparkle - next;
    const share = Math.round((nSparkle * sparkle.radius * sparkle.radius) / area);
    const count = index === sparkles.length - 1 ? left : Math.min(share, left);
    next = fill(out, next, count, starAt(sparkle.at[0], sparkle.at[1], sparkle.radius), rng);
  });
  return out;
}
