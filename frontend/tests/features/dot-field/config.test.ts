import { describe, expect, it } from 'vitest';

import { SETTINGS, viewportFor } from '@/features/dot-field/lib/config';

describe('viewportFor', () => {
  it('900px부터 데스크톱이다', () => {
    expect(viewportFor(899)).toBe('mobile');
    expect(viewportFor(900)).toBe('desktop');
  });

  it('점 수는 모바일 6000, 데스크톱 18000이다', () => {
    expect(SETTINGS.mobile.count).toBe(6000);
    expect(SETTINGS.desktop.count).toBe(18000);
  });
});
