import type { Rng } from '@/common/lib/random';

/** 문서 기준 CSS px */
export interface FieldPlate {
  top: number;
  height: number;
  width: number;
}

/**
 * 배경: 사각형 전체에 성기게 흩어진 별. out[(offset + k) * 2 ...]에 쓴다.
 * 형상만 있으면 둘레가 비어 보여서 넣었다.
 */
export function placeField(plate: FieldPlate, rng: Rng, out: Float32Array, offset: number, count: number): void {
  for (let k = offset; k < offset + count; k++) {
    out[k * 2] = rng() * plate.width;
    out[k * 2 + 1] = plate.top + rng() * plate.height;
  }
}

/** 값을 [0, max] 안으로 되접는다(벽에 부딪혀 돌아오듯). */
const reflect = (value: number, max: number): number => {
  const folded = Math.abs(value) % (2 * max);
  return folded > max ? 2 * max - folded : folded;
};

/**
 * 별마다의 제자리(home의 from번째부터)에서 저마다 reach 안의 가까운 점으로 옮긴 자리를 만든다.
 * 화면 밖으로 나가는 별은 가장자리에서 되접는다. 판마다 이렇게 만들면 별이 화면을 가로지르지 않고 제자리 둘레에서만 자리를 바꾼다.
 */
export function driftField(
  home: Float32Array,
  from: number,
  screen: { width: number; height: number },
  reach: number,
  rng: Rng,
  out: Float32Array,
  offset: number,
  count: number,
): void {
  for (let k = 0; k < count; k++) {
    // 원 안의 고른 점
    const radius = reach * Math.sqrt(rng());
    const angle = rng() * Math.PI * 2;
    out[(offset + k) * 2] = reflect((home[(from + k) * 2] ?? 0) + radius * Math.cos(angle), screen.width);
    out[(offset + k) * 2 + 1] = reflect((home[(from + k) * 2 + 1] ?? 0) + radius * Math.sin(angle), screen.height);
  }
}
