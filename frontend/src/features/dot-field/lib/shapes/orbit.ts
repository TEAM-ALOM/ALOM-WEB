import { rotate, TAU } from '@/common/lib/math';
import type { Rng } from '@/common/lib/random';
import { gauss } from '@/common/lib/random';

import type { Viewport } from '../config';
import type { MotionFrame } from '../motion';
import { MOTION, MOTION_STRIDE, writeMotion } from '../motion';
import { fill, starAt } from './points';

/** 2 curriculum: 기울어진 궤도와 네 갈래 별. 데스크톱은 초승달처럼 한쪽이 두껍다. */
const ORBIT = {
  a: 0.5,
  b: 0.15,
  tilt: { mobile: -50, desktop: 50 },
  /** 궤도가 흐르는 빠르기(rad/s). 두꺼운 쪽이 궤도를 따라 한 바퀴 도는 데 1분쯤. */
  spin: 0.1,
} as const;

export function buildOrbit(n: number, wide: boolean, rng: Rng, motion?: Float32Array): Float32Array {
  const out = new Float32Array(n * 2);
  const nStar = Math.round(n * 0.1);
  const nRing = n - nStar;
  const { a, b } = ORBIT;
  const tilt = ORBIT.tilt[wide ? 'desktop' : 'mobile'];
  for (let k = 0; k < nRing; k++) {
    const phi = (TAU * k) / nRing;
    const thick = 0.003 + (wide ? 0.02 : 0.004) * Math.pow(Math.max(0, Math.cos(phi - 0.35)), 3);
    const offsetX = gauss(rng) * thick;
    const offsetY = gauss(rng) * thick;
    const [x, y] = rotate(a * Math.cos(phi) + offsetX, b * Math.sin(phi) + offsetY, tilt);
    out[k * 2] = x;
    out[k * 2 + 1] = y;
    // 궤도 선에서 벗어난 만큼은 그대로 들고 돈다. 원반째 돌리면 두꺼운 쪽이 궤도 끝에서 세 배로 퍼진다.
    motion?.set([MOTION.spin, ORBIT.spin, offsetX, offsetY], k * MOTION_STRIDE);
  }
  fill(out, nRing, nStar, starAt(wide ? 0.12 : 0, wide ? -0.2 : 0, 0.085), rng);
  if (motion) {
    writeMotion(motion, nRing, n, () => [MOTION.twinkle, 0.22, 0, 0.8]);
  }
  return out;
}

/** 궤도가 도는 틀 */
export const orbitFrame = (viewport: Viewport): MotionFrame => ({
  center: [0, 0],
  squash: ORBIT.b / ORBIT.a,
  tilt: ORBIT.tilt[viewport],
  occlude: 0,
});
