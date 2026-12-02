import type { DensityMapName, ShapeName, Viewport } from './config';
import { SHAPE_ORDER } from './config';
import type { SampledMap } from './density';
import { sampleDensityMap } from './density';
import { rotate, TAU } from './math';
import type { Rng } from './random';
import { gauss, mulberry } from './random';

/** 점 좌표 [x0, y0, x1, y1, ...]. 가로 1 단위, 가운데 (0, 0), y는 아래가 +. */
export type ShapeSet = Record<ShapeName, Float32Array>;
export type Point = readonly [number, number];
type PointMaker = (rng: Rng) => Point;

/** 목록의 앞에서부터 count개를 maker로 채운다. 채운 뒤의 다음 자리를 돌려준다. */
function fill(out: Float32Array, start: number, count: number, maker: PointMaker, rng: Rng): number {
  for (let k = 0; k < count; k++) {
    const [x, y] = maker(rng);
    out[(start + k) * 2] = x;
    out[(start + k) * 2 + 1] = y;
  }
  return start + count;
}

/** 네 갈래 별(astroid)의 안쪽에서 고르게 뽑은 점. 반지름 1. */
function astroidPoint(rng: Rng): Point {
  for (;;) {
    const u = rng() * 2 - 1;
    const v = rng() * 2 - 1;
    if (Math.pow(Math.abs(u), 2 / 3) + Math.pow(Math.abs(v), 2 / 3) <= 1) {
      return [u, v];
    }
  }
}

const starAt =
  (cx: number, cy: number, radius: number, tilt = 12): PointMaker =>
  (rng) => {
    const [u, v] = astroidPoint(rng);
    const [x, y] = rotate(u * radius, v * radius, tilt);
    return [cx + x, cy + y];
  };

const dustAround =
  (spreadX: number, spreadY = spreadX): PointMaker =>
  (rng) => [gauss(rng) * spreadX, gauss(rng) * spreadY];

/** 기울어진 타원 위의 점. phi는 라디안. */
function ellipseAt(
  cx: number,
  cy: number,
  a: number,
  b: number,
  tilt: number,
  phi: number,
  thick: number,
  rng: Rng,
): Point {
  const [x, y] = rotate(a * Math.cos(phi) + gauss(rng) * thick, b * Math.sin(phi) + gauss(rng) * thick, tilt);
  return [cx + x, cy + y];
}

const DEG = Math.PI / 180;

/** 1 hero: 크롬 로고 */
function buildLogo(n: number, map: SampledMap, rng: Rng): Float32Array {
  const out = new Float32Array(n * 2);
  sampleDensityMap(map, n, rng, out, 0, 1, 0, 0);
  return out;
}

/** 2 curriculum: 기울어진 궤도와 네 갈래 별. 데스크톱은 초승달처럼 한쪽이 두껍다. */
function buildOrbit(n: number, wide: boolean, rng: Rng): Float32Array {
  const out = new Float32Array(n * 2);
  const nStar = Math.round(n * 0.1);
  const nStray = Math.round(n * 0.04);
  const nRing = n - nStar - nStray;
  const tilt = wide ? 50 : -50;
  for (let k = 0; k < nRing; k++) {
    const phi = (TAU * k) / nRing;
    const thick = 0.003 + (wide ? 0.02 : 0.004) * Math.pow(Math.max(0, Math.cos(phi - 0.35)), 3);
    const [x, y] = rotate(0.5 * Math.cos(phi) + gauss(rng) * thick, 0.15 * Math.sin(phi) + gauss(rng) * thick, tilt);
    out[k * 2] = x;
    out[k * 2 + 1] = y;
  }
  const next = fill(out, nRing, nStar, starAt(wide ? 0.12 : 0, wide ? -0.2 : 0, 0.085), rng);
  fill(out, next, nStray, (r) => [(r() - 0.5) * 1.1, (r() - 0.5) * 1.3], rng);
  return out;
}

/** 3 activity-1 아롬다롬: 아로미와 다로미 */
function buildPair(n: number, alomi: SampledMap, dalomi: SampledMap, rng: Rng): Float32Array {
  const out = new Float32Array(n * 2);
  const half = n >> 1;
  sampleDensityMap(alomi, half, rng, out, 0, 0.56, -0.2, -0.17);
  sampleDensityMap(dalomi, n - half, rng, out, half, 0.46, 0.25, 0.16);
  return out;
}

