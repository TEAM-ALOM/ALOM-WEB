import { SPOT_INKS } from '@/common/lib/ink';

import type { DotInk, Rgb } from '../lib/inks';
import { dotInkOf, NO_INK, parseHex } from '../lib/inks';

/** element가 든 자리([data-ink])의 별색. 없으면 칠하지 않는다. */
export function readDotInk(element: Element): DotInk {
  const host = element.closest<HTMLElement>('[data-ink]');
  if (!host) {
    return NO_INK;
  }
  return dotInkOf(host.dataset.ink, getComputedStyle(host).getPropertyValue('--color-accent'));
}

/** mix(첫 화면)에 섞는 별색 다섯. globals.css의 --color-spot-*를 SPOT_INKS 순서로 읽는다. 못 읽은 색은 흰색이다. */
export function readPalette(): Rgb[] {
  const style = getComputedStyle(document.documentElement);
  return SPOT_INKS.map((name) => parseHex(style.getPropertyValue(`--color-spot-${name}`)) ?? [1, 1, 1]);
}
