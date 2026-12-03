import { afterEach, describe, expect, it } from 'vitest';

import { focusTarget, hashTargetOf, isSamePage, isTopLevel, leavesTopLevel, plainLinkOf } from '@/common/lib/links';

const at = (path: string) => new URL(path, 'https://alom.example');

function clickOn(html: string, init: MouseEventInit = {}): MouseEvent {
  document.body.innerHTML = html;
  const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ...init });
  let seen: MouseEvent = event;
  document.addEventListener('click', (received) => (seen = received), { once: true });
  (document.querySelector('[data-here]') ?? document.body).dispatchEvent(event);
  return seen;
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('plainLinkOf', () => {
  it('링크 안의 글자를 눌러도 그 링크를 찾는다', () => {
    const event = clickOn('<a href="/archive"><span data-here>아카이브</span></a>');

    expect(plainLinkOf(event)?.getAttribute('href')).toBe('/archive');
  });

  it('새 탭으로 여는 누름(보조 키, 가운데 버튼, target), 내려받기, 링크가 아닌 것은 아니다', () => {
    const link = '<a href="/archive" data-here>아카이브</a>';

    expect(plainLinkOf(clickOn(link, { metaKey: true }))).toBeNull();
    expect(plainLinkOf(clickOn(link, { ctrlKey: true }))).toBeNull();
    expect(plainLinkOf(clickOn(link, { button: 1 }))).toBeNull();
    expect(plainLinkOf(clickOn('<a href="/archive" target="_blank" data-here>새 탭</a>'))).toBeNull();
    expect(plainLinkOf(clickOn('<a href="/file.pdf" download data-here>받기</a>'))).toBeNull();
    expect(plainLinkOf(clickOn('<button data-here>버튼</button>'))).toBeNull();
  });
});

describe('isTopLevel과 leavesTopLevel', () => {
  it('목록·소개 페이지는 맨 위 단계이고 상세는 아니다', () => {
    expect(['/', '/curriculum', '/archive/'].map(isTopLevel)).toEqual([true, true, true]);
    expect(['/curriculum/spring', '/archive/9428f58e'].map(isTopLevel)).toEqual([false, false]);
  });

  it('맨 위 단계의 페이지끼리 옮길 때만 참이다', () => {
    expect(leavesTopLevel(at('/archive'), at('/curriculum'))).toBe(true);
    expect(leavesTopLevel(at('/'), at('/question'))).toBe(true);
    // 같은 페이지 안, 상세로 가거나 상세에서 나오는 것, 다른 사이트는 아니다.
    expect(leavesTopLevel(at('/archive#projects'), at('/archive'))).toBe(false);
    expect(leavesTopLevel(at('/curriculum/spring'), at('/curriculum'))).toBe(false);
    expect(leavesTopLevel(at('/curriculum'), at('/curriculum/spring'))).toBe(false);
    expect(leavesTopLevel(new URL('https://instagram.com/alomsejong'), at('/'))).toBe(false);
  });
});

describe('isSamePage', () => {
  it('#만 다르면 같은 페이지다', () => {
    expect(isSamePage(at('/#apply'), at('/'))).toBe(true);
    expect(isSamePage(at('/archive'), at('/'))).toBe(false);
    expect(isSamePage(at('/?a=1'), at('/'))).toBe(false);
  });
});

describe('hashTargetOf와 focusTarget', () => {
  it('#이 가리키는 요소를 찾는다(한글 id도)', () => {
    document.body.innerHTML = '<h2 id="지난-활동">지난 활동</h2>';

    expect(hashTargetOf(at('/archive#지난-활동'))?.textContent).toBe('지난 활동');
    expect(hashTargetOf(at('/archive#없는-자리'))).toBeNull();
    expect(hashTargetOf(at('/archive'))).toBeNull();
  });

  it('초점을 받을 수 없는 요소는 받게 만들어 옮기고, Tab 순서에는 넣지 않는다', () => {
    document.body.innerHTML = '<section id="apply">지원</section>';
    const section = document.getElementById('apply') as HTMLElement;

    focusTarget(section);

    expect(document.activeElement).toBe(section);
    expect(section.getAttribute('tabindex')).toBe('-1');
  });

  it('원래 초점을 받는 요소의 tabindex는 건드리지 않는다', () => {
    document.body.innerHTML = '<a id="go" href="/x">가기</a>';
    const link = document.getElementById('go') as HTMLElement;

    focusTarget(link);

    expect(document.activeElement).toBe(link);
    expect(link.hasAttribute('tabindex')).toBe(false);
  });
});
