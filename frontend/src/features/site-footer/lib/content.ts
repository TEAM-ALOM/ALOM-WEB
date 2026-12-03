import { SITE } from '@/common/lib/site';
import { LEGAL_DOCUMENTS } from '@/features/legal/lib/content';
import { NAV_LINKS } from '@/features/site-nav/lib/links';

export interface FooterLink {
  label: string;
  href: string;
  /** 사이트 밖으로 나가는 링크 */
  external?: boolean;
}

export interface FooterColumn {
  title: string;
  links: readonly FooterLink[];
}

export const FOOTER = {
  slogan: SITE.slogan,
  organization: SITE.organization,
  roomTitle: '동아리방',
  room: ['세종대학교 학생회관', '6층 622호'],
  copyright: '© 2026 ALOM. All rights reserved.',
} as const;

/** 왼쪽에 놓이는 둘러보기 묶음. 상단 메뉴와 같은 목록이다. */
export const FOOTER_NAV: FooterColumn = { title: '둘러보기', links: NAV_LINKS };

/** 오른쪽에 놓이는 연락처 묶음. 문의는 동아리 인스타그램으로 받는다. */
export const FOOTER_CONTACT: FooterColumn = {
  title: '소식과 문의',
  links: [
    { label: `인스타그램 ${SITE.instagramHandle}`, href: SITE.instagram, external: true },
    { label: 'GitHub TEAM-ALOM', href: SITE.github, external: true },
  ],
};

/** 저작권 표시 옆에 작게 놓는 약관·방침 링크 */
export const FOOTER_LEGAL: readonly FooterLink[] = LEGAL_DOCUMENTS.map(({ title, path }) => ({
  label: title,
  href: path,
}));
