import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Reviews } from '@/features/reviews/ui/Reviews';

describe('Reviews', () => {
  it('후기 5개를 인용으로 그린다', () => {
    render(<Reviews />);

    const region = screen.getByRole('region', { name: '아롬 부원들의 이야기' });
    expect(within(region).getAllByRole('listitem')).toHaveLength(5);
    expect(region.querySelectorAll('blockquote')).toHaveLength(5);
    expect(within(region).getByText(/해커톤에 나가서/)).toBeInTheDocument();
  });

  it('키보드로 넘길 수 있게 스크롤 목록이 포커스를 받는다', () => {
    render(<Reviews />);

    expect(screen.getByRole('region', { name: '아롬 부원들의 이야기' })).toHaveAttribute('tabindex', '0');
  });
});
