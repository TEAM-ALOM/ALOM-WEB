import { rotate } from '@/common/lib/math';
import type { Rng } from '@/common/lib/random';
import { gauss } from '@/common/lib/random';

import type { MotionFrame } from '../motion';
import { MOTION, writeMotion } from '../motion';
import type { Point } from './points';
import { fill, starAt } from './points';

/**
 * 6 activity-4 소모임: 별들이 끼리끼리 모여 도는 나선 은하. 가운데가 빽빽하고 두 팔이 감겨 나가며 옅어진다.
 * 납작하게 눌러 기울여서 비스듬히 내려다보는 모습이다. 점 20(가운데) / 62(팔) / 13(둘레의 옅은 빛) / 5(별).
 */
const GALAXY = {
  radius: 0.46,
  /** 팔이 가운데에서 끝까지 감기는 각도(라디안) */
  wind: 4.4,
  /** 세로로 누르는 비율과 기울기(도) */
  squash: 0.5,
  tilt: -22,
} as const;
const GALAXY_STARS: readonly { at: Point; radius: number }[] = [
  { at: [0.36, -0.3], radius: 0.04 },
  { at: [-0.4, 0.26], radius: 0.026 },
];

/** 은하의 원반 좌표를 눌러서 기울인 형상 좌표로 옮긴다. */
function galaxyPoint(x: number, y: number): Point {
  const [px, py] = rotate(x, y * GALAXY.squash, GALAXY.tilt);
  return [px, py];
}

/** 은하가 도는 빠르기(rad/s). 팔의 바깥쪽이 뒤따라오는 쪽으로 돈다. 한 바퀴에 80초쯤. */
const GALAXY_SPIN = -0.08;

export function buildGalaxy(n: number, rng: Rng, motion?: Float32Array): Float32Array {
  const out = new Float32Array(n * 2);
  const { radius, wind } = GALAXY;
  const nCore = Math.round(n * 0.2);
  const nHaze = Math.round(n * 0.13);
  const nStars = Math.round(n * 0.05);
  const nArms = n - nCore - nHaze - nStars;

  let next = fill(out, 0, nCore, (r) => galaxyPoint(gauss(r) * 0.05, gauss(r) * 0.05), rng);
  // 팔 둘: 가운데에서 멀수록(t 큼) 드물고 넓게 흩어진다.
  next = fill(
    out,
    next,
    nArms,
    (r) => {
      const t = Math.pow(r(), 0.75);
      const angle = (r() < 0.5 ? 0 : Math.PI) + t * wind;
      const distance = 0.04 + (radius - 0.04) * t;
      const spread = 0.012 + 0.04 * t;
      return galaxyPoint(
        distance * Math.cos(angle) + gauss(r) * spread,
        distance * Math.sin(angle) + gauss(r) * spread,
      );
    },
    rng,
  );
  next = fill(out, next, nHaze, (r) => galaxyPoint(gauss(r) * 0.2, gauss(r) * 0.2), rng);
  // 가운데와 팔, 옅은 빛은 한 덩어리로 돈다(저마다 다른 빠르기로 돌리면 팔이 감겨 뭉개진다).
  if (motion) {
    writeMotion(motion, 0, next, () => [MOTION.spin, GALAXY_SPIN, 0, 0]);
  }
  GALAXY_STARS.forEach((star, index) => {
    const count = index === GALAXY_STARS.length - 1 ? n - next : Math.round(nStars * 0.7);
    const start = next;
    next = fill(out, next, count, starAt(star.at[0], star.at[1], star.radius), rng);
    if (motion) {
      writeMotion(motion, start, next, () => [MOTION.twinkle, 0.3, index * 2.4, 0.9 + index * 0.35]);
    }
  });
  return out;
}

/** 은하가 도는 틀 */
export const GALAXY_FRAME: MotionFrame = { center: [0, 0], squash: GALAXY.squash, tilt: GALAXY.tilt, occlude: 0 };
