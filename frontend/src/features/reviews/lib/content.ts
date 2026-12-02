export interface Review {
  quote: string;
  author: string;
  /** 반과 학번 */
  meta: string;
}

export const REVIEWS_ID = 'reviews';
export const REVIEWS_TITLE = '아롬 부원들의 이야기';

export const REVIEWS: readonly Review[] = [
  {
    quote: '전공 수업에서 이해 못했던 개념을 아롬 스터디에서 확실히 잡고 갈 수 있었어요.',
    author: '회원 A',
    meta: '주니어반 · 25학번',
  },
  {
    quote: '멘토멘티 덕분에 처음 써본 React로 팀 프로젝트를 무사히 마쳤습니다.',
    author: '회원 B',
    meta: '시니어반 · 24학번',
  },
  {
    quote: '아롬다롬 활동에서 만난 선배 덕분에 진로 고민을 많이 해결했어요.',
    author: '회원 C',
    meta: '주니어반 · 25학번',
  },
  {
    quote: '해커톤에 나가서 처음으로 수상까지 해봤습니다. 아롬 아니었으면 못했을 도전이에요.',
    author: '회원 D',
    meta: '시니어반 · 23학번',
  },
  {
    quote: '세미나에서 발표하면서 제가 아는 걸 설명하는 힘이 늘었어요.',
    author: '회원 E',
    meta: '시니어반 · 24학번',
  },
];
