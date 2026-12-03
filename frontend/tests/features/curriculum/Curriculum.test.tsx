import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Curriculum } from '@/features/curriculum/ui/Curriculum';

describe('Curriculum', () => {
  it('주니어 과목 4개와 시니어 과목 7개를 그린다', () => {
    render(<Curriculum />);

    expect(within(screen.getByRole('list', { name: 'Junior' })).getAllByRole('listitem')).toHaveLength(4);
    expect(within(screen.getByRole('list', { name: 'Senior' })).getAllByRole('listitem')).toHaveLength(7);
  });

  it('반 이름이 상세 페이지 링크이고 목적지가 11개 모두 다르다', () => {
    render(<Curriculum />);

    const hrefs = screen
      .getAllByRole('link')
      .map((link) => link.getAttribute('href'))
      .filter((href) => href !== '/curriculum');
    expect(hrefs).toHaveLength(11);
    expect(new Set(hrefs).size).toBe(11);
    expect(screen.getByRole('link', { name: 'C언어반' })).toHaveAttribute('href', '/curriculum/c');
    expect(screen.getByRole('link', { name: 'AI - ML' })).toHaveAttribute('href', '/curriculum/ai-ml');
    expect(screen.getByRole('link', { name: '프로젝트반' })).toHaveAttribute('href', '/curriculum/project');
  });

  it('첫 갈래 아래에 반을 모두 모은 페이지로 가는 링크가 하나 있다', () => {
    render(<Curriculum />);

    expect(screen.getByRole('link', { name: '커리큘럼 전체 보기' })).toHaveAttribute('href', '/curriculum');
  });

  it('제목과 판 이름표를 단다', () => {
    const { container } = render(<Curriculum />);

    expect(screen.getByRole('heading', { level: 2, name: '2026학년도 2학기 커리큘럼' })).toBeInTheDocument();
    expect(container.querySelector('section[data-plate="curriculum"]#curriculum')).not.toBeNull();
  });
});
