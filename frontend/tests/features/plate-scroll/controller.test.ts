import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { JUMP_ARRIVE_MS, JUMP_FADE_MS, JUMP_TRAVEL } from '@/features/plate-scroll/lib/paging';
import { startPlateScroll } from '@/features/plate-scroll/ui/controller';

const VIEW = 900;
const FRAME = 1000 / 60;

/** 판을 담은 상자가 스크롤된 거리. 상자의 scrollTop이 이 값을 읽고 쓴다. */
let scrollY = 0;
/** 컨트롤러가 상자를 옮길 때마다 적는 자리들. 보고 싶은 테스트가 배열을 넣는다. */
let written: number[] | null = null;
let scroller: HTMLElement = document.createElement('div');
let stop: () => void = () => undefined;

/**
 * 높이가 VIEW인 상자에 판 count장을 놓는다. 판의 높이는 VIEW이고, heights에 적은 번호의 판만 그 높이다.
 * jsdom은 배치를 하지 않아서 스크롤과 크기를 흉내 낸다.
 */
function mount(count = 5, heights: Record<number, number> = {}): void {
  scrollY = 0;
  written = null;
  scroller = document.createElement('div');
  scroller.setAttribute('data-plate-scroller', '');
  Object.defineProperty(scroller, 'scrollTop', {
    configurable: true,
    get: () => scrollY,
    set: (top: number) => {
      written?.push(top);
      scrollY = top;
    },
  });
  Object.defineProperty(scroller, 'clientHeight', { configurable: true, value: VIEW });
  scroller.getBoundingClientRect = () => ({ top: 0, height: VIEW }) as DOMRect;
  let top = 0;
  for (let i = 0; i < count; i++) {
    const plate = document.createElement('section');
    const height = heights[i] ?? VIEW;
    const start = top;
    plate.setAttribute('data-plate', String(i));
    plate.id = `plate-${i}`;
    plate.getBoundingClientRect = () => ({ top: start - scrollY, height }) as DOMRect;
    scroller.append(plate);
    top += height;
  }
  document.body.append(scroller);
  stop = startPlateScroll(scroller);
}

/** 컨트롤러가 아닌 것(브라우저의 초점 이동, 페이지에서 찾기)이 상자를 옮긴 것처럼 한다. */
function scrolledTo(top: number): void {
  scrollY = top;
  scroller.dispatchEvent(new Event('scroll'));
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
  window.sessionStorage.clear();
  // jsdom에는 ResizeObserver가 없다. 흉내 낸 테스트가 남긴 것을 걷는다.
  Reflect.deleteProperty(globalThis, 'ResizeObserver');
  vi.useRealTimers();
});

