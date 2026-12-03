# 디자인 패턴

이 코드에서 되풀이해 쓰는 짜임새를 모았다. 새 기능을 만들 때 같은 문제를 만나면 같은 방식으로 푼다.
무엇을 어디에 두는지는 [conventions.md](./conventions.md)에, 코드를 쓰는 모양은 [code-style.md](./code-style.md)에 있다.

이 문서에서 `src/...`처럼 적은 길은 `frontend` 폴더를 기준으로 한다.

패턴마다 **무엇인지 → 어디에 있는지 → 왜 그렇게 하는지 → 새로 만들 때** 순서로 적었다.

| 번호 | 패턴 | 한 줄 요약 |
| --- | --- | --- |
| 1 | 글과 화면을 나눈다 | 보이는 글은 `content.ts`에, 그리는 코드는 컴포넌트에 |
| 2 | 페이지는 얇게, 조립은 view에서 | `page.tsx`는 주소와 공유 정보만, 화면은 view가 조립 |
| 3 | 서버가 기본, 움직이는 곳만 클라이언트 | `'use client'`는 작은 조각에만 |
| 4 | 계산과 브라우저를 나눈다 | 숫자 계산은 `lib`, 이벤트와 화면은 `ui` |
| 5 | 켜고 끄는 컨트롤러 | `start...()`가 켜고, 돌려받은 함수가 끈다 |
| 6 | 늦게 불러오는 껍데기 | 무거운 조각은 `...Lazy`로 감싸 나중에 받는다 |
| 7 | 표시(data-속성)로 주고받는다 | 기능끼리 서로 불러오지 않고 HTML의 표시를 읽는다 |
| 8 | 데이터는 찾는 함수로 꺼낸다 | 배열을 직접 뒤지지 않고 `find...`, `...Of`를 쓴다 |
| 9 | 조건문 대신 표에서 고른다 | 경우마다의 값을 표 하나에 적어 두고 고른다 |
| 10 | 한 곳에서 만들고 나눠 쓴다 | 사이트 정보, 공유 정보, 메뉴 목록 |
| 11 | 안 되면 덜어 낸다 | 기능이 없는 브라우저에서도 글은 보인다 |
| 12 | 시드로 같은 그림을 만든다 | 난수를 쓰되 열 때마다 같은 결과 |
| 13 | 움직임은 CSS에 맡긴다 | 스크롤에 따라 글자가 찍히는 것은 CSS가 한다 |
| 14 | 브라우저가 주는 것을 먼저 쓴다 | 메뉴와 사진 보기는 `<dialog>` |

