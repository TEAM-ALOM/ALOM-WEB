import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ArchiveList } from '@/features/archive/ui/ArchiveList';

describe('ArchiveList', () => {
  it('소개 아래에 두 묶음으로 가는 링크가 있고, 실린 기록의 수를 +와 함께 곁들인다', () => {
    render(<ArchiveList />);

    expect(screen.getByRole('link', { name: /지난 활동\s*22\+/ })).toHaveAttribute('href', '#activities');
    expect(screen.getByRole('link', { name: /아롬 프로젝트\s*23\+/ })).toHaveAttribute('href', '#projects');
    expect(screen.queryByText('장의 사진')).toBeNull();
  });

  it('지난 활동 22개를 다섯 묶음으로, 프로젝트 23개를 한 격자로 그린다', () => {
    const { container } = render(<ArchiveList />);

    const activities = container.querySelector<HTMLElement>('#activities');
    const projects = container.querySelector<HTMLElement>('#projects');
    if (!activities || !projects) throw new Error('묶음이 없다');
    const groups = within(activities).getAllByRole('heading', { level: 3 });
    expect(groups.map((heading) => heading.textContent?.replace(/\d+$/, ''))).toEqual([
      '대회와 수상',
      '발표',
      '축제 부스',
      '함께 노는 날',
      '동아리 운영',
    ]);
    expect(within(activities).getAllByRole('link')).toHaveLength(22);
    expect(within(projects).getAllByRole('link')).toHaveLength(23);
  });

  it('카드는 상세로 가고, 날짜나 기술·소개가 붙는다. 사진 수는 적지 않는다', () => {
    render(<ArchiveList />);

    const hackathon = screen.getByRole('link', { name: /^해커톤/ });
    expect(hackathon).toHaveAttribute('href', '/archive/a561185d');
    expect(hackathon).toHaveTextContent('2024. 04. 26');
    expect(hackathon).not.toHaveTextContent(/사진 \d+장/);

    const passtime = screen.getByRole('link', { name: /^PASSTIME/ });
    expect(passtime).toHaveTextContent('iOS · Android · Node');
    expect(passtime).toHaveTextContent('행사 입장권 앱');
  });

  it('노션 주소는 하나도 남지 않는다', () => {
    const { container } = render(<ArchiveList />);

    expect(container.querySelector('a[href*="notion"]')).toBeNull();
  });

  it('함께 노는 날 아래에 소모임 14개를 이름과 하는 일로 보인다', () => {
    render(<ArchiveList />);

    const heading = screen.getByRole('heading', { level: 4, name: /소모임/ });
    const list = heading.parentElement?.querySelector('ul');
    if (!list) throw new Error('소모임 목록이 없다');
    expect(within(list).getAllByRole('listitem')).toHaveLength(14);
    expect(within(list).getByText('클라이밍')).toBeInTheDocument();
  });
});
