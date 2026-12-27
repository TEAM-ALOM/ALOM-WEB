import { rotate, TAU } from '@/common/lib/math';
import type { Rng } from '@/common/lib/random';
import { gauss, mulberry } from '@/common/lib/random';

import type { EmblemName } from './config';
import { EMBLEM_FILL, EMBLEM_HALO_SHARE, FIELD_SEED } from './config';
import { placeField } from './field';
import { buildPlanetStill, PLANET_STILL_REACH } from './shapes/planet';
import type { Point, PointMaker } from './shapes/points';
import { DEG, fill, starAt } from './shapes/points';

/**
 * 반 상세 페이지의 엠블럼. 공식 상표는 베끼지 않고 우리가 그린 기호를 점으로 찍는다.
 * 좌표는 shapes/의 형상과 같다: 가로 1 단위, 가운데 (0, 0), y는 아래가 +, 전부 [-0.5, 0.5] 안.
 * 모양은 선분·호·원판·네 갈래 별 같은 부품(Part)을 넓이에 비례해 점을 나눠 조립한다.
 */
interface Part {
  /** 점을 나누는 비중. 부품의 넓이에 비례하게 잡아 점의 빽빽함을 고르게 한다. */
  area: number;
  make: PointMaker;
}

interface Dash {
  period: number;
  on: number;
}

type Width = number | ((u: number) => number);

const HALO_SPREAD = 0.026;
const HALO_LIMIT = 0.55;
const DASH: Dash = { period: 0.05, on: 0.55 };

/** 두께 width인 선분. dash가 있으면 점선. */
function segment(a: Point, b: Point, width: number, dash?: Dash): Part {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const nx = -(b[1] - a[1]) / length;
  const ny = (b[0] - a[0]) / length;
  return {
    area: length * width * (dash?.on ?? 1),
    make: (r) => {
      let s = r();
      while (dash && ((s * length) / dash.period) % 1 > dash.on) {
        s = r();
      }
      const offset = (r() - 0.5) * width;
      return [a[0] + (b[0] - a[0]) * s + nx * offset, a[1] + (b[1] - a[1]) * s + ny * offset];
    },
  };
}

const polyline = (points: readonly Point[], width: number): Part[] =>
  points.slice(1).map((point, index) => segment(points[index] ?? point, point, width));

/** 타원 호(각도는 도, y 아래가 +). 두께가 u(0..1)에 따라 달라질 수 있다. 가늘수록 점이 드물어지지 않게 걸러 낸다. */
function arc(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  fromDeg: number,
  toDeg: number,
  width: Width,
  tilt = 0,
): Part {
  const widthAt = typeof width === 'number' ? () => width : width;
  const samples = Array.from({ length: 17 }, (_, i) => widthAt(i / 16));
  const widest = Math.max(...samples);
  const mean = samples.reduce((sum, value) => sum + value, 0) / samples.length;
  const length = Math.abs(toDeg - fromDeg) * DEG * ((rx + ry) / 2);
  return {
    area: length * mean,
    make: (r) => {
      for (;;) {
        const u = r();
        if (r() * widest > widthAt(u)) {
          continue;
        }
        const phi = (fromDeg + (toDeg - fromDeg) * u) * DEG;
        const offset = (r() - 0.5) * widthAt(u);
        const [x, y] = rotate((rx + offset) * Math.cos(phi), (ry + offset) * Math.sin(phi), tilt);
        return [cx + x, cy + y];
      }
    },
  };
}

const ring = (cx: number, cy: number, rx: number, ry: number, width: number, tilt = 0): Part =>
  arc(cx, cy, rx, ry, 0, 360, width, tilt);

function disc(cx: number, cy: number, radius: number): Part {
  return {
    area: Math.PI * radius * radius,
    make: (r) => {
      const d = radius * Math.sqrt(r());
      const phi = r() * TAU;
      return [cx + d * Math.cos(phi), cy + d * Math.sin(phi)];
    },
  };
}

function rect(cx: number, cy: number, w: number, h: number): Part {
  return { area: w * h, make: (r) => [cx + (r() - 0.5) * w, cy + (r() - 0.5) * h] };
}

