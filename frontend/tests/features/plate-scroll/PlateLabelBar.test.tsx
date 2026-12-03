import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PlateLabelBar } from '@/features/plate-scroll/ui/PlateLabelBar';

const VIEW = 900;
let scrollY = 0;

/** 높이가 VIEW인 판을 이름표와 함께 놓는다. 이름표가 없는 판은 빈 문자열. */
function plates(labels: readonly string[]): void {
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: VIEW });
  labels.forEach((label, index) => {
    const plate = document.createElement('section');
    plate.setAttribute('data-plate', String(index));
    if (label) {
      plate.setAttribute('data-plate-label', label);
    }
    plate.getBoundingClientRect = () =>
      ({ top: index * VIEW - scrollY, bottom: (index + 1) * VIEW - scrollY }) as DOMRect;
    document.body.append(plate);
  });
}

function scrollTo(top: number): void {
  scrollY = top;
  act(() => {
    window.dispatchEvent(new Event('scroll'));
    vi.advanceTimersByTime(20);
  });
}

const shown = (): string[] =>
  Array.from(document.querySelectorAll('[data-plate-label-bar] [data-current="true"]'), (node) => node.textContent);

beforeEach(() => {
  scrollY = 0;
  vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] });
});

afterEach(() => {
  cleanup();
  document.body.replaceChildren();
  vi.useRealTimers();
});

describe('PlateLabelBar', () => {
  it('화면 가운데에 있는 판의 이름표 하나만 드러내고, 이름표가 없는 판에서는 비운다', () => {
    plates(['', '커리큘럼', '선후배 멘토링', '프로젝트 발표회']);
    render(<PlateLabelBar />);
    act(() => {
      vi.advanceTimersByTime(20);
    });

    expect(shown()).toEqual([]);
    scrollTo(VIEW);
    expect(shown()).toEqual(['커리큘럼']);
    // 판의 절반을 넘기 전에는 앞의 이름이 그대로다.
    scrollTo(VIEW * 1.4);
    expect(shown()).toEqual(['커리큘럼']);
    scrollTo(VIEW * 1.6);
    expect(shown()).toEqual(['선후배 멘토링']);
  });

  it('이름표는 화면읽기에서 숨기고(구역 제목은 판 안에 있다), 같은 이름은 한 번만 놓는다', () => {
    plates(['', '후기', '후기']);
    render(<PlateLabelBar />);
    act(() => {
      vi.advanceTimersByTime(20);
    });

    const bar = document.querySelector('[data-plate-label-bar]');
    expect(bar).toHaveAttribute('aria-hidden', 'true');
    expect(bar?.querySelectorAll('span')).toHaveLength(1);
  });
});
