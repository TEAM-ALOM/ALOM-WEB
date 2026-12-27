import { rotate } from '@/common/lib/math';
import type { Rng } from '@/common/lib/random';
import { gauss } from '@/common/lib/random';

import type { Viewport } from '../config';
import { MOTION, writeMotion } from '../motion';
import type { Point } from './points';
import { fill, starAt } from './points';

/**
 * 4 activity-2 데모데이: 오른쪽 위로 쏘아 올린 로켓(만든 것을 세상에 내보이는 날).
 * 몸은 한쪽이 더 빽빽해서 둥글어 보이고, 창은 비워 둔다. 불꽃은 멀수록 넓고 옅다.
 * 길이는 로켓의 축을 따라 잰다(a: 꼬리 -, 머리 +). 점 50(몸) / 12(날개) / 32(불꽃) / 6(별).
 */
const ROCKET = {
  /**
   * 머리가 향하는 쪽(도). y는 아래가 +라서 음수가 위다.
   * 좁은 화면에서도 비스듬히 눕힌다. 그림 전체(머리 끝부터 불꽃까지)의 가운데를 자리의 가운데에 맞추므로(shift) 한쪽으로 쏠려 보이지 않는다.
   */
  heading: { mobile: -58, desktop: -58 },
  half: 0.085,
  tail: -0.2,
  /** 여기서부터 머리 끝까지 둥글게 좁아진다. */
  shoulder: 0.14,
  nose: 0.42,
  window: { at: 0.13, radius: 0.036 },
  fin: { from: -0.27, to: -0.03, reach: 0.1 },
  flame: { from: -0.22, length: 0.42 },
  /**
   * 축을 따라 미는 거리. 머리 끝부터 불꽃이 짙은 데까지를 한 덩어리로 보고 그 가운데가 자리의 가운데에 오게 한다.
   * 좁은 화면에서 몸만 가운데에 두었을 때(-0.11)는 불꽃이 왼쪽 아래로 처져서 그림 전체가 가운데에서 비켜나 보였다.
   */
  shift: { mobile: -0.01, desktop: 0.11 },
} as const;
const ROCKET_STARS: readonly { at: Point; radius: number }[] = [
  { at: [-0.3, -0.3], radius: 0.05 },
  { at: [0.36, 0.22], radius: 0.03 },
];

/** 로켓 몸의 반폭. 꼬리는 조금 좁고 머리는 타원으로 닫힌다. */
function rocketHalfWidth(a: number): number {
  const { half, tail, shoulder, nose } = ROCKET;
  if (a > shoulder) {
    const t = (a - shoulder) / (nose - shoulder);
    return half * Math.sqrt(Math.max(0, 1 - t * t));
  }
  return half * Math.min(1, 0.78 + (0.22 * (a - tail)) / 0.08);
}

/** 로켓이 축을 따라 오가는 폭과 빠르기(rad/s), 불꽃이 뿜어 나가는 거리의 범위 */
const ROCKET_SWAY = { reach: 0.006, speed: 1.7 } as const;
const ROCKET_EXHAUST = { near: 0.05, far: 0.13 } as const;

export function buildRocket(
  n: number,
  viewport: Viewport,
  rng: Rng,
  motion?: Float32Array,
  motionRng: Rng = rng,
): Float32Array {
  /** 로켓의 축 좌표 (a, p)를 형상 좌표로 옮긴다. */
  const rocketPoint = (a: number, p: number): Point => {
    const [x, y] = rotate(a + ROCKET.shift[viewport], p, ROCKET.heading[viewport]);
    return [x, y];
  };
  const out = new Float32Array(n * 2);
  const { half, tail, nose, window: port, fin, flame } = ROCKET;
  const nFins = Math.round(n * 0.12);
  const nFlame = Math.round(n * 0.32);
  const nStars = Math.round(n * 0.06);
  const nBody = n - nFins - nFlame - nStars;

  let next = fill(
    out,
    0,
    nBody,
    (r) => {
      for (;;) {
        const a = tail + r() * (nose - tail);
        const p = (r() * 2 - 1) * half;
        const inside = Math.abs(p) <= rocketHalfWidth(a) && Math.hypot(a - port.at, p) > port.radius;
        // 한쪽(p < 0)에서 빛을 받는 것처럼 그쪽을 더 빽빽하게 남긴다.
        if (inside && r() < 0.3 + 0.7 * (0.5 - p / (2 * half))) {
          return rocketPoint(a, p);
        }
      }
    },
    rng,
  );
  // 날개: 꼬리 쪽으로 갈수록 넓어지는 세모 둘
  next = fill(
    out,
    next,
    nFins,
    (r) => {
      for (;;) {
        const a = fin.from + r() * (fin.to - fin.from);
        const p = half * 0.9 + r() * (fin.reach + half * 0.1);
        if (p <= half + (fin.reach * (fin.to - a)) / (fin.to - fin.from)) {
          return rocketPoint(a, r() < 0.5 ? p : -p);
        }
      }
    },
    rng,
  );
  const flameStart = next;
  // 불꽃: 꼬리에서 멀수록(u 큼) 드물고 넓다.
  next = fill(
    out,
    next,
    nFlame,
    (r) => {
      const u = Math.pow(r(), 1.4);
      return rocketPoint(flame.from - u * flame.length, gauss(r) * (0.016 + 0.085 * u));
    },
    rng,
  );
  if (motion) {
    const heading = ROCKET.heading[viewport];
    const [aheadX, aheadY] = rotate(1, 0, heading);
    const [sideX, sideY] = rotate(0, 1, heading);
    // 몸과 날개는 한 덩어리로 축을 따라 조금 오간다(떠 있는 것처럼).
    writeMotion(motion, 0, flameStart, () => [
      MOTION.sway,
      aheadX * ROCKET_SWAY.reach,
      aheadY * ROCKET_SWAY.reach,
      ROCKET_SWAY.speed,
    ]);
    // 불꽃은 꼬리 뒤로 뿜어 나가며 옆으로 퍼지고 옅어진다.
    writeMotion(motion, flameStart, next, (k) => {
      const [, across] = rotate(out[k * 2] ?? 0, out[k * 2 + 1] ?? 0, -heading);
      const reach = ROCKET_EXHAUST.near + motionRng() * (ROCKET_EXHAUST.far - ROCKET_EXHAUST.near);
      const widen = across * 0.8;
      return [MOTION.stream, -aheadX * reach + sideX * widen, -aheadY * reach + sideY * widen, 0.7 + motionRng() * 0.7];
    });
  }
  ROCKET_STARS.forEach((star, index) => {
    const count = index === ROCKET_STARS.length - 1 ? n - next : Math.round(nStars * 0.7);
    const start = next;
    next = fill(out, next, count, starAt(star.at[0], star.at[1], star.radius), rng);
    if (motion) {
      writeMotion(motion, start, next, () => [MOTION.twinkle, 0.3, index * 2.4, 1.0 + index * 0.3]);
    }
  });
  return out;
}