function frame(cx: number, cy: number, size: number, thick: number): Part[] {
  const h = size / 2;
  return [
    segment([cx - h, cy - h], [cx + h, cy - h], thick),
    segment([cx - h, cy + h], [cx + h, cy + h], thick),
    segment([cx - h, cy - h], [cx - h, cy + h], thick),
    segment([cx + h, cy - h], [cx + h, cy + h], thick),
  ];
}

/** 네 갈래 별. 반지름 radius에서 astroid 넓이는 약 1.178 r². */
const star = (cx: number, cy: number, radius: number, tilt = 0): Part => ({
  area: 1.178 * radius * radius,
  make: starAt(cx, cy, radius, tilt),
});

/** 가우시안 무리. limit 표준편차를 넘는 점은 다시 뽑는다. weight는 점 몫을 직접 정한다. */
function cluster(cx: number, cy: number, sigma: number, weight: number, limit = 2.2): Part {
  return {
    area: weight,
    make: (r) => {
      for (;;) {
        const x = gauss(r);
        const y = gauss(r);
        if (Math.hypot(x, y) <= limit) {
          return [cx + x * sigma, cy + y * sigma];
        }
      }
    },
  };
}

const at = (x: number, y: number, r: number, deg: number): Point => [
  x + r * Math.cos(deg * DEG),
  y + r * Math.sin(deg * DEG),
];

/** c: 굵은 글자 C(45°~315°)와 오른쪽 아래의 작은 네모(커서). 점 94 / 6. */
const partsC = (): Part[] => [arc(-0.04, 0, 0.34, 0.34, 45, 315, 0.15), rect(0.36, 0.32, 0.11, 0.11)];

/** advanced-c: 왼쪽 위의 별표 *(굵은 선분 셋)에서 오른쪽 아래의 빈 네모(메모리 칸)로 가는 화살표. */
function partsAdvancedC(): Part[] {
  const center: Point = [-0.25, -0.22];
  const spokes = [90, 30, 150].map((deg) =>
    segment(at(center[0], center[1], -0.17, deg), at(center[0], center[1], 0.17, deg), 0.06),
  );
  const tip: Point = [0.08, 0.08];
  const back = (deg: number): Point => {
    const [dx, dy] = rotate(-0.07, -0.07, deg);
    return [tip[0] + dx, tip[1] + dy];
  };
  return [
    ...spokes,
    ...frame(0.26, 0.26, 0.3, 0.04),
    segment([-0.09, -0.09], tip, 0.035),
    segment(tip, back(35), 0.035),
    segment(tip, back(-35), 0.035),
  ];
}

/** 가운데 (cx, cy), 크기 w × h, 모서리 반지름 radius인 둥근 사각형 안인지. */
function inRound(x: number, y: number, cx: number, cy: number, w: number, h: number, radius: number): boolean {
  const dx = Math.abs(x - cx) - (w / 2 - radius);
  const dy = Math.abs(y - cy) - (h / 2 - radius);
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) <= radius;
}

/** 상자 [x0, y0, x1, y1] 안에서 inside가 참인 자리만 고르게 채운다. */
function region(
  box: readonly [number, number, number, number],
  area: number,
  inside: (x: number, y: number) => boolean,
): Part {
  const [x0, y0, x1, y1] = box;
  return {
    area,
    make: (r) => {
      for (;;) {
        const x = x0 + r() * (x1 - x0);
        const y = y0 + r() * (y1 - y0);
        if (inside(x, y)) {
          return [x, y];
        }
      }
    },
  };
}

/** 두 마리 사이의 틈(한쪽 몫)과 눈 구멍의 반지름. 둘레에 흩는 먼지가 메우지 않을 만큼 넉넉히 잡는다. */
const PYTHON_GAP = 0.034;
const PYTHON_EYE = 0.058;

