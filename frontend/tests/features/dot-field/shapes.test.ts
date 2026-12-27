import { describe, expect, it } from 'vitest';

import { SHAPE_ORDER } from '@/features/dot-field/lib/config';
import type { DensityMap } from '@/features/dot-field/lib/density';
import { prepareDensityMap } from '@/features/dot-field/lib/density';
import { MOTION, MOTION_STRIDE } from '@/features/dot-field/lib/motion';
import { buildShapes, buildShapesWithMotion } from '@/features/dot-field/lib/shapes';

const blob = (width: number, height: number): DensityMap => ({
  width,
  height,
  data: new Uint8Array(width * height).fill(120),
});
const maps = {
  logo: prepareDensityMap(blob(40, 24)),
  alomi: prepareDensityMap(blob(20, 24)),
  dalomi: prepareDensityMap(blob(20, 30)),
};
const N = 1200;

describe('buildShapes', () => {
  const mobile = buildShapes(N, maps, 7, 'mobile');
  const desktop = buildShapes(N, maps, 11, 'desktop');

  it.each(SHAPE_ORDER)('%s: 점 N개를 모두 유한한 좌표로 낸다', (name) => {
    [mobile, desktop].forEach((set) => {
      expect(set[name]).toHaveLength(N * 2);
      set[name].forEach((value) => expect(Number.isFinite(value)).toBe(true));
    });
  });

  it.each(SHAPE_ORDER)('%s: 같은 시드에 같은 결과, 다른 시드에 다른 결과', (name) => {
    expect(buildShapes(N, maps, 7, 'mobile')[name]).toEqual(mobile[name]);
    expect(buildShapes(N, maps, 8, 'mobile')[name]).not.toEqual(mobile[name]);
  });

  it('데스크톱과 모바일의 궤도는 기울기가 다르다', () => {
    expect(buildShapes(N, maps, 7, 'desktop').orbit).not.toEqual(mobile.orbit);
  });

  it('형상은 판 하나에 들어갈 만한 크기다(가로 1 단위 안팎)', () => {
    SHAPE_ORDER.forEach((name) => {
      const max = Math.max(...Array.from(mobile[name], Math.abs));
      expect(max).toBeLessThan(3);
    });
  });
});

describe('buildShapesWithMotion', () => {
  const built = buildShapesWithMotion(N, maps, 7, 'mobile');
  const kinds = (name: (typeof SHAPE_ORDER)[number]) => {
    const values = built.motions[name]?.values ?? new Float32Array(0);
    return new Set(Array.from({ length: values.length / MOTION_STRIDE }, (_, k) => values[k * MOTION_STRIDE]));
  };

  it('움직임을 붙여도 점 자리는 그대로다', () => {
    const plain = buildShapes(N, maps, 7, 'mobile');
    SHAPE_ORDER.forEach((name) => expect(built.shapes[name]).toEqual(plain[name]));
  });

  it('움직이는 형상은 점마다 네 칸을 갖고, 로고와 캐릭터, 따옴표는 움직이지 않는다', () => {
    (['orbit', 'rocket', 'camp', 'galaxy', 'planet', 'star'] as const).forEach((name) => {
      expect(built.motions[name]?.values).toHaveLength(N * MOTION_STRIDE);
    });
    (['logo', 'pair', 'quote'] as const).forEach((name) => expect(built.motions[name]).toBeUndefined());
  });

  it('형상마다 맞는 움직임을 쓴다', () => {
    expect(kinds('orbit')).toEqual(new Set([MOTION.spin, MOTION.twinkle]));
    expect(kinds('galaxy')).toEqual(new Set([MOTION.spin, MOTION.twinkle]));
    expect(kinds('rocket')).toEqual(new Set([MOTION.sway, MOTION.stream, MOTION.twinkle]));
    // 텐트와 달, 땅은 가만히 있고 별은 깜박이며 불과 불티만 오른다.
    expect(kinds('camp')).toEqual(new Set([MOTION.none, MOTION.twinkle, MOTION.stream]));
    // 행성의 몸은 자전하고 고리는 흐른다.
    expect(kinds('planet')).toEqual(new Set([MOTION.globe, MOTION.spin]));
    expect(kinds('star')).toEqual(new Set([MOTION.swing, MOTION.spin]));
  });

  it('도는 형상의 틀은 형상이 눌리고 기운 만큼이다', () => {
    expect(built.motions.planet?.frame.occlude).toBeGreaterThan(0);
    expect(built.motions.galaxy?.frame.squash).toBeLessThan(1);
    expect(built.motions.orbit?.frame.tilt).toBe(-50);
    expect(buildShapesWithMotion(N, maps, 7, 'desktop').motions.orbit?.frame.tilt).toBe(50);
  });

  it('모닥불의 불과 불티는 위로만 오른다', () => {
    const values = built.motions.camp?.values ?? new Float32Array(0);
    for (let k = 0; k < values.length; k += MOTION_STRIDE) {
      if (values[k] === MOTION.stream) {
        expect(values[k + 2]).toBeLessThan(0);
      }
    }
  });
});

describe('행성의 몸', () => {
  it('점이 모두 공의 겉면에 있고, 앞면과 뒷면에 고루 있다', () => {
    const built = buildShapesWithMotion(N, maps, 7, 'desktop');
    const values = built.motions.planet?.values ?? new Float32Array();
    const radius = built.motions.planet?.frame.occlude ?? 0;
    let front = 0;
    let body = 0;
    for (let k = 0; k < N; k++) {
      if (values[k * MOTION_STRIDE] !== MOTION.globe) {
        continue;
      }
      const depth = values[k * MOTION_STRIDE + 2] ?? 0;
      expect(Math.hypot(built.shapes.planet[k * 2] ?? 0, built.shapes.planet[k * 2 + 1] ?? 0, depth)).toBeCloseTo(
        radius,
        4,
      );
      body++;
      front += depth > 0 ? 1 : 0;
    }
    expect(front / body).toBeGreaterThan(0.4);
    expect(front / body).toBeLessThan(0.6);
  });
});
