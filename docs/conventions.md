# 개발 컨벤션

아롬 사이트를 고치는 사람이 읽는 문서다. 어디에 무엇을 두는지, 올리기 전에 무엇을 확인하는지를 적었다.
시작 방법과 명령은 [frontend/README.md](../frontend/README.md)에, 처음 고치는 사람을 위한 단계별 안내는 [guide.md](./guide.md)에, 코드를 쓰는 모양(이름, TypeScript, 컴포넌트, Tailwind, 주석)은 [code-style.md](./code-style.md)에 있다.

이 문서에서 `src/...`, `tests/...`처럼 적은 길은 `frontend` 폴더를 기준으로 한다. 명령도 `frontend` 폴더 안에서 돌린다.

Next.js는 16이다. 익숙한 버전과 API가 다를 수 있으니 새 API를 쓰기 전에 `node_modules/next/dist/docs/`의 해당 문서를 읽는다(`frontend/AGENTS.md`).

## 1. 층과 폴더

```
common → features → views → app
```

- 화살표 방향으로만 불러온다. `common`은 `features`를 모르고, `features`는 `views`를 모른다. 거꾸로 import하면 lint가 막는다.
- `app/`의 라우트 파일은 view를 부르고 `metadata`를 정하는 일만 한다. 화면은 `views/`가 조립한다.
- 기능 하나는 `features/<기능>/ui`(컴포넌트)와 `features/<기능>/lib`(문구·타입·함수)로 나눈다.
- 두 기능이 같이 쓰는 코드는 `common/`으로 올린다. 한 기능만 쓰면 그 기능 폴더에 둔다.
- 같은 층끼리(feature가 다른 feature를) 불러오는 것은 lint가 막지 않지만, 푸터가 메뉴 목록을 쓰는 것처럼 꼭 필요한 때만 한다.

## 2. 파일과 이름

- `export default`는 쓰지 않는다. Next가 요구하는 파일(`page`, `layout`, `not-found`, `sitemap`, `robots`, `manifest`, `opengraph-image`)만 예외다.
- 불러올 때는 `@/`(= `src/`)로 적는다. 같은 기능 폴더 안에서는 상대 경로(`../lib/content`)를 쓴다.
- import 순서는 손으로 맞추지 않는다. `npx eslint --fix`가 정렬한다.
- 컴포넌트 파일은 `PascalCase.tsx`, 그 밖의 파일은 `camelCase.ts`.
- TypeScript는 `strict`와 `noUncheckedIndexedAccess`가 켜져 있다. 배열에서 꺼낸 값은 없을 수 있다고 보고 쓴다.

## 3. 문구와 데이터

- 화면에 보이는 글과 목록은 컴포넌트에 직접 쓰지 않고 `features/<기능>/lib/content.ts`(또는 그 기능의 데이터 파일)에 둔다. 학기마다 고치는 파일은 README의 표에 있다.
- 확인된 사실만 적는다. 기록에 없는 숫자나 일정은 지어내지 않는다.
- 개수는 내세우지 않는다. 꼭 보여야 하면 링크 옆에 "22+"처럼 작게 곁들이고, 사진 수·후기 수·인원 수는 적지 않는다.
- 개인 연락처(전화번호, 개인 인스타그램)는 싣지 않는다. 연락처는 동아리 공식 계정만 쓴다(`common/lib/site.ts`의 `SITE`).
- 사이트 이름·주소·공식 계정은 `SITE`와 `SITE_URL`에서 가져온다. 같은 주소를 여러 파일에 다시 적지 않는다.
- 사이트가 받는 정보가 달라지면(방문 분석 도구, 지원서를 사이트에서 직접 받기 등) `features/legal/lib/content.ts`의 약관·처리방침을 먼저 고친다.

## 4. 컴포넌트

