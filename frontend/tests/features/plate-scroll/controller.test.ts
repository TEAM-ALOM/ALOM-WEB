import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { JUMP_FADE_MS } from '@/features/plate-scroll/lib/paging';
import { startPlateScroll } from '@/features/plate-scroll/ui/controller';

const VIEW = 900;
const FRAME = 1000 / 60;

let scrollY = 0;
let stop: () => void = () => undefined;

/** 높이가 VIEW인 판 count장을 놓고, scrollTo가 scrollY를 바로 바꾸는 가짜 창을 만든다. */
function mount(count = 5): void {
  scrollY = 0;
  Object.defineProperty(window, 'scrollY', { configurable: true, get: () => scrollY });
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: VIEW });
  window.scrollTo = ((_x: number, top: number) => {
    scrollY = top;
  }) as typeof window.scrollTo;
  for (let i = 0; i < count; i++) {
    const plate = document.createElement('section');
    plate.setAttribute('data-plate', String(i));
    plate.id = `plate-${i}`;
    plate.getBoundingClientRect = () => ({ top: i * VIEW - scrollY, height: VIEW }) as DOMRect;
    document.body.append(plate);
  }
  stop = startPlateScroll();
}

function wheel(deltaY: number, deltaX = 0): WheelEvent {
  const event = new WheelEvent('wheel', { deltaY, deltaX, bubbles: true, cancelable: true });
  Object.defineProperty(event, 'timeStamp', { value: performance.now() });
  window.dispatchEvent(event);
  return event;
}

/** 휠 이벤트를 한 프레임 간격으로 차례로 보낸다. */
function stream(sizes: readonly number[]): void {
  for (const size of sizes) {
    wheel(size);
    vi.advanceTimersByTime(FRAME);
  }
}

/** start에서 시작해 ratio씩 잦아드는 관성. */
function momentum(start: number, ratio: number, floor = 1): number[] {
  const sizes: number[] = [];
  for (let size = start; size >= floor; size *= ratio) {
    sizes.push(Math.round(size));
  }
  return sizes;
}

const FINGER = [1, 3, 6, 10, 15, 20, 24];

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance'],
  });
});

afterEach(() => {
  stop();
  document.body.replaceChildren();
  vi.useRealTimers();
});

