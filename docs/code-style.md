# 코드 스타일

코드를 어떤 모양으로 쓰는지 정한 문서다. 무엇을 어느 폴더에 두는지는 [conventions.md](./conventions.md)에, 처음 고치는 사람을 위한 단계별 안내는 [guide.md](./guide.md)에 있다.

이 문서에서 `src/...`, `tests/...`처럼 적은 길은 `frontend` 폴더를 기준으로 한다. 명령도 `frontend` 폴더 안에서 돌린다.

여기 적힌 것은 지금 코드가 실제로 따르는 모양이다. 새 코드는 옆 파일과 같은 모양으로 쓴다.

## 1. 도구가 맞춰 주는 것

아래는 손으로 맞추지 않는다. 저장하기 전에 명령을 한 번 돌리면 된다.

| 무엇 | 도구 | 명령 |
| --- | --- | --- |
| 줄 길이, 따옴표, 쉼표, 들여쓰기 | Prettier | `npm run format` |
| Tailwind 클래스의 순서 | Prettier (`prettier-plugin-tailwindcss`) | `npm run format` |
| import의 순서, 쓰지 않는 import 지우기 | ESLint | `npx eslint --fix` |
| 규칙 위반 찾기 | ESLint | `npm run lint` |
| 타입 오류 찾기 | TypeScript | `npm run typecheck` |

Prettier 설정(`prettier.config.mjs`)은 이렇다.

- 한 줄은 120자까지.
- 문자열은 작은따옴표(`'아롬'`). JSX 속성은 큰따옴표(`className="..."`).
- 여러 줄로 나뉜 목록과 인자는 마지막에도 쉼표를 붙인다.
- 들여쓰기는 빈칸 2개, 문장 끝에 세미콜론.

`npm run lint`는 경고가 하나라도 있으면 실패한다(`--max-warnings 0`). 규칙을 끄는 주석(`eslint-disable`, `@ts-ignore`, `@ts-expect-error`)은 지금 코드에 하나도 없다. 끄고 싶어지면 코드를 고치는 쪽을 먼저 찾는다.

## 2. 이름

| 대상 | 모양 | 예 |
| --- | --- | --- |
| 컴포넌트와 그 파일 | `PascalCase` | `SiteFooter`, `SiteFooter.tsx` |
| 그 밖의 파일 | `camelCase` | `content.ts`, `reloadTop.ts` |
| 함수, 변수 | `camelCase` | `pageMetadata`, `spotOf` |
| 파일 맨 위에 두는 고정 값 | `UPPER_SNAKE_CASE` | `NAV_LINKS`, `SITE_URL`, `ROOM_FILL` |
| 타입, 인터페이스 | `PascalCase` | `Activity`, `Placement` |
| 참·거짓을 돌려주는 함수와 값 | `is`, `has`로 시작 | `isRecruiting`, `hasMore` |
| 테스트 이름 | 한국어 문장 | `'홈과 주요 페이지로 돌아가는 링크가 있다'` |

- 이름은 줄이지 않는다. `btn`, `desc2`, `tmp`보다 `button`, `description`, 무엇인지 드러나는 이름을 쓴다. 좌표의 `x`, `y`, 반복의 `i`, `k`처럼 뜻이 분명한 한 글자는 쓴다.
- 함수 이름은 하는 일로 짓는다: 만드는 함수는 `build...`(`buildRocket`), 찾는 함수는 `find...`(`findClass`), 목록을 돌려주는 함수는 `...Of`(`recordsOf`).
- 폴더 이름은 `kebab-case`다(`site-footer`, `dot-field`).

## 3. TypeScript

- **객체의 모양은 `interface`로, 고르는 값은 `type`으로 쓴다.**

  ```ts
  export interface NavLink {
    href: string;
    label: string;
  }

  export type ClassGroup = 'junior' | 'senior-dev' | 'senior-etc';
  ```

- **타입만 불러올 때는 `import type`을 쓴다.** 설정(`verbatimModuleSyntax`)이 섞어 쓰는 것을 막는다.

  ```ts
  import type { Metadata } from 'next';

  import type { Activity } from '../lib/content';
  import { ACTIVITIES } from '../lib/content';
  ```

- **`enum`은 쓰지 않는다.** 설정(`erasableSyntaxOnly`)이 막는다. 문자열 묶음(위의 `ClassGroup`)이나 `as const`를 붙인 객체를 쓴다.

  ```ts
  const ROCKET_SWAY = { reach: 0.006, speed: 1.7 } as const;
  ```

- **`any`는 쓰지 않는다.** 모양을 모르는 값은 `unknown`으로 받고 확인한 뒤에 쓴다.

  ```ts
  const body: unknown = await res.json().catch(() => null);
  ```

- **바뀌지 않는 목록은 `readonly`로 적는다.** 글과 목록을 담는 파일(`content.ts`)의 배열이 모두 그렇다.

  ```ts
  export const NAV_LINKS: readonly NavLink[] = [{ href: '/curriculum', label: '커리큘럼' }];
  ```

