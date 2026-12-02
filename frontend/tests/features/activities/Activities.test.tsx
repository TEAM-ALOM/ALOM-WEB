import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Activities } from '@/features/activities/ui/Activities';

const NAMES = ['아롬다롬', '멘토멘티', '스터디', '세미나', '대외활동'];
const IDS = ['arom-darom', 'mentor-mentee', 'study', 'seminar', 'external'];

describe('Activities', () => {
  it('판 다섯 장을 순서대로 그리고 첫 판 위에 #activities 앵커가 있다', () => {
    const { container } = render(<Activities />);

    const plates = [...container.querySelectorAll('[data-plate]')];
    expect(plates.map((plate) => plate.getAttribute('data-plate'))).toEqual([
      'activity-1',
      'activity-2',
      'activity-3',
      'activity-4',
      'activity-5',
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

  it('판마다 활동 링크 다섯 개가 해당 판으로 가고 지금 판만 aria-current다', () => {
    const { container } = render(<Activities />);

    container.querySelectorAll<HTMLElement>('[data-plate]').forEach((plate, index) => {
      const links = within(plate).getAllByRole('link');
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
});

/** 큰 글자 조각은 화면읽기에서 숨겨지지만 textContent에는 들어 있다. */
function visual(index: number): string {
  return [['아롬', '다롬'], ['멘토', '멘티'], ['스터디'], ['세미나'], ['대외', '활동']][index]?.join('') ?? '';
}