/** 뱀 한 마리: 위쪽 가운데의 머리 덩이와, 거기서 왼쪽으로 나와 아래로 감기는 몸. 머리에는 눈 구멍이 있다. */
function inSnake(x: number, y: number): boolean {
  if (Math.hypot(x + 0.085, y + 0.3) < PYTHON_EYE) {
    return false;
  }
  const head = inRound(x, y, 0, -0.22, 0.4, 0.4 - PYTHON_GAP * 2, 0.1);
  // 몸의 아래 절반은 다른 뱀의 머리 덩이와 닿지 않게 왼쪽 기둥에만 둔다.
  const body = inRound(x, y, -0.265, 0, 0.33, 0.4, 0.1) && !(x > -0.2 - PYTHON_GAP && y > -PYTHON_GAP);
  return head || body;
}

/** python: 서로 맞물린 뱀 두 마리. 한 마리를 반 바퀴 돌려 아래에 겹친다. */
function partsPython(): Part[] {
  return [region([-0.43, -0.42, 0.2, 0.2], 1, inSnake), region([-0.2, -0.2, 0.43, 0.42], 1, (x, y) => inSnake(-x, -y))];
}

/** algorithm: 3단 이진 트리. 노드 일곱(원판)과 그것을 잇는 가는 선. */
function partsAlgorithm(): Part[] {
  const levels: readonly (readonly Point[])[] = [
    [[0, -0.28]],
    [
      [-0.255, -0.02],
      [0.255, -0.02],
    ],
    [
      [-0.38, 0.26],
      [-0.13, 0.26],
      [0.13, 0.26],
      [0.38, 0.26],
    ],
  ];
  const radius = 0.055;
  const parts: Part[] = levels.flat().map(([x, y]) => disc(x, y, radius));
  levels.slice(0, -1).forEach((level, depth) => {
    level.forEach(([px, py], index) => {
      [index * 2, index * 2 + 1].forEach((childIndex) => {
        const child = levels[depth + 1]?.[childIndex];
        if (child) {
          const length = Math.hypot(child[0] - px, child[1] - py);
          const t = radius / length;
          parts.push(
            segment(
              [px + (child[0] - px) * t, py + (child[1] - py) * t],
              [child[0] - (child[0] - px) * t, child[1] - (child[1] - py) * t],
              0.016,
            ),
          );
        }
      });
    });
  });
  return parts;
}

/** java: 김이 나는 컵. 아래가 좁은 사다리꼴 몸통, 오른쪽 손잡이 호, 받침 선, 물결치는 김 셋. */
function partsJava(): Part[] {
  const steam = (x0: number, top: number, phase: number): Part => {
    const bottom = -0.1;
    const thick = 0.03;
    return {
      area: (bottom - top) * thick * 1.1,
      make: (r) => {
        const s = r();
        const y = bottom + (top - bottom) * s;
        return [x0 + 0.032 * Math.sin(s * TAU * 1.5 + phase) + (r() - 0.5) * thick, y];
      },
    };
  };
  return [
    segment([-0.2, -0.04], [-0.15, 0.26], 0.04),
    segment([0.2, -0.04], [0.15, 0.26], 0.04),
    segment([-0.155, 0.26], [0.155, 0.26], 0.04),
    segment([-0.215, -0.04], [0.215, -0.04], 0.04),
    arc(0.2, 0.1, 0.13, 0.1, -85, 85, 0.04),
    segment([-0.32, 0.34], [0.32, 0.34], 0.035),
    steam(-0.1, -0.36, 0),
    steam(0, -0.42, 1.6),
    steam(0.1, -0.36, 3.1),
  ];
}

/**
 * spring: 잎 한 장(Spring의 상징). 오른쪽 위로 뻗은 윤곽, 가운데 잎맥과 양쪽으로 갈라지는 곁맥 넷, 짧은 잎자루.
 * 한쪽 면에만 옅은 점을 채워 잎이 살짝 접힌 것처럼 보이게 한다. 공식 로고를 따라 그리지 않은 우리 그림이다.
 */
