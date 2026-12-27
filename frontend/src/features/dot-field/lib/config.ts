/** 점 캔버스의 상수. 값은 승인된 시안(poster-v4)에서 그대로 옮겼다. */

export type Viewport = 'mobile' | 'desktop';

/** 이 폭 이상이면 데스크톱 배치다. globals.css의 --breakpoint-wide와 같아야 한다. */
const WIDE_MIN_WIDTH = 900;

export const viewportFor = (width: number): Viewport => (width >= WIDE_MIN_WIDTH ? 'desktop' : 'mobile');

export interface ViewportSettings {
  /** 화면에 보이는 점 개수 */
  count: number;
  /** 잔잔한 움직임의 진폭(CSS px) */
  amplitude: number;
  /** 배경의 흩어진 별이 떠도는 반지름(CSS px) */
  wander: number;
  /** 점 크기 = base + r² * spread (CSS px) */
  sizeBase: number;
  sizeSpread: number;
  /** 형상 표본과 점 속성에 쓰는 시드 */
  shapeSeed: number;
}

export const SETTINGS: Record<Viewport, ViewportSettings> = {
  mobile: { count: 6000, amplitude: 1.6, wander: 7, sizeBase: 1.0, sizeSpread: 0.9, shapeSeed: 7 },
  desktop: { count: 18000, amplitude: 2.4, wander: 10, sizeBase: 1.2, sizeSpread: 1.2, shapeSeed: 11 },
};

/** 점 속성(지연, 휘어짐, 크기, 위상, 속도)에 쓰는 시드 */
export const ATTRIBUTE_SEED = 99;

/** 흐름: 판 i와 i+1 사이 구간 중 점이 실제로 움직이는 부분 */
export const FLOW_START = 0.08;
export const FLOW_SPAN = 0.84;

/**
 * 따라가기: 점은 스크롤 위치를 바로 그리지 않고 이 시간 상수로 뒤따른다(초).
 * 판이 1초에 넘어갈 때 점은 가장 늦을 때 0.27판 뒤에 있고, 판이 멈춘 뒤 0.25초 안에 자리를 잡는다.
 * 0.42였을 때는 반 판(화면 절반)을 뒤처져 판이 멈춘 뒤에도 1초 동안 화면 전체가 미끄러졌다.
 */
export const FOLLOW_SMOOTH_TIME = 0.18;
/**
 * 이보다 많이(판 단위) 뒤처지면 판을 건너뛴 것이다(메뉴, 새로 고침). 그때는 흘러가지 않고 바로 그 자리에 놓는다.
 * 여러 판의 형상을 한꺼번에 거쳐 흐르면 점이 화면을 휘젓고, 마지막 한 판만 흐르게 해도 도착한 뒤에 한참 술렁인다.
 */
export const FOLLOW_MAX_LEAD = 1.5;
/** 한 번에 계산하는 가장 긴 시간(초). 탭을 떠났다 돌아왔을 때 튀지 않게 한다. */
export const FOLLOW_MAX_STEP = 0.05;
/** 위치와 속도가 이 안으로 들어오면 도착한 것으로 본다. */
export const FOLLOW_REST = 0.0004;

/** 배경: 점 가운데 이만큼은 형상이 아니라 화면 전체에 흩어진 별이 된다. 형상만 있으면 둘레가 비어 보여서 넣었다. */
export const FIELD_SHARE = 0.055;
export const FIELD_SEED = 211;
/**
 * 홈의 밤하늘이 화면 한가운데를 축으로 한 바퀴 도는 시간(초). 로고와 네 갈래 별은 가만히 있고 하늘만 움직인다.
 * 로고나 큰 별을 움직이는 안(빛 훑기, 로고 둘레 돌기, 커졌다 작아지기)은 로고의 차분한 무게를 깎아서 뺐다.
 */
export const SKY_PERIOD = 420;
/**
 * 배경의 별이 제자리에서 벗어나는 가장 먼 거리(화면의 짧은 변에 대한 비율).
 * 별마다 제자리가 있고 판마다 그 둘레의 다른 점에 놓인다. 판을 넘기거나 건너뛰어도 조금만 움직인다.
 * 0.22로 판마다 이어서 옮겼을 때는 별이 화면을 떠돌아 배경이 부산스러웠다.
 */
export const FIELD_DRIFT = 0.05;

/**
 * 첫 등장: 준비된 뒤 이만큼 기다렸다가 이만큼 걸려 모인다.
 * 첫 화면의 글자가 아직 찍히는 중이면 다 찍힐 때까지 기다린다(ui/printedAt.ts). 글자가 먼저, 점이 뒤따르는 것이 연출이다.
 * 글자를 기다리는 것은 INTRO_WAIT_MAX_MS까지다. 그보다 늦게 끝나는 움직임은 점을 붙잡지 않는다.
 */
export const INTRO_DELAY_MS = 150;
export const INTRO_DURATION_MS = 1000;
export const INTRO_WAIT_MAX_MS = 1200;

/** 판 번호 순서대로 놓이는 형상 */
export const SHAPE_ORDER = ['logo', 'orbit', 'pair', 'rocket', 'camp', 'galaxy', 'quote', 'planet', 'star'] as const;

export type ShapeName = (typeof SHAPE_ORDER)[number];

/** 밀도 지도 파일. 빌드 스크립트(scripts/build-density-maps.mjs)가 만든다. */
export const DENSITY_MAP_URLS = {
  logo: '/dots/logo.webp',
  alomi: '/dots/alomi.webp',
  dalomi: '/dots/dalomi.webp',
} as const;

export type DensityMapName = keyof typeof DENSITY_MAP_URLS;

/**
 * 반 상세 페이지의 엠블럼(점으로 그린 그림). 형상은 lib/emblems.ts에 있다.
 * 이름은 반 slug와 같다(tests가 classes.ts와 맞춰 본다).
 */
export const EMBLEM_NAMES = [
  'c',
  'advanced-c',
  'python',
  'algorithm',
  'java',
  'spring',
  'frontend-basics',
  'react',
  'ai-ml',
  'ai-dl',
  'project',
] as const;

export type EmblemName = (typeof EMBLEM_NAMES)[number];

export const isEmblemName = (value: string): value is EmblemName => (EMBLEM_NAMES as readonly string[]).includes(value);

/** 점 개수. 이 가운데 fieldShare만큼은 캔버스 전체에 흩어져 떠도는 별이다. */
export const EMBLEM_SETTINGS: Record<Viewport, { count: number; fieldShare: number }> = {
  mobile: { count: 2600, fieldShare: 0.08 },
  desktop: { count: 5000, fieldShare: 0.08 },
};
/** 점 가운데 윤곽 둘레에 옅게 흩어지는 먼지의 몫 */
export const EMBLEM_HALO_SHARE = 0.06;
/** 형상이 캔버스의 짧은 변에서 차지하는 비율 */
export const EMBLEM_FILL = 0.9;
export const EMBLEM_SEED = 31;
/** 상세 페이지의 점 그림이 모이는 시간(ms). 준비되는 대로 바로 시작한다. 늦으면 스크롤을 먼저 내린 사람은 보지 못한다. */
export const EMBLEM_INTRO_DURATION_MS = 700;
