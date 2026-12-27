import { rotate } from '@/common/lib/math';
import type { Rng } from '@/common/lib/random';
import { mulberry } from '@/common/lib/random';
import { starAt } from '@/features/dot-field/lib/shapes/points';

/** 얼굴 아이콘을 그리는 칸의 한 변(SVG 단위) */
export const AVATAR_BOX = 100;
/** 점 하나의 한 변(SVG 단위) */
const DOT = 2;
/** 얼굴과 몸에 찍는 점의 수 */
const BODY_DOTS = 640;
/** 크게 놓을 때는 점을 잘게 하고 그만큼 많이 찍는다. 작은 그림을 그대로 키우면 점이 벽돌처럼 보인다. */
const FINE = { dot: 0.85, times: 4 } as const;

type Point = readonly [number, number];
type Inside = (x: number, y: number) => boolean;
/** 얼굴 옆에 덧붙이는 것(고리, 별, 달, 더듬이): 점 하나를 만든다. 자리가 가려졌으면 null. */
type Extra = { dots: number; make: (rng: Rng) => Point | null };

const circle =
  (cx: number, cy: number, r: number): Inside =>
  (x, y) =>
    Math.hypot(x - cx, y - cy) <= r;
const ellipse =
  (cx: number, cy: number, rx: number, ry: number): Inside =>
  (x, y) =>
    ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
const triangle = (a: Point, b: Point, c: Point): Inside => {
  const side = (p: Point, q: Point, x: number, y: number) => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]);
  return (x, y) => {
    const d1 = side(a, b, x, y);
    const d2 = side(b, c, x, y);
    const d3 = side(c, a, x, y);
    return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
  };
};

const HEAD = { x: 50, y: 50, r: 21 };
const inHead = circle(HEAD.x, HEAD.y, HEAD.r);
/** 두 눈: 비워 둔 작은 동그라미. 점의 크기만큼 가장자리가 메워지므로 그만큼 크게 비운다. */
const EYE = 3.2 + DOT / 2;
const inEyes: Inside = (x, y) => circle(42.5, 49, EYE)(x, y) || circle(57.5, 49, EYE)(x, y);
/** 몸: 머리 아래의 작고 둥근 어깨. 목은 비워서 머리와 떨어져 보인다. */
const inBody: Inside = (x, y) => y <= 97 && ellipse(50, 108, 27, 32)(x, y);

/** 두 점을 잇는 줄에서 half 안쪽. 모자와 머리 사이처럼 붙은 것을 갈라 보이게 비우는 데 쓴다. */
const along = (a: Point, b: Point, half: number): Inside => {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const length = dx * dx + dy * dy;
  return (x, y) => {
    const t = Math.min(Math.max(((x - a[0]) * dx + (y - a[1]) * dy) / length, 0), 1);
    return Math.hypot(x - (a[0] + dx * t), y - (a[1] + dy * t)) <= half;
  };
};

const star = (x: number, y: number, r: number, tilt: number): Extra => ({ dots: 30, make: starAt(x, y, r, tilt) });

/** 머리를 두른 고리(토성처럼). 머리 뒤로 지나가는 쪽은 가려서 앞뒤가 읽힌다. */
const ring: Extra = {
  dots: 110,
  make: (rng) => {
    const phi = rng() * Math.PI * 2;
    const [dx, dy] = rotate(34 * Math.cos(phi), 9 * Math.sin(phi), -20);
    const x = HEAD.x + dx;
    const y = HEAD.y + 1 + dy;
    return Math.sin(phi) < 0 && inHead(x, y) ? null : [x, y];
  },
};

/** 초승달: 원에서 비켜난 원을 베어 낸다. */
const moon = (cx: number, cy: number, r: number): Extra => ({
  dots: 46,
  make: (rng) => {
    const radius = r * Math.sqrt(rng());
    const angle = rng() * Math.PI * 2;
    const x = cx + radius * Math.cos(angle);
    const y = cy + radius * Math.sin(angle);
    return Math.hypot(x - (cx + r * 0.45), y - (cy - r * 0.3)) > r * 0.85 ? [x, y] : null;
  },
});

/** 더듬이의 대: 머리 꼭대기에서 위로 선 가는 줄 */
const stalk: Extra = { dots: 16, make: (rng) => [50 + (rng() - 0.5), 29 - rng() * 13] };

