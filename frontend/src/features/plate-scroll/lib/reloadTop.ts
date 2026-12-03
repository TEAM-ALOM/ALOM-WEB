/**
 * 홈은 맨 위(히어로)에서 시작하게 한다.
 * 홈에서 스크롤하는 것은 문서가 아니라 판을 담은 상자다(PlateScroller). 아래의 "스크롤"은 그 상자의 것이다.
 * 상자의 자리를 되살리지 않는 브라우저에서는 아래의 되돌리기가 할 일이 없지만, 되살리는 브라우저가 있어 남겨 둔다.
 * 브라우저는 새로고침하거나 닫았던 페이지를 되살릴 때 전에 보던 스크롤 자리를 되살려서, 폰에서 열어 둔 탭을 당겨 새로고침하거나
 * 카카오톡 같은 인앱 브라우저로 같은 링크를 다시 열면 가운데 판에서 열린다.
 *
 * history.scrollRestoration을 끄는 방법은 쓰지 않는다. 브라우저가 첫 배치 때 되살릴 자리를 이미 잡아 두면
 * 그 뒤에 꺼도 그 자리로 간다(실측: 끈 뒤 30ms에 가운데 판으로 갔다). 대신 되살아난 자리를 맨 위로 되돌린다.
 * - 사용자가 처음 손을 대기(터치, 휠, 키, 누름) 전까지는 스크롤이 움직이면 맨 위로 되돌린다. 손을 대지 않아도 다 뜨고 1~1.5초 뒤에는 놓는다.
 * - 그 사이 가운데 판이 잠깐 비치지 않도록 판을 감췄다가(data-plate-jump, 메뉴로 건너뛸 때와 같은 표시) 맨 위에서 드러낸다.
 *   브라우저는 자리를 두 번 되살린다(실측: 글을 다 읽은 직후와 페이지가 다 뜬 직후). 그래서 다 뜬 뒤(pageshow)에 드러낸다.
 *   느린 연결에서 화면이 오래 비지 않도록 1.5초가 지나면 기다리지 않고 드러낸다.
 * - 드러낼 때의 되돌리기도 손을 뗀 뒤에는 하지 않는다. 느린 연결에서는 다 뜨기 전에 사용자가 먼저 밀어 내려가는데,
 *   그때 되돌리면 보던 판이 첫 판으로 튄다.
 *
 * 여는 방식마다:
 * - 새로고침: 감추고 되돌린다. 주소에 메뉴로 갔던 자리(#curriculum)가 남아 있어도 맨 위로 가고 그 표시를 지운다.
 * - 되살려 열기(back_forward): 다른 페이지를 보다가 뒤로 온 것이면 건드리지 않고, 보던 판에서 열라고 적어 둔다
 *   (alom:home-return. 상자가 뜰 때 returnPlace.ts가 읽는다).
 *   마지막으로 열렸던 문서가 홈 자신이면 닫았던 홈을 되살린 것이라 새로고침처럼 다룬다. 실측: 크롬은 같은 주소를 새로 열면
 *   맨 위에서 시작하고, 되살려 열 때만 전에 보던 판에서 시작한다.
 * - 처음 열기(navigate): 감추지 않는다(처음 온 사람의 첫 화면이 늦어진다). 그래도 자리가 되살아나면 맨 위로 되돌린다.
 *   다 뜨고 1초 뒤에는 손을 뗀다: 손을 대지 않고도 브라우저가 스크롤하는 일(페이지에서 찾기, 글자 조각 링크)을 막지 않으려는 것이다.
 *   공유된 /#apply 링크는 그 판으로 가야 하므로 건드리지 않는다.
 * 홈이 아닌 페이지는 건드리지 않는다(긴 글은 읽던 자리로 돌아온다). 열린 주소만 적어 둔다.
 *
 * 글자로 바꿔 페이지에 그대로 넣으므로(RELOAD_TOP_SCRIPT) 바깥의 것을 하나도 쓰지 않는다.
 */
export function openAtTopOnReload(): void {
  const entry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
  const path = window.location.pathname;
  // 이 탭에서 바로 앞에 열렸던 문서의 주소. 저장소를 못 쓰는 브라우저에서는 모르는 것으로 둔다.
  let lastDocument: string | null = null;
  try {
    lastDocument = window.sessionStorage.getItem('alom:document');
    window.sessionStorage.setItem('alom:document', path);
  } catch {
    lastDocument = null;
  }
  if (!entry || path !== '/') {
    return;
  }
  const restored = entry.type === 'back_forward';
  if (restored && lastDocument !== null && lastDocument !== '/') {
    try {
      window.sessionStorage.setItem('alom:home-return', '1');
    } catch {
      // 적어 두지 못하면 맨 위에서 열린다.
    }
    return;
  }
  const hide = restored || entry.type === 'reload';
  if (window.location.hash) {
    if (!hide) {
      return;
    }
    window.history.replaceState(window.history.state, '', path + window.location.search);
  }
  const root = document.documentElement;
  const inputs = ['touchstart', 'wheel', 'keydown', 'pointerdown'];
  const toTop = () => {
    // 이 스크립트가 돌 때는 상자가 아직 없어서 부를 때마다 찾는다.
    const box = document.querySelector('[data-plate-scroller]');
    if (box && box.scrollTop !== 0) {
      box.scrollTop = 0;
    }
  };
  // 손을 뗀 뒤(사용자가 손을 댔거나 기다리는 시간이 지났다)에는 스크롤을 건드리지 않는다.
  let released = false;
  const release = () => {
    released = true;
    window.removeEventListener('scroll', toTop, true);
    inputs.forEach((type) => window.removeEventListener(type, release, true));
    root.removeAttribute('data-plate-jump');
  };
  const reveal = () => {
    // 두 프레임을 기다린다: 브라우저가 자리를 되살린 다음에 되돌려야 한다.
    window.requestAnimationFrame(() =>
      window.requestAnimationFrame(() => {
        // 다 뜨기 전에 사용자가 이미 밀어 내려갔으면 그 자리를 둔다. 여기서 되돌리면 보던 판이 갑자기 첫 판으로 튄다.
        if (released) {
          return;
        }
        toTop();
        root.removeAttribute('data-plate-jump');
        // 손을 대지 않아도 조금 뒤에는 놓는다. 화면 낭독기는 터치를 페이지에 넘기지 않고 초점으로 스크롤하고,
        // 스크롤바를 끄는 것도 누름으로 오지 않는 브라우저가 있어서, 놓지 않으면 첫 판 밖으로 나갈 수 없다.
        window.setTimeout(release, hide ? 1500 : 1000);
      }),
    );
  };

  if (hide) {
    root.setAttribute('data-plate-jump', '');
  }
  // 상자의 스크롤 이벤트는 위로 퍼지지 않아서 잡는 단계로 듣는다.
  window.addEventListener('scroll', toTop, { capture: true, passive: true });
  inputs.forEach((type) => window.addEventListener(type, release, { capture: true, passive: true }));
  if (document.readyState === 'complete') {
    reveal();
  } else {
    window.addEventListener('pageshow', reveal, { once: true });
    window.setTimeout(reveal, 1500);
  }
}

/** 화면이 그려지기 전에 돌도록 HTML에 그대로 넣는 스크립트 */
export const RELOAD_TOP_SCRIPT = `(${openAtTopOnReload.toString()})()`;
