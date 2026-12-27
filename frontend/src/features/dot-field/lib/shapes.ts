import { mulberry } from '@/common/lib/random';

import type { DensityMapName, ShapeName, Viewport } from './config';
import { SHAPE_ORDER } from './config';
import type { SampledMap } from './density';
import type { ShapeMotions } from './motion';
import { MOTION_STRIDE, STILL_FRAME } from './motion';
import { buildCamp } from './shapes/camp';
import { buildGalaxy, GALAXY_FRAME } from './shapes/galaxy';
import { buildLogo } from './shapes/logo';
import { buildOrbit, orbitFrame } from './shapes/orbit';
import { buildPair } from './shapes/pair';
import { buildPlanet, PLANET_FRAME } from './shapes/planet';
import { buildQuote } from './shapes/quote';
import { buildRocket } from './shapes/rocket';
import { buildStar } from './shapes/star';

/**
 * 판 아홉 장의 형상을 모은다. 그림 하나하나는 shapes/ 폴더에 파일 하나씩 있다.
 * 점 좌표는 [x0, y0, x1, y1, ...]. 가로 1 단위, 가운데 (0, 0), y는 아래가 +.
 */
export type ShapeSet = Record<ShapeName, Float32Array>;

/**
 * 판 아홉 장의 형상과, 다 모인 뒤 제자리에서 보이는 움직임을 만든다. 시드가 같으면 같은 결과가 나온다.
 * 점은 모두 쓴다(어느 형상이든 n개).
 */
export function buildShapesWithMotion(
  n: number,
  maps: Record<DensityMapName, SampledMap>,
  seed: number,
  viewport: Viewport,
): { shapes: ShapeSet; motions: ShapeMotions } {
  const rng = mulberry(seed);
  // 움직임에 쓰는 난수는 따로 둔다. 형상의 난수 순서에 끼어들면 점 자리가 달라진다.
  const motionRng = mulberry(seed + 1009);
  const blank = () => new Float32Array(n * MOTION_STRIDE);
  const moving = {
    orbit: blank(),
    star: blank(),
    rocket: blank(),
    camp: blank(),
    galaxy: blank(),
    planet: blank(),
  };
  const wide = viewport === 'desktop';
  // 난수를 쓰는 순서가 바뀌면 모든 형상의 점 자리가 달라진다. 새 형상은 뒤에 붙인다.
  const logo = buildLogo(n, maps.logo, viewport, rng);
  const orbit = buildOrbit(n, wide, rng, moving.orbit);
  const pair = buildPair(n, maps.alomi, maps.dalomi, rng);
  const star = buildStar(n, rng, moving.star);
  const quote = buildQuote(n, rng);
  const planet = buildPlanet(n, rng, moving.planet);
  const rocket = buildRocket(n, viewport, rng, moving.rocket, motionRng);
  const camp = buildCamp(n, rng, moving.camp, motionRng);
  const galaxy = buildGalaxy(n, rng, moving.galaxy);
  const shapes: ShapeSet = { logo, orbit, pair, rocket, camp, galaxy, quote, planet, star };
  // SHAPE_ORDER와 키가 어긋나지 않았는지 개발 중에 바로 드러나게 한다.
  SHAPE_ORDER.forEach((name) => {
    if (shapes[name].length !== n * 2) {
      throw new Error(`형상 ${name}의 점 수가 ${n}이 아니다`);
    }
  });
  const motions: ShapeMotions = {
    orbit: { values: moving.orbit, frame: orbitFrame(viewport) },
    star: { values: moving.star, frame: STILL_FRAME },
    rocket: { values: moving.rocket, frame: STILL_FRAME },
    camp: { values: moving.camp, frame: STILL_FRAME },
    galaxy: { values: moving.galaxy, frame: GALAXY_FRAME },
    planet: { values: moving.planet, frame: PLANET_FRAME },
  };
  return { shapes, motions };
}

/** 판 아홉 장의 형상만. */
export function buildShapes(
  n: number,
  maps: Record<DensityMapName, SampledMap>,
  seed: number,
  viewport: Viewport,
): ShapeSet {
  return buildShapesWithMotion(n, maps, seed, viewport).shapes;
}