describe('startPlateScroll', () => {
  it('브라우저 스냅은 시작할 때 한 번 끄고, 판을 넘긴 뒤에도 다시 켜지 않는다', () => {
    mount();
    const root = document.documentElement;
    expect(root.style.scrollSnapType).toBe('none');

    stream(FINGER);
    vi.advanceTimersByTime(1500);

    expect(scrollY).toBe(VIEW);
    expect(root.style.scrollSnapType).toBe('none');
    stop();
    expect(root.style.scrollSnapType).toBe('');
  });

  it('한 번 밀면 관성이 길게 이어져도 한 판만 넘어간다', () => {
    mount();

    stream([...FINGER, ...momentum(22, 0.95)]);
    vi.advanceTimersByTime(1500);

    expect(scrollY).toBe(VIEW);
  });

  it('센 관성 가운데 이벤트 하나가 두 배로 들어와도(합쳐진 이벤트) 한 판만 넘어간다', () => {
    mount();
    const sizes = momentum(90, 0.97, 8);
    // 넘어가기 시작한 지 0.7초쯤 되는 자리의 이벤트 하나를 두 배로 만든다.
    const spike = 42 - FINGER.length;
    sizes[spike] = (sizes[spike] ?? 0) * 2;

    stream([...FINGER, 40, 65, 85, ...sizes]);
    vi.advanceTimersByTime(1500);

    expect(scrollY).toBe(VIEW);
  });

  it('넘어가는 도중에 조금 더 밀었다 말아도 도착한 판에서 뒤로 튕기지 않는다', () => {
    mount();
    stream(FINGER);
    vi.advanceTimersByTime(300);
    // 넘길 만큼은 아닌 새 밀기(작게 시작해 커진다)
    stream([1, 3, 7, 12]);
    vi.advanceTimersByTime(1000 - 300 - 4 * FRAME + 20);
    expect(scrollY).toBe(VIEW);

    // 도착한 뒤에 이어지는 작은 이벤트들: 판이 뒤로 가지 않는다.
    const seen: number[] = [];
    for (const size of [6, 5, 4, 3, 2, 1]) {
      wheel(size);
      seen.push(scrollY);
      vi.advanceTimersByTime(FRAME);
    }
    vi.advanceTimersByTime(1000);

    seen.forEach((y) => expect(y).toBeGreaterThanOrEqual(VIEW));
    expect(scrollY).toBe(VIEW);
  });

  it('살짝 밀어서는 판이 조금도 움직이지 않는다(시작할 때 끌려왔다 튕기지 않는다)', () => {
    mount();
    const seen: number[] = [];
    for (const size of [2, 3, 4, 5, 5, 4, 3, 2]) {
      wheel(size);
      seen.push(scrollY);
      vi.advanceTimersByTime(FRAME);
    }
    vi.advanceTimersByTime(1000);

    expect(seen.every((y) => y === 0)).toBe(true);
    expect(scrollY).toBe(0);
  });

  it('넘길 만큼 밀면 멈춘 자리에서 천천히 출발한다(첫 프레임에 튀지 않는다)', () => {
    mount();
    stream([4, 8, 12]);
    expect(scrollY).toBe(0);

    wheel(20);
    vi.advanceTimersByTime(FRAME * 2);

    // 두 프레임 뒤에도 판 높이의 2%를 넘지 않는다.
    expect(scrollY).toBeGreaterThan(0);
    expect(scrollY).toBeLessThan(VIEW * 0.02);
  });

  it('첫 프레임의 시각이 넘기기 시작한 시각보다 앞서도 엉뚱한 자리(맨 위)로 튀지 않는다', () => {
    mount();
    scrollY = VIEW;
    const seen: number[] = [];
    window.scrollTo = ((_x: number, top: number) => {
      seen.push(top);
      scrollY = top;
    }) as typeof window.scrollTo;
    // 브라우저는 프레임이 시작된 시각을 넘겨준다. 같은 프레임 안에서 받은 휠 이벤트보다 이르다.
    window.requestAnimationFrame = (step: FrameRequestCallback) =>
      window.setTimeout(() => step(performance.now() - 24), FRAME);

    stream(FINGER);
    vi.advanceTimersByTime(1500);

    expect(seen.length).toBeGreaterThan(10);
    expect(seen.every((y) => y >= VIEW && y <= VIEW * 2)).toBe(true);
    expect(scrollY).toBe(VIEW * 2);
  });

  it('세로 동작 중에 섞여 든 가로·0 이벤트도 삼킨다', () => {
    mount();
    stream([1, 3, 6]);

    expect(wheel(0, 0).defaultPrevented).toBe(true);
    expect(wheel(1, 3).defaultPrevented).toBe(true);
  });

  it('혼자 온 가로 스크롤은 건드리지 않는다', () => {
    mount();

    expect(wheel(1, 12).defaultPrevented).toBe(false);
    expect(scrollY).toBe(0);
  });

  it('판 사이에 멈춰 있으면(스크롤바, 키보드, 크기 변경) 잠시 뒤 가까운 판으로 간다', () => {
    mount();
    scrollY = VIEW + 380;
    window.dispatchEvent(new Event('scroll'));
    vi.advanceTimersByTime(1500);

    expect(scrollY).toBe(VIEW);
  });

  it('PageDown·화살표·스페이스로 한 판씩 넘긴다', () => {
    mount();

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'PageDown', bubbles: true, cancelable: true }));
    vi.advanceTimersByTime(1500);
    expect(scrollY).toBe(VIEW);

    window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', shiftKey: true, bubbles: true, cancelable: true }));
    vi.advanceTimersByTime(1500);
    expect(scrollY).toBe(0);
  });

  it('입력란에서 누른 키와 조합 키는 건드리지 않는다', () => {
    mount();
    const input = document.createElement('input');
    document.body.append(input);

    const typed = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true });
    input.dispatchEvent(typed);
    const combo = new KeyboardEvent('keydown', { key: 'ArrowDown', metaKey: true, bubbles: true, cancelable: true });
    window.dispatchEvent(combo);
    vi.advanceTimersByTime(1500);

    expect(typed.defaultPrevented).toBe(false);
    expect(combo.defaultPrevented).toBe(false);
    expect(scrollY).toBe(0);
  });

  describe('같은 페이지의 앵커 링크', () => {
    function link(href: string): HTMLAnchorElement {
      const anchor = document.createElement('a');
      anchor.href = href;
      document.body.append(anchor);
      return anchor;
    }
    const click = (anchor: HTMLAnchorElement, init: MouseEventInit = {}): MouseEvent => {
      const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ...init });
      anchor.dispatchEvent(event);
      return event;
    };

    afterEach(() => {
      window.history.replaceState(null, '', '/');
    });

    it('옆 판으로는 판을 넘길 때처럼 천천히 간다', () => {
      mount();
      const event = click(link('#plate-1'));

      expect(event.defaultPrevented).toBe(true);
      expect(document.documentElement.hasAttribute('data-plate-jump')).toBe(false);
      vi.advanceTimersByTime(300);
      expect(scrollY).toBeGreaterThan(0);
      expect(scrollY).toBeLessThan(VIEW);
      vi.advanceTimersByTime(1200);
      expect(scrollY).toBe(VIEW);
      expect(window.location.hash).toBe('#plate-1');
    });

    it('판을 건너뛰는 먼 자리로는 화면을 흐리게 지웠다가 그 자리에서 다시 드러낸다', () => {
      mount();
      const root = document.documentElement;
      const event = click(link('/#plate-4'));

      expect(event.defaultPrevented).toBe(true);
      expect(root.hasAttribute('data-plate-jump')).toBe(true);
      // 흐려지는 동안에는 움직이지 않는다.
      vi.advanceTimersByTime(JUMP_FADE_MS - 20);
      expect(scrollY).toBe(0);

      vi.advanceTimersByTime(40);
      expect(scrollY).toBe(VIEW * 4);
      expect(root.hasAttribute('data-plate-jump')).toBe(false);
      expect(window.location.hash).toBe('#plate-4');
    });

    it('지금 페이지로 가는 링크(로고)는 맨 위로 데려간다', () => {
      mount();
      scrollY = VIEW * 3;
      window.history.replaceState(null, '', '/#plate-3');
      const event = click(link('/'));

      expect(event.defaultPrevented).toBe(true);
      vi.advanceTimersByTime(JUMP_FADE_MS + 20);
      expect(scrollY).toBe(0);
      expect(window.location.hash).toBe('');
    });

    it('이미 맨 위에 있으면 로고를 눌러도 아무 일도 없다', () => {
      mount();
      const event = click(link('/'));

      expect(event.defaultPrevented).toBe(true);
      expect(document.documentElement.hasAttribute('data-plate-jump')).toBe(false);
      vi.advanceTimersByTime(1500);
      expect(scrollY).toBe(0);
    });

    it('다른 페이지로 가는 링크, 새 탭으로 여는 누름, 없는 자리는 건드리지 않는다', () => {
      mount();

      expect(click(link('/archive#plate-3')).defaultPrevented).toBe(false);
      expect(click(link('#plate-3'), { metaKey: true }).defaultPrevented).toBe(false);
      expect(click(link('#nowhere')).defaultPrevented).toBe(false);
      vi.advanceTimersByTime(1500);
      expect(scrollY).toBe(0);
    });

    it('정리하면 흐리게 지우던 표시도 걷는다', () => {
      mount();
      click(link('#plate-4'));
      stop();

      expect(document.documentElement.hasAttribute('data-plate-jump')).toBe(false);
      vi.advanceTimersByTime(1000);
      expect(scrollY).toBe(0);
    });
  });
});
