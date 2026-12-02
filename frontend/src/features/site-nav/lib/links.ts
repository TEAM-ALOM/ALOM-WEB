export interface NavLink {
  href: string;
  label: string;
}

/** 홈의 앵커는 `/#...`로 적어 하위 페이지에서도 홈의 그 자리로 간다. */
export const NAV_LINKS: readonly NavLink[] = [
  { href: '/#curriculum', label: '커리큘럼' },
  { href: '/#activities', label: '활동' },
  { href: '/archive', label: '아카이브' },
  { href: '/member', label: '아롬인들' },
  { href: '/question', label: '자주 묻는 질문' },
  { href: '/#apply', label: '지원' },
];
