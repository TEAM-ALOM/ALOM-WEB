import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { REVIEW_INTERVAL_MS, REVIEWS } from '@/features/reviews/lib/content';
import { Reviews } from '@/features/reviews/ui/Reviews';

describe('Reviews', () => {
  it('후기 5개를 인용으로 두고 처음에는 첫 후기만 보여 준다', () => {
    const { container } = render(<Reviews />);

    expect(container.querySelectorAll('blockquote')).toHaveLength(5);
    expect(container.querySelectorAll('figure:not([aria-hidden="true"])')).toHaveLength(1);
    // 보이는 후기는 aria-hidden으로 가린다(jsdom은 CSS를 읽지 않아 toBeVisible로는 가릴 수 없다).
    expect(screen.getByText(/예비대학 멘토를 진행할 정도로/).closest('figure')).not.toHaveAttribute(
      'aria-hidden',
      'true',
    );
  });

  it('이름을 누르면 그 사람의 후기로 바뀐다', () => {
    const { container } = render(<Reviews />);
    const buttons = within(screen.getByRole('list', { name: '후기 고르기' })).getAllByRole('button');

    expect(buttons).toHaveLength(5);
    expect(buttons[0]).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(screen.getByRole('button', { name: /김O균/ }));

    expect(screen.getByRole('button', { name: /김O균/ })).toHaveAttribute('aria-pressed', 'true');
    expect(buttons[0]).toHaveAttribute('aria-pressed', 'false');
    const shown = container.querySelectorAll('figure:not([aria-hidden="true"])');
    expect(shown).toHaveLength(1);
    expect(shown[0]).toHaveTextContent('김O균');
  });

  it('후기마다 멘트 위에 점으로 찍은 익명 얼굴을 꾸밈으로 붙인다', () => {
    const { container } = render(<Reviews />);

    const faces = container.querySelectorAll('figure svg[aria-hidden="true"]');
    expect(faces).toHaveLength(5);
    faces.forEach((face) => expect(face.nextElementSibling?.tagName).toBe('BLOCKQUOTE'));
    expect(container.querySelectorAll('button svg')).toHaveLength(0);
  });

  it('제목과 판 이름표를 단다', () => {
    const { container } = render(<Reviews />);

    expect(screen.getByRole('heading', { level: 2, name: '아롬 부원들의 이야기' })).toBeInTheDocument();
    expect(container.querySelector('section[data-plate="reviews"]#reviews')).not.toBeNull();
  });
});

