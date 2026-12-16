/**
 * 별색 잉크. 인쇄물에 검정 말고 잉크 하나를 더 찍듯, 판과 페이지마다 하나를 고른다.
 * 색 값은 `common/styles/globals.css`의 `--color-spot-*`에 있고, 거는 자리는 `data-ink` 속성이다.
 * 거는 곳: 홈의 판(각 판의 section), 하위 페이지의 맨 바깥 상자. 별색이 없는 페이지(약관 등)에는 걸지 않는다.
 */
export const SPOT_INKS = ['green', 'pink', 'blue', 'yellow', 'orange'] as const;

export type SpotInk = (typeof SPOT_INKS)[number];

/**
 * 첫 화면(표지)에만 쓰는 은색 잉크. 다섯 별색처럼 한 도로 찍히지만, 표지는 색을 내세우지 않고 은박처럼 차분하게 연다.
 * 다섯 별색의 섞기(mix)에는 들어가지 않는다.
 */
export const COVER_INK = 'silver';

/** 한 도로 찍는 잉크: 다섯 별색과 표지의 은색. 점 그림은 이 값들만 칠한다(dot-field/lib/inks.ts). */
export const PRINT_INKS = [...SPOT_INKS, COVER_INK] as const;

/** mix는 별색을 하나로 정하지 않는 자리(하위 페이지 푸터 등): 글자 그림자는 회색이고, 점 그림에 쓰면 별색 다섯을 고루 섞는다. */
export type Ink = SpotInk | typeof COVER_INK | 'mix';

/** 홈 판의 별색. 판 순서와 같다(첫 화면 → 커리큘럼 → 활동 넷 → 후기 → 지원 → 끝). */
export const PLATE_INKS = {
  // 첫 화면은 은색이다. 노랑·파랑·라임 등을 견줘 봤는데, 표지가 한 색을 내세우면 다른 판과 겹치거나 튀었다.
  hero: COVER_INK,
  curriculum: 'green',
  /** 아롬다롬, 데모데이, MT, 소모임 순서 */
  activities: ['pink', 'blue', 'yellow', 'orange'],
  reviews: 'pink',
  apply: 'green',
  end: 'orange',
} as const satisfies {
  hero: Ink;
  curriculum: Ink;
  activities: readonly Ink[];
  reviews: Ink;
  apply: Ink;
  end: Ink;
};

/**
 * 하위 페이지의 별색. 커리큘럼 페이지의 머리는 홈의 커리큘럼 판과 같은 색이고,
 * 그 아래 반 묶음과 반 상세 페이지는 묶음마다 색이 다르다(features/curriculum/lib/inks.ts).
 */
export const PAGE_INKS = {
  curriculum: 'green',
  archive: 'orange',
  question: 'pink',
  notFound: 'orange',
} as const satisfies Record<string, Ink>;
