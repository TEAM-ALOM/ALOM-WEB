export interface WordPart {
  /** 굵게 보이는 앞 글자 */
  strong: string;
  rest: string;
}

export interface HeroContent {
  alpha: WordPart;
  omega: WordPart;
  /** 데스크톱에서만 오른쪽 위에 보인다. */
  organization: readonly string[];
  tagline: readonly string[];
}

export const HERO_CONTENT: HeroContent = {
  alpha: { strong: 'AL', rest: 'pha' },
  omega: { strong: 'OM', rest: 'ega' },
  organization: ['세종대학교', '중앙학술동아리'],
  tagline: ['다 함께 성장하는', '개발 동아리, 아롬'],
};
