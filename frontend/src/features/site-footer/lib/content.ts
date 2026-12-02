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

// 이전 사이트에서 Instagram·GitHub는 아직 주소가 없는 '#'이었다. 내용 그대로 옮겼다.
export const FOOTER_LINKS: readonly FooterLink[] = [
  { label: 'Instagram', href: '#' },
  { label: 'GitHub', href: '#' },
  { label: 'Email', href: `mailto:${FOOTER.email}` },
];
