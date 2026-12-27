import { rotate, TAU } from '@/common/lib/math';
import type { Rng } from '@/common/lib/random';
import { gauss, mulberry } from '@/common/lib/random';

import type { DensityMapName, ShapeName, Viewport } from './config';
import { SHAPE_ORDER } from './config';
import type { SampledMap } from './density';
import { sampleDensityMap } from './density';
import type { ShapeMotion, ShapeMotions } from './motion';
import { MOTION, MOTION_STRIDE, STILL_FRAME, writeMotion } from './motion';

/** 점 좌표 [x0, y0, x1, y1, ...]. 가로 1 단위, 가운데 (0, 0), y는 아래가 +. */
export type ShapeSet = Record<ShapeName, Float32Array>;
export type Point = readonly [number, number];
export type PointMaker = (rng: Rng) => Point;

/** 목록의 앞에서부터 count개를 maker로 채운다. 채운 뒤의 다음 자리를 돌려준다. */
export function fill(out: Float32Array, start: number, count: number, maker: PointMaker, rng: Rng): number {
  for (let k = 0; k < count; k++) {
    const [x, y] = maker(rng);
    out[(start + k) * 2] = x;
    out[(start + k) * 2 + 1] = y;
  }
  return start + count;
}

/** 네 갈래 별(astroid)의 안쪽에서 고르게 뽑은 점. 반지름 1. */
function astroidPoint(rng: Rng): Point {
  for (;;) {
    const u = rng() * 2 - 1;
    const v = rng() * 2 - 1;
    if (Math.pow(Math.abs(u), 2 / 3) + Math.pow(Math.abs(v), 2 / 3) <= 1) {
      return [u, v];
    }
  }
}

export const starAt =
  (cx: number, cy: number, radius: number, tilt = 12): PointMaker =>
  (rng) => {
    const [u, v] = astroidPoint(rng);
    const [x, y] = rotate(u * radius, v * radius, tilt);
    return [cx + x, cy + y];
  };

const dustAround =
  (spreadX: number, spreadY = spreadX): PointMaker =>
  (rng) => [gauss(rng) * spreadX, gauss(rng) * spreadY];

export const DEG = Math.PI / 180;

/**
 * 1 hero 둘레: 로고 옆 빈자리에 놓는 네 갈래 별. 단위는 로고 가로 폭이고 로고 중심이 (0, 0)이다.
 * 판 안의 빈자리에 들어오도록 화면 비율별로 따로 잡았다. 판 전체에 흩어진 별은 배경(field.ts)이 맡는다.
 */
