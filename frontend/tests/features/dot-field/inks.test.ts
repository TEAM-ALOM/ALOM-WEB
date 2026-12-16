import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { SPOT_INKS } from '@/common/lib/ink';
import { dotInkOf, INK_MODE, INK_SHARE, inkRoll, mixIndex, NO_INK, parseHex } from '@/features/dot-field/lib/inks';

describe('inkRoll', () => {
  const rolls = Array.from({ length: 20000 }, (_, index) => inkRoll(index));

  it('0 이상 1 미만이고 같은 번호면 같은 값이다', () => {
    expect(rolls.every((roll) => roll >= 0 && roll < 1)).toBe(true);
    expect(inkRoll(1234)).toBe(rolls[1234]);
  });

  it('별색 점이 대략 절반이다', () => {
    const share = rolls.filter((roll) => roll < INK_SHARE).length / rolls.length;
    expect(share).toBeGreaterThan(0.47);
    expect(share).toBeLessThan(0.53);
  });

  it('섞을 때 다섯 색이 고르게 나뉜다', () => {
    const counts = new Array<number>(SPOT_INKS.length).fill(0);
    rolls
      .filter((roll) => roll < INK_SHARE)
      .forEach((roll) => (counts[mixIndex(roll)] = (counts[mixIndex(roll)] ?? 0) + 1));
    const total = counts.reduce((sum, count) => sum + count, 0);
    counts.forEach((count) => expect(count / total).toBeGreaterThan(0.17));
  });
});

describe('dotInkOf', () => {
  it('별색 이름과 색이면 그 색으로 칠한다', () => {
    expect(dotInkOf('green', '#5cff8a')).toEqual({ mode: INK_MODE.spot, rgb: parseHex('#5cff8a') });
  });

  it('mix는 다섯을 섞는다', () => {
    expect(dotInkOf('mix', '#edebe6').mode).toBe(INK_MODE.mix);
    expect(dotInkOf('silver', '#c9ced6')).toEqual({ mode: INK_MODE.spot, rgb: parseHex('#c9ced6') });
  });

  it('표시가 없거나 모르는 값, 읽지 못한 색이면 칠하지 않는다', () => {
    expect(dotInkOf(undefined, '#5cff8a')).toEqual(NO_INK);
    expect(dotInkOf('purple', '#5cff8a')).toEqual(NO_INK);
    expect(dotInkOf('green', 'rgb(92, 255, 138)')).toEqual(NO_INK);
  });
});

describe('globals.css', () => {
  const css = readFileSync(join(__dirname, '../../../src/common/styles/globals.css'), 'utf8');

  it('별색마다 색 값과 거는 규칙이 있다', () => {
    SPOT_INKS.forEach((name) => {
      expect(css).toMatch(new RegExp(`--color-spot-${name}: #[0-9a-f]{6};`));
      expect(css).toContain(`[data-ink='${name}']`);
    });
  });
});