function partsSpring(): Part[] {
  const base: Point = [-0.27, 0.31];
  const tip: Point = [0.33, -0.37];
  const length = Math.hypot(tip[0] - base[0], tip[1] - base[1]);
  const along: Point = [(tip[0] - base[0]) / length, (tip[1] - base[1]) / length];
  const across: Point = [-along[1], along[0]];
  const halfWidth = (u: number) => 0.21 * Math.sin(Math.PI * Math.pow(u, 0.8));
  // 잎의 축은 살짝 휘어 있다. side는 축에서 옆으로 벗어난 거리다.
  const on = (u: number, side: number): Point => {
    const bend = 0.04 * Math.sin(Math.PI * u) + side;
    return [base[0] + along[0] * length * u + across[0] * bend, base[1] + along[1] * length * u + across[1] * bend];
  };
  const edge = (side: 1 | -1): Part => ({
    area: length * 1.15 * 0.03,
    make: (r) => {
      const u = r();
      return on(u, side * halfWidth(u) + (r() - 0.5) * 0.03);
    },
  });
  const shade: Part = {
    area: length * 0.21 * 0.22,
    make: (r) => {
      const u = r();
      return on(u, Math.sqrt(r()) * halfWidth(u));
    },
  };
  const veins = [0.2, 0.36, 0.52, 0.68].flatMap((u) =>
    ([1, -1] as const).map((side) => segment(on(u, 0), on(u + 0.15, side * halfWidth(u + 0.15) * 0.9), 0.013)),
  );
  return [
    edge(1),
    edge(-1),
    shade,
    ...polyline([on(0, 0), on(0.25, 0), on(0.5, 0), on(0.75, 0), on(0.97, 0)], 0.02),
    ...veins,
    segment(base, [-0.37, 0.44], 0.022),
  ];
}

/** frontend-basics: </> 왼쪽 꺾쇠, 기운 빗금, 오른쪽 꺾쇠. */
function partsFrontend(): Part[] {
  return [
    ...polyline(
      [
        [-0.2, -0.24],
        [-0.42, 0],
        [-0.2, 0.24],
      ],
      0.07,
    ),
    segment([-0.07, 0.3], [0.07, -0.3], 0.07),
    ...polyline(
      [
        [0.2, -0.24],
        [0.42, 0],
        [0.2, 0.24],
      ],
      0.07,
    ),
  ];
}

/** react: 0°/60°/120°로 돌린 얇은 타원 고리 셋과 가운데 원판. */
const partsReact = (): Part[] =>
  [0, 60, 120].map((tilt) => ring(0, 0, 0.45, 0.16, 0.018, tilt)).concat(disc(0, 0, 0.065));

/** ai-ml: 두 무리로 나뉜 산점도(왼쪽 위는 성기게, 오른쪽 아래는 빽빽하게)와 그 사이를 가르는 점선. */
const partsMl = (): Part[] => [
  cluster(-0.2, -0.15, 0.1, 0.3),
  cluster(0.2, 0.15, 0.055, 0.5),
  { ...segment([0.252, -0.336], [-0.252, 0.336], 0.012, DASH), area: 0.2 },
];

/** ai-dl: 3-5-5-2 신경망. 노드는 빽빽하게, 이웃 층을 모두 잇는 선은 아주 얇고 옅게. */
function partsDl(): Part[] {
  const sizes = [3, 5, 5, 2];
  const xs = [-0.36, -0.12, 0.12, 0.36];
  const gap = 0.15;
  const layers: Point[][] = sizes.map((count, layer) =>
    Array.from({ length: count }, (_, i): Point => [xs[layer] ?? 0, (i - (count - 1) / 2) * gap]),
  );
  const nodes = layers.flat().map(([x, y]) => ({ ...disc(x, y, 0.034), area: 0.45 / 15 }));
  const lines: Part[] = [];
  layers.slice(0, -1).forEach((layer, index) => {
    layer.forEach((from) => {
      (layers[index + 1] ?? []).forEach((to) => {
        lines.push({ ...segment(from, to, 0.005), area: 0.34 / 50 });
      });
    });
  });
  return [...nodes, ...lines];
}