export const HERO_SPARKLES: Record<Viewport, readonly { at: Point; radius: number }[]> = {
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
function buildLogo(n: number, map: SampledMap, viewport: Viewport, rng: Rng): Float32Array {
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

/** 2 curriculum: 기울어진 궤도와 네 갈래 별. 데스크톱은 초승달처럼 한쪽이 두껍다. */
const ORBIT = {
  a: 0.5,
  b: 0.15,
  tilt: { mobile: -50, desktop: 50 },
  /** 궤도가 흐르는 빠르기(rad/s). 두꺼운 쪽이 궤도를 따라 한 바퀴 도는 데 1분쯤. */
  spin: 0.1,
} as const;

function buildOrbit(n: number, wide: boolean, rng: Rng, motion?: Float32Array): Float32Array {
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

/** 3 activity-1 아롬다롬: 아로미와 다로미 */
function buildPair(n: number, alomi: SampledMap, dalomi: SampledMap, rng: Rng): Float32Array {
  const out = new Float32Array(n * 2);
  const half = n >> 1;
  sampleDensityMap(alomi, half, rng, out, 0, 0.56, -0.2, -0.17);
  sampleDensityMap(dalomi, n - half, rng, out, half, 0.46, 0.25, 0.16);
  return out;
}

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

function buildGalaxy(n: number, rng: Rng, motion?: Float32Array): Float32Array {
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

function buildRocket(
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

function buildCamp(n: number, rng: Rng, motion?: Float32Array, motionRng: Rng = rng): Float32Array {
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

/** 7 reviews: 큰 따옴표 한 쌍. 채운 원과, 거기서 위로 휘며 가늘어지는 꼬리. */
function buildQuote(n: number, rng: Rng): Float32Array {
  const out = new Float32Array(n * 2);
  const marks = [-0.17, 0.17];
  const perMark = n >> 1;
  const ballShare = 0.55;
  let next = 0;
  marks.forEach((cx, index) => {
    const count = index === marks.length - 1 ? n - next : perMark;
    const nBall = Math.round(count * ballShare);
    next = fill(
      out,
      next,
      nBall,
      (r) => {
        const radius = 0.085 * Math.sqrt(r());
        const phi = r() * TAU;
        return [cx + radius * Math.cos(phi), radius * Math.sin(phi)];
      },
      rng,
    );
    next = fill(
      out,
      next,
      count - nBall,
      (r) => {
        const u = 1 - Math.sqrt(1 - r());
        const u1 = 1 - u;
        // 원 왼쪽 위에서 시작해 위로 오르다 오른쪽으로 꺾이는 곡선
        const px = u1 * u1 * -0.07 + 2 * u1 * u * -0.115 + u * u * 0.05;
        const py = u1 * u1 * -0.03 + 2 * u1 * u * -0.15 + u * u * -0.2;
        const dx = 2 * u1 * (-0.115 + 0.07) + 2 * u * (0.05 + 0.115);
        const dy = 2 * u1 * (-0.15 + 0.03) + 2 * u * (-0.2 + 0.15);
        const length = Math.hypot(dx, dy) || 1;
        const half = 0.075 * (1 - u) + 0.003;
        const side = (r() * 2 - 1) * half;
        return [cx + px + (-dy / length) * side, py + (dx / length) * side];
      },
      rng,
    );
  });
  return out;
}

/** 9 end(마지막 판): 네 갈래 별과 먼지 */
function buildStar(n: number, rng: Rng, motion?: Float32Array): Float32Array {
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

function buildPlanet(n: number, rng: Rng, motion: Float32Array): Float32Array {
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

/** 돌거나 뿜는 형상의 틀. 여기에 없는 형상은 움직이지 않는다. */
const MOTION_FRAMES = {
  rocket: STILL_FRAME,
  camp: STILL_FRAME,
  galaxy: { center: [0, 0], squash: GALAXY.squash, tilt: GALAXY.tilt, occlude: 0 },
  planet: {
    center: [0, 0],
    squash: PLANET_RING.b / PLANET_RING.a,
    tilt: PLANET_RING.tilt,
    occlude: PLANET_RADIUS,
  },
} as const satisfies Record<string, ShapeMotion['frame']>;

/**
 * 판 아홉 장의 형상과, 다 모인 뒤 제자리에서 보이는 움직임을 만든다. 시드가 같으면 같은 결과가 나온다.
 * 점은 모두 쓴다(어느 형상이든 n개).
 */
export function buildShapesWithMotion(
  n: number,
  maps: Record<DensityMapName, SampledMap>,
  seed: number,
  viewport: Viewport,
): { shapes: ShapeSet; motions: ShapeMotions } {
  const rng = mulberry(seed);
  // 움직임에 쓰는 난수는 따로 둔다. 형상의 난수 순서에 끼어들면 점 자리가 달라진다.
  const motionRng = mulberry(seed + 1009);
  const blank = () => new Float32Array(n * MOTION_STRIDE);
  const moving = {
    orbit: blank(),
    star: blank(),
    rocket: blank(),
    camp: blank(),
    galaxy: blank(),
    planet: blank(),
  };
  const wide = viewport === 'desktop';
  // 난수를 쓰는 순서가 바뀌면 모든 형상의 점 자리가 달라진다. 새 형상은 뒤에 붙인다.
  const logo = buildLogo(n, maps.logo, viewport, rng);
  const orbit = buildOrbit(n, wide, rng, moving.orbit);
  const pair = buildPair(n, maps.alomi, maps.dalomi, rng);
  const star = buildStar(n, rng, moving.star);
  const quote = buildQuote(n, rng);
  const planet = buildPlanet(n, rng, moving.planet);
  const rocket = buildRocket(n, viewport, rng, moving.rocket, motionRng);
  const camp = buildCamp(n, rng, moving.camp, motionRng);
  const galaxy = buildGalaxy(n, rng, moving.galaxy);
  const shapes: ShapeSet = { logo, orbit, pair, rocket, camp, galaxy, quote, planet, star };
  // SHAPE_ORDER와 키가 어긋나지 않았는지 개발 중에 바로 드러나게 한다.
  SHAPE_ORDER.forEach((name) => {
    if (shapes[name].length !== n * 2) {
      throw new Error(`형상 ${name}의 점 수가 ${n}이 아니다`);
    }
  });
  const motions: ShapeMotions = {
    orbit: {
      values: moving.orbit,
      frame: { center: [0, 0], squash: ORBIT.b / ORBIT.a, tilt: ORBIT.tilt[viewport], occlude: 0 },
    },
    star: { values: moving.star, frame: STILL_FRAME },
    rocket: { values: moving.rocket, frame: MOTION_FRAMES.rocket },
    camp: { values: moving.camp, frame: MOTION_FRAMES.camp },
    galaxy: { values: moving.galaxy, frame: MOTION_FRAMES.galaxy },
    planet: { values: moving.planet, frame: MOTION_FRAMES.planet },
  };
  return { shapes, motions };
}

/** 판 아홉 장의 형상만. */
export function buildShapes(
  n: number,
  maps: Record<DensityMapName, SampledMap>,
  seed: number,
  viewport: Viewport,
): ShapeSet {
  return buildShapesWithMotion(n, maps, seed, viewport).shapes;
}
