import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { HomeView } from '@/views/HomeView';

describe('HomeView', () => {
  it('h1이 하나다', () => {
    render(<HomeView />);

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  it('판 아홉 장이 정해진 순서로 놓인다', () => {
    const { container } = render(<HomeView />);

    expect([...container.querySelectorAll('[data-plate]')].map((plate) => plate.getAttribute('data-plate'))).toEqual([
      'hero',
      'curriculum',
      'activity-1',
      'activity-2',
      'activity-3',
      'activity-4',
      'reviews',
      'apply',
      'end',
    ]);
  });

  it('앵커 id가 모두 있다', () => {
    const { container } = render(<HomeView />);

    ['curriculum', 'activities', 'reviews', 'apply'].forEach((id) =>
      expect(container.querySelector(`#${id}`)).not.toBeNull(),
    );
  });
});
