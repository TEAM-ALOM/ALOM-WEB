import { mulberry } from '@/common/lib/random';

import type { ShapeName, Viewport } from './config';
import { FIELD_DRIFT, FIELD_SEED, SHAPE_ORDER } from './config';
import { driftField, placeField } from './field';
import type { ShapeMotions } from './motion';
import { MOTION, MOTION_STRIDE, STILL_FRAME } from './motion';
import type { ShapeSet } from './shapes';
import { HERO_SPARKLES } from './shapes';

/**
 * 판 하나 안에서 형상의 자리. 가운데(cx, cy)는 판 폭·높이에 대한 비율, w는 판 폭에 대한 형상 폭의 비율.
 * 판이 그림 자리를 따로 알려 주면(PlateRect.room) cy 대신 그 자리의 한가운데에 놓인다.
 * dot은 점 크기의 배율(기본 1)이다. 좁은 자리에 점이 몰려 하얗게 뭉치는 형상은 점을 잘게 한다.
 */
interface Placement {
  cx: number;
  cy: number;
  w: number;
  dot?: number;
  /** 형상의 높이 ÷ 폭(기본 1). 그림 자리에 맞춰 줄일 때 높이를 이것으로 센다. */
  tall?: number;
}

/** 판 사각형(문서 기준 CSS px). */
export interface PlateRect {
  top: number;
  height: number;
  width: number;
  /**
   * 그림이 들어갈 세로 자리. 판이 비워 둔 곳을 [data-dot-room]으로 알려 줄 때만 있다.
   * 판 높이의 비율로만 놓으면, 화면이 낮을 때(카톡 같은 앱 안 브라우저) 내용이 판을 거의 다 차지해 그림이 글자 위에 겹친다.
   */
  room?: { top: number; height: number };
}

/** 자리가 정해진 판에서 그림이 자리 높이를 차지하는 몫의 상한 */
const ROOM_FILL = 0.92;

/**
 * 판 위에서 형상의 가운데(문서 기준 CSS px)와 크기(px).
 * 판이 자리를 알려 주면 그 한가운데에 놓고, 자리 높이를 넘지 않게 줄인다.
 */
function spotOf(placement: Placement, plate: PlateRect): { x: number; y: number; size: number } {
  const x = placement.cx * plate.width;
  const size = placement.w * plate.width;
  if (!plate.room) {
    return { x, y: plate.top + placement.cy * plate.height, size };
  }
  return {
    x,
    y: plate.room.top + plate.room.height / 2,
    size: Math.min(size, (plate.room.height * ROOM_FILL) / (placement.tall ?? 1)),
  };
}

export const PLACEMENTS: Record<Viewport, Record<ShapeName, Placement>> = {
  mobile: {
    // 화면보다 크게 놓아 고리 양 끝이 화면 밖으로 나가고, 위쪽 끝은 제목 글자 뒤로 지나간다(넓은 화면과 같은 짜임).
    // 가운데의 별과 고리 두 겹은 화면 안에 남아야 로고로 읽힌다: 두 배로 키웠을 때는 비스듬한 줄무늬로 읽혔고,
    // 화면 안에 다 넣었을 때(1.14)는 글자 사이에 낀 작은 그림이 됐다. 자리는 판이 알려 준다.
    logo: { cx: 0.5, cy: 0.47, w: 1.46, tall: 0.634 },
    orbit: { cx: 0.5, cy: 0.475, w: 1.65 },
    pair: { cx: 0.5, cy: 0.64, w: 0.96 },
    // 기록이 있는 판 셋: 설명과 기록 한 줄 아래의 빈자리 한가운데에 놓는다.
    galaxy: { cx: 0.5, cy: 0.72, w: 0.92 },
    // 로켓은 기록 한 줄 아래 빈자리의 한가운데에 놓인다. 자리는 판이 알려 준다(Activity.narrowOneLine).
    // tall: 머리 끝부터 불꽃이 짙은 데까지의 높이. 화면이 낮으면 이 높이가 자리에 들어오게 줄어든다.
    rocket: { cx: 0.5, cy: 0.68, w: 0.9, tall: 0.8 },
    camp: { cx: 0.5, cy: 0.72, w: 0.9 },
    quote: { cx: 0.3, cy: 0.2, w: 0.7 },
    planet: { cx: 0.52, cy: 0.8, w: 0.8 },
    star: { cx: 0.5, cy: 0.33, w: 0.74 },
  },
  desktop: {
    logo: { cx: 0.46, cy: 0.5, w: 0.94 },
    orbit: { cx: 0.5, cy: 0.52, w: 0.56 },
    pair: { cx: 0.6, cy: 0.5, w: 0.4, dot: 0.72 },
    galaxy: { cx: 0.6, cy: 0.5, w: 0.4 },
    rocket: { cx: 0.6, cy: 0.5, w: 0.4 },
    camp: { cx: 0.6, cy: 0.5, w: 0.4 },
    quote: { cx: 0.2, cy: 0.22, w: 0.34 },
    planet: { cx: 0.7, cy: 0.5, w: 0.4 },
    star: { cx: 0.5, cy: 0.33, w: 0.24 },
  },
};

