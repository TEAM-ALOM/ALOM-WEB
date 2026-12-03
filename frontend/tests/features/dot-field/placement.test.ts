import { describe, expect, it } from 'vitest';

import { SHAPE_ORDER } from '@/features/dot-field/lib/config';
import { MOTION, MOTION_STRIDE } from '@/features/dot-field/lib/motion';
import type { PlateRect } from '@/features/dot-field/lib/placement';
import { dotScaleAt, placeAll, PLACEMENTS, placeMotions, placeShape } from '@/features/dot-field/lib/placement';
import type { ShapeSet } from '@/features/dot-field/lib/shapes';

describe('placeShape', () => {
  it('판이 그림 자리를 알려 주면 그 한가운데에 놓고, 자리 높이를 넘지 않게 줄인다', () => {
    const out = new Float32Array(4);
    const plate = { top: 1000, height: 640, width: 360, room: { top: 1056, height: 150 } };

    // 가운데 점과, 형상의 오른쪽 아래 끝(단위 좌표 0.5)
    placeShape(new Float32Array([0, 0, 0.5, 0.5]), { cx: 0.5, cy: 0.33, w: 0.74 }, plate, out, 0);

    expect([out[0], out[1]]).toEqual([180, 1131]);
    // 폭 기준 크기(266px)가 아니라 자리 높이의 92%(138px)로 줄어든다.
    expect((out[3] ?? 0) - (out[1] ?? 0)).toBeCloseTo(69, 5);
    expect(out[3]).toBeLessThanOrEqual(plate.room.top + plate.room.height);
  });

  it('자리가 넉넉하면 폭 기준 크기를 그대로 쓴다', () => {
    const out = new Float32Array(2);
    const plate = { top: 0, height: 900, width: 400, room: { top: 60, height: 500 } };

    placeShape(new Float32Array([0.5, 0]), { cx: 0.5, cy: 0.33, w: 0.5 }, plate, out, 0);

    expect([out[0], out[1]]).toEqual([300, 310]);
  });

  it('x = cx·폭, y = 판 top + cy·판 높이, 크기 = w·폭', () => {
    const unit = new Float32Array([0, 0, 0.5, 0.25]);
    const out = new Float32Array(4);
    placeShape(unit, { cx: 0.5, cy: 0.4, w: 0.8 }, { top: 1000, height: 900, width: 400 }, out, 0);

    expect(out[0]).toBeCloseTo(200);
    expect(out[1]).toBeCloseTo(1000 + 360);
    expect(out[2]).toBeCloseTo(200 + 0.5 * 320);
    expect(out[3]).toBeCloseTo(1360 + 0.25 * 320);
  });

  it('offset 자리부터 쓴다', () => {
    const out = new Float32Array(6);
    placeShape(new Float32Array([1, 1]), { cx: 0, cy: 0, w: 1 }, { top: 0, height: 10, width: 10 }, out, 2);
    expect([out[0], out[1], out[2], out[3]]).toEqual([0, 0, 0, 0]);
    expect([out[4], out[5]]).toEqual([10, 10]);
  });

  it('판 높이가 100svh보다 커도 비율은 판 높이를 따른다', () => {
    const out = new Float32Array(2);
    placeShape(new Float32Array([0, 0]), { cx: 0, cy: 0.5, w: 1 }, { top: 0, height: 2000, width: 390 }, out, 0);
    expect(out[1]).toBe(1000);
  });
});

