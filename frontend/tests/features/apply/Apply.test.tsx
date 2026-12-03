import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { Recruit } from '@/common/lib/recruit';
import { isRecruiting } from '@/common/lib/recruit';
import { Apply } from '@/features/apply/ui/Apply';

const CLOSED: Recruit = {
  generation: 19,
  status: 'closed',
  period: null,
  target: '세종대학교 재학생 누구나',
  formUrl: null,
  contacts: [{ label: '인스타그램', text: '@alomsejong', href: 'https://www.instagram.com/alomsejong/' }],
};
const OPEN: Recruit = { ...CLOSED, status: 'open', period: '3/2(월) ~ 3/10(화)', formUrl: 'https://forms.gle/example' };

describe('isRecruiting', () => {
  it('열려 있고 지원서 주소가 있을 때만 참이다', () => {
    expect(isRecruiting(OPEN)).toBe(true);
    expect(isRecruiting(CLOSED)).toBe(false);
    expect(isRecruiting({ ...OPEN, formUrl: null })).toBe(false);
    expect(isRecruiting({ ...OPEN, status: 'closed' })).toBe(false);
  });
});

describe('Apply', () => {
  it('모집 중이면 기간과 지원서로 가는 버튼을 보여 준다', () => {
    render(<Apply recruit={OPEN} />);

    expect(screen.getByText('3/2(월) ~ 3/10(화)')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '지원하기' })).toHaveAttribute('href', 'https://forms.gle/example');
  });

  it('모집 기간이 아니면 지원 버튼 없이 소식을 받을 곳을 알려 준다', () => {
    render(<Apply recruit={CLOSED} />);

    expect(screen.getByText('지금은 모집 기간이 아니에요.')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: '지원하기' })).toBeNull();
    expect(screen.getByRole('link', { name: '인스타그램에서 모집 소식 받기' })).toHaveAttribute(
      'href',
      'https://www.instagram.com/alomsejong/',
    );
  });

  it('지원 대상과 문의처가 늘 보인다', () => {
    render(<Apply recruit={CLOSED} />);

    expect(screen.getByText('세종대학교 재학생 누구나')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '@alomsejong' })).toBeInTheDocument();
  });

  it('앵커 id와 판 이름이 있다', () => {
    const { container } = render(<Apply recruit={CLOSED} />);

    expect(container.querySelector('section#apply[data-plate="apply"]')).not.toBeNull();
  });
});
