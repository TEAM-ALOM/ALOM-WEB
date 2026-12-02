import { mulberry } from '@/features/dot-field/lib/random';

/** 공유 이미지에 쓰는 색. globals.css의 @theme와 같은 값이다(이미지 생성기는 CSS 변수를 읽지 못한다). */
export const SHARE_COLORS = { paper: '#000000', ink: '#edebe6', dim: '#8c8a85' } as const;

/** 공유 미리보기 이미지의 표준 크기(px). 카카오톡·인스타그램·X가 모두 이 비율을 쓴다. */
export const SHARE_SIZE = { width: 1200, height: 630 } as const;

/** width × height 안에 고르게 흩은 점 count개 [x0, y0, ...]. 시드가 같으면 같은 자리다. */
export function scatterPoints(count: number, width: number, height: number, seed: number): Float32Array {
  const rng = mulberry(seed);
  const out = new Float32Array(count * 2);
  for (let k = 0; k < count; k++) {
    out[k * 2] = rng() * width;
    out[k * 2 + 1] = rng() * height;
  }
  return out;
}

/** 단위 좌표(가로 1, 중심 (0, 0))의 점들을 (cx, cy)를 중심으로 scale배 해서 옮긴다. */
export function placePoints(unit: Float32Array, cx: number, cy: number, scale: number): Float32Array {
  return unit.map((value, i) => (i % 2 === 0 ? cx : cy) + value * scale);
}

/**
 * 점들을 한 변이 dot인 네모로 그린 SVG 문자열. 사이트의 점 그림과 같은 모습을 정지 이미지로 옮긴다.
 * 점이 수천 개라 요소를 하나씩 만들지 않고 path 하나에 모은다.
 */
export function dotsSvg(points: ArrayLike<number>, width: number, height: number, dot: number): string {
  const half = dot / 2;
  let path = '';
  for (let i = 0; i + 1 < points.length; i += 2) {
    const x = ((points[i] ?? 0) - half).toFixed(1);
    const y = ((points[i + 1] ?? 0) - half).toFixed(1);
    path += `M${x} ${y}h${dot}v${dot}h${-dot}z`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><path fill="${SHARE_COLORS.ink}" d="${path}"/></svg>`;
}
