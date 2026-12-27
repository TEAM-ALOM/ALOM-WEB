import type { Rng } from '@/common/lib/random';

import { MOTION, writeMotion } from '../motion';
import { dustAround, fill, starAt } from './points';

/** 9 end(마지막 판): 네 갈래 별과 먼지 */
export function buildStar(n: number, rng: Rng, motion?: Float32Array): Float32Array {
  const out = new Float32Array(n * 2);
  const nDust = Math.round(n * 0.14);
  const next = fill(out, 0, n - nDust, starAt(0, 0, 0.5), rng);
  fill(out, next, nDust, dustAround(0.45), rng);
  if (motion) {
    // 별은 통째로 천천히 좌우로 돌며 숨 쉬고, 먼지는 그 둘레를 아주 느리게 돈다.
    writeMotion(motion, 0, next, () => [MOTION.swing, 0.2, 0.05, 0.4]);
    writeMotion(motion, next, n, () => [MOTION.spin, 0.05, 0, 0]);
  }
  return out;
}
