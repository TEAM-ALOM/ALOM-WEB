export const TAU = Math.PI * 2;

export const clamp01 = (value: number): number => (value < 0 ? 0 : value > 1 ? 1 : value);

/** 점 (x, y)를 원점 둘레로 deg도 돌린다. */
export function rotate(x: number, y: number, deg: number): [number, number] {
  const rad = (deg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return [x * cos - y * sin, x * sin + y * cos];
}

/** 빠르게 출발해 천천히 멈춘다(3차). */
export const easeOutCubic = (t: number): number => 1 - (1 - t) ** 3;
