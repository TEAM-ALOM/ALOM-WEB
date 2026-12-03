import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { openAtTopOnReload, RELOAD_TOP_SCRIPT } from '@/features/plate-scroll/lib/reloadTop';

const root = document.documentElement;
/** 판을 담은 상자가 스크롤된 거리. 홈에서는 문서가 아니라 이 상자가 스크롤한다. */
let scrollY = 0;
let box: HTMLElement = document.createElement('div');

function arriveBy(type: string): void {
  vi.spyOn(performance, 'getEntriesByType').mockReturnValue([{ type } as unknown as PerformanceEntry]);
}

/** 브라우저가 전에 보던 자리를 되살린 것처럼 스크롤을 옮기고 알린다. */
function restoreTo(top: number): void {
  scrollY = top;
  // 상자의 스크롤 이벤트는 위로 퍼지지 않는다.
  box.dispatchEvent(new Event('scroll'));
}

const hidden = () => root.hasAttribute('data-plate-jump');

/** 아직 다 뜨지 않은 페이지인 것처럼 한다. */
function loading(): void {
  vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading');
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'setTimeout', 'clearTimeout'] });
  scrollY = 0;
  box = document.createElement('div');
  box.setAttribute('data-plate-scroller', '');
  Object.defineProperty(box, 'scrollTop', {
    configurable: true,
    get: () => scrollY,
    set: (top: number) => {
      scrollY = top;
    },
  });
  document.body.append(box);
});

afterEach(() => {
  // 남은 지킴이를 걷는다.
  window.dispatchEvent(new Event('pointerdown'));
  vi.restoreAllMocks();
  vi.useRealTimers();
  window.history.replaceState(null, '', '/');
  root.removeAttribute('data-plate-jump');
  box.remove();
  window.sessionStorage.clear();
});