/**
 * 사람마다 다른 모습. 아로미(고리를 두른 곰)와 다로미(별 달린 고깔)를 닮은 둘과 그 친구들이다.
 * head는 머리에 붙는 것(귀, 모자), cut은 그 사이를 갈라 비우는 자리, extras는 옆에 덧붙이는 것이다.
 */
const VARIANTS: readonly { name: string; head: Inside; cut?: Inside; extras: readonly Extra[] }[] = [
  {
    name: '고리를 두른 곰',
    head: (x, y) => circle(33, 33, 7.5)(x, y) || circle(67, 33, 7.5)(x, y),
    extras: [ring],
  },
  {
    name: '별 달린 고깔',
    head: triangle([58, 9], [27, 41], [73, 33]),
    cut: along([27, 41], [73, 33], 1.9),
    extras: [star(59, 7, 6, 14)],
  },
  {
    name: '고양이',
    head: (x, y) => triangle([31, 41], [33, 19], [47, 31])(x, y) || triangle([69, 41], [67, 19], [53, 31])(x, y),
    extras: [star(86, 30, 6, 20)],
  },
  {
    name: '더듬이와 달',
    head: circle(50, 12, 4.6),
    extras: [stalk, moon(84, 28, 8.5)],
  },
  {
    name: '토끼',
    head: (x, y) => ellipse(41, 18, 5, 14)(x, y) || ellipse(59, 18, 5, 14)(x, y),
    extras: [star(15, 36, 6, 8)],
  },
];

export const AVATAR_VARIANTS = VARIANTS.length;

/** 글자에서 시드를 만든다. 같은 글자는 늘 같은 수가 된다. */
export function seedOf(text: string): number {
  let seed = 7;
  for (const char of text) {
    seed = (Math.imul(seed, 31) + (char.codePointAt(0) ?? 0)) >>> 0;
  }
  return seed;
}

/**
 * 이름을 가린 후기에 붙이는 익명 얼굴: 점으로 찍은 둥근 머리(두 눈은 비운다)와 작은 어깨.
 * 실제 사람의 사진이나 생김새를 쓰지 않는다. 사람마다 귀·모자·고리 같은 꾸밈(variant)이 다르다.
 * 왼쪽 위에서 빛을 받는 것처럼 그쪽이 더 빽빽하다. 점 [x, y, ...]를 AVATAR_BOX 칸 안의 좌표로 준다.
 */
export function avatarDots(seed: number, variant: number, times = 1): number[] {
  const rng = mulberry(seed);
  const look = VARIANTS[variant % VARIANTS.length];
  const points: number[] = [];
  if (!look) {
    return points;
  }
  const inside: Inside = (x, y) =>
    !inEyes(x, y) && !look.cut?.(x, y) && (inHead(x, y) || inBody(x, y) || look.head(x, y));

  while (points.length < BODY_DOTS * times * 2) {
    const x = rng() * AVATAR_BOX;
    const y = rng() * AVATAR_BOX;
    if (inside(x, y) && rng() < 0.5 + 0.5 * (0.5 - (x + y - AVATAR_BOX) / 160)) {
      points.push(x, y);
    }
  }
  look.extras.forEach((extra) => {
    for (let made = 0; made < extra.dots * times;) {
      const point = extra.make(rng);
      if (point) {
        points.push(point[0], point[1]);
        made++;
      }
    }
  });
  return points;
}

/** 넓은 화면에 크게 놓는 얼굴. 같은 모습을 잔 점으로 더 촘촘히 찍는다. */
export const fineAvatarPath = (seed: number, variant: number): string =>
  squares(avatarDots(seed, variant, FINE.times), FINE.dot);

/** 점들을 작은 네모로 이어 붙인 SVG path. 점이 수백 개라 요소 하나로 그린다. */
export function avatarPath(seed: number, variant: number): string {
  return squares(avatarDots(seed, variant), DOT);
}

function squares(points: readonly number[], dot: number): string {
  let path = '';
  for (let k = 0; k < points.length; k += 2) {
    const x = ((points[k] ?? 0) - dot / 2).toFixed(1);
    const y = ((points[k + 1] ?? 0) - dot / 2).toFixed(1);
    path += `M${x} ${y}h${dot}v${dot}h-${dot}z`;
  }
  return path;
}
