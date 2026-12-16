import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Activities } from '@/features/activities/ui/Activities';
import { findRecord } from '@/features/archive/lib/content';

const NAMES = ['아롬다롬', '데모데이', 'MT', '소모임'];
const IDS = ['arom-darom', 'demo-day', 'mt', 'small-groups'];
const ALL_PROJECTS = '/archive#projects';

/** 큰 글자 뒤의 망점 그림자(Halftone)는 같은 글자를 한 벌 더 그린다. 그것을 빼고 읽은 글자 */
const textOf = (element: Element | null | undefined): string => {
  const copy = element?.cloneNode(true) as Element | undefined;
  copy?.querySelectorAll('.halftone').forEach((shade) => shade.remove());
  return copy?.textContent ?? '';
};
const ALL_ACTIVITIES = '/archive#activities';

const RECORDS: Record<string, string[]> = {
  'demo-day': ['/archive/744172c0', '/archive/f3454851', '/archive/45380681', '/archive/70be49c6', ALL_PROJECTS],
  'mt': ['/archive/5e07c6c6', '/archive/ba6037b3', '/archive/fc8cfc53', ALL_ACTIVITIES],
  'small-groups': ['/archive/6745b0db', '/archive/17cc0885', '/archive/8ec56d9b', '/archive/a561185d', ALL_ACTIVITIES],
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
    expect(headings.map((heading) => textOf(heading))).toEqual(NAMES.map((name, i) => name + visual(i)));
    NAMES.forEach((name) => expect(screen.getByRole('heading', { name })).toBeInTheDocument());
  });

  it('한 줄 제목인 판(데모데이)만 점 그림 자리를 알리고, 아래 조각은 넓은 화면에서만 보인다', () => {
    const { container } = render(<Activities />);

    const rooms = [...container.querySelectorAll('[data-dot-room]')];
    expect(rooms.map((room) => room.closest('[data-plate]')?.id)).toEqual(['demo-day']);
    const pieces = [...container.querySelectorAll('#demo-day h2 [aria-hidden="true"]:not(.halftone) > *')];
    expect(pieces.map((piece) => textOf(piece))).toEqual(['데모데이', '데이']);
    expect(pieces[0]?.querySelector('span')).toHaveClass('wide:hidden');
    expect(pieces[1]).toHaveClass('hidden', 'wide:block');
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

  it('기록이 있는 판은 아카이브 안의 기록과 목록으로 가는 링크를 그린다', () => {
    const { container } = render(<Activities />);

    Object.entries(RECORDS).forEach(([id, hrefs]) => {
      const plate = container.querySelector<HTMLElement>(`#${id}`);
      if (!plate) throw new Error(`판이 없다: ${id}`);
      const list = within(plate).getByRole('list', { name: /기록|프로젝트/ });
      const rows = within(list).getAllByRole('link');
      expect(rows.map((row) => row.getAttribute('href'))).toEqual(hrefs.slice(0, -1));

      const more = within(plate).getByRole('link', { name: /모두 보기/ });
      expect(more).toHaveAttribute('href', hrefs.at(-1));

      [...rows, more].forEach((link) => expect(link).not.toHaveAttribute('target'));
    });
  });

  it('기록 링크는 모두 옮겨 온 기록 하나를 가리키고, 이름도 그 기록과 맞는다', () => {
    const { container } = render(<Activities />);

    Object.values(RECORDS)
      .flatMap((hrefs) => hrefs.slice(0, -1))
      .forEach((href) => {
        const entry = findRecord(href.replace('/archive/', ''));
        const link = container.querySelector(`a[href="${href}"]`);
        expect(entry, href).toBeDefined();
        expect(entry?.title).toContain(link?.textContent?.slice(0, 2));
      });
  });

  it('기록 메모는 이름 옆에 함께 보인다', () => {
    render(<Activities />);

    expect(screen.getByRole('link', { name: /PASSTIME/ })).toHaveTextContent('iOS · Android · Node');
    expect(screen.getByText('지난 데모데이와 프로젝트')).toBeInTheDocument();
  });

  it('기록 목록이 없는 판에는 설명 아래에 아카이브로 가는 링크 하나가 있다', () => {
    const { container } = render(<Activities />);

    const plate = container.querySelector<HTMLElement>('#arom-darom');
    if (!plate) throw new Error('첫 판이 없다');
    expect(within(plate).queryByRole('list', { name: /기록|프로젝트/ })).toBeNull();
    expect(plate.querySelectorAll('a[target="_blank"]')).toHaveLength(0);
    expect(within(plate).getByRole('link', { name: '지난 활동 보기' })).toHaveAttribute('href', ALL_ACTIVITIES);
    expect(within(plate).getAllByRole('link')).toHaveLength(IDS.length + 1);
  });
});

/**
 * 큰 글자 조각은 화면읽기에서 숨겨지지만 textContent에는 들어 있다.
 * 데모데이는 좁은 화면에서 한 줄로 잇느라 둘째 조각("데이")이 두 번 들어 있다: 첫 조각 옆(좁은 화면용)과 아래(넓은 화면용).
 */
function visual(index: number): string {
  return [['아롬', '다롬'], ['데모', '데이', '데이'], ['MT'], ['소모임']][index]?.join('') ?? '';
}
