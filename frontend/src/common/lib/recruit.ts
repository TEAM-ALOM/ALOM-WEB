/**
 * 모집 안내. 학기마다 이 파일만 고친다.
 * status가 'open'이고 formUrl이 있을 때만 지원 버튼이 나온다. 그 밖에는 "모집 기간이 아니다"로 보인다.
 */
export interface Recruit {
  /** 모집하는 기수 */
  generation: number;
  status: 'open' | 'closed';
  /** 화면에 그대로 보이는 모집 기간. 예: '3/2(월) ~ 3/10(화)'. 정해지지 않았으면 null. */
  period: string | null;
  target: string;
  /** 지원서(구글 폼) 주소. 없으면 null. */
  formUrl: string | null;
  contacts: readonly { label: string; text: string; href: string }[];
}

export const RECRUIT: Recruit = {
  generation: 18,
  status: 'closed',
  period: '8/9(일) ~ 8/17(월), 마감',
  target: '세종대학교 재학생·복학생·휴학생 누구나, 전공 무관',
  formUrl: null,
  contacts: [{ label: '인스타그램', text: '@alomsejong', href: 'https://www.instagram.com/alomsejong/' }],
};

export const APPLY_ID = 'apply';

/** 지원을 받는 중인가. 버튼 문구와 지원 판의 모습이 이것으로 갈린다. */
export const isRecruiting = (recruit: Recruit): boolean => recruit.status === 'open' && recruit.formUrl !== null;
