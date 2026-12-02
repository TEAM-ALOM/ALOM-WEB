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
