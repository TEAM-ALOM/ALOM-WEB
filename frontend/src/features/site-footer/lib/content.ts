import { SITE } from '@/common/lib/site';

export interface FooterLink {
  label: string;
  href: string;
}

export const FOOTER = {
  slogan: SITE.slogan,
  contactLabel: '문의',
  email: 'alom.club@university.ac.kr',
  roomLabel: '동아리방',
  room: '학생회관 6층 622호',
  copyright: 'Copyright © ALOM. All rights reserved.',
} as const;

export const FOOTER_LINKS: readonly FooterLink[] = [
  { label: 'Instagram', href: 'https://www.instagram.com/alomsejong/' },
  { label: 'GitHub', href: 'https://github.com/TEAM-ALOM' },
  { label: 'Email', href: `mailto:${FOOTER.email}` },
];
