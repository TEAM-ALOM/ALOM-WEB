import { TAU } from '@/common/lib/math';
import type { Rng } from '@/common/lib/random';
import { gauss } from '@/common/lib/random';

import { MOTION, writeMotion } from '../motion';
import type { Point } from './points';
import { fill, starAt } from './points';

/**
 * 5 activity-3 MT: 달밤의 텐트와 모닥불(다 같이 떠나서 보내는 밤).
 * 텐트는 한쪽 면이 더 빽빽하고 문은 비워 둔다. 점 48(텐트) / 3(폴대) / 9(땅) / 16(달) / 8(별) / 12(불) / 4(불티).
 */
const CAMP = {
  /** 전체가 가운데 오도록 아래로 미는 거리 */
  dy: 0.05,
  ground: 0.3,
  tent: { apex: [-0.08, -0.08], left: [-0.38, 0.3], right: [0.2, 0.3] },
  door: { top: 0.05, half: 0.07 },
  pole: 0.07,
  moon: { at: [0.3, -0.3], radius: 0.1, bite: { at: [0.345, -0.335], radius: 0.085 } },
  fire: { x: 0.36, height: 0.13, half: 0.05 },
} as const;
const CAMP_STARS: readonly { at: Point; radius: number }[] = [
  { at: [-0.36, -0.32], radius: 0.04 },
  { at: [-0.02, -0.4], radius: 0.026 },
  { at: [-0.2, -0.2], radius: 0.02 },
  { at: [0.1, -0.2], radius: 0.016 },
];

export function buildCamp(n: number, rng: Rng, motion?: Float32Array, motionRng: Rng = rng): Float32Array {
  const out = new Float32Array(n * 2);
  const { dy, ground, tent, door, pole, moon, fire } = CAMP;
  const nPoles = Math.round(n * 0.03);
  const nGround = Math.round(n * 0.09);
  const nMoon = Math.round(n * 0.16);
  const nStars = Math.round(n * 0.08);
  const nFire = Math.round(n * 0.12);
  const nSparks = Math.round(n * 0.04);
  const nTent = n - nPoles - nGround - nMoon - nStars - nFire - nSparks;
  const [ax, ay] = tent.apex;
  const doorHeight = ground - door.top;

  let next = fill(
    out,
    0,
    nTent,
    (r) => {
      for (;;) {
        // 세모 안의 고른 점
        const u = Math.sqrt(r());
        const v = r();
        const x = (1 - u) * ax + u * ((1 - v) * tent.left[0] + v * tent.right[0]);
        const y = (1 - u) * ay + u * ground;
        // 문: 꼭대기 아래에서 땅까지 벌어지는 세모
        const inDoor = y > door.top && Math.abs(x - ax) < (door.half * (y - door.top)) / doorHeight;
        // 오른쪽 면은 그늘이라 옅다.
        if (!inDoor && (x < ax || r() < 0.45)) {
          return [x, y + dy];
        }
      }
    },
    rng,
  );
  // 폴대: 두 변이 꼭대기를 지나 조금 더 뻗는다.
  next = fill(
    out,
    next,
    nPoles,
    (r) => {
      const from = r() < 0.5 ? tent.left : tent.right;
      const length = Math.hypot(ax - from[0], ay - from[1]);
      const t = (r() * pole) / length;
      return [ax + (ax - from[0]) * t + gauss(r) * 0.003, ay + (ay - from[1]) * t + gauss(r) * 0.003 + dy];
    },
    rng,
  );
  next = fill(out, next, nGround, (r) => [(r() * 2 - 1) * 0.48, ground + Math.abs(gauss(r)) * 0.006 + dy], rng);
  // 달: 원에서 비켜난 원을 베어 낸 초승달
  next = fill(
    out,
    next,
    nMoon,
    (r) => {
      for (;;) {
        const radius = moon.radius * Math.sqrt(r());
        const angle = TAU * r();
        const x = moon.at[0] + radius * Math.cos(angle);
        const y = moon.at[1] + radius * Math.sin(angle);
        if (Math.hypot(x - moon.bite.at[0], y - moon.bite.at[1]) > moon.bite.radius) {
          return [x, y + dy];
        }
      }
    },
    rng,
  );
  const area = CAMP_STARS.reduce((sum, star) => sum + star.radius * star.radius, 0);
  const starsEnd = next + nStars;
  CAMP_STARS.forEach((star, index) => {
    const share = Math.round((nStars * star.radius * star.radius) / area);
    const count = index === CAMP_STARS.length - 1 ? starsEnd - next : Math.min(share, starsEnd - next);
    const start = next;
    next = fill(out, next, count, starAt(star.at[0], star.at[1] + dy, star.radius, 12 + index * 11), rng);
    if (motion) {
      writeMotion(motion, start, next, () => [MOTION.twinkle, 0.32, index * 1.9, 0.8 + index * 0.27]);
    }
  });
  const fireStart = next;
  // 모닥불: 아래가 통통하고 위가 뾰족한 불꽃
  next = fill(
    out,
    next,
    nFire,
    (r) => {
      for (;;) {
        const t = r();
        const x = (r() * 2 - 1) * fire.half;
        if (Math.abs(x) <= fire.half * 2.3 * (1 - t) * Math.sqrt(t)) {
          return [fire.x + x, ground - t * fire.height + dy];
        }
      }
    },
    rng,
  );
  // 불티: 불꽃 위로 흩어지며 오른다.
  fill(
    out,
    next,
    n - next,
    (r) => {
      const u = r();
      return [fire.x + gauss(r) * (0.012 + 0.04 * u), ground - fire.height - u * 0.17 + dy];
    },
    rng,
  );
  if (motion) {
    // 불꽃은 위로 날름거리며 옅어지고, 불티는 더 멀리 천천히 올라간다.
    writeMotion(motion, fireStart, next, () => [
      MOTION.stream,
      gauss(motionRng) * 0.012,
      -(0.03 + motionRng() * 0.05),
      0.8 + motionRng() * 0.7,
    ]);
    writeMotion(motion, next, n, () => [
      MOTION.stream,
      gauss(motionRng) * 0.04,
      -(0.08 + motionRng() * 0.1),
      0.2 + motionRng() * 0.25,
    ]);
  }
  return out;
}
