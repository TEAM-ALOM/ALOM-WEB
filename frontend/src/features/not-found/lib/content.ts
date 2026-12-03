export const NOT_FOUND = {
  /** 탭 제목이자 화면 낭독기가 읽는 제목. 화면에는 점으로 찍은 404가 대신 보인다. */
  title: '페이지를 찾을 수 없어요',
  message: '이 궤도에는 아무것도 없어요.',
  detail: '주소가 바뀌었거나 사라진 페이지예요. 아래에서 다시 출발해 보세요.',
  home: { label: '홈으로 가기', href: '/' },
  links: [
    { label: '커리큘럼', href: '/curriculum' },
    { label: '아카이브', href: '/archive' },
    { label: '자주 묻는 질문', href: '/question' },
  ],
} as const;
