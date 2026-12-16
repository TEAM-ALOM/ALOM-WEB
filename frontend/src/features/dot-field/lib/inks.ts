import { PRINT_INKS, SPOT_INKS } from '@/common/lib/ink';

/**
 * 점 그림의 별색. 형상의 점 절반이 그 판의 별색으로 찍히고 나머지 절반과 배경 별은 흰색이다.
 * 어느 점이 별색인지는 점 번호로 정한다(inkRoll). 판이 바뀌어도 같은 점이 별색이라, 판 사이를 흘러가는 동안 색만 바뀐다.
 * 셰이더(ui/shaders.ts)의 ink_roll과 같은 계산이다. 둘 중 하나를 바꾸면 다른 쪽도 바꾼다.
 */

export type Rgb = readonly [number, number, number];

/** 별색으로 찍는 점의 비율. inkRoll이 이보다 작으면 별색이다. */
export const INK_SHARE = 0.5;

/** 셰이더에 넘기는 칠하는 방식. 숫자는 셰이더의 u_ink*.w와 같다. */
export const INK_MODE = { none: 0, spot: 1, mix: 2 } as const;

export interface DotInk {
  mode: (typeof INK_MODE)[keyof typeof INK_MODE];
  /** spot일 때의 색(0..1). 다른 방식에서는 쓰지 않는다. */
  rgb: Rgb;
}

export const NO_INK: DotInk = { mode: INK_MODE.none, rgb: [1, 1, 1] };

/** 점 번호마다 정해진 0..1 값. 정수 해시라 GPU와 CPU에서 같은 값이 나온다. */
export function inkRoll(index: number): number {
  let h = Math.imul(index >>> 0, 2654435761) >>> 0;
  h = (h ^ (h >>> 15)) >>> 0;
  h = Math.imul(h, 2246822519) >>> 0;
  h = (h ^ (h >>> 13)) >>> 0;
  return (h & 0xffff) / 65536;
}

/** mix에서 별색 점이 받는 색 번호(SPOT_INKS 순서). 별색 점의 roll(0..INK_SHARE)을 다섯으로 고르게 나눈다. */
export function mixIndex(roll: number): number {
  return Math.min(SPOT_INKS.length - 1, Math.floor((roll / INK_SHARE) * SPOT_INKS.length));
}

/** '#rrggbb'를 0..1 세 값으로. 모양이 다르면 null. */
export function parseHex(value: string): Rgb | null {
  const match = /^#([0-9a-f]{6})$/i.exec(value.trim());
  if (!match?.[1]) {
    return null;
  }
  const n = parseInt(match[1], 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/** data-ink 값과 그 자리에서 읽은 --color-accent로 칠하는 방식을 정한다. 알 수 없는 값이면 칠하지 않는다. */
export function dotInkOf(ink: string | undefined, accent: string): DotInk {
  if (ink === 'mix') {
    return { mode: INK_MODE.mix, rgb: [1, 1, 1] };
  }
  const rgb = parseHex(accent);
  if (!ink || !(PRINT_INKS as readonly string[]).includes(ink) || !rgb) {
    return NO_INK;
  }
  return { mode: INK_MODE.spot, rgb };
}
