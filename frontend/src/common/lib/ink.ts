/**
 * 별색 잉크. 인쇄물에 검정 말고 잉크 하나를 더 찍듯, 판과 페이지마다 하나를 고른다.
 * 색 값은 `common/styles/globals.css`의 `--color-spot-*`에 있고, 거는 자리는 `data-ink` 속성이다.
 * 거는 곳: 홈의 판(각 판의 section), 하위 페이지의 맨 바깥 상자. 별색이 없는 페이지(약관 등)에는 걸지 않는다.
 */
export const SPOT_INKS = ['green', 'pink', 'blue', 'yellow', 'orange'] as const;

export type SpotInk = (typeof SPOT_INKS)[number];

/** mix는 첫 화면: 점 그림에 별색 다섯을 고루 섞고, 글자 그림자와 버튼은 무채색이다. */
export type Ink = SpotInk | 'mix';

/** 홈 판의 별색. 판 순서와 같다(첫 화면 → 커리큘럼 → 활동 넷 → 후기 → 지원 → 끝). */
export const PLATE_INKS = {
  hero: 'mix',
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