끝에 [쓰지 않는 것](#쓰지-않는-것)을 적었다.

## 1. 글과 화면을 나눈다

**무엇**: 화면에 보이는 글과 목록은 `lib/content.ts`(또는 그 기능의 데이터 파일)에 타입과 함께 적고, 컴포넌트는 그것을 받아 그리기만 한다.

**어디**: 모든 기능 폴더. 예: `src/features/hero/lib/content.ts`와 `src/features/hero/ui/Hero.tsx`.

```ts
// lib/content.ts
export const HERO_CONTENT: HeroContent = {
  alpha: { strong: 'AL', rest: 'pha' },
  omega: { strong: 'OM', rest: 'ega' },
  organization: ['세종대학교', '중앙학술동아리'],
  tagline: ['다 함께 성장하는', '개발 동아리, 아롬'],
};
```

```tsx
// ui/Hero.tsx
const { alpha, tagline } = HERO_CONTENT;
```

**왜**: 글을 고치는 사람이 화면 코드를 읽지 않아도 된다. 학기마다 고치는 파일이 몇 개로 정해진다. 나중에 글을 서버에서 받아 오게 바꿀 때 컴포넌트는 그대로 두고 이 파일만 바꾸면 된다.

**새로 만들 때**: 컴포넌트에 한글 문장을 쓰려는 순간 멈추고 `content.ts`에 먼저 적는다. 타입(`interface`)을 같이 적어서 빠뜨린 칸을 TypeScript가 알려 주게 한다.

## 2. 페이지는 얇게, 조립은 view에서

**무엇**: 한 화면이 세 겹으로 만들어진다.

```
app/question/page.tsx     주소, 제목·설명·공유 정보
  └ views/QuestionView.tsx    화면 조각을 순서대로 놓는다
      └ features/question/ui/FaqList.tsx    조각 하나
```

**어디**: `src/app/**/page.tsx`는 모두 같은 모양이다.

```tsx
export const metadata = pageMetadata({ title: QUESTION_TITLE, description: QUESTION_LEDE, path: '/question' });

export default function Page() {
  return (
    <PageTransition>
      <QuestionView />
    </PageTransition>
  );
}
```

**왜**: `app` 폴더는 Next.js가 주소를 정하는 자리라 파일 이름과 내보내는 방식이 정해져 있다. 화면 내용을 거기에 섞으면 주소를 바꿀 때 화면까지 건드리게 된다. view를 따로 두면 테스트에서 주소 없이 화면만 그려 볼 수 있다.

**새로 만들 때**: `page.tsx`에는 `metadata`, `PageTransition`, view 하나만 둔다. 화면에 놓을 조각이 늘면 view에 더한다. 조각 안의 내용은 그 기능 폴더에서 고친다.

## 3. 서버가 기본, 움직이는 곳만 클라이언트

**무엇**: 컴포넌트는 따로 표시하지 않으면 서버에서 HTML로 만들어진다. 브라우저에서 움직여야 하는 조각에만 파일 첫 줄에 `'use client'`를 붙인다.

**어디**: 푸터, 반 소개, 약관처럼 읽기만 하는 화면은 표시가 없다. 메뉴(`MenuDialog.tsx`), 사진 보기(`PhotoGallery.tsx`), 점 그림(`DotField.tsx`)에만 붙어 있다.

**왜**: 표시가 없는 컴포넌트의 코드는 브라우저로 가지 않는다. 받는 파일이 작아지고 첫 화면이 빨리 뜬다. 모든 페이지가 미리 만들어져 있어 서버가 요청마다 일하지 않는다.

**새로 만들 때**: 화면 전체에 `'use client'`를 붙이지 않는다. 눌러서 바뀌는 부분만 작은 컴포넌트로 떼어 거기에만 붙인다. 메뉴가 그 예다: 링크 목록은 서버 쪽 `SiteNav.tsx`가 넘기고, 열고 닫는 일만 `MenuDialog.tsx`가 한다.

## 4. 계산과 브라우저를 나눈다

**무엇**: 숫자를 받아 숫자를 돌려주는 계산은 `lib`에 순수 함수로 둔다. 이벤트를 듣고 화면을 바꾸는 코드는 `ui`에 두고, 계산이 필요하면 `lib`의 함수를 부른다.

**어디**:

| 계산 (`lib`) | 브라우저 (`ui`) |
| --- | --- |
| `plate-scroll/lib/paging.ts`: 어느 판으로 넘길지, 얼마나 걸릴지 | `plate-scroll/ui/controller.ts`: 휠·터치를 듣고 스크롤을 옮긴다 |
| `dot-field/lib/placement.ts`: 점이 놓일 좌표 | `dot-field/ui/controller.ts`: 캔버스에 그린다 |

**왜**: 순수 함수는 브라우저 없이 숫자만 넣어 테스트할 수 있다. 테스트 환경(jsdom)에는 캔버스도 CSS도 없어서, 계산이 브라우저 코드에 섞여 있으면 확인할 길이 없다. 값이 이상할 때 계산이 틀렸는지 브라우저 쪽이 틀렸는지도 바로 갈린다.

**새로 만들 때**: 이벤트 처리 안에서 식이 길어지면 그 식을 `lib`의 함수로 빼고 테스트를 붙인다. `lib`의 함수는 `window`, `document`를 만지지 않는다.

## 5. 켜고 끄는 컨트롤러

**무엇**: 계속 돌아가는 일(그리기, 스크롤 듣기)은 React 밖의 함수 하나로 묶는다. `start...()`를 부르면 켜지고, 돌려받은 것으로 끈다. React 컴포넌트는 화면에 붙을 때 켜고 떨어질 때 끄기만 한다.

**어디**: `startPlateScroll(scroller)`, `startDotField(canvas, onUnavailable)`, `startEmblem(canvas, name, onUnavailable)`.

```tsx
export function PlateScroller({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => (box.current ? startPlateScroll(box.current) : undefined), []);
  return (
    <div ref={box} data-plate-scroller="" className="h-screen-now overflow-y-auto">
      {children}
    </div>
  );
}
```

**왜**: 1초에 60번 도는 일을 React의 상태로 다루면 그때마다 화면을 다시 계산한다. 밖에 두면 React는 관여하지 않는다. 끄는 함수가 하나라서 이벤트 듣기를 빠뜨리지 않고 한 번에 정리할 수 있다.

**새로 만들 때**: `start...` 함수는 켠 것을 모두 되돌리는 함수(또는 `stop`이 든 객체)를 돌려준다. `useEffect`가 그것을 그대로 돌려주면 컴포넌트가 사라질 때 꺼진다. 쓸 수 없는 상황은 `onUnavailable` 같은 콜백으로 알린다.

## 6. 늦게 불러오는 껍데기

**무엇**: 무겁고 첫 화면에 꼭 필요하지 않은 조각은 `...Lazy`라는 얇은 컴포넌트로 감싸 페이지가 뜬 뒤에 받는다.

**어디**: `DotFieldLazy.tsx`, `ClassEmblemLazy.tsx`.

```tsx
const DotField = dynamic(() => import('./DotField').then((module) => module.DotField), { ssr: false });

export function DotFieldLazy() {
  return <DotField />;
}
```

**왜**: 검정 바탕과 글자가 먼저 보이고 점이 뒤따른다. 점 코드를 기다리느라 글이 늦지 않는다. 서버 쪽 view는 `...Lazy`만 놓으면 되고, 늦게 받는 방법을 몰라도 된다.

**새로 만들 때**: 캔버스나 큰 라이브러리를 쓰는 조각에만 쓴다. 글이 들어 있는 조각을 늦게 받으면 검색 엔진과 느린 기기에서 글이 늦게 보인다.

## 7. 표시(data-속성)로 주고받는다

**무엇**: 기능끼리 서로의 코드를 불러오지 않는다. 한쪽이 HTML에 표시를 남기고 다른 쪽이 그 표시를 찾아 읽는다.

**어디**:

| 표시 | 남기는 쪽 | 읽는 쪽 | 뜻 |
| --- | --- | --- | --- |
| `data-plate-scroller` | 홈의 판을 담은 상자(`PlateScroller`) | 판 넘기기, 점 그림, 별 배경, 이름표, 새로고침 스크립트 | 홈에서는 문서가 아니라 이 상자가 스크롤한다 |
| `data-plate` | 홈의 각 판(`<section>`) | 판 넘기기, 점 그림 | 여기가 판 하나다 |
| `data-plate-label` | 이름표가 있는 판(활동, 지원 등) | 위쪽 이름표(`PlateLabelBar`) | 이 판의 이름 |
| `data-dot-room` | 그림 자리를 비워 둔 판 | 점 그림 | 그림을 이 자리의 가운데에 놓아라 |
| `data-print-scope` | 판이 아닌 구역(푸터) | CSS | 글자가 찍히는 기준 구역 |

**왜**: 판은 서버에서 만들어지는 HTML이고, 점 그림과 판 넘기기는 브라우저에서 도는 코드다. 서로 불러오게 하면 판을 만드는 기능마다 점 그림을 알아야 한다. 표시만 약속해 두면 새 판을 만들 때 `data-plate`를 붙이는 것으로 끝난다.

**새로 만들 때**: 새 표시를 만들면 이 표에 더한다. 표시 이름은 한 곳에 상수로 둔다(`common/lib/site.ts`의 `PLATE_SELECTOR`, `PLATE_SCROLLER_ATTRIBUTE`). 읽는 쪽은 표시가 없을 때도 멈추지 않게 만든다.

### 홈은 문서가 아니라 상자가 스크롤한다

홈의 판은 `PlateScroller` 상자 안에 있고, 스크롤하는 것은 그 상자다. 문서(`html`)는 홈에서 스크롤하지 않는다(`globals.css`의 `html:has([data-plate-scroller])`). 하위 페이지는 전처럼 문서가 스크롤한다.

- **왜**: 폰에서는 문서가 스크롤될 때 브라우저의 주소창과 앱 안 브라우저(카카오톡, 슬랙)의 위아래 띠가 접혔다 펴진다. 그때마다 화면 높이가 바뀌어 판의 자리가 어긋났고, 판이 한 장씩 걸리지 않았다. iOS Safari는 문서의 내용을 위쪽 상태 표시줄 아래에도 그려서 글자가 비쳤다. 상자가 스크롤하면 문서는 움직이지 않으므로 이런 일이 없다.
- **스크롤 위치를 읽을 때**: 홈과 하위 페이지에서 같이 쓰는 코드는 `window.scrollY` 대신 `common/lib/scroller.ts`의 `pageScrollTop()`을, `window`의 scroll 이벤트 대신 `onPageScroll()`을 쓴다. 상자의 scroll 이벤트는 위로 퍼지지 않아서 `window`에 그냥 걸면 듣지 못한다.
- **판의 높이**: `min-h-screen-now`(지금 보이는 화면 높이, `100dvh`)를 쓴다. 상자의 높이(`h-screen-now`)와 같아야 판이 화면에 꼭 맞는다.
- **화면보다 긴 판**: 낮은 화면에서 내용이 넘치는 판은 한 번 넘길 때 남은 만큼만 움직이고(`paging.ts`의 `pageTarget`), 끝이 보인 뒤에 다음 판으로 간다. 브라우저의 자유 스크롤에 맡기지 않는다. 내용이 많은 판은 낮은 폰 화면에서 간격을 줄여(`short:` 변형) 화면 하나에 들어가게 한다.
- **세로 터치**: 맨 위 판을 벗어나 있는 동안에는 브라우저가 세로 터치로 상자를 끌지 못하게 막는다(`controller.ts`의 `syncTouchLock`, CSS `touch-action: pan-x pinch-zoom`). 상자를 옮기는 것은 판 넘기기 코드뿐이다. 막지 않으면 브라우저가 터치를 "취소할 수 없음"으로 넘겨줄 때(기기가 바쁠 때 생긴다) 브라우저 스크롤이 시작되고, 끝 판에서는 그 스크롤이 상자 밖의 문서로 넘어간다. 맨 위 판에서는 풀어 두어 아래로 당겨 새로고침할 수 있다. 가로로 넘기는 줄과 두 손가락 확대는 늘 된다.
- **스크롤바**: 홈의 상자는 스크롤바를 감춘다. 판은 한 장씩 넘기는 것이라 스크롤바를 끌면 판 사이 아무 데서나 멈춘다. 문서(`html`)의 스크롤바 자리는 홈에서도 그대로 잡아 두어, 홈과 하위 페이지를 오갈 때 오른쪽 위 메뉴가 옆으로 밀리지 않는다.
- **보던 자리**: 상자의 스크롤 자리는 브라우저가 되살려 주지 않는다. 멈춘 판을 `sessionStorage`에 적어 두었다가(`plate-scroll/lib/returnPlace.ts`) 뒤로 가기로 돌아왔을 때만 그 판에서 연다.

## 8. 데이터는 찾는 함수로 꺼낸다

**무엇**: 목록 데이터는 배열로 두되, 쓰는 쪽은 배열을 직접 뒤지지 않고 그 파일이 내보내는 함수를 부른다.

**어디**: `findClass(slug)`, `neighborsOf(slug)`(반), `findRecord(slug)`, `recordsOf(kind)`(기록).

```ts
export const findClass = (slug: string): ClassInfo | undefined => CLASSES.find((info) => info.slug === slug);
```

**왜**: 찾는 방법이 한 곳에 있다. 나중에 데이터를 서버에서 받아 오게 바꿀 때 이 함수들의 안쪽만 바꾸면 화면은 그대로다. 없는 값을 찾았을 때 `undefined`가 돌아온다는 것이 타입에 드러나서, 쓰는 쪽이 없는 경우(404)를 빠뜨리지 않는다.

**새로 만들 때**: 화면에서 `.find(...)`, `.filter(...)`를 같은 조건으로 두 번 쓰게 되면 데이터 파일에 함수로 올린다.

## 9. 조건문 대신 표에서 고른다

**무엇**: 경우에 따라 값이 달라질 때 `if`를 늘어놓지 않고, 경우마다의 값을 표(객체) 하나에 적어 두고 이름으로 고른다.

**어디**: `PLACEMENTS[viewport][name]`(판마다 그림의 자리), `GROUP_LABEL`(반 묶음의 이름), `NARROW_TITLE`(제목 글자 수에 따른 크기).

```ts
export const GROUP_LABEL: Record<ClassGroup, string> = {
  'junior': '주니어반',
  'senior-dev': '시니어 스터디 개발',
  'senior-etc': '시니어 스터디 ETC',
};
```

**왜**: 값이 한눈에 보이고, 고칠 때 한 줄만 고친다. 타입을 `Record<경우, 값>`으로 적으면 경우를 하나 더했을 때 표에 빠진 칸을 TypeScript가 알려 준다. Tailwind 클래스처럼 온전한 글자로 적혀 있어야 하는 값도 표에 두면 안전하다([code-style.md](./code-style.md)의 Tailwind).

**새로 만들 때**: 같은 변수를 보는 `if`가 세 번째로 생기면 표로 바꾼다.

## 10. 한 곳에서 만들고 나눠 쓴다

**무엇**: 여러 곳에서 쓰는 값은 한 곳에서 정하고, 나머지는 그것을 가져다 쓰거나 그것으로부터 만든다.

**어디**:

- 사이트 이름·주소·공식 계정: `common/lib/site.ts`의 `SITE`, `SITE_URL`
- 페이지의 제목·설명·공유 정보: `common/lib/metadata.ts`의 `pageMetadata()`
- 메뉴 목록: `site-nav/lib/links.ts`의 `NAV_LINKS`. 좁은 화면의 메뉴(`MENU_LINKS`)와 푸터의 둘러보기가 이 목록으로부터 만들어진다.
- 모집 상태: `common/lib/recruit.ts`의 `RECRUIT`와 `isRecruiting()`. 첫 화면의 버튼과 지원 판이 같은 함수로 갈린다.

**왜**: 같은 값을 두 곳에 적으면 한쪽만 고치는 날이 온다. `pageMetadata()`가 그 예다: 페이지마다 공유 정보를 손으로 적었을 때는 그림이 빠진 페이지가 생겼다.

**새로 만들 때**: 값을 복사해 붙이려는 순간 멈추고, 원래 값이 있는 파일에서 불러온다. 조금 다른 값이 필요하면 원래 값으로부터 만든다(`[홈, ...NAV_LINKS]`).

## 11. 안 되면 덜어 낸다

**무엇**: 꾸미는 기능이 돌지 않는 환경에서는 그 기능만 빼고 글은 그대로 보여 준다. 오류 화면을 띄우거나 빈 화면으로 두지 않는다.

**어디**:

- 점 그림: WebGL2를 쓸 수 없거나 그림 자료를 받지 못하면 캔버스를 떼어 낸다. 글자는 그대로 읽힌다.
- 스크롤에 따라 글자가 찍히는 움직임: 그 CSS 기능이 있는 브라우저에서만 켠다(`@supports (animation-timeline: view())`). 없으면 글자가 처음부터 보인다.
- 움직임 줄이기를 켠 기기(`prefers-reduced-motion`): 움직임을 끈다.
- 메뉴가 옅어지며 열리는 전환: 그 기능이 없는 브라우저에서는 전환 없이 바로 열린다.

**왜**: 이 사이트의 일은 모집 정보를 전하는 것이다. 그림은 그다음이다. 학교 컴퓨터, 오래된 폰, 앱 안의 브라우저에서도 읽혀야 한다.

**새로 만들 때**: 새 효과를 넣으면 "이것이 안 돌면 무엇이 보이는가"를 먼저 정한다. 글이 효과에 기대어 보이게 만들지 않는다(처음에 감춰 두고 스크립트로 드러내지 않는다).

## 12. 시드로 같은 그림을 만든다

**무엇**: 점 그림은 난수로 점을 흩되, 시작 숫자(시드)를 정해 둔 난수를 쓴다. 그래서 열 때마다 같은 그림이 나온다.

**어디**: `common/lib/random.ts`의 `mulberry(seed)`. 형상을 만드는 함수가 모두 이것을 받는다.

**왜**: 열 때마다 그림이 달라지면 "어제는 괜찮았는데"를 확인할 수 없다. 같은 시드면 같은 결과라서 테스트가 점의 위치를 숫자로 확인할 수 있다.

**새로 만들 때**: `Math.random()`을 쓰지 않는다. 난수가 필요한 함수는 `rng`를 인자로 받는다.

## 13. 움직임은 CSS에 맡긴다

**무엇**: 스크롤하면 글자가 찍히듯 나타나는 움직임은 JavaScript 없이 CSS가 한다. 요소에 클래스를 붙이고, 언제 시작해 언제 끝날지를 CSS 변수로 적는다.

**어디**: `src/common/styles/globals.css`의 `print-wipe`, `print-fade`(스크롤 기준)와 `print-wipe-load`, `print-fade-load`(페이지를 열 때).

```tsx
<Display className="print-wipe [--print-from:0.3] [--print-to:0.5]">
```

**왜**: 스크롤마다 JavaScript가 돌지 않아 화면이 끊기지 않는다. 서버에서 만든 HTML에 클래스만 붙이면 되므로 `'use client'`가 필요 없다.

**새로 만들 때**: 나타나는 움직임은 이 클래스들을 쓴다. 새 움직임을 만들 때는 화면 배치를 다시 계산하지 않는 속성만 바꾼다(지금 쓰는 것은 `opacity`, `clip-path`, `transform`이다. `width`, `top`, `margin` 같은 것은 바꾸지 않는다). 움직임 줄이기 설정에서 꺼지는지 확인한다.

## 14. 브라우저가 주는 것을 먼저 쓴다

**무엇**: 브라우저에 이미 있는 요소로 되는 일은 직접 만들지 않는다.

**어디**: 메뉴와 사진 크게 보기는 `<dialog>`다. Esc로 닫히고, 열려 있는 동안 포커스가 안에 머물고, 뒤의 화면을 누를 수 없는 것을 브라우저가 해 준다.

**왜**: 직접 만들면 키보드, 낭독기, 포커스를 하나하나 다시 만들어야 하고 그중 하나는 빠뜨린다. 라이브러리를 들이면 받는 파일이 커지고 버전을 계속 올려야 한다.

**새로 만들 때**: 팝업, 접고 펴기, 입력 확인이 필요하면 `<dialog>`, `<details>`, 입력 요소의 `required` 같은 것으로 되는지 먼저 본다.

## 쓰지 않는 것

지금 코드에 없는 것들이다. 필요해지면 들일 수 있지만, 먼저 위의 방식으로 풀리는지 본다.

| 쓰지 않는 것 | 대신 |
| --- | --- |
| 전역 상태 라이브러리(Redux 등), React Context | 상태는 그것을 쓰는 컴포넌트 안에 둔다. 기능끼리는 표시(7)로 주고받는다 |
| 화면 부품 라이브러리(버튼, 팝업 묶음) | Tailwind와 브라우저의 요소(14) |
| 움직임 라이브러리 | CSS(13)와 React의 `ViewTransition`(페이지 전환) |
| 데이터 받아 오기 라이브러리 | 글은 파일에서 읽는다(1, 8). 서버에 보내는 것은 로그인 하나이고 `common/lib/api.ts`의 `apiPost`를 쓴다 |
| `useMemo`, `useCallback`, `React.memo` | 다시 그리는 일이 드물어 쓸 곳이 없었다. 느린 곳을 재서 확인한 뒤에만 쓴다 |

실행에 필요한 패키지는 `next`, `react`, `react-dom`, 글꼴(`pretendard`) 넷뿐이다. 패키지를 더하기 전에, 그것이 없으면 정말 안 되는지 따져 본다.