- **배열에서 꺼낸 값은 없을 수 있다.** 설정(`noUncheckedIndexedAccess`)이 `list[0]`의 타입을 "값 또는 `undefined`"로 본다. 기본값을 주거나, 없을 때를 먼저 걸러 낸다.

  ```ts
  const x = out[k * 2] ?? 0;

  const plate = plates[i];
  if (!plate) {
    continue;
  }
  ```

- **쓰지 않는 변수와 인자는 남기지 않는다.** 자리만 채워야 하는 인자는 이름을 `_`로 시작한다(`(_, index) => ...`).
- **다른 파일이 쓰지 않는 것은 내보내지 않는다.** 파일 안에서만 쓰는 상수·함수·타입에 `export`를 붙이지 않는다. 확인은 `npx knip`으로 한다("Unused exports"가 비어 있어야 한다).
- **함수가 돌려주는 타입**은 계산을 하는 함수(`lib` 폴더의 `export function`)에 적는다. 컴포넌트와, 파일 안에서만 쓰는 짧은 함수에는 적지 않는다.

## 4. 문장

- **`if`, `for`에는 한 줄이어도 중괄호를 쓴다.** lint가 막는다(`curly`).

  ```ts
  // 이렇게 쓴다
  if (!canvas) {
    return;
  }

  // 이렇게 쓰지 않는다
  if (!canvas) return;
  ```

- **조건에 맞지 않으면 먼저 돌려보낸다.** 조건 안에 조건을 겹쳐 쌓지 않는다.
- **뜻이 있는 숫자는 이름을 붙여 파일 위에 둔다.** 왜 그 값인지와 단위를 주석으로 적는다.

  ```ts
  /** 자리가 정해진 판에서 그림이 자리 높이를 차지하는 몫의 상한 */
  const ROOM_FILL = 0.92;
  ```

- **같은 값을 두 곳에 적지 않는다.** 두 곳에서 쓰이면 상수 하나로 빼고 둘 다 그 상수를 쓴다.
- **`Math.random()`은 쓰지 않는다.** 그림이 열 때마다 달라진다. `common/lib/random.ts`의 `mulberry(seed)`를 쓴다.
- **`console.log`는 남기지 않는다.** 사용자가 알 수 없는 실패를 기록할 때만 `console.error`를 쓰고, 어디서 난 것인지 앞에 붙인다(점 그림의 `LOG_PREFIX`).

## 5. React 컴포넌트

- **`function`으로 쓰고 이름을 붙여 내보낸다.** `export default`와 화살표 함수 컴포넌트는 쓰지 않는다(Next가 요구하는 `page.tsx` 같은 파일만 `export default`).

  ```tsx
  export function Copyright({ className }: { className: string }) {
    return <p className={`text-xs text-dim ${className}`}>{FOOTER.copyright}</p>;
  }
  ```

- **props의 타입**은 두세 개면 위처럼 그 자리에 적고, 많거나 다른 파일에서도 쓰면 `interface`로 뺀다.
- **`'use client'`는 꼭 필요한 파일에만 붙인다.** 붙이지 않은 컴포넌트는 서버에서 HTML로 만들어지고 브라우저로 코드가 가지 않는다. 클릭·입력에 반응하거나 `useState`, `useEffect`, `useRef`를 쓰는 파일에만 붙인다. 지금은 화면 조각 넷 가운데 하나쯤에만 붙어 있다.
- **화면에 보이는 글은 컴포넌트에 직접 쓰지 않는다.** 같은 기능의 `lib/content.ts`에서 불러온다.
- **목록의 `key`는 순서 번호가 아니라 그 항목의 고유한 값으로 준다**(`key={link.href}`).
- **요소는 뜻에 맞게 고른다.** 다른 주소로 가면 `<a>`나 `<Link>`, 그 자리에서 무언가를 하면 `<button type="button">`. 누를 수 있는 `<div>`는 만들지 않는다.
- **장식은 낭독기에서 숨긴다**(`aria-hidden="true"`). 그림으로만 전하는 내용은 `sr-only` 글자로 한 번 더 적는다.
- **`style={...}`은 쓰지 않는다.** 예외는 공유 미리보기 그림을 만드는 `opengraph-image.tsx`뿐이다(그 파일은 Tailwind를 읽지 못한다).

## 6. Tailwind

- **클래스의 순서는 맞추지 않는다.** `npm run format`이 정렬한다.
- **좁은 화면이 기준이다.** 앞에 아무것도 붙지 않은 클래스가 폰 화면이고, `wide:`(900px 이상)가 붙은 클래스가 넓은 화면이다.

  ```tsx
  <p className="text-[19px] leading-[1.35] font-semibold wide:text-2xl">
  ```