/** 4 activity-2 멘토멘티: 큰 별 하나, 그 둘레의 얇은 궤도 호, 호 위의 작은 별. 점 55 / 30 / 15. */
function buildMentor(n: number, rng: Rng): Float32Array {
  const out = new Float32Array(n * 2);
  const nBig = Math.round(n * 0.55);
  const nArc = Math.round(n * 0.3);
  const nSmall = n - nBig - nArc;
  const tilt = -28;
  const a = 0.47;
  const b = 0.2;
  const arcStart = 20 * DEG;
  const arcSpan = 220 * DEG;

  let next = fill(out, 0, nBig, starAt(0, 0, 0.26), rng);
  next = fill(out, next, nArc, (r) => ellipseAt(0, 0, a, b, tilt, arcStart + r() * arcSpan, 0.004, r), rng);
  const [sx, sy] = ellipseAt(0, 0, a, b, tilt, arcStart + 0.78 * arcSpan, 0, rng);
  fill(out, next, nSmall, starAt(sx, sy, 0.08, 20), rng);
  return out;
}

/** 5 activity-3 스터디: 작은 별 일곱 개와 그것을 잇는 점선. 별 60 / 선 40. */
const CONSTELLATION: readonly { at: Point; radius: number }[] = [
  { at: [-0.4, -0.2], radius: 0.05 },
  { at: [-0.14, -0.4], radius: 0.04 },
  { at: [0.12, -0.16], radius: 0.06 },
  { at: [0.4, -0.34], radius: 0.035 },
  { at: [0.32, 0.12], radius: 0.05 },
  { at: [0.04, 0.3], radius: 0.045 },
  { at: [-0.3, 0.22], radius: 0.055 },
];
/** CONSTELLATION 번호 쌍 */
const CONSTELLATION_LINKS: readonly (readonly [number, number])[] = [
  [0, 1],
  [1, 2],
  [2, 3],
  [2, 4],
  [4, 5],
  [5, 6],
];
const DASH_PERIOD = 0.045;
const DASH_ON = 0.55;

function buildStudy(n: number, rng: Rng): Float32Array {
  const out = new Float32Array(n * 2);
  const nStars = Math.round(n * 0.6);
  const nLines = n - nStars;

  // 별마다 넓이(r²)에 비례해 점을 나눈다.
  const area = CONSTELLATION.map((star) => star.radius * star.radius);
  const areaSum = area.reduce((sum, value) => sum + value, 0);
  let next = 0;
  CONSTELLATION.forEach((star, index) => {
    const isLast = index === CONSTELLATION.length - 1;
    const count = isLast ? nStars - next : Math.round((nStars * (area[index] ?? 0)) / areaSum);
    next = fill(out, next, count, starAt(star.at[0], star.at[1], star.radius, 12 + index * 9), rng);
  });

  const segments = CONSTELLATION_LINKS.map(([from, to]) => {
    const a = CONSTELLATION[from]?.at ?? [0, 0];
    const b = CONSTELLATION[to]?.at ?? [0, 0];
    return { a, b, length: Math.hypot(b[0] - a[0], b[1] - a[1]) };
  });
  const totalLength = segments.reduce((sum, segment) => sum + segment.length, 0);

  // 선분 위에서 길이에 비례해 점을 고르되 점선 모양(켜짐/꺼짐)으로 솎는다.
  fill(
    out,
    next,
    nLines,
    (r) => {
      for (;;) {
        let s = r() * totalLength;
        const segment = segments.find((candidate) => {
          if (s <= candidate.length) {
            return true;
          }
          s -= candidate.length;
          return false;
        });
        if (!segment || (s / DASH_PERIOD) % 1 > DASH_ON) {
          continue;
        }
        const t = s / segment.length;
        return [
          segment.a[0] + (segment.b[0] - segment.a[0]) * t + gauss(r) * 0.0025,
          segment.a[1] + (segment.b[1] - segment.a[1]) * t + gauss(r) * 0.0025,
        ];
      }
    },
    rng,
  );
  return out;
}

/** 6 activity-4 세미나: 왼쪽 아래의 작고 빽빽한 별에서 오른쪽 위로 퍼지는 동심 호 넷. 바깥일수록 옅다. */
function buildSeminar(n: number, rng: Rng): Float32Array {
  const out = new Float32Array(n * 2);
  const origin: Point = [-0.4, 0.38];
  const radii = [0.2, 0.4, 0.6, 0.8];
  const fade = [1, 0.7, 0.48, 0.3];
  const heading = -42 * DEG;
  const half = 50 * DEG;
  const nStar = Math.round(n * 0.12);
  const nArcs = n - nStar;

  // 호 하나의 점 수는 길이(반지름)와 옅기에 비례한다.
  const weight = radii.map((radius, i) => radius * (fade[i] ?? 1));
  const weightSum = weight.reduce((sum, value) => sum + value, 0);
  let next = fill(out, 0, nStar, starAt(origin[0], origin[1], 0.045), rng);
  radii.forEach((radius, i) => {
    const isLast = i === radii.length - 1;
    const count = isLast ? n - next : Math.round((nArcs * (weight[i] ?? 0)) / weightSum);
    next = fill(
      out,
      next,
      count,
      (r) => {
        const phi = heading + (r() * 2 - 1) * half;
        const radial = radius + gauss(r) * 0.004;
        return [origin[0] + radial * Math.cos(phi), origin[1] + radial * Math.sin(phi)];
      },
      rng,
    );
  });
  return out;
}