describe('placeAll', () => {
  const n = 3;
  const shapes = Object.fromEntries(SHAPE_ORDER.map((name) => [name, new Float32Array(n * 2)])) as ShapeSet;
  const plates: PlateRect[] = SHAPE_ORDER.map((_, i) => ({ top: i * 800, height: 800, width: 400 }));
  const screen = { width: 400, height: 800 };

  it('모든 판의 점을 판 순서대로 버퍼 하나에 쓴다', () => {
    const out = placeAll(shapes, 'mobile', plates, n, screen);
    expect(out).toHaveLength(SHAPE_ORDER.length * n * 2);
    SHAPE_ORDER.forEach((name, i) => {
      const place = PLACEMENTS.mobile[name];
      expect(out[i * n * 2]).toBeCloseTo(place.cx * 400);
      expect(out[i * n * 2 + 1]).toBeCloseTo(i * 800 + place.cy * 800);
    });
  });

  it('판이 짧으면 있는 판까지만 쓴다', () => {
    expect(placeAll(shapes, 'desktop', plates.slice(0, 2), n, screen)).toHaveLength(2 * n * 2);
  });

  it('점 크기 배율은 형상에 정해 둔 값이고, 정하지 않았거나 형상이 없는 번호는 1이다', () => {
    const pair = SHAPE_ORDER.indexOf('pair');
    expect(dotScaleAt('desktop', pair)).toBe(PLACEMENTS.desktop.pair.dot);
    expect(dotScaleAt('desktop', 0)).toBe(1);
    expect(dotScaleAt('desktop', SHAPE_ORDER.length)).toBe(1);
  });

  it('모든 형상에 두 화면의 자리가 있다', () => {
    SHAPE_ORDER.forEach((name) => {
      expect(PLACEMENTS.mobile[name].w).toBeGreaterThan(0);
      expect(PLACEMENTS.desktop[name].w).toBeGreaterThan(0);
    });
  });
});

describe('placeMotions', () => {
  const n = 2;
  const plates: PlateRect[] = SHAPE_ORDER.map((_, i) => ({ top: i * 800, height: 800, width: 400 }));
  const index = (name: (typeof SHAPE_ORDER)[number]) => SHAPE_ORDER.indexOf(name);

  it('길이를 적은 칸만 판 위의 px로 바꾸고, 빠르기는 그대로 둔다', () => {
    const motions = {
      rocket: {
        values: new Float32Array([MOTION.stream, 0.1, -0.2, 0.7, MOTION.twinkle, 0.3, 1, 2]),
        frame: { center: [0, 0], squash: 1, tilt: 0, occlude: 0 },
      },
      orbit: {
        values: new Float32Array([MOTION.spin, 0.1, 0.01, 0.02, MOTION.none, 0, 0, 0]),
        frame: { center: [0, 0], squash: 0.3, tilt: 90, occlude: 0.5 },
      },
    } as const;
    const { values, frames } = placeMotions(motions, 'mobile', plates, n);
    expect(values).toHaveLength(SHAPE_ORDER.length * n * MOTION_STRIDE);

    const rocketSize = PLACEMENTS.mobile.rocket.w * 400;
    const rocket = Array.from(values.subarray(index('rocket') * n * MOTION_STRIDE).subarray(0, n * MOTION_STRIDE));
    [MOTION.stream, 0.1 * rocketSize, -0.2 * rocketSize, 0.7, MOTION.twinkle, 0.3, 1, 2].forEach((value, k) =>
      expect(rocket[k]).toBeCloseTo(value, 4),
    );

    const orbitSize = PLACEMENTS.mobile.orbit.w * 400;
    const orbit = Array.from(values.subarray(index('orbit') * n * MOTION_STRIDE).subarray(0, MOTION_STRIDE));
    [MOTION.spin, 0.1, 0.01 * orbitSize, 0.02 * orbitSize].forEach((value, k) =>
      expect(orbit[k]).toBeCloseTo(value, 4),
    );

    const frame = frames[index('orbit')];
    expect(frame?.[0]).toBeCloseTo(PLACEMENTS.mobile.orbit.cx * 400);
    expect(frame?.[1]).toBeCloseTo(index('orbit') * 800 + PLACEMENTS.mobile.orbit.cy * 800);
    expect(frame?.[2]).toBeCloseTo(0.3);
    expect(frame?.[3]).toBeCloseTo(Math.PI / 2);
    expect(frame?.[4]).toBeCloseTo(0.5 * orbitSize);
  });

  it('움직임이 없는 형상은 0으로 남고 틀은 돌지 않는 값이다', () => {
    const { values, frames } = placeMotions({}, 'desktop', plates, n);
    expect(values.every((value) => value === 0)).toBe(true);
    expect(frames).toHaveLength(SHAPE_ORDER.length);
    frames.forEach((frame) => expect(frame.slice(2)).toEqual([1, 0, 0]));
  });
});