- **색과 큰 글자 크기는 정해 둔 이름을 쓴다.** 색은 `paper`, `ink`, `dim`, `rule`과 별색 `accent`. 큰 글자는 `text-hero`, `text-act` 같은 이름이고 값은 `src/common/styles/globals.css`의 `@theme`에 있다. 색 코드(`#fff`)를 컴포넌트에 직접 쓰지 않는다.
- **클래스 이름은 끊어서 조립하지 않는다.** Tailwind는 파일에 적힌 글자를 그대로 읽어 CSS를 만든다. 조각을 이어 붙여 만든 이름은 읽지 못해서 스타일이 빠진다. 경우마다 온전한 이름을 적어 두고 고른다.

  ```tsx
  // 이렇게 쓴다: 온전한 이름을 적어 두고 고른다
  const size = isLong ? 'text-act-long' : 'text-act';

  // 이렇게 쓰지 않는다: 'text-act-long'이라는 글자가 파일에 없어서 스타일이 만들어지지 않는다
  const size = `text-act${isLong ? '-long' : ''}`;
  ```

- **여러 번 쓰는 긴 클래스 묶음은 파일 위에 상수로 뺀다**(`const LINK = 'inline-block py-0.5 ...'`).
- **값을 직접 적을 때는 대괄호를 쓴다**(`top-[9svh]`, `mx-[5cqw]`). 대괄호 안의 빈칸은 밑줄로 적는다(`calc(6svh_+_22px)`).
- **단위**: 본문 안에서 가로는 `cqw`(본문 폭의 백분율), 세로는 `svh`(화면 높이의 백분율)를 쓴다. 홈의 판 높이만은 `min-h-screen-now`(지금 보이는 화면 높이)를 쓴다: 판을 담은 상자의 높이와 같아야 한다. `vw`는 스크롤바 폭까지 세기 때문에 본문의 큰 글자와 여백에는 쓰지 않는다. 본문 밖에 고정된 것(로고, 메뉴 단추, 메뉴 화면)만 `vw`를 쓴다.
- **누르는 넓이**: 폰에서 누르는 것은 가로세로 44px 이상으로 잡는다. 글자만 있는 단추는 `-m-3 p-3`처럼 같은 크기의 음수 여백과 안쪽 여백을 함께 주어, 글자는 제자리에 두고 누르는 넓이만 넓힌다(오른쪽 위 메뉴, 닫기, 왼쪽 위 로고).

## 7. 주석

- 한국어로 쓴다.
- **무엇을 하는지가 아니라 왜 그렇게 했는지를 적는다.** 겪은 문제, 버린 방법, 숫자의 뜻이 주석에 남을 것이다.

  ```ts
  // 이렇게 쓴다
  // 화면보다 크게 놓아 고리 양 끝이 화면 밖으로 나간다. 두 배로 키웠을 때는 비스듬한 줄무늬로 읽혔다.
  logo: { cx: 0.5, cy: 0.47, w: 1.46, tall: 0.634 },

  // 이렇게 쓰지 않는다: 코드를 읽으면 아는 내용이다
  // 로고의 폭을 1.46으로 정한다
  ```

- 밖으로 내보내는 함수·상수·타입 위에는 `/** ... */`로, 코드 사이에는 `//`로 적는다.
- 지금 코드와 맞지 않게 된 주석은 코드와 함께 고친다. 틀린 주석은 없는 것보다 나쁘다.
- 나중에 하겠다는 표시(`TODO`)를 남기지 않는다. 지금 하거나, 하지 않기로 한 이유를 적는다.

## 8. 테스트

- 파일은 `tests/` 아래에 `src/`와 같은 길로 둔다(`src/features/hero/ui/Hero.tsx` → `tests/features/hero/Hero.test.tsx`).
- 이름은 무엇을 지키는지 한국어 문장으로 쓴다.

  ```ts
  it('모바일 메뉴 dialog에는 맨 위에 홈이 있고 나머지는 같은 링크다', () => {
  ```

- 화면은 사람이 찾는 방식으로 찾는다: 역할과 이름(`getByRole('link', { name: '홈으로 가기' })`). 클래스 이름으로 찾는 것은 다른 길이 없을 때만 한다.
- 테스트 하나는 한 가지를 확인한다.
- **지키려는 것을 일부러 망가뜨렸을 때 실패하는 테스트여야 한다.** 새 테스트를 쓰면 코드의 그 부분을 잠깐 지우고 돌려서 실패하는지 본다. 그대로 통과하면 아무것도 지키지 않는 테스트다.
- 기대값을 구현과 같은 식으로 만들지 않는다. 손으로 센 값이나 눈으로 확인한 값을 적는다.

## 9. 커밋 메시지

`종류: 한 줄 요약`으로 시작한다. 종류는 저장소 [README](../README.md)의 목록(`feat`, `fix`, `docs`, `refactor`, `test`, `chore` 등)에서 고른다.

```text
feat: add home link to the mobile menu
fix: restore per-class share images
docs: add code style guide
```

커밋 하나에는 한 가지 일만 담는다. 올리기 전에 돌릴 검사는 [conventions.md](./conventions.md)의 "올리기 전에"에 있다.
