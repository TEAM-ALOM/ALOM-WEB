import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SiteNav } from '@/features/site-nav/ui/SiteNav';

const EXPECTED = [
  ['커리큘럼', '/curriculum'],
  ['아카이브', '/archive'],
  ['자주 묻는 질문', '/question'],
  ['지원', '/#apply'],
];

describe('SiteNav', () => {
  it('데스크톱 링크의 목적지가 맞다', () => {
    render(<SiteNav />);

    const links = within(screen.getByRole('navigation', { name: '주요 메뉴' })).getAllByRole('link');
    expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual(EXPECTED);
  });

  it('모바일 메뉴 dialog에는 맨 위에 홈이 있고 나머지는 같은 링크다', () => {
    render(<SiteNav />);

    const dialog = document.querySelector('dialog');
    expect(dialog).not.toBeNull();
    const links = within(dialog as HTMLElement).getAllByRole('link', { hidden: true });
    expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([['홈', '/'], ...EXPECTED]);
    expect(screen.getByRole('button', { name: '메뉴' })).toBeInTheDocument();
  });
});

describe('MenuDialog 닫기', () => {
  // Safari는 dialog가 닫히는 순간을 전환하지 못한다. 그래서 먼저 옅게(data-closing) 한 뒤 닫는다.
  const setup = () => {
    vi.useFakeTimers();
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    render(<SiteNav />);
    const dialog = document.querySelector('dialog') as HTMLDialogElement;
    // 메서드(dialog.close)를 그대로 expect에 넘기면 lint(unbound-method)가 막으므로, 가짜 함수를 따로 들고 있는다.
    const close = vi.fn(() => dialog.removeAttribute('open'));
    dialog.close = close;
    dialog.setAttribute('open', '');
    return { dialog, close };
  };
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('닫기를 누르면 바로 닫지 않고 옅어진 뒤에 닫는다', () => {
    const { dialog, close } = setup();

    fireEvent.click(within(dialog).getByRole('button', { name: '닫기', hidden: true }));
    expect(dialog.hasAttribute('data-closing')).toBe(true);
    expect(close).not.toHaveBeenCalled();

    vi.advanceTimersByTime(200);
    expect(close).toHaveBeenCalledTimes(1);
    expect(dialog.hasAttribute('data-closing')).toBe(false);
  });

  it('Esc도 같은 길로 닫는다', () => {
    const { dialog, close } = setup();

    const cancel = new Event('cancel', { cancelable: true });
    dialog.dispatchEvent(cancel);
    expect(cancel.defaultPrevented).toBe(true);
    expect(dialog.hasAttribute('data-closing')).toBe(true);
    vi.advanceTimersByTime(200);
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('링크를 누르면 바로 닫는다(옅어지는 메뉴가 페이지 전환에 찍히지 않게)', () => {
    const { dialog, close } = setup();

    fireEvent.click(within(dialog).getByRole('link', { name: '아카이브', hidden: true }));
    expect(close).toHaveBeenCalledTimes(1);
    expect(dialog.hasAttribute('data-closing')).toBe(false);
  });

  it('움직임 줄이기 설정이면 바로 닫는다', () => {
    const { dialog, close } = setup();
    vi.stubGlobal('matchMedia', () => ({ matches: true }));

    fireEvent.click(within(dialog).getByRole('button', { name: '닫기', hidden: true }));
    expect(close).toHaveBeenCalledTimes(1);
  });
});
