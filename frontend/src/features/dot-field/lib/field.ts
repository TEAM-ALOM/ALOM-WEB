import { TAU } from '@/common/lib/math';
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

interface Screen {
  width: number;
  height: number;
}

/** 화면 한가운데를 축으로 도는 하늘의 반지름. 어느 각도로 돌아도 화면의 네 모서리를 덮는다. */
const skyRadius = ({ width, height }: Screen): number => Math.hypot(width, height) / 2;

/** 화면 안에 visible개쯤 보이게 하려면 하늘 전체에 깔아야 하는 별의 수 */
export const skyStarCount = (visible: number, screen: Screen): number =>
  Math.round((visible * Math.PI * skyRadius(screen) ** 2) / Math.max(1, screen.width * screen.height));

/** 홈의 배경: 화면을 덮는 둥근 하늘에 별을 고르게 흩는다. 화면 밖의 별은 하늘이 돌면서 들어온다. */
export function placeSky(screen: Screen, rng: Rng, out: Float32Array, offset: number, count: number): void {
  const radius = skyRadius(screen);
  for (let k = offset; k < offset + count; k++) {
    const distance = radius * Math.sqrt(rng());
    const angle = rng() * TAU;
    out[k * 2] = screen.width / 2 + distance * Math.cos(angle);
    out[k * 2 + 1] = screen.height / 2 + distance * Math.sin(angle);
  }
}

/**
 * 별마다의 제자리(home의 from번째부터)에서 저마다 reach 안의 가까운 점으로 옮긴 자리를 만든다.
 * 판마다 이렇게 만들면 별이 화면을 가로지르지 않고 제자리 둘레에서만 자리를 바꾼다.
 */
export function driftField(
  home: Float32Array,
  from: number,
  reach: number,
  rng: Rng,
  out: Float32Array,
  offset: number,
  count: number,
): void {
  for (let k = 0; k < count; k++) {
    // 원 안의 고른 점
    const radius = reach * Math.sqrt(rng());
    const angle = rng() * TAU;
    out[(offset + k) * 2] = (home[(from + k) * 2] ?? 0) + radius * Math.cos(angle);
    out[(offset + k) * 2 + 1] = (home[(from + k) * 2 + 1] ?? 0) + radius * Math.sin(angle);
  }
}
