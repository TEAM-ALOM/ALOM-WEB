import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { SiteNav } from '@/features/site-nav/ui/SiteNav';

const EXPECTED = [
  ['커리큘럼', '/#curriculum'],
  ['활동', '/#activities'],
  ['아카이브', '/archive'],
  ['아롬인들', '/member'],
  ['자주 묻는 질문', '/question'],
  ['지원', '/#apply'],
];

describe('SiteNav', () => {
  it('데스크톱 링크의 목적지가 맞다', () => {
    render(<SiteNav />);

    const links = within(screen.getByRole('navigation', { name: '주요 메뉴' })).getAllByRole('link');
    expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual(EXPECTED);
  });

  it('모바일 메뉴 dialog에도 같은 링크가 들어 있다', () => {
    render(<SiteNav />);

    const dialog = document.querySelector('dialog');
    expect(dialog).not.toBeNull();
    const links = within(dialog as HTMLElement).getAllByRole('link', { hidden: true });
    expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual(EXPECTED);
    expect(screen.getByRole('button', { name: '메뉴' })).toBeInTheDocument();
  });
});