describe('startPlateScroll', () => {
  it('브라우저 스냅은 시작할 때 한 번 끄고, 판을 넘긴 뒤에도 다시 켜지 않는다', () => {
    mount();
    expect(scroller.style.scrollSnapType).toBe('none');

    stream(FINGER);
    vi.advanceTimersByTime(1500);

    expect(scrollY).toBe(VIEW);
    expect(scroller.style.scrollSnapType).toBe('none');
    stop();
    expect(scroller.style.scrollSnapType).toBe('');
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
    written = seen;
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

  it('판 사이에 멈춰 있으면(초점 이동, 크기 변경) 잠시 뒤 가까운 판으로 간다', () => {
    mount();
    scrolledTo(VIEW + 380);
    vi.advanceTimersByTime(1500);

    expect(scrollY).toBe(VIEW);
  });

  it('맨 아래에서 더 내리다가 쉬지 않고 올리면 앞 판으로 간다(끝에서 민 것의 관성으로 삼키지 않는다)', () => {
    mount();
    scrollY = VIEW * 4;
    // 끝에서 더 내린다: 움직이지 않는다.
    stream([...FINGER, ...momentum(22, 0.9, 6)]);
    expect(scrollY).toBe(VIEW * 4);

    // 손을 쉬지 않고 바로 올린다.
    stream(FINGER.map((size) => -size));
    vi.advanceTimersByTime(1500);

    expect(scrollY).toBe(VIEW * 3);
  });

  it('끝에서 민 휠은 삼킨다(상자 밖으로 넘어가면 문서가 끌린다)', () => {
    mount();
    scrollY = VIEW * 4;

    expect(wheel(40).defaultPrevented).toBe(true);
    expect(scrollY).toBe(VIEW * 4);
  });

  it('화면 크기가 바뀌어 판의 자리가 달라지면 보던 판에 바로 다시 맞춘다', () => {
    let resized: () => void = () => undefined;
    Object.defineProperty(globalThis, 'ResizeObserver', {
      configurable: true,
      value: class {
        constructor(callback: () => void) {
          resized = callback;
        }
        observe(): void {}
        disconnect(): void {}
      },
    });
    mount();
    stream(FINGER);
    vi.advanceTimersByTime(1500);
    expect(scrollY).toBe(VIEW);

    // 주소창이 접혀 화면이 100px 높아졌다. 판도 그만큼 길어져서 둘째 판은 1000에서 시작한다.
    Object.defineProperty(scroller, 'clientHeight', { configurable: true, value: VIEW + 100 });
    scroller.querySelectorAll<HTMLElement>('section').forEach((plate, index) => {
      plate.getBoundingClientRect = () => ({ top: index * (VIEW + 100) - scrollY, height: VIEW + 100 }) as DOMRect;
    });
    resized();

    expect(scrollY).toBe(VIEW + 100);
  });

  it('크기는 그대로인데 크기 감시가 늦게 처음 불려도, 그 사이 다른 곳으로 옮겨 간 자리를 되돌리지 않는다(다른 페이지에서 메뉴의 지원)', () => {
    let resized: () => void = () => undefined;
    Object.defineProperty(globalThis, 'ResizeObserver', {
      configurable: true,
      value: class {
        constructor(callback: () => void) {
          resized = callback;
        }
        observe(): void {}
        disconnect(): void {}
      },
    });
    mount();
    // 라우터가 주소의 #apply로 상자를 옮겼다. 스크롤 이벤트는 아직 오지 않았다.
    scrollY = VIEW * 4;
    // WebKit은 크기 감시의 첫 호출을 그 뒤에 보낸다.
    resized();

    expect(scrollY).toBe(VIEW * 4);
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

  describe('손가락으로 넘기기', () => {
    /** 손가락 하나의 터치 이벤트. jsdom에는 Touch가 없어 필요한 값만 붙인다. */
    function touch(type: string, y: number | null, x = 100, cancelable = true): Event {
      const event = new Event(type, { bubbles: true, cancelable });
      const touches = y === null ? [] : [{ clientX: x, clientY: y }];
      Object.defineProperty(event, 'touches', { value: touches });
      Object.defineProperty(event, 'timeStamp', { value: performance.now() });
      window.dispatchEvent(event);
      return event;
    }

    /** from에서 to까지 steps 프레임에 걸쳐 끌고 뗀다(화면 좌표, 위로 끌면 아래 판). */
    function swipe(from: number, to: number, steps: number): void {
      touch('touchstart', from);
      for (let i = 1; i <= steps; i++) {
        vi.advanceTimersByTime(FRAME);
        touch('touchmove', from + ((to - from) * i) / steps);
      }
      touch('touchend', null);
    }

    it('세게 튕겨도 한 판만 넘어간다', () => {
      mount();
      swipe(700, 100, 4);
      vi.advanceTimersByTime(1500);

      expect(scrollY).toBe(VIEW);
    });

    it('천천히 조금만 끌어도 한 판 넘어간다', () => {
      mount();
      swipe(500, 460, 20);
      vi.advanceTimersByTime(1500);

      expect(scrollY).toBe(VIEW);
    });

    it('톡 친 정도는 제자리에 있다', () => {
      mount();
      swipe(500, 490, 10);
      vi.advanceTimersByTime(1500);

      expect(scrollY).toBe(0);
    });

    it('화면보다 긴 판에서는 한 번 밀면 그 판의 끝까지, 한 번 더 밀면 다음 판으로 간다(브라우저 스크롤에 맡기지 않는다)', () => {
      mount(4, { 1: VIEW + 200 });
      scrollY = VIEW;

      swipe(700, 400, 6);
      vi.advanceTimersByTime(1500);
      expect(scrollY).toBe(VIEW + 200);

      swipe(700, 400, 6);
      vi.advanceTimersByTime(1500);
      expect(scrollY).toBe(VIEW * 2 + 200);

      // 되돌아올 때는 긴 판의 끝이 보이는 자리, 그다음이 판의 처음이다.
      swipe(400, 700, 6);
      vi.advanceTimersByTime(1500);
      expect(scrollY).toBe(VIEW + 200);
      swipe(400, 700, 6);
      vi.advanceTimersByTime(1500);
      expect(scrollY).toBe(VIEW);
    });

    it('마지막 판에서 더 내리려는 터치는 받지 않고 버린다. 그 뒤에 올리면 앞 판으로 간다', () => {
      mount();
      scrollY = VIEW * 4;

      touch('touchstart', 700);
      vi.advanceTimersByTime(FRAME);
      const moved = touch('touchmove', 500);
      touch('touchend', null);
      vi.advanceTimersByTime(1500);
      // 브라우저에 넘기지 않는다: 넘기면 문서가 끌리며 주소창과 앱의 띠가 움직인다.
      expect(moved.defaultPrevented).toBe(true);
      expect(scrollY).toBe(VIEW * 4);

      swipe(400, 700, 6);
      vi.advanceTimersByTime(1500);
      expect(scrollY).toBe(VIEW * 3);
    });

    it('맨 위 판을 벗어나면 브라우저가 세로 터치로 상자를 끌지 못하게 막고, 맨 위에서는 푼다', () => {
      mount();
      expect(scroller.style.touchAction).toBe('');

      swipe(700, 400, 6);
      vi.advanceTimersByTime(1500);
      expect(scrollY).toBe(VIEW);
      // 가로로 넘기는 줄과 두 손가락 확대는 남긴다.
      expect(scroller.style.touchAction).toBe('pan-x pinch-zoom');

      swipe(400, 700, 6);
      vi.advanceTimersByTime(1500);
      expect(scrollY).toBe(0);
      expect(scroller.style.touchAction).toBe('');

      scrolledTo(VIEW * 2);
      expect(scroller.style.touchAction).toBe('pan-x pinch-zoom');
      stop();
      expect(scroller.style.touchAction).toBe('');
    });

    it('마지막 판에서 첫 움직임이 옆으로 치우쳐도 브라우저에 넘기지 않는다. 그 뒤에 올리면 앞 판으로 간다', () => {
      mount();
      scrolledTo(VIEW * 4);

      touch('touchstart', 700);
      vi.advanceTimersByTime(FRAME);
      // 손가락이 닿으며 옆으로 3px, 위로 1px 떨린다. 아직 방향을 정하지 않는다.
      touch('touchmove', 699, 103);
      vi.advanceTimersByTime(FRAME);
      const moved = touch('touchmove', 500, 106);
      touch('touchend', null);
      vi.advanceTimersByTime(1500);
      expect(moved.defaultPrevented).toBe(true);
      expect(scrollY).toBe(VIEW * 4);

      swipe(400, 700, 6);
      vi.advanceTimersByTime(1500);
      expect(scrollY).toBe(VIEW * 3);
    });

    it('막아 둔 동안에는 처음에 옆으로 조금 떨린 터치도 한 판 넘긴다', () => {
      mount();
      scrolledTo(VIEW);

      touch('touchstart', 700);
      vi.advanceTimersByTime(FRAME);
      touch('touchmove', 699, 103);
      for (let i = 1; i <= 6; i++) {
        vi.advanceTimersByTime(FRAME);
        touch('touchmove', 700 - i * 50, 104);
      }
      touch('touchend', null);
      vi.advanceTimersByTime(1500);

      expect(scrollY).toBe(VIEW * 2);
    });

    it('막아 둔 동안에는 취소할 수 없는 터치도 직접 옮겨 한 판 넘긴다(브라우저는 끌지 못한다)', () => {
      mount();
      scrolledTo(VIEW);

      touch('touchstart', 700);
      for (let i = 1; i <= 6; i++) {
        vi.advanceTimersByTime(FRAME);
        touch('touchmove', 700 - i * 50, 100, false);
      }
      touch('touchend', null);
      vi.advanceTimersByTime(1500);

      expect(scrollY).toBe(VIEW * 2);
    });

    it('가로로 끄는 터치(기록 줄)는 막아 둔 동안에도 브라우저에 맡긴다', () => {
      mount();
      scrolledTo(VIEW);

      touch('touchstart', 500, 300);
      vi.advanceTimersByTime(FRAME);
      const moved = touch('touchmove', 498, 240);
      touch('touchend', null);
      vi.advanceTimersByTime(1500);

      expect(moved.defaultPrevented).toBe(false);
      expect(scrollY).toBe(VIEW);
    });

    describe('움직임 줄이기 설정', () => {
      beforeEach(() => {
        vi.spyOn(window, 'matchMedia').mockReturnValue({
          matches: true,
          addEventListener: () => undefined,
          removeEventListener: () => undefined,
        } as unknown as MediaQueryList);
      });

      afterEach(() => {
        vi.restoreAllMocks();
      });

      it('터치로 밀면 미끄러지지 않고 다음 판에 바로 놓인다(자유 스크롤에 맡기지 않는다)', () => {
        mount();
        expect(scroller.style.scrollSnapType).toBe('none');

        touch('touchstart', 700);
        vi.advanceTimersByTime(FRAME);
        const moved = touch('touchmove', 500);
        touch('touchend', null);

        // 시간을 흘리지 않아도 이미 다음 판이다.
        expect(moved.defaultPrevented).toBe(true);
        expect(scrollY).toBe(VIEW);
        expect(scroller.style.touchAction).toBe('pan-x pinch-zoom');
      });

      it('휠과 키보드로도 한 판씩 바로 넘어간다', () => {
        mount();
        stream(FINGER);
        expect(scrollY).toBe(VIEW);

        vi.advanceTimersByTime(1500);
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'PageDown', bubbles: true, cancelable: true }));
        expect(scrollY).toBe(VIEW * 2);
      });

      it('마지막 판에서 더 내리려는 터치는 버리고, 판 사이에 놓이면 가까운 판에 바로 놓는다', () => {
        mount();
        scrolledTo(VIEW * 4);
        touch('touchstart', 700);
        vi.advanceTimersByTime(FRAME);
        expect(touch('touchmove', 500).defaultPrevented).toBe(true);
        touch('touchend', null);
        expect(scrollY).toBe(VIEW * 4);

        scrolledTo(VIEW * 2 + 300);
        vi.advanceTimersByTime(1500);
        expect(scrollY).toBe(VIEW * 2);
      });
    });

    it('첫 판에서 아래로 당기는 것은 브라우저에 맡긴다(당겨서 새로고침)', () => {
      mount();

      touch('touchstart', 300);
      vi.advanceTimersByTime(FRAME);
      const moved = touch('touchmove', 500);
      touch('touchend', null);

      expect(moved.defaultPrevented).toBe(false);
      expect(scrollY).toBe(0);
    });

    it('넘어가는 도중에 다시 밀면 가던 판에서 딱 한 판 더 간다', () => {
      mount();
      swipe(700, 400, 6);
      vi.advanceTimersByTime(300);
      expect(scrollY).toBeLessThan(VIEW);

      swipe(700, 400, 6);
      vi.advanceTimersByTime(1500);

      expect(scrollY).toBe(VIEW * 2);
    });

    it('넘어가는 도중에 톡 치면 가던 판에서 멈춘다', () => {
      mount();
      swipe(700, 400, 6);
      vi.advanceTimersByTime(300);

      swipe(500, 495, 3);
      vi.advanceTimersByTime(1500);

      expect(scrollY).toBe(VIEW);
    });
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

    it('판을 건너뛰는 먼 자리로는 가는 쪽으로 미끄러지며 흐려졌다가, 도착할 자리 앞에서 드러나며 마저 들어온다', () => {
      mount();
      const root = document.documentElement;
      const event = click(link('/#plate-4'));
      const travel = VIEW * JUMP_TRAVEL;

      expect(event.defaultPrevented).toBe(true);
      expect(root.hasAttribute('data-plate-jump')).toBe(true);
      // 흐려지는 동안에는 가는 쪽으로 조금만 움직인다. 사이의 판으로 넘어가지 않는다.
      vi.advanceTimersByTime(JUMP_FADE_MS - 20);
      expect(scrollY).toBeGreaterThan(0);
      expect(scrollY).toBeLessThanOrEqual(travel);

      // 드러날 때는 도착할 자리의 바로 앞에 와 있다.
      vi.advanceTimersByTime(40);
      expect(root.hasAttribute('data-plate-jump')).toBe(false);
      expect(scrollY).toBeGreaterThanOrEqual(VIEW * 4 - travel);
      expect(scrollY).toBeLessThan(VIEW * 4);

      vi.advanceTimersByTime(JUMP_ARRIVE_MS + 40);
      expect(scrollY).toBe(VIEW * 4);
      expect(window.location.hash).toBe('#plate-4');
    });

    it('위로 건너뛸 때는 도착할 자리의 아래에서 올라온다', () => {
      mount();
      scrollY = VIEW * 4;
      click(link('#plate-0'));

      vi.advanceTimersByTime(JUMP_FADE_MS + 20);
      expect(scrollY).toBeGreaterThan(0);
      expect(scrollY).toBeLessThanOrEqual(VIEW * JUMP_TRAVEL);
      vi.advanceTimersByTime(JUMP_ARRIVE_MS + 40);
      expect(scrollY).toBe(0);
    });

    it('지금 페이지로 가는 링크(로고)는 맨 위로 데려간다', () => {
      mount();
      scrollY = VIEW * 3;
      window.history.replaceState(null, '', '/#plate-3');
      const event = click(link('/'));

      expect(event.defaultPrevented).toBe(true);
      vi.advanceTimersByTime(JUMP_FADE_MS + JUMP_ARRIVE_MS + 40);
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

    it('도착한 자리로 초점도 옮긴다(메뉴의 지원)', () => {
      mount();
      const target = document.getElementById('plate-1');

      click(link('#plate-1'));
      vi.advanceTimersByTime(FRAME * 2);

      expect(document.activeElement).toBe(target);
      expect(target?.getAttribute('tabindex')).toBe('-1');
    });

    it('이미 그 자리에 있어도 초점은 옮긴다(맨 위에서 누른 본문으로 건너뛰기)', () => {
      mount();

      click(link('#plate-0'));
      vi.advanceTimersByTime(FRAME * 2);

      expect(document.activeElement).toBe(document.getElementById('plate-0'));
      expect(scrollY).toBe(0);
    });

    it('판을 건너뛰는 도중의 키와 터치는 도착할 판을 바꾸지 못한다', () => {
      mount();
      click(link('#plate-4'));
      vi.advanceTimersByTime(JUMP_FADE_MS / 2);

      const key = new KeyboardEvent('keydown', { key: 'PageUp', bubbles: true, cancelable: true });
      window.dispatchEvent(key);
      const touch = (type: string, y: number | null) => {
        const event = new Event(type, { bubbles: true, cancelable: true });
        Object.defineProperty(event, 'touches', { value: y === null ? [] : [{ clientX: 100, clientY: y }] });
        Object.defineProperty(event, 'timeStamp', { value: performance.now() });
        window.dispatchEvent(event);
      };
      touch('touchstart', 300);
      touch('touchmove', 520);
      touch('touchend', null);
      vi.advanceTimersByTime(3000);

      expect(key.defaultPrevented).toBe(true);
      expect(scrollY).toBe(4 * VIEW);
    });

    it('Tab으로 다음 판의 링크에 초점이 가서 조금만 스크롤돼도 앞 판으로 되돌아가지 않는다', () => {
      mount();
      const next = link('/somewhere');
      next.getBoundingClientRect = () => ({ top: VIEW + 100 - scrollY, height: 40 }) as DOMRect;
      document.getElementById('plate-1')?.append(next);

      next.focus();
      // 브라우저가 링크가 겨우 보일 만큼만 스크롤한다. 가까운 판은 아직 앞 판이다.
      scrolledTo(240);
      vi.advanceTimersByTime(2000);

      expect(scrollY).toBe(VIEW);
    });

    it('홈을 떠났다가 뒤로 가기로 돌아오면 보던 판에서 연다', () => {
      mount();
      stream(FINGER);
      vi.advanceTimersByTime(1500);
      expect(scrollY).toBe(VIEW);
      stop();
      document.body.replaceChildren();

      window.dispatchEvent(new PopStateEvent('popstate'));
      mount();

      expect(scrollY).toBe(VIEW);
    });

    it('링크를 눌러 홈으로 들어오면 전에 보던 판이 아니라 맨 위에서 연다', () => {
      mount();
      stream(FINGER);
      vi.advanceTimersByTime(1500);
      stop();
      document.body.replaceChildren();

      // 뒤로 갔다가(다른 페이지) 거기서 링크를 눌러 홈으로 온다.
      window.dispatchEvent(new PopStateEvent('popstate'));
      click(link('/'));
      mount();

      expect(scrollY).toBe(0);
    });

    it('정리하면 흐리게 지우던 표시도 걷는다', () => {
      mount();
      click(link('#plate-4'));
      stop();

      expect(document.documentElement.hasAttribute('data-plate-jump')).toBe(false);
      const stoppedAt = scrollY;
      vi.advanceTimersByTime(1000);
      expect(scrollY).toBe(stoppedAt);
    });
  });
});
