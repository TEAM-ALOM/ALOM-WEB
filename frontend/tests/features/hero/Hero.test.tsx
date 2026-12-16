import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { isRecruiting, RECRUIT } from '@/common/lib/recruit';
import { Hero } from '@/features/hero/ui/Hero';

describe('Hero', () => {
  it('첫 화면 판에 은색 잉크를 건다', () => {
    const { container } = render(<Hero />);

    expect(container.querySelector('section[data-plate="hero"]')).toHaveAttribute('data-ink', 'silver');
  });

  it('첫 화면 버튼은 별색 대신 흰 바탕(bg-ink)을 쓴다', () => {
    render(<Hero />);

    const link = screen.getByRole('link', { name: isRecruiting(RECRUIT) ? '지금 지원하기' : '모집 안내' });
    expect(link).toHaveClass('bg-ink');
    expect(link).not.toHaveClass('bg-accent');
  });

  it('흐린 뒷글자(pha, ega)에는 망점 그림자를 찍지 않도록 표시하고 CSS 규칙이 있다', () => {
    const { container } = render(<Hero />);

    const rests = [...container.querySelectorAll('.hero-rest')];
    expect(rests.length).toBeGreaterThanOrEqual(2);
    expect(container.querySelectorAll('.halftone .hero-rest')).toHaveLength(2);

    const css = readFileSync(join(__dirname, '../../../src/common/styles/globals.css'), 'utf8');
    expect(css).toContain("[data-plate='hero'] .halftone .hero-rest");
  });
});