/** project: 네 귀퉁이의 작은 별 넷이 점선 꼬리를 그리며 가운데의 큰 별 하나로 모인다. */
const PROJECT_CENTER_RADIUS = 0.16;
function partsProject(): Part[] {
  const corners: Point[] = [
    [-0.37, -0.37],
    [0.37, -0.37],
    [-0.37, 0.37],
    [0.37, 0.37],
  ];
  return [
    star(0, 0, PROJECT_CENTER_RADIUS),
    ...corners.map(([x, y]) => star(x, y, 0.05)),
    ...corners.map(([x, y]) => {
      const length = Math.hypot(x, y);
      const unit: Point = [x / length, y / length];
      const from: Point = [x - unit[0] * 0.08, y - unit[1] * 0.08];
      const to: Point = [unit[0] * 0.26, unit[1] * 0.26];
      return { ...segment(from, to, 0.016, { period: 0.05, on: 0.55 }), area: 0.012 };
    }),
  ];
}

const PARTS: Record<EmblemName, () => Part[]> = {
  'c': partsC,
  'advanced-c': partsAdvancedC,
  'python': partsPython,
  'algorithm': partsAlgorithm,
  'java': partsJava,
  'spring': partsSpring,
  'frontend-basics': partsFrontend,
  'react': partsReact,
  'ai-ml': partsMl,
  'ai-dl': partsDl,
  'project': partsProject,
};

/** 부품을 넓이 비중대로 나눠 n개 점으로 조립하고, 그 가운데 일부는 윤곽 둘레의 먼지로 흩는다. */
function assemble(n: number, parts: readonly Part[], rng: Rng): Float32Array {
  const out = new Float32Array(n * 2);
  const nHalo = Math.round(n * EMBLEM_HALO_SHARE);
  const nBody = n - nHalo;
  const total = parts.reduce((sum, part) => sum + part.area, 0);
  let next = 0;
  parts.forEach((part, index) => {
    const left = nBody - next;
    const count = index === parts.length - 1 ? left : Math.min(left, Math.round((nBody * part.area) / total));
    next = fill(out, next, count, part.make, rng);
  });
  const clamp = (value: number) => Math.max(-HALO_LIMIT, Math.min(HALO_LIMIT, value));
  for (let k = nBody; k < n; k++) {
    const source = Math.floor(rng() * nBody);
    out[k * 2] = clamp((out[source * 2] ?? 0) + gauss(rng) * HALO_SPREAD);
    out[k * 2 + 1] = clamp((out[source * 2 + 1] ?? 0) + gauss(rng) * HALO_SPREAD);
  }
  return out;
}

/** 엠블럼 하나의 점 좌표 [x0, y0, ...] n개. 시드가 같으면 같은 결과가 나온다. */
export function buildEmblem(name: EmblemName, n: number, seed: number): Float32Array {
  return assemble(n, PARTS[name](), mulberry(seed));
}

/**
 * 404 화면의 표시: 점으로 찍은 4, 고리 행성(0의 자리), 4. 가로 1 단위(x는 [-0.5, 0.5]), 세로는 NOT_FOUND_MARK.height 안에 든다.
 * 4는 열린 모양(기둥, 빗금, 가로대)의 선분 셋이다. 글꼴을 읽어 찍지 않으므로 글꼴이 뜨기 전에도 같은 모양이다.
 */
export const NOT_FOUND_MARK = {
  /** 표시 전체의 세로 크기(가로 = 1) */
  height: 0.44,
  /** 4 하나의 높이·폭·획 두께와, 가운데에서 떨어진 거리 */
  digit: { height: 0.36, width: 0.22, stroke: 0.03, offset: 0.375 },
  /** 행성의 고리 끝이 가운데에서 닿는 거리. 4에 닿지 않게 잡는다. */
  planetReach: 0.235,
  /** 점 가운데 행성이 쓰는 몫. 나머지를 4 둘이 반씩 나눈다. */
  planetShare: 0.44,
  /** 4의 점 가운데 획 둘레에 먼지로 흩는 몫과 그 퍼짐 */
  dustShare: 0.1,
  dustSpread: 0.012,
} as const;

function partsFour(cx: number): Part[] {
  const { height, width, stroke } = NOT_FOUND_MARK.digit;
  const top = -height / 2;
  const bottom = height / 2;
  // 기둥은 오른쪽에서 4분의 1 들어온 자리, 가로대는 위에서 3분의 2 내려온 자리.
  const stem = cx + width * 0.24;
  const bar = top + height * 0.68;
  const left = cx - width / 2;
  return [
    segment([stem, top], [stem, bottom], stroke),
    segment([stem, top], [left, bar], stroke),
    segment([left, bar], [cx + width / 2, bar], stroke),
  ];
}

