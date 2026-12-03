import { describe, expect, it } from 'vitest';

import { CLASSES } from '@/features/curriculum/lib/classes';
import { EMBLEM_NAMES, isEmblemName } from '@/features/dot-field/lib/config';
import { buildEmblem, layoutEmblem } from '@/features/dot-field/lib/emblems';

const N = 2000;

describe('엠블럼 형상', () => {
  it('반 slug 11개와 형상 이름이 어긋나지 않는다', () => {
    expect([...EMBLEM_NAMES].sort()).toEqual(CLASSES.map((info) => info.slug).sort());
    CLASSES.forEach((info) => expect(isEmblemName(info.slug)).toBe(true));
    expect(isEmblemName('없는반')).toBe(false);
  });

  it.each(EMBLEM_NAMES)('%s: 점이 정확히 n개이고 좌표가 유한하며 [-0.6, 0.6] 안이다', (name) => {
    const points = buildEmblem(name, N, 5);

    expect(points).toHaveLength(N * 2);
    points.forEach((value) => {
      expect(Number.isFinite(value)).toBe(true);
      expect(Math.abs(value)).toBeLessThanOrEqual(0.6);
    });
  });

  it('시드가 같으면 같고 다르면 다르다', () => {
    expect(buildEmblem('react', N, 5)).toEqual(buildEmblem('react', N, 5));
    expect(buildEmblem('react', N, 5)).not.toEqual(buildEmblem('react', N, 6));
  });

  it('형상마다 서로 다르다', () => {
    const shapes = EMBLEM_NAMES.map((name) => buildEmblem(name, N, 5).join(','));

    expect(new Set(shapes).size).toBe(EMBLEM_NAMES.length);
  });

  it('형상이 캔버스 한가운데에 놓이고 별 구간이 뒤쪽이며 판 둘이 같다', () => {
    const layout = layoutEmblem('c', 400, 300, 1000, 0.08, 5);

    expect(layout.fieldStart).toBe(920);
    expect(layout.positions).toHaveLength(1000 * 4);
    expect(layout.positions.slice(0, 2000)).toEqual(layout.positions.slice(2000));
    layout.positions.forEach((value) => expect(Number.isFinite(value)).toBe(true));
    // 형상은 짧은 변(300)의 0.9배 안, 별은 캔버스 안
    for (let k = 0; k < 1000; k++) {
      const x = layout.positions[k * 2] ?? NaN;
      const y = layout.positions[k * 2 + 1] ?? NaN;
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(400);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(300);
    }
  });

  it('큰 별 하나만 통째로 움직인다(project)', () => {
    expect(layoutEmblem('project', 400, 400, 1000, 0.08, 5).sparkles).toHaveLength(1);
    expect(layoutEmblem('c', 400, 400, 1000, 0.08, 5).sparkles).toHaveLength(0);
  });
});
