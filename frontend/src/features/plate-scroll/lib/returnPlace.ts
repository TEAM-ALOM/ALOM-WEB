import type { Place } from './paging';

/**
 * 홈을 떠났다가 뒤로 가기로 돌아오면 보던 판에서 다시 연다(커리큘럼 판에서 반 상세를 보고 돌아올 때).
 * 문서가 스크롤하던 때는 브라우저가 해 주던 일인데, 홈은 이제 상자가 스크롤해서 브라우저가 자리를 되살리지 않는다.
 * 그래서 놓인 자리를 탭의 저장소에 적어 두고, 뒤로·앞으로 가기로 들어온 때에만 되살린다.
 * 링크를 눌러 홈으로 들어온 것은 새로 온 것이므로 맨 위에서 시작한다.
 */
const PLACE_KEY = 'alom:home-place';
/** 문서를 새로 받으며 뒤로 온 경우. 화면이 그려지기 전에 도는 스크립트(reloadTop.ts)가 적어 둔다. */
const RETURN_KEY = 'alom:home-return';

/** 뒤로·앞으로 가기가 있었고 그 뒤로 링크를 누르지 않았다. */
let traversed = false;

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    traversed = true;
  });
  window.addEventListener(
    'click',
    () => {
      traversed = false;
    },
    true,
  );
}

/** 놓인 자리를 적어 둔다. 저장소를 못 쓰는 브라우저(사생활 보호 모드의 일부)에서는 아무 일도 없다. */
export function savePlace(place: Place): void {
  try {
    window.sessionStorage.setItem(PLACE_KEY, `${place.plate}:${Math.round(place.offset)}`);
  } catch {
    // 저장하지 못해도 화면은 그대로 쓸 수 있다. 돌아왔을 때 맨 위에서 시작할 뿐이다.
  }
}

/** 돌아온 것이면 되살릴 자리를 준다. 새로 온 것이거나 적어 둔 자리가 없으면 null. 한 번 물으면 돌아온 표시는 지운다. */
export function takeReturnPlace(): Place | null {
  let returned = traversed;
  traversed = false;
  try {
    returned ||= window.sessionStorage.getItem(RETURN_KEY) === '1';
    window.sessionStorage.removeItem(RETURN_KEY);
    const [plate, offset] = (window.sessionStorage.getItem(PLACE_KEY) ?? '').split(':').map(Number);
    if (!returned || plate === undefined || offset === undefined || !Number.isFinite(plate + offset)) {
      return null;
    }
    return { plate, offset };
  } catch {
    return null;
  }
}