/** 404 표시의 점 좌표 [x0, y0, ...] n개. 시드가 같으면 같은 결과가 나온다. */
export function buildNotFoundMark(n: number, seed: number): Float32Array {
  const { digit, planetReach, planetShare, dustShare, dustSpread } = NOT_FOUND_MARK;
  const rng = mulberry(seed);
  const out = new Float32Array(n * 2);
  const nPlanet = Math.round(n * planetShare);
  const scale = planetReach / PLANET_STILL_REACH;
  buildPlanetStill(nPlanet, seed).forEach((value, index) => (out[index] = value * scale));
  const nFirst = Math.round((n - nPlanet) / 2);
  [
    { cx: -digit.offset, start: nPlanet, count: nFirst },
    { cx: digit.offset, start: nPlanet + nFirst, count: n - nPlanet - nFirst },
  ].forEach(({ cx, start, count }) => {
    const parts = partsFour(cx);
    const total = parts.reduce((sum, part) => sum + part.area, 0);
    const nDust = Math.round(count * dustShare);
    let next = start;
    parts.forEach((part, index) => {
      const left = start + count - next;
      const share = index === parts.length - 1 ? left : Math.min(left, Math.round((count * part.area) / total));
      next = fill(out, next, share, part.make, rng);
    });
    // 획 위의 점 일부를 둘레로 조금 밀어 먼지로 만든다. 인쇄한 글자처럼 딱 잘린 가장자리가 되지 않는다.
    for (let k = 0; k < nDust; k++) {
      const at = (start + Math.floor(rng() * count)) * 2;
      out[at] = (out[at] ?? 0) + gauss(rng) * dustSpread;
      out[at + 1] = (out[at + 1] ?? 0) + gauss(rng) * dustSpread;
    }
  });
  return out;
}

/** 통째로 돌며 커졌다 작아지는 네 갈래 별(단위 좌표). 큰 별 하나에만 쓴다. */
const EMBLEM_SPARKLES: Partial<Record<EmblemName, readonly { at: Point; radius: number }[]>> = {
  project: [{ at: [0, 0], radius: PROJECT_CENTER_RADIUS }],
};

interface EmblemLayout {
  /** 같은 판 둘(from = to)을 이어 붙인 점 좌표(캔버스 안의 CSS px). */
  positions: Float32Array;
  /** 이 번호부터는 캔버스 전체에 흩어져 떠도는 별 */
  fieldStart: number;
  sparkles: [number, number, number][];
}

/**
 * 형상을 width × height(CSS px) 캔버스의 한가운데에 놓는다. 점 가운데 fieldShare만큼은 형상 대신 캔버스 전체에 흩는다.
 * 렌더러가 판을 둘 요구해서 같은 판을 두 번 넣는다(t = 0이면 첫 판만 보인다).
 */
export function layoutEmblem(
  name: EmblemName,
  width: number,
  height: number,
  count: number,
  fieldShare: number,
  seed: number,
): EmblemLayout {
  const fieldCount = Math.round(count * fieldShare);
  const fieldStart = count - fieldCount;
  const unit = buildEmblem(name, fieldStart, seed);
  const size = Math.min(width, height) * EMBLEM_FILL;
  const out = new Float32Array(count * 4);
  for (let k = 0; k < fieldStart; k++) {
    out[k * 2] = width / 2 + (unit[k * 2] ?? 0) * size;
    out[k * 2 + 1] = height / 2 + (unit[k * 2 + 1] ?? 0) * size;
  }
  placeField({ top: 0, height, width }, mulberry(FIELD_SEED), out, fieldStart, fieldCount);
  out.copyWithin(count * 2, 0, count * 2);
  return {
    positions: out,
    fieldStart,
    sparkles: (EMBLEM_SPARKLES[name] ?? []).map(({ at: [x, y], radius }) => [
      width / 2 + x * size,
      height / 2 + y * size,
      radius * size,
    ]),
  };
}