describe('Reviews: 저절로 넘어가기', () => {
  /** 판이 화면에 보이는지를 정해 주는 가짜 관찰자. jsdom에는 IntersectionObserver가 없다. */
  function observeAs(isIntersecting: boolean): void {
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        private readonly report: (entries: { isIntersecting: boolean }[]) => void;

        constructor(report: (entries: { isIntersecting: boolean }[]) => void) {
          this.report = report;
        }

        observe(): void {
          this.report([{ isIntersecting }]);
        }

        disconnect(): void {
          // 치울 것이 없다.
        }
      },
    );
  }

  beforeEach(() => {
    observeAs(true);
  });

  const shownAuthor = (container: HTMLElement) =>
    container.querySelector('figure:not([aria-hidden="true"]) figcaption span')?.textContent;
  const wait = (ms: number): void => {
    act(() => {
      vi.advanceTimersByTime(ms);
    });
  };

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('시간이 지나면 다음 후기로 넘어가고, 마지막 다음에는 처음으로 돌아온다', () => {
    vi.useFakeTimers();
    const { container } = render(<Reviews />);

    wait(REVIEW_INTERVAL_MS - 100);
    expect(shownAuthor(container)).toBe(REVIEWS[0]?.author);
    wait(200);
    expect(shownAuthor(container)).toBe(REVIEWS[1]?.author);

    for (let turn = 1; turn < REVIEWS.length; turn++) {
      wait(REVIEW_INTERVAL_MS);
    }
    expect(shownAuthor(container)).toBe(REVIEWS[0]?.author);
  });

  it('후기 글에 마우스를 올려 둔 것으로는 멈추지 않는다', () => {
    vi.useFakeTimers();
    const { container } = render(<Reviews />);

    fireEvent.pointerEnter(container.querySelector('[aria-live]') as Element, { pointerType: 'mouse' });
    wait(REVIEW_INTERVAL_MS + 100);
    expect(shownAuthor(container)).toBe(REVIEWS[1]?.author);
  });

  it('멈췄다 풀리면 남은 시간부터 이어서 센다', () => {
    vi.useFakeTimers();
    const { container } = render(<Reviews />);
    const list = screen.getByRole('list', { name: '후기 고르기' });

    wait(REVIEW_INTERVAL_MS - 500);
    fireEvent.pointerEnter(list, { pointerType: 'mouse' });
    wait(REVIEW_INTERVAL_MS);
    expect(shownAuthor(container)).toBe(REVIEWS[0]?.author);
    fireEvent.pointerLeave(list, { pointerType: 'mouse' });
    wait(600);
    expect(shownAuthor(container)).toBe(REVIEWS[1]?.author);
    // 다음 후기는 다시 온전한 시간을 갖는다.
    wait(REVIEW_INTERVAL_MS - 200);
    expect(shownAuthor(container)).toBe(REVIEWS[1]?.author);
  });

  it('이름에 마우스를 올려 두었거나 초점이 있으면 멈추고, 떠나면 다시 넘어간다', () => {
    vi.useFakeTimers();
    const { container } = render(<Reviews />);
    const list = screen.getByRole('list', { name: '후기 고르기' });

    fireEvent.pointerEnter(list, { pointerType: 'mouse' });
    wait(REVIEW_INTERVAL_MS * 3);
    expect(shownAuthor(container)).toBe(REVIEWS[0]?.author);
    fireEvent.pointerLeave(list, { pointerType: 'mouse' });

    const button = within(list).getAllByRole('button')[2];
    act(() => {
      button?.focus();
    });
    wait(REVIEW_INTERVAL_MS * 3);
    expect(shownAuthor(container)).toBe(REVIEWS[0]?.author);
    act(() => {
      button?.blur();
    });

    wait(REVIEW_INTERVAL_MS + 100);
    expect(shownAuthor(container)).toBe(REVIEWS[1]?.author);
  });

  it('손가락으로 누른 것은 마우스 올림으로 치지 않는다(iOS는 누를 때 mouseenter를 보내고 mouseleave를 늦게 보낸다)', () => {
    vi.useFakeTimers();
    const { container } = render(<Reviews />);
    const list = screen.getByRole('list', { name: '후기 고르기' });

    fireEvent.pointerEnter(list, { pointerType: 'touch' });
    fireEvent.mouseEnter(list);
    wait(REVIEW_INTERVAL_MS + 100);
    expect(shownAuthor(container)).toBe(REVIEWS[1]?.author);
  });

  it('저절로 넘어간 것은 읽어 주지 않고, 직접 고른 것만 읽어 준다', () => {
    vi.useFakeTimers();
    const { container } = render(<Reviews />);
    const live = () => container.querySelector('[aria-live]')?.getAttribute('aria-live');

    wait(REVIEW_INTERVAL_MS + 100);
    expect(live()).toBe('off');

    fireEvent.click(screen.getByRole('button', { name: /홍O기/ }));
    expect(live()).toBe('polite');
  });

  it('판이 화면에 없으면 넘어가지 않는다', () => {
    observeAs(false);
    vi.useFakeTimers();
    const { container } = render(<Reviews />);

    wait(REVIEW_INTERVAL_MS * 3);

    expect(shownAuthor(container)).toBe(REVIEWS[0]?.author);
  });

  it('움직임 줄이기 설정이면 저절로 넘어가지 않는다', () => {
    vi.useFakeTimers();
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList);
    const { container } = render(<Reviews />);

    wait(REVIEW_INTERVAL_MS * 3);

    expect(shownAuthor(container)).toBe(REVIEWS[0]?.author);
  });
});