/** 형상 하나(단위 좌표)를 판 위의 문서 좌표(CSS px)로 옮겨 out에 쓴다. */
export function placeShape(
  unit: Float32Array,
  placement: Placement,
  plate: PlateRect,
  out: Float32Array,
  offset: number,
): void {
  const { x: originX, y: originY, size } = spotOf(placement, plate);
  const count = unit.length / 2;
  for (let k = 0; k < count; k++) {
    out[(offset + k) * 2] = originX + (unit[k * 2] ?? 0) * size;
    out[(offset + k) * 2 + 1] = originY + (unit[k * 2 + 1] ?? 0) * size;
  }
}

/**
 * 모든 판의 점 좌표를 버퍼 하나에 판 순서대로 쓴다. 판 i의 점은 [i * n * 2, (i + 1) * n * 2)에 있다.
 * 형상의 점이 n보다 적으면 남는 자리는 배경(흩어진 별)으로 채운다. 배경은 문서가 아니라 화면(screen, CSS px)에 놓인다:
 * 스크롤해도 화면에 머물고, 별마다 제자리(첫 판의 자리) 둘레에서만 판마다 조금씩 다른 곳에 놓인다.
 * plates와 SHAPE_ORDER의 길이가 다르면 짧은 쪽까지만 쓴다.
 */
export function placeAll(
  shapes: ShapeSet,
  viewport: Viewport,
  plates: readonly PlateRect[],
  n: number,
  screen: { width: number; height: number },
): Float32Array {
  const count = Math.min(plates.length, SHAPE_ORDER.length);
  const out = new Float32Array(count * n * 2);
  for (let i = 0; i < count; i++) {
    const name = SHAPE_ORDER[i];
    const plate = plates[i];
    if (!name || !plate) {
      continue;
    }
    const shapeCount = shapes[name].length / 2;
    placeShape(shapes[name], PLACEMENTS[viewport][name], plate, out, i * n);
    if (shapeCount >= n) {
      continue;
    }
    const fieldCount = n - shapeCount;
    const rng = mulberry(FIELD_SEED + i);
    if (i === 0) {
      placeField({ top: 0, ...screen }, rng, out, shapeCount, fieldCount);
    } else {
      const reach = FIELD_DRIFT * Math.min(screen.width, screen.height);
      driftField(out, shapeCount, screen, reach, rng, out, i * n + shapeCount, fieldCount);
    }
  }
  return out;
}

/** 판 하나의 도는 틀을 셰이더에 넘기는 꼴: [가운데 x, 가운데 y(문서 기준 CSS px), 눌린 비율, 기울기(rad), 가리는 반지름(px)] */
export type PlateMotionFrame = readonly [number, number, number, number, number];

/**
 * 모든 판의 움직임을 버퍼 하나에 판 순서대로 쓴다(placeAll과 같은 차례, 점마다 MOTION_STRIDE칸).
 * 형상 좌표로 적힌 길이(흘러가는 거리, 오가는 폭)는 판 위의 px로 바꾼다. 움직임이 없는 형상과 배경의 별은 0으로 남는다.
 */
export function placeMotions(
  motions: ShapeMotions,
  viewport: Viewport,
  plates: readonly PlateRect[],
  n: number,
): { values: Float32Array; frames: PlateMotionFrame[] } {
  const count = Math.min(plates.length, SHAPE_ORDER.length);
  const values = new Float32Array(count * n * MOTION_STRIDE);
  const frames: PlateMotionFrame[] = [];
  for (let i = 0; i < count; i++) {
    const name = SHAPE_ORDER[i];
    const plate = plates[i];
    const motion = name ? motions[name] : undefined;
    const place = name ? PLACEMENTS[viewport][name] : undefined;
    const frame = motion?.frame ?? STILL_FRAME;
    const spot = place && plate ? spotOf(place, plate) : { x: 0, y: 0, size: 0 };
    const { size } = spot;
    frames.push([
      spot.x + frame.center[0] * size,
      spot.y + frame.center[1] * size,
      frame.squash,
      (frame.tilt * Math.PI) / 180,
      frame.occlude * size,
    ]);
    if (!motion) {
      continue;
    }
    const offset = i * n * MOTION_STRIDE;
    values.set(motion.values, offset);
    for (let k = 0; k < motion.values.length; k += MOTION_STRIDE) {
      const kind = motion.values[k];
      // 길이를 적은 칸만 px로 바꾼다: 흐르기·오가기는 a와 b, 돌기와 자전은 b와 c다.
      const first =
        kind === MOTION.spin || kind === MOTION.globe ? 2 : kind === MOTION.stream || kind === MOTION.sway ? 1 : 0;
      if (first > 0) {
        values[offset + k + first] = (motion.values[k + first] ?? 0) * size;
        values[offset + k + first + 1] = (motion.values[k + first + 1] ?? 0) * size;
      }
    }
  }
  return { values, frames };
}

/** 판 번호의 형상에 쓰는 점 크기 배율. 형상이 없는 번호는 1이다. */
export function dotScaleAt(viewport: Viewport, index: number): number {
  const name = SHAPE_ORDER[index];
  return name ? (PLACEMENTS[viewport][name].dot ?? 1) : 1;
}

/** 첫 판의 네 갈래 별이 놓인 자리 [x, y, 반지름](문서 기준 CSS px). 통째로 움직일 때 중심으로 쓴다. */
export function heroSparkles(viewport: Viewport, plate: PlateRect): [number, number, number][] {
  const { x, y, size } = spotOf(PLACEMENTS[viewport].logo, plate);
  return HERO_SPARKLES[viewport].map((sparkle) => [
    x + sparkle.at[0] * size,
    y + sparkle.at[1] * size,
    sparkle.radius * size,
  ]);
}
