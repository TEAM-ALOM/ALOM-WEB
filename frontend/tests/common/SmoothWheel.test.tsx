import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SmoothWheel } from '@/common/ui/SmoothWheel';

let scrollY = 0;

function wheel(deltaY: number, init: WheelEventInit = {}): WheelEvent {
  const event = new WheelEvent('wheel', { deltaY, cancelable: true, bubbles: true, ...init });
  document.body.dispatchEvent(event);
  return event;
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] });
  scrollY = 0;
  Object.defineProperty(window, 'scrollY', { configurable: true, get: () => scrollY });
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: 800 });
  Object.defineProperty(document.documentElement, 'scrollHeight', { configurable: true, value: 4000 });
  window.scrollTo = ((_x: number, top: number) => {
    scrollY = top;
  }) as typeof window.scrollTo;
  window.matchMedia = vi.fn().mockReturnValue({ matches: false });
});

afterEach(() => {
  cleanup();
  document.body.replaceChildren();
  vi.useRealTimers();
});

describe('SmoothWheel', () => {
  it('휠을 굴리면 한 번에 가지 않고 목표까지 차츰 따라붙는다', () => {
    render(<SmoothWheel />);

    const event = wheel(300);
    expect(event.defaultPrevented).toBe(true);
    vi.advanceTimersByTime(100);
    const early = scrollY;
    vi.advanceTimersByTime(2000);

    expect(early).toBeGreaterThan(0);
    expect(early).toBeLessThan(300);
    expect(scrollY).toBe(300);
  });

  it('이어서 굴린 만큼 목표가 쌓이고, 페이지 끝을 넘지 않는다', () => {
    render(<SmoothWheel />);

    wheel(300);
    wheel(300);
    vi.advanceTimersByTime(2000);
    expect(scrollY).toBe(600);

    wheel(99999);
    vi.advanceTimersByTime(4000);
    expect(scrollY).toBe(3200);
  });

  it('누르거나 키를 누르면 따라붙기를 멈춘다', () => {
    render(<SmoothWheel />);

    wheel(600);
    vi.advanceTimersByTime(100);
    window.dispatchEvent(new Event('pointerdown'));
    const stopped = scrollY;
    vi.advanceTimersByTime(2000);

    expect(scrollY).toBe(stopped);
  });

  it('홈(판이 있는 페이지), 확대, 안쪽에 스크롤 상자가 있는 자리는 건드리지 않는다', () => {
    render(<SmoothWheel />);

    expect(wheel(300, { ctrlKey: true }).defaultPrevented).toBe(false);

    const dialog = document.createElement('dialog');
    document.body.append(dialog);
    const inside = new WheelEvent('wheel', { deltaY: 300, cancelable: true, bubbles: true });
    dialog.dispatchEvent(inside);
    expect(inside.defaultPrevented).toBe(false);

    const plate = document.createElement('section');
    plate.setAttribute('data-plate', 'hero');
    document.body.append(plate);
    expect(wheel(300).defaultPrevented).toBe(false);
    expect(scrollY).toBe(0);
  });
});
