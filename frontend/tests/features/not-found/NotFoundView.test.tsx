import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { NOT_FOUND } from '@/features/not-found/lib/content';
import { NotFoundView } from '@/views/NotFoundView';

describe('NotFoundView', () => {
  it('제목(h1)은 글로 읽히고, 점으로 찍은 404는 낭독기에서 숨는다', () => {
    const { container } = render(<NotFoundView />);

    expect(screen.getByRole('heading', { level: 1, name: NOT_FOUND.title })).toBeInTheDocument();
    const canvas = container.querySelector('h1 canvas');
    expect(canvas).not.toBeNull();
    expect(canvas?.closest('[aria-hidden="true"]')).not.toBeNull();
  });

  it('홈과 주요 페이지로 돌아가는 링크가 있다', () => {
    render(<NotFoundView />);
    const main = screen.getByRole('heading', { level: 1 }).closest('section') as HTMLElement;

    expect(within(main).getByRole('link', { name: '홈으로 가기' })).toHaveAttribute('href', '/');
    expect(
      within(main)
        .getAllByRole('link')
        .map((link) => link.getAttribute('href')),
    ).toEqual(['/', '/curriculum', '/archive', '/question']);
  });

  it('다른 페이지처럼 푸터가 붙는다', () => {
    render(<NotFoundView />);

    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
  });
});
