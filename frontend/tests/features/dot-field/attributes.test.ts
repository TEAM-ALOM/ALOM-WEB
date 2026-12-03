import { describe, expect, it } from 'vitest';

import { ATTRIBUTE_STRIDE, buildAttributes, SLOT } from '@/features/dot-field/lib/attributes';
import { SETTINGS } from '@/features/dot-field/lib/config';

describe('buildAttributes', () => {
  const attrs = buildAttributes(500, SETTINGS.desktop);

  it('점마다 정해진 칸을 쓰고 결정적이다', () => {
    expect(attrs).toHaveLength(500 * ATTRIBUTE_STRIDE);
    expect(buildAttributes(500, SETTINGS.desktop)).toEqual(attrs);
  });

  it('값이 시안의 범위 안에 든다', () => {
    for (let k = 0; k < 500; k++) {
      const at = (slot: number) => attrs[k * ATTRIBUTE_STRIDE + slot] ?? NaN;
      expect(at(SLOT.delay)).toBeGreaterThanOrEqual(0);
      expect(at(SLOT.delay)).toBeLessThan(1);
      expect(Math.abs(at(SLOT.curl))).toBeLessThanOrEqual(0.11);
      expect(at(SLOT.size)).toBeGreaterThanOrEqual(SETTINGS.desktop.sizeBase);
      expect(at(SLOT.size)).toBeLessThanOrEqual(SETTINGS.desktop.sizeBase + SETTINGS.desktop.sizeSpread);
      expect(at(SLOT.speed)).toBeGreaterThanOrEqual(0.35);
      expect(at(SLOT.speed)).toBeLessThan(0.85);
    }
  });
});
