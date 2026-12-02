/** 점 캔버스의 상수. 값은 승인된 시안(poster-v4)에서 그대로 옮겼다. */

export type Viewport = 'mobile' | 'desktop';

/** 이 폭 이상이면 데스크톱 배치다. globals.css의 --breakpoint-wide와 같아야 한다. */
export const WIDE_MIN_WIDTH = 900;

export const viewportFor = (width: number): Viewport => (width >= WIDE_MIN_WIDTH ? 'desktop' : 'mobile');

export interface ViewportSettings {
  /** 점 개수 */
  count: number;
  /** 잔잔한 움직임의 진폭(CSS px) */
  amplitude: number;
  /** 점 크기 = base + r² * spread (CSS px) */
  sizeBase: number;
  sizeSpread: number;
  /** 형상 표본과 점 속성에 쓰는 시드 */
  shapeSeed: number;
}

export const SETTINGS: Record<Viewport, ViewportSettings> = {
  mobile: { count: 6000, amplitude: 1.6, sizeBase: 1.0, sizeSpread: 0.9, shapeSeed: 7 },
  desktop: { count: 18000, amplitude: 2.4, sizeBase: 1.2, sizeSpread: 1.2, shapeSeed: 11 },
};

/** 점 속성(지연, 휘어짐, 크기, 위상, 속도)에 쓰는 시드 */
export const ATTRIBUTE_SEED = 99;

/** 흐름: 판 i와 i+1 사이 구간 중 점이 실제로 움직이는 부분 */
export const FLOW_START = 0.08;
export const FLOW_SPAN = 0.84;

/** 첫 등장: 준비된 뒤 이만큼 기다렸다가 이만큼 걸려 퍼진다. */
export const INTRO_DELAY_MS = 450;
export const INTRO_DURATION_MS = 1150;

export const MAX_DPR = 2;

/** 판 번호 순서대로 놓이는 형상 */
export const SHAPE_ORDER = ['logo', 'orbit', 'pair', 'mentor', 'study', 'seminar', 'comet', 'quote', 'star'] as const;

export type ShapeName = (typeof SHAPE_ORDER)[number];

/** 밀도 지도 파일. 빌드 스크립트(scripts/build-density-maps.mjs)가 만든다. */
export const DENSITY_MAP_URLS = {
  logo: '/dots/logo.webp',
  alomi: '/dots/alomi.webp',
  dalomi: '/dots/dalomi.webp',
} as const;

export type DensityMapName = keyof typeof DENSITY_MAP_URLS;
