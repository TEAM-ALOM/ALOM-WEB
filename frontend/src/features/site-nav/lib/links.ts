export interface NavLink {
  href: string;
  label: string;
}

/** 홈의 앵커는 `/#...`로 적어 하위 페이지에서도 홈의 그 자리로 간다. 커리큘럼과 아카이브는 따로 모은 페이지로 간다. */
export const NAV_LINKS: readonly NavLink[] = [
  { href: '/curriculum', label: '커리큘럼' },
  { href: '/archive', label: '아카이브' },
  { href: '/question', label: '자주 묻는 질문' },
  { href: '/#apply', label: '지원' },
];

/**
 * 좁은 화면의 메뉴에 놓는 목록. 맨 위에 홈이 있다.
 * 넓은 화면의 줄 메뉴에는 넣지 않는다: 왼쪽 위 로고가 바로 옆에서 같은 일을 한다. 좁은 화면에서는 로고만으로는 홈으로 가는 길이 눈에 띄지 않는다.
 */
export const MENU_LINKS: readonly NavLink[] = [{ href: '/', label: '홈' }, ...NAV_LINKS];