describe('openAtTopOnReload', () => {
  it('새로고침으로 열면 브라우저가 되살린 자리를 맨 위로 되돌린다', () => {
    arriveBy('reload');
    openAtTopOnReload();

    restoreTo(2532);

    expect(scrollY).toBe(0);
  });

  it('되돌리는 동안 판을 감췄다가, 페이지가 다 뜬 뒤 맨 위에서 드러낸다', () => {
    loading();
    arriveBy('reload');
    openAtTopOnReload();
    vi.advanceTimersByTime(500);
    expect(hidden()).toBe(true);

    window.dispatchEvent(new Event('pageshow'));
    // 다 뜬 직후, 지킴이가 알기 전에 자리가 되살아난 경우
    scrollY = 1688;
    vi.advanceTimersByTime(100);

    expect(scrollY).toBe(0);
    expect(hidden()).toBe(false);
  });

  it('느려서 다 뜨지 않아도 1.5초 뒤에는 드러낸다', () => {
    loading();
    arriveBy('reload');
    openAtTopOnReload();

    vi.advanceTimersByTime(1600);

    expect(hidden()).toBe(false);
  });

  it('드러낸 뒤에 늦게 되살아나도 되돌린다', () => {
    arriveBy('reload');
    openAtTopOnReload();
    vi.advanceTimersByTime(100);

    restoreTo(4220);

    expect(scrollY).toBe(0);
  });

  it.each(['touchstart', 'wheel', 'keydown', 'pointerdown'])('사용자가 손을 대면(%s) 더는 붙잡지 않는다', (type) => {
    arriveBy('reload');
    openAtTopOnReload();

    window.dispatchEvent(new Event(type));
    restoreTo(844);

    expect(scrollY).toBe(844);
    expect(hidden()).toBe(false);
  });

  it('새로고침으로 열어도 드러내고 1.5초가 지나면 손을 뗀다(화면 낭독기는 터치를 페이지에 넘기지 않는다)', () => {
    arriveBy('reload');
    openAtTopOnReload();
    vi.advanceTimersByTime(1800);

    restoreTo(844);

    expect(scrollY).toBe(844);
  });

  it('처음 열 때는 판을 감추지 않고, 브라우저가 전에 보던 자리를 되살리면 맨 위로 되돌린다(같은 링크를 다시 연 인앱 브라우저)', () => {
    arriveBy('navigate');
    openAtTopOnReload();
    expect(hidden()).toBe(false);

    restoreTo(3356);

    expect(scrollY).toBe(0);
  });

  it('다 뜨기 전에 사용자가 밀어 내려간 자리는 다 뜬 뒤에도 그대로 둔다', () => {
    loading();
    arriveBy('navigate');
    openAtTopOnReload();

    window.dispatchEvent(new Event('touchstart'));
    restoreTo(659);
    expect(scrollY).toBe(659);

    window.dispatchEvent(new Event('pageshow'));
    vi.advanceTimersByTime(100);
    expect(scrollY).toBe(659);

    // 느린 연결에서 기다리다 드러내는 쪽(1.5초)도 마찬가지다.
    vi.advanceTimersByTime(2000);
    expect(scrollY).toBe(659);
  });

  it('새로고침한 페이지가 다 뜨기 전에 손을 대면 바로 드러내고, 그 뒤로는 자리를 옮기지 않는다', () => {
    loading();
    arriveBy('reload');
    openAtTopOnReload();
    expect(hidden()).toBe(true);

    window.dispatchEvent(new Event('touchstart'));
    expect(hidden()).toBe(false);
    restoreTo(1318);

    vi.advanceTimersByTime(2000);
    window.dispatchEvent(new Event('pageshow'));
    vi.advanceTimersByTime(100);
    expect(scrollY).toBe(1318);
  });

  it('느린 페이지에서 손을 뗀 뒤에 다 떠도 자리를 옮기지 않는다', () => {
    loading();
    arriveBy('navigate');
    openAtTopOnReload();
    // 1.5초에 드러내고 1초 뒤에 손을 뗀다. 그 뒤 화면 낭독기처럼 터치 없이 스크롤한 경우.
    vi.advanceTimersByTime(2700);
    restoreTo(659);
    expect(scrollY).toBe(659);

    window.dispatchEvent(new Event('pageshow'));
    vi.advanceTimersByTime(100);
    expect(scrollY).toBe(659);
  });

  it('처음 열 때는 다 뜨고 1초가 지나면 손을 뗀다(페이지에서 찾기 같은 브라우저 스크롤을 막지 않는다)', () => {
    arriveBy('navigate');
    openAtTopOnReload();
    vi.advanceTimersByTime(1200);

    restoreTo(3356);

    expect(scrollY).toBe(3356);
  });

  it('다른 페이지를 보다가 뒤로 오면 건드리지 않는다(상세에서 돌아오면 보던 판)', () => {
    window.sessionStorage.setItem('alom:document', '/curriculum/react');
    arriveBy('back_forward');
    openAtTopOnReload();
    restoreTo(844);

    expect(scrollY).toBe(844);
    expect(hidden()).toBe(false);
  });

  it('닫았던 홈을 그대로 되살려 열면(사이에 본 다른 페이지가 없다) 맨 위에서 시작한다', () => {
    window.sessionStorage.setItem('alom:document', '/');
    arriveBy('back_forward');
    openAtTopOnReload();
    restoreTo(3356);

    expect(scrollY).toBe(0);
  });

  it('되살려 열었는데 남은 기록이 없어도 맨 위에서 시작한다', () => {
    arriveBy('back_forward');
    openAtTopOnReload();
    restoreTo(3356);

    expect(scrollY).toBe(0);
  });

  it('어느 페이지든 열릴 때 그 주소를 적어 둔다', () => {
    window.history.replaceState(null, '', '/curriculum/react');
    arriveBy('navigate');
    openAtTopOnReload();

    expect(window.sessionStorage.getItem('alom:document')).toBe('/curriculum/react');
  });

  it('메뉴로 갔던 자리(#curriculum)가 주소에 남아 있어도 맨 위로 가고 그 표시를 지운다', () => {
    window.history.replaceState(null, '', '/#curriculum');
    arriveBy('reload');
    openAtTopOnReload();
    restoreTo(844);

    expect(scrollY).toBe(0);
    expect(window.location.hash).toBe('');
    expect(window.location.pathname).toBe('/');
  });

  it('공유된 /#apply 링크를 처음 열 때는 건드리지 않는다', () => {
    window.history.replaceState(null, '', '/#apply');
    arriveBy('navigate');
    openAtTopOnReload();
    restoreTo(5908);

    expect(scrollY).toBe(5908);
    expect(window.location.hash).toBe('#apply');
  });

  it('홈이 아닌 페이지는 건드리지 않는다(긴 글은 읽던 자리로 돌아온다)', () => {
    window.history.replaceState(null, '', '/curriculum/react');
    arriveBy('reload');
    openAtTopOnReload();
    restoreTo(1200);

    expect(scrollY).toBe(1200);
  });

  it('페이지에 넣는 스크립트는 이 함수를 바로 부른다', () => {
    expect(RELOAD_TOP_SCRIPT.startsWith('(')).toBe(true);
    expect(RELOAD_TOP_SCRIPT.endsWith(')()')).toBe(true);
    expect(RELOAD_TOP_SCRIPT).toContain('data-plate-jump');
  });
});