- 서버 컴포넌트가 기본이다. `'use client'`는 브라우저에서만 되는 일(캔버스, 스크롤·터치 입력, dialog, 폼 상태)이 있는 컴포넌트에만 붙인다.
- 무거운 캔버스 코드는 `next/dynamic`으로 늦게 받는다(`DotFieldLazy`, `ClassEmblemLazy`). 글자가 먼저 보이고 그림이 뒤따른다.
- 하위 페이지는 `PageFrame`(큰 제목 하나와 본문)으로 시작하고 `SiteFooter`로 끝낸다.
- 페이지마다 `h1`은 하나다. 꾸밈으로 넣은 그림과 글자에는 `aria-hidden="true"`를 붙인다.
- 같은 페이지 안의 자리로 옮길 때는 초점도 옮긴다(`common/lib/links.ts`의 `focusTarget`).

## 5. 스타일

- 색·글자 크기·간격·시간은 `common/styles/globals.css`의 `@theme` 토큰을 쓴다. 기본 색은 `paper`(바탕), `ink`(글자), `dim`(옅은 글자), `rule`(가는 줄) 넷이다.
- 여기에 별색 잉크 하나를 더 쓴다. 인쇄물에 검정 말고 잉크 하나를 더 찍는 것처럼, 판이나 페이지마다 다섯 색(`green`, `pink`, `blue`, `yellow`, `orange`) 중 하나를 고른다.
  - 고르는 곳은 `common/lib/ink.ts`다. 홈의 판은 `PLATE_INKS`(판 하나에 한 색), 하위 페이지는 `PAGE_INKS`. 커리큘럼 하위 페이지는 반 묶음마다 색이 다르다(`features/curriculum/lib/inks.ts`의 `GROUP_INKS`). 바깥 상자 안에 `data-ink`를 한 번 더 걸면 그 안은 안쪽 색을 따른다.
  - 판(`section[data-plate]`)이나 페이지의 맨 바깥 상자에 `data-ink`로 건다. 약관처럼 읽기만 하는 페이지에는 걸지 않는다.
  - 걸린 자리 안에서는 버튼 바탕(`bg-accent`), 큰 글자(`Display`)의 망점 그림자, 점 그림 점의 절반, 후기 판의 얼굴과 진행 막대가 그 색이 된다. 걸리지 않은 곳에서 `accent`는 글자색과 같다.
  - 첫 화면은 은색(`silver`, `COVER_INK`)이다. 다섯 별색과 따로 둔 표지 전용 잉크라 `mix`에는 섞이지 않는다. 망점 그림자는 굵은 AL·OM 뒤에만 찍고(흐린 pha·ega에는 `hero-rest`로 뺀다), 버튼은 흰색이다. 노랑·파랑·라임 같은 한 색은 다른 판과 겹치거나 튀었고, 다섯 색을 섞으면 회색 반짝이처럼 보여 방향이 없었다.
  - `mix`는 별색을 하나로 정하지 않는 자리에 쓴다. 글자 그림자는 회색(`shade`)이고, 점 그림에 걸면 다섯 색을 고루 섞는다.
  - 망점 그림자는 페이지 제목에만 찍는다. 그 아래의 구역 제목은 `Display`를 쓰지 않고 한 단 낮은 크기로 둔다(아카이브의 '지난 활동'). `Display`를 써야 하는데 그림자가 겹쳐 보이면 `halftone={false}`를 넘긴다.
  - 하위 페이지 푸터의 큰 ALOM도 `mix`라 회색 망점 그림자가 찍힌다. 홈에서는 마지막 판의 별색이다.
  - 컴포넌트에는 `accent`만 쓴다. `spot-green` 같은 별색 이름이나 색 코드를 직접 쓰지 않는다.
- 넓은 화면은 `wide:`(900px 이상) 하나로 가른다. 좁은 화면을 먼저 쓰고 `wide:`로 덮는다.
- 큰 글자의 크기는 `cqw`(본문 폭에 대한 비율)로 정한다. `vw`는 스크롤바 폭까지 세어서 쓰지 않는다.
- 화면에 고정하는 층의 높이는 `h-screen-tall`을 쓴다. `100lvh`만 적으면 그 단위를 모르는 브라우저에서 높이가 0이 된다.
- Tailwind 클래스 순서는 Prettier가 정렬한다.