/** 7 activity-5 대외활동: 궤도를 벗어나는 혜성. 궤도 호, 빽빽한 머리, 넓어지며 옅어지는 꼬리. */
const COMET_PATH: { from: Point; control: Point; head: Point } = {
  from: [-0.3, 0.3],
  control: [0.05, 0.12],
  head: [0.4, -0.3],
};

function cometPathAt(t: number): Point {
  const { from, control, head } = COMET_PATH;
  const u = 1 - t;
  return [
    u * u * from[0] + 2 * u * t * control[0] + t * t * head[0],
    u * u * from[1] + 2 * u * t * control[1] + t * t * head[1],
  ];
}

function buildComet(n: number, rng: Rng): Float32Array {
  const out = new Float32Array(n * 2);
  const nHead = Math.round(n * 0.2);
  const nOrbit = Math.round(n * 0.16);
  const nTail = n - nHead - nOrbit;
  const head = COMET_PATH.head;

  let next = fill(out, 0, nHead, (r) => [head[0] + gauss(r) * 0.022, head[1] + gauss(r) * 0.022], rng);
  // 꼬리: 머리에서 멀수록(u 큼) 드물고 넓다.
  next = fill(
    out,
    next,
    nTail,
    (r) => {
      const u = Math.pow(r(), 1.7);
      const t = 1 - u * 0.7;
      const [px, py] = cometPathAt(t);
      const [qx, qy] = cometPathAt(t - 0.01);
      const length = Math.hypot(px - qx, py - qy) || 1;
      const spread = (0.006 + 0.075 * u) * gauss(r);
      return [px + (-(py - qy) / length) * spread, py + ((px - qx) / length) * spread];
    },
    rng,
  );
  // 궤도: 혜성이 벗어난 얇은 타원 호
  fill(out, next, nOrbit, (r) => ellipseAt(-0.27, 0.27, 0.3, 0.09, -32, (70 + r() * 210) * DEG, 0.003, r), rng);
  return out;
}

/** 8 reviews: 큰 따옴표 한 쌍. 채운 원과, 거기서 위로 휘며 가늘어지는 꼬리. */
function buildQuote(n: number, rng: Rng): Float32Array {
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

/** 9 end: 네 갈래 별과 먼지 */
function buildStar(n: number, rng: Rng): Float32Array {
  const out = new Float32Array(n * 2);
  const nDust = Math.round(n * 0.14);
  const next = fill(out, 0, n - nDust, starAt(0, 0, 0.5), rng);
  fill(out, next, nDust, dustAround(0.45), rng);
  return out;
}

/**
 * 판 아홉 장의 형상을 만든다. 시드가 같으면 같은 결과가 나온다.
 * 점은 모두 쓴다(어느 형상이든 n개).
 */
export function buildShapes(
  n: number,
  maps: Record<DensityMapName, SampledMap>,
  seed: number,
  viewport: Viewport,
): ShapeSet {
  const rng = mulberry(seed);
  const wide = viewport === 'desktop';
  // 시안과 같은 난수 사용 순서를 지키는 네 형상(logo, orbit, pair, star)을 앞에, 새 형상을 뒤에 둔다.
  const logo = buildLogo(n, maps.logo, rng);
  const orbit = buildOrbit(n, wide, rng);
  const pair = buildPair(n, maps.alomi, maps.dalomi, rng);
  const star = buildStar(n, rng);
  const mentor = buildMentor(n, rng);
  const study = buildStudy(n, rng);
  const seminar = buildSeminar(n, rng);
  const comet = buildComet(n, rng);
  const quote = buildQuote(n, rng);
  const shapes: ShapeSet = { logo, orbit, pair, mentor, study, seminar, comet, quote, star };
  // SHAPE_ORDER와 키가 어긋나지 않았는지 개발 중에 바로 드러나게 한다.
  SHAPE_ORDER.forEach((name) => {
    if (shapes[name].length !== n * 2) {
      throw new Error(`형상 ${name}의 점 수가 ${n}이 아니다`);
    }
  });
  return shapes;
}
