import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Activities } from '@/features/activities/ui/Activities';

const NAMES = ['아롬다롬', '데모데이', 'MT', '소모임'];
const IDS = ['arom-darom', 'demo-day', 'mt', 'small-groups'];
const RECRUIT = 'https://alom.notion.site/18-recruiting';

const RECORDS: Record<string, string[]> = {
  'demo-day': [
    'https://alom.notion.site/2026-3af00201d4ac80e68337c16a3dd7582f',
    'https://alom.notion.site/PASSTIME-3b800201d4ac8037bb9bc247ad27a600',
    'https://alom.notion.site/3b800201d4ac80afaba6c28b43f37b0f',
    'https://alom.notion.site/fbe00201d4ac833487e401f17008de7b',
    RECRUIT,
  ],
  'mt': [
    'https://alom.notion.site/17-MT-3b000201d4ac80a38b00fae86df62c6a',
    'https://alom.notion.site/2025-ed200201d4ac8334b56b01916c236983',
    'https://alom.notion.site/2025-59a00201d4ac8325adff8143966694af',
    RECRUIT,
  ],
  'small-groups': [
    'https://alom.notion.site/cdd00201d4ac83f398700144685f2296',
    'https://alom.notion.site/2026-3b000201d4ac80aa837cf2014e423f1e',
    'https://alom.notion.site/2026-3b000201d4ac80ee9ba6d66d27a528cc',
    'https://alom.notion.site/9f600201d4ac8339aadb81f155f4ec72',
    RECRUIT,
  ],
};

describe('Activities', () => {
  it('판 네 장을 순서대로 그리고 첫 판 위에 #activities 앵커가 있다', () => {
    const { container } = render(<Activities />);

    const plates = [...container.querySelectorAll('[data-plate]')];
    expect(plates.map((plate) => plate.getAttribute('data-plate'))).toEqual([
      'activity-1',
      'activity-2',
      'activity-3',
      'activity-4',
    ]);
    expect(plates.map((plate) => plate.id)).toEqual(IDS);
    expect(container.querySelector('#activities')?.firstElementChild).toBe(plates[0]);
  });

  it('화면읽기에는 판마다 온전한 제목 하나로 읽힌다', () => {
    render(<Activities />);

    const headings = screen.getAllByRole('heading', { level: 2 });
    expect(headings.map((heading) => heading.textContent)).toEqual(NAMES.map((name, i) => name + visual(i)));
    NAMES.forEach((name) => expect(screen.getByRole('heading', { name })).toBeInTheDocument());
  });

  it('판마다 활동 링크 네 개가 해당 판으로 가고 지금 판만 aria-current다', () => {
    const { container } = render(<Activities />);

    container.querySelectorAll<HTMLElement>('[data-plate]').forEach((plate, index) => {
      const nav = within(plate).getByRole('navigation', { name: '아롬의 활동' });
      const links = within(nav).getAllByRole('link');
      expect(links.map((link) => link.getAttribute('href'))).toEqual(IDS.map((id) => `#${id}`));
      expect(links.map((link) => link.textContent)).toEqual(NAMES);
      links.forEach((link, i) => {
        if (i === index) {
          expect(link).toHaveAttribute('aria-current', 'true');
        } else {
          expect(link).not.toHaveAttribute('aria-current');
        }
      });
    });
  });

  it('기록이 있는 판은 새 탭으로 여는 링크로 기록과 더보기를 그린다', () => {
    const { container } = render(<Activities />);

    Object.entries(RECORDS).forEach(([id, hrefs]) => {
      const plate = container.querySelector<HTMLElement>(`#${id}`);
      if (!plate) throw new Error(`판이 없다: ${id}`);
      const list = within(plate).getByRole('list', { name: /기록|프로젝트/ });
      const rows = within(list).getAllByRole('link');
      expect(rows.map((row) => row.getAttribute('href'))).toEqual(hrefs.slice(0, -1));

      const more = within(plate).getByRole('link', { name: /모두 보기/ });
      expect(more).toHaveAttribute('href', RECRUIT);

      [...rows, more].forEach((link) => {
        expect(link).toHaveAttribute('target', '_blank');
        expect(link).toHaveAttribute('rel', 'noopener noreferrer');
        expect(link).toHaveTextContent('(새 탭)');
      });
    });
  });

  it('기록 메모는 이름 옆에 함께 보인다', () => {
    render(<Activities />);

    expect(screen.getByRole('link', { name: /PASSTIME/ })).toHaveTextContent('iOS · Android · Node');
    expect(screen.getByText('지난 데모데이와 프로젝트')).toBeInTheDocument();
  });

  it('기록이 없는 판에는 기록 목록도 외부 링크도 없다', () => {
    const { container } = render(<Activities />);

    const plate = container.querySelector<HTMLElement>('#arom-darom');
    if (!plate) throw new Error('첫 판이 없다');
    expect(within(plate).queryByRole('list', { name: /기록|프로젝트/ })).toBeNull();
    expect(plate.querySelectorAll('a[target="_blank"]')).toHaveLength(0);
    expect(within(plate).getAllByRole('link')).toHaveLength(IDS.length);
  });
});

/** 큰 글자 조각은 화면읽기에서 숨겨지지만 textContent에는 들어 있다. */
function visual(index: number): string {
  return [['아롬', '다롬'], ['데모', '데이'], ['MT'], ['소모임']][index]?.join('') ?? '';
}
