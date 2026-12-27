import type { Rng } from '@/common/lib/random';

import type { SampledMap } from '../density';
import { sampleDensityMap } from '../density';

/** 3 activity-1 아롬다롬: 아로미와 다로미 */
export function buildPair(n: number, alomi: SampledMap, dalomi: SampledMap, rng: Rng): Float32Array {
  const out = new Float32Array(n * 2);
  const half = n >> 1;
  sampleDensityMap(alomi, half, rng, out, 0, 0.56, -0.2, -0.17);
  sampleDensityMap(dalomi, n - half, rng, out, half, 0.46, 0.25, 0.16);
  return out;
}
