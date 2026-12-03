import { TAU } from './math';

export type Rng = () => number;

/** 시드가 같으면 같은 수열이 나오는 난수(mulberry32). [0, 1) 값을 낸다. */
export function mulberry(seed: number): Rng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 표준 정규분포 난수(Box-Muller). */
export function gauss(rng: Rng): number {
  return Math.sqrt(-2 * Math.log(rng() + 1e-9)) * Math.cos(TAU * rng());
}

/**
 * 가벼운 난수(선형 합동). 그릴 때마다 같은 순서로 다시 뽑아야 하는 꾸밈(배경의 별, 점이 출발하는 자리)에 쓴다.
 * mulberry보다 고르지 않으므로 형상의 점을 뽑는 데는 쓰지 않는다.
 */
export function lcg(seed: number): Rng {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}
