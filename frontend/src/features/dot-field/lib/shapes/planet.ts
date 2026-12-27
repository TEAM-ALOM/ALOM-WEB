import { rotate, TAU } from '@/common/lib/math';
import type { Rng } from '@/common/lib/random';
import { gauss, mulberry } from '@/common/lib/random';

import type { MotionFrame } from '../motion';
import { MOTION, MOTION_STRIDE, writeMotion } from '../motion';
import { fill } from './points';

/**
 * 8 apply: 고리를 두른 행성(동아리가 늘 쓰는 표시). 몸은 진짜 공이다: 점을 겉면 전체에 놓고 셰이더가 자전시키며 빛을 비춘다.
 * 기울어진 고리는 몸 뒤로 지나가는 쪽이 가려져 앞뒤가 읽힌다. 점 82(몸, 절반은 뒷면이라 가려진다) / 18(고리).
 */
const PLANET_RADIUS = 0.27;
/** 점 가운데 몸이 차지하는 몫. 나머지가 고리다. */
const PLANET_BODY_SHARE = 0.82;
/** 가만히 있는 그림(404)의 몫. 뒷면이 없어서 몸에 점이 덜 든다. */
const PLANET_STILL_BODY_SHARE = 0.62;
const PLANET_RING = { a: 0.5, b: 0.13, tilt: -18, thick: 0.006 } as const;

/** 고리가 흐르는 빠르기(rad/s). 한 바퀴에 35초쯤. */
const PLANET_RING_SPIN = 0.18;
/** 몸이 자전하는 빠르기(rad/s). 한 바퀴에 25초쯤. */
const PLANET_BODY_SPIN = 0.25;

/** 위도(-1 남극 .. 1 북극)마다 점이 남는 비율. 가로 띠가 공을 따라 휘어 보여 둥근 것이 읽힌다. */
const planetBand = (latitude: number): number => 0.7 + 0.3 * Math.sin(latitude * 13 + 0.8);

/** 고리: 원으로 만들어 눌러서 기울인다. 이 원 위에서 돌리면 어느 때에나 같은 굵기의 고리로 남는다. */
function fillPlanetRing(out: Float32Array, start: number, rng: Rng): void {
  const { a, b, tilt, thick } = PLANET_RING;
  fill(
    out,
    start,
    out.length / 2 - start,
    (r) => {
      const phi = TAU * r();
      const radius = a + gauss(r) * thick * 2;
      return rotate(radius * Math.cos(phi), radius * Math.sin(phi) * (b / a), tilt);
    },
    rng,
  );
}

export function buildPlanet(n: number, rng: Rng, motion: Float32Array): Float32Array {
  const out = new Float32Array(n * 2);
  const nBody = Math.round(n * PLANET_BODY_SHARE);
  // 고리가 눌린 만큼 위에서 내려다본다. 자전축도 같은 각도로 눕혀야 고리가 적도에 놓인다.
  const lean = PLANET_RING.b / PLANET_RING.a;
  const upright = Math.sqrt(1 - lean * lean);
  for (let k = 0; k < nBody; k++) {
    let latitude = rng() * 2 - 1;
    while (rng() > planetBand(latitude)) {
      latitude = rng() * 2 - 1;
    }
    const around = Math.sqrt(1 - latitude * latitude);
    const phi = TAU * rng();
    const side = around * Math.cos(phi);
    const front = around * Math.sin(phi);
    const [x, y] = rotate(side, front * lean - latitude * upright, PLANET_RING.tilt);
    out[k * 2] = x * PLANET_RADIUS;
    out[k * 2 + 1] = y * PLANET_RADIUS;
    const depth = (latitude * lean + front * upright) * PLANET_RADIUS;
    motion.set([MOTION.globe, PLANET_BODY_SPIN, depth, 0], k * MOTION_STRIDE);
  }
  // 몸 뒤로 지나가는 쪽은 여기서 비우지 않고, 돌아가는 동안 셰이더가 가린다(MotionFrame.occlude).
  fillPlanetRing(out, nBody, rng);
  writeMotion(motion, nBody, n, () => [MOTION.spin, PLANET_RING_SPIN, 0, 0]);
  return out;
}

/** 고리 행성에서 고리 끝이 가운데에서 닿는 거리(단위 좌표) */
export const PLANET_STILL_REACH = PLANET_RING.a;

/**
 * 가만히 있는 그림으로 쓰는 고리 행성(404 화면). 판의 행성과 같은 윤곽이고, 빛은 점의 빽빽한 정도로만 낸다.
 * 판에서는 몸 뒤로 지나가는 고리를 셰이더가 가리지만 여기에는 셰이더가 없으므로, 뒤쪽 고리 가운데 몸에 가려질 점을 앞쪽으로 옮긴다.
 */
export function buildPlanetStill(n: number, seed: number): Float32Array {
  const out = new Float32Array(n * 2);
  const nBody = Math.round(n * PLANET_STILL_BODY_SHARE);
  const rng = mulberry(seed);
  fill(
    out,
    0,
    nBody,
    (r) => {
      for (;;) {
        const radius = PLANET_RADIUS * Math.sqrt(r());
        const angle = TAU * r();
        const x = radius * Math.cos(angle);
        const y = radius * Math.sin(angle);
        // 왼쪽 위에서 빛을 받는 것처럼 그쪽을 더 빽빽하게 남긴다.
        if (r() < 0.3 + 0.7 * (0.5 - (x + y) / (4 * PLANET_RADIUS))) {
          return [x, y];
        }
      }
    },
    rng,
  );
  fillPlanetRing(out, nBody, rng);
  for (let k = nBody; k < n; k++) {
    const x = out[k * 2] ?? 0;
    const y = out[k * 2 + 1] ?? 0;
    const [flatX, flatY] = rotate(x, y, -PLANET_RING.tilt);
    if (flatY < 0 && Math.hypot(x, y) < PLANET_RADIUS) {
      const [frontX, frontY] = rotate(flatX, -flatY, PLANET_RING.tilt);
      out[k * 2] = frontX;
      out[k * 2 + 1] = frontY;
    }
  }
  return out;
}

/** 고리와 몸이 도는 틀. 고리의 뒤쪽은 몸(occlude) 뒤로 지나갈 때 가려진다. */
export const PLANET_FRAME: MotionFrame = {
  center: [0, 0],
  squash: PLANET_RING.b / PLANET_RING.a,
  tilt: PLANET_RING.tilt,
  occlude: PLANET_RADIUS,
};
