import { TAU } from '@/common/lib/math';
import type { Rng } from '@/common/lib/random';

import { fill } from './points';

/** 7 reviews: 큰 따옴표 한 쌍. 채운 원과, 거기서 위로 휘며 가늘어지는 꼬리. */
export function buildQuote(n: number, rng: Rng): Float32Array {
  const out = new Float32Array(n * 2);
  const marks = [-0.17, 0.17];
  const perMark = n >> 1;
  const ballShare = 0.55;
  let next = 0;
  marks.forEach((cx, index) => {
    const count = index === marks.length - 1 ? n - next : perMark;
    const nBall = Math.round(count * ballShare);
    next = fill(
      out,
      next,
      nBall,
      (r) => {
        const radius = 0.085 * Math.sqrt(r());
        const phi = r() * TAU;
        return [cx + radius * Math.cos(phi), radius * Math.sin(phi)];
      },
      rng,
    );
    next = fill(
      out,
      next,
      count - nBall,
      (r) => {
        const u = 1 - Math.sqrt(1 - r());
        const u1 = 1 - u;
        // 원 왼쪽 위에서 시작해 위로 오르다 오른쪽으로 꺾이는 곡선
        const px = u1 * u1 * -0.07 + 2 * u1 * u * -0.115 + u * u * 0.05;
        const py = u1 * u1 * -0.03 + 2 * u1 * u * -0.15 + u * u * -0.2;
        const dx = 2 * u1 * (-0.115 + 0.07) + 2 * u * (0.05 + 0.115);
        const dy = 2 * u1 * (-0.15 + 0.03) + 2 * u * (-0.2 + 0.15);
        const length = Math.hypot(dx, dy) || 1;
        const half = 0.075 * (1 - u) + 0.003;
        const side = (r() * 2 - 1) * half;
        return [cx + px + (-dy / length) * side, py + (dx / length) * side];
      },
      rng,
    );
  });
  return out;
}
