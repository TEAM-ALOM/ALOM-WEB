import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Curriculum } from '@/features/curriculum/ui/Curriculum';

describe('Curriculum', () => {
  it('주니어 과목 4개와 시니어 과목 7개를 그린다', () => {
    render(<Curriculum />);

    expect(within(screen.getByRole('list', { name: 'Junior' })).getAllByRole('listitem')).toHaveLength(4);
    expect(within(screen.getByRole('list', { name: 'Senior' })).getAllByRole('listitem')).toHaveLength(7);
  });

  it('제목과 판 이름표를 단다', () => {
    const { container } = render(<Curriculum />);

    expect(screen.getByRole('heading', { level: 2, name: '2026학년도 2학기 커리큘럼' })).toBeInTheDocument();
    expect(container.querySelector('section[data-plate="curriculum"]#curriculum')).not.toBeNull();
  });
});