## 6. 움직임

- 움직임 줄이기 설정(`prefers-reduced-motion`)을 따른다. 자바스크립트에서는 `common/lib/display.ts`의 `REDUCED_MOTION_QUERY`로 확인한다.
- 페이지는 `PageTransition`으로 감싼다. 떠나는 화면은 바로 사라지고 새 화면이 옅은 데서 나타난다. 메뉴의 페이지끼리 옮길 때 떠나는 화면이 별로 흩날리는 것은 `StarGather`가 맡는다. 새 화면은 별이 다 옅어진 뒤에 나타나므로, 흩날리는 시간(`BLOW_MIN_MS`)을 늘리면 그만큼 페이지가 늦게 보인다.
- 페이지는 `PageTransition`으로 감싼다. 떠나는 화면은 바로 사라지고 새 화면이 옅은 데서 나타난다. 메뉴의 페이지끼리 옮길 때 떠나는 화면이 별로 흩날리는 것은 `StarGather`가 맡는다.
- 좁은 화면의 메뉴(`MenuDialog`)는 열 때 상자가 옅은 데서 나타나고 메뉴 글자가 한 줄씩 떠오른다(`globals.css`의 `.menu-item`). 바탕이 뒤 페이지와 같은 색이라 옅어지는 것만으로는 바뀌는 것이 보이지 않는다. 닫을 때는 Safari가 dialog의 닫힘을 전환하지 못해서, 닫기와 Esc는 먼저 옅게 한 뒤 `close()`를 부른다. 링크를 누를 때는 바로 닫는다.
- 스크롤에 따라 글자가 찍히는 효과는 `print-wipe`·`print-fade`, 페이지가 열릴 때 한 번 찍히는 효과는 `print-wipe-load`·`print-fade-load` 클래스를 쓴다.
- 캔버스를 그릴 때 화소 밀도는 `pixelRatio()`로 얻는다(최대 2배). 화면 밖이거나 다 그렸으면 `requestAnimationFrame`을 멈춘다.

## 7. 점 그림

- 메인의 점 캔버스는 `features/dot-field`에 있다. 형상은 `lib/shapes/` 폴더에 그림마다 파일 하나씩 있고(`rocket.ts`, `camp.ts` 등) `lib/shapes.ts`가 모은다. 판마다의 자리는 `lib/placement.ts`의 `PLACEMENTS`가 정한다.
- 언제 그릴지(프레임 예약, 탭이 가려졌을 때 멈추기, 움직임 줄이기, 그래픽 오류 복구, 정리)는 홈과 반 페이지가 `ui/dotCanvas.ts`를 같이 쓴다. 무엇을 그릴지는 `ui/controller.ts`(홈)와 `ui/emblemController.ts`(반 페이지)가 정한다.
- 형상은 시드가 같으면 같은 결과가 나와야 한다. `Math.random()` 대신 `common/lib/random.ts`의 `mulberry(seed)`를 쓴다.
- 좁은 화면에서 그림이 글자와 겹치면, 판 안에 `<div data-dot-room>`으로 그림 자리를 잡아 준다. 그림이 그 자리의 가운데에 놓이고 자리에 맞게 줄어든다.
- 점이 글자를 가리면 그 글자에 `data-dot-clear`를 붙인다. 글자 둘레의 점만 옅어져 비고 그림의 자리는 그대로다. 이웃한 두 판을 합쳐 여덟 곳까지만 쓴다(셰이더의 `u_clear`).
- 입체: 지원 판의 행성은 점을 공의 겉면에 놓고 셰이더가 자전시키며 빛을 비춘다(`MOTION.globe`). 판을 넘기는 동안에는 점마다 화면 앞뒤로 나갔다 돌아온다(셰이더의 `lift`). 둘 다 움직임 줄이기에서는 멈춘다.
- 홈에서는 로고와 네 갈래 별이 가만히 있고, 뒤의 밤하늘만 화면 한가운데를 축으로 아주 느리게 돈다(`lib/config.ts`의 `SKY_PERIOD`). 로고나 큰 별을 따로 움직이지 않는다. 로고의 차분하고 묵직한 느낌이 가벼워진다.
- 별이 작은 글자에 붙어 쉼표나 오타로 보이는 자리에는 `quiet-sky` 클래스를 붙인다. 글자 뒤의 별만 가린다.
- 점의 색: 형상의 점 절반이 그 자리에 걸린 별색(`data-ink`)으로 찍히고, 나머지와 배경 별은 흰색이다. 어느 점이 별색인지는 점 번호로 정한다(`lib/inks.ts`의 `inkRoll`, 셰이더의 `ink_roll`. 둘은 같은 계산이라 하나를 바꾸면 다른 쪽도 바꾼다). 색 점은 검정 위에서 어둡게 읽혀서 1.2배 크게 찍는다.
- 흘러가는 점(로켓 불꽃, 모닥불 불티)은 크기가 아니라 밝기(`v_fade`)로 사라지고 나타난다. 1~2px 점은 크기만 줄이면 끝까지 밝다가 한 번에 꺼진다.
- 첫 등장: 점은 첫 화면의 글자가 다 찍힌 뒤에 모인다(`ui/printedAt.ts`가 글자 움직임이 끝나는 시각을 읽는다). 점 자료를 받는 데 걸리는 시간이 기기마다 달라서, 고정된 지연만 두면 점이 글자보다 먼저 오거나 한참 늦었다.
- 반 상세의 엠블럼과 404의 숫자는 2D 캔버스에 그리는 가만히 있는 그림이다(`ui/EmblemStill.tsx`). 점은 동그라미(`arc`) 대신 넓이가 같은 네모(`fillRect`)로 찍는다. 반 목록에서 열한 장이 한꺼번에 모일 때 `arc`가 무거웠다.

