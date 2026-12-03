import { TAU } from '@/common/lib/math';
import { mulberry } from '@/common/lib/random';

import { ATTRIBUTE_SEED, type ViewportSettings } from './config';

/** 점마다 한 번 정해 두는 값. 한 점이 attrs의 STRIDE칸을 차지한다. */
export const ATTRIBUTE_STRIDE = 5;
/** 칸 순서: 지연(0..1), 휘어짐(curl), 크기(CSS px), 위상, 속도 */
export const SLOT = { delay: 0, curl: 1, size: 2, phase: 3, speed: 4 } as const;

export function buildAttributes(n: number, settings: ViewportSettings): Float32Array {
  const rng = mulberry(ATTRIBUTE_SEED);
  const attrs = new Float32Array(n * ATTRIBUTE_STRIDE);
  for (let k = 0; k < n; k++) {
    const base = k * ATTRIBUTE_STRIDE;
    attrs[base + SLOT.delay] = rng();
    attrs[base + SLOT.curl] = (rng() - 0.5) * 0.22;
    attrs[base + SLOT.size] = settings.sizeBase + rng() * rng() * settings.sizeSpread;
    attrs[base + SLOT.phase] = rng() * TAU;
    attrs[base + SLOT.speed] = 0.35 + rng() * 0.5;
  }
  return attrs;
}
