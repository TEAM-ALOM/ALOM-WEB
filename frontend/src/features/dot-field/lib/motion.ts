import type { ShapeName } from './config';
import type { Point } from './shapes/points';

/**
 * 다 모인 형상이 제자리에서 보이는 움직임. 점마다 네 칸 [종류, a, b, c]를 두고 셰이더가 시간에 따라 자리를 옮긴다.
 * 형상의 모양은 그대로 두고 그 안에서만 움직인다: 은하는 돌고, 고리는 흐르고, 불꽃은 뿜어 나가고, 작은 별은 깜박인다.
 * 값은 형상 좌표(가로 1 단위)로 적고, 판에 놓을 때(placeMotions) 길이인 칸만 px로 바꾼다.
 */
export const MOTION_STRIDE = 4;

export const MOTION = {
  none: 0,
  /**
   * 틀(MotionFrame)의 가운데 둘레를 돈다. a: 각속도(rad/s). 눌려 기운 원반 위에서 돌기 때문에 모양이 유지된다.
   * (b, c): 기울이기 전 좌표에서 궤도 선을 벗어난 거리. 이만큼은 돌리지 않고 그대로 들고 간다.
   */
  spin: 1,
  /** (a, b)만큼 흘러가며 옅어지고 처음으로 돌아오기를 되풀이한다. c: 1초에 도는 횟수 */
  stream: 2,
  /** 묶음 전체가 (a, b)만큼 함께 오간다. c: 빠르기(rad/s) */
  sway: 3,
  /** 점 크기가 커졌다 작아진다. a: 폭, b: 어긋남(rad), c: 빠르기(rad/s) */
  twinkle: 4,
  /** 묶음이 틀의 가운데 둘레로 좌우로 돌며 커졌다 작아진다(첫 판의 네 갈래 별과 같은 움직임). a: 도는 폭(rad), b: 커지는 폭, c: 빠르기(rad/s) */
  swing: 5,
  /**
   * 공처럼 자전하며 빛을 받는다. 점은 공의 겉면에 있고, 뒤로 돌아간 점은 가린다. a: 각속도(rad/s), b: 보는 쪽으로 나온 깊이(형상 좌표, 뒤쪽은 -)
   * 자전축의 기울기는 틀(MotionFrame)의 고리와 같다. 그래서 고리는 늘 적도를 두른다.
   */
  globe: 6,
} as const;

/** 도는 움직임의 틀: 가운데, 세로로 눌린 비율, 기울기(도), 뒤로 돌아간 점을 가리는 몸의 반지름(0이면 가리지 않는다). */
export interface MotionFrame {
  center: Point;
  squash: number;
  tilt: number;
  occlude: number;
}

export interface ShapeMotion {
  /** 점마다 MOTION_STRIDE칸 */
  values: Float32Array;
  frame: MotionFrame;
}

export type ShapeMotions = Partial<Record<ShapeName, ShapeMotion>>;

export const STILL_FRAME: MotionFrame = { center: [0, 0], squash: 1, tilt: 0, occlude: 0 };

/** [from, to) 번째 점에 움직임을 적는다. write는 점 번호를 받아 [종류, a, b, c]를 돌려준다. */
export function writeMotion(
  values: Float32Array,
  from: number,
  to: number,
  write: (index: number) => readonly [number, number, number, number],
): void {
  for (let k = from; k < to; k++) {
    values.set(write(k), k * MOTION_STRIDE);
  }
}
