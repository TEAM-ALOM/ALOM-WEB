import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { CLASSES } from '@/features/curriculum/lib/classes';
import { blurbOf } from '@/features/curriculum/lib/content';
import { CurriculumView } from '@/views/CurriculumView';

describe('CurriculumView', () => {
  it('제목 h1 하나와 반 수가 든 소개를 그린다', () => {
    render(<CurriculumView />);

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1, name: '커리큘럼' })).toBeInTheDocument();
    expect(screen.getByText('2026학년도 2학기, 18기는 11개 반에서 함께 배워요.')).toBeInTheDocument();
  });

  it('세 묶음에 4·4·3개 반을 나눠 담고, 모두 상세로 간다', () => {
    render(<CurriculumView />);

    const groups = screen.getAllByRole('heading', { level: 2 });
    expect(groups.map((heading) => heading.textContent?.replace(/\d+$/, ''))).toEqual([
      '주니어반',
      '시니어 스터디 개발',
      '시니어 스터디 ETC',
    ]);
    const counts = groups.map((heading) => {
      const section = heading.closest('section');
      if (!section) throw new Error('묶음이 없다');
      return within(section).getAllByRole('link').length;
    });
    expect(counts).toEqual([4, 4, 3]);
    expect(screen.getByRole('link', { name: /^Spring/ })).toHaveAttribute('href', '/curriculum/spring');
  });

  it('모든 반에 한 줄 소개가 있다', () => {
    CLASSES.forEach((info) => expect(blurbOf(info), info.slug).toBeTruthy());
  });

  it('반 카드에는 진행 방식이 붙고 수강 후기 수는 적지 않는다', () => {
    render(<CurriculumView />);

    expect(screen.getByRole('link', { name: /^알고리즘반/ })).toHaveTextContent('스터디제');
    expect(screen.queryByText(/수강 후기 \d+개/)).toBeNull();
  });
});
