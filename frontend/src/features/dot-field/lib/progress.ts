import { clamp01 } from '@/common/lib/math';

import { FLOW_SPAN, FLOW_START } from './config';

export interface Flow {
  /** 흐름의 출발 판 번호. 도착 판은 from + 1이다. */
  from: number;
  /** 0이면 from 판 모양, 1이면 from + 1 판 모양. */
  t: number;
}

/**
 * 스크롤 위치에서 흐름 상태를 계산한다. tops는 판의 문서 기준 top(오름차순)이다.
 * 판 i와 i+1 사이 진행 (scrollY - top_i) / (top_{i+1} - top_i)에 구간 사상(0.08에서 시작해 0.84 동안)을 건다.
 * 첫 판 위쪽은 0, 마지막 판 너머는 마지막 쌍의 1에 머문다. 판이 둘 미만이면 null.
 */
export function flowAt(tops: readonly number[], scrollY: number): Flow | null {
  const last = tops.length - 1;
  if (last < 1) {
    return null;
  }
  let from = 0;
  while (from < last - 1 && (tops[from + 1] ?? Infinity) <= scrollY) {
    from++;
  }
  const start = tops[from] ?? 0;
  const gap = (tops[from + 1] ?? start) - start;
  const fraction = gap > 0 ? (scrollY - start) / gap : 0;
  return { from, t: clamp01((fraction - FLOW_START) / FLOW_SPAN) };
}

/** scrollY가 놓인 판 쌍의 출발 판 번호. 끝을 넘어가면 끝 쌍에 머문다. */
function pairAt(tops: readonly number[], test: (nextIndex: number) => boolean): number {
  let from = 0;
  while (from < tops.length - 2 && test(from + 1)) {
    from++;
  }
  return from;
}

/**
 * 스크롤 위치를 판 단위 위치로 바꾼다. 판 i의 top이면 i, 판 i와 i+1의 한가운데면 i + 0.5다.
 * 첫 판 위와 마지막 판 너머는 끝 쌍의 간격으로 이어 간다(되돌릴 수 있게). 판이 둘 미만이면 null.
 */
export function plateAt(tops: readonly number[], scrollY: number): number | null {
  if (tops.length < 2) {
    return null;
  }
  const from = pairAt(tops, (next) => (tops[next] ?? Infinity) <= scrollY);
  const start = tops[from] ?? 0;
  const gap = (tops[from + 1] ?? start) - start;
  return from + (gap > 0 ? (scrollY - start) / gap : 0);
}

/** plateAt의 역. 판 단위 위치를 스크롤 위치(px)로 되돌린다. */
export function scrollAt(tops: readonly number[], plate: number): number {
  const from = pairAt(tops, (next) => next <= plate);
  const start = tops[from] ?? 0;
  return start + (plate - from) * ((tops[from + 1] ?? start) - start);
}