## 8. 새 페이지를 만들 때

1. `views/<이름>View.tsx`에서 화면을 조립한다.
2. `app/<주소>/page.tsx`에서 `PageTransition`으로 감싸 부르고, `pageMetadata({ title, description, path })`로 제목·설명·공유 정보를 정한다. `title`만 적으면 공유했을 때 설명이 홈의 것으로 나온다.
3. `app/sitemap.ts`의 목록에 주소를 넣는다. 검색에 올리지 않을 페이지는 넣지 않고 `robots: { index: false }`를 준다.
4. 메뉴에 넣으려면 `features/site-nav/lib/links.ts`의 `NAV_LINKS`에 더한다(푸터의 둘러보기도 같은 목록을 쓴다).
5. `tests/`에 그 화면의 테스트를 더한다.

## 9. 테스트

- `tests/`는 `src/`의 구조를 따라간다. 테스트 이름은 한국어 문장으로, 무엇을 지키는지 쓴다.
- 환경은 jsdom이다. CSS를 읽지 않고 캔버스도 없다. 그래서 `toBeVisible()`로는 숨김을 가릴 수 없다(`aria-hidden` 같은 속성으로 확인한다).
- 계산은 `lib`의 순수 함수로 빼서 숫자로 확인하고, 화면은 Testing Library로 역할(role)과 이름으로 찾는다.
- 시간이 걸리는 동작은 가짜 타이머(`vi.useFakeTimers`)로 돌린다.
- 통과시키려고 테스트를 끄거나 느슨하게 고치지 않는다.

## 10. 주석

- 한국어로 쓴다. 코드가 무엇을 하는지보다 왜 그렇게 했는지를 적는다(겪은 문제, 버린 방법).
- 숫자 상수에는 단위와 뜻을 적는다.

## 11. 올리기 전에

```bash
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build
```

CI가 같은 순서로 돈다. 화면을 바꿨으면 폰 폭(360~390px)과 넓은 화면에서 직접 열어 본다.

- `main`에 바로 올리지 않는다. 브랜치를 만들어 PR로 올린다.
- 커밋 메시지는 `feat: ...`, `fix: ...`, `ci: ...`처럼 종류를 앞에 붙인 한 줄 요약으로 시작한다.
- 비밀 값(`.env*`)은 커밋하지 않는다.
