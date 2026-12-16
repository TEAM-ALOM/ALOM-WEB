# 처음 고치는 사람을 위한 안내

코딩을 거의 해 보지 않은 사람이 이 사이트를 고치고, 새 화면을 더하고, 올릴 수 있게 처음부터 차례로 적었다.
규칙만 빠르게 보려면 [conventions.md](./conventions.md), 코드를 쓰는 모양은 [code-style.md](./code-style.md), 파일 지도는 [frontend/README.md](../frontend/README.md)를 본다.

이 문서에서 `src/...`, `tests/...`처럼 적은 길은 `frontend` 폴더를 기준으로 한다.

차례

1. [준비물](#1-준비물)
2. [받아서 켜기](#2-받아서-켜기)
3. [화면 하나가 만들어지는 길](#3-화면-하나가-만들어지는-길)
4. [낱말 풀이](#4-낱말-풀이)
5. [따라 하기 1: 글 고치기](#5-따라-하기-1-글-고치기)
6. [따라 하기 2: 반 하나 더하기](#6-따라-하기-2-반-하나-더하기)
7. [따라 하기 3: 새 페이지 만들기](#7-따라-하기-3-새-페이지-만들기)
8. [모양(스타일) 읽는 법](#8-모양스타일-읽는-법)
9. [검사하고 올리기](#9-검사하고-올리기)
10. [자주 만나는 오류](#10-자주-만나는-오류)
11. [손대기 어려운 곳](#11-손대기-어려운-곳)
12. [서버에 저장하는 기능을 더할 때](#12-서버에-저장하는-기능을-더할-때)

## 1. 준비물

| 무엇 | 왜 | 확인하는 법 |
| --- | --- | --- |
| Node.js 24 | 사이트를 켜고 검사하는 도구 | 터미널에서 `node -v` → `v24.` 로 시작 |
| Git | 고친 내용을 기록하고 올리는 도구 | `git --version` |
| VS Code 같은 편집기 | 파일을 고친다 | |
| GitHub 계정 | PR을 올린다. TEAM-ALOM 저장소에 쓸 수 있는 권한이 필요하다 | |

터미널은 글자로 명령을 내리는 창이다. macOS는 "터미널" 앱, Windows는 "PowerShell", VS Code 안에서는 메뉴의 Terminal → New Terminal로 연다.

## 2. 받아서 켜기

```bash
git clone https://github.com/TEAM-ALOM/ALOM-WEB.git
cd ALOM-WEB/frontend
npm install        # 필요한 도구를 내려받는다. 처음 한 번, 그리고 package.json이 바뀌었을 때
npm run dev        # 개발 서버를 켠다
```

브라우저에서 `http://localhost:3000`을 연다. 파일을 고치고 저장하면 화면이 바로 바뀐다.
서버를 끄려면 터미널에서 `Ctrl + C`를 누른다.

## 3. 화면 하나가 만들어지는 길

주소 하나는 네 층을 거쳐 화면이 된다. `/question`(자주 묻는 질문)을 예로 든다.

```
주소 /question
  └ src/app/question/page.tsx          ① 주소와 파일을 잇는다. 탭 제목·설명을 정한다
      └ src/views/QuestionView.tsx     ② 페이지를 조립한다(제목 틀 + 내용 + 푸터)
          └ src/features/question/
              ├ ui/FaqList.tsx         ③ 화면 조각(컴포넌트)
              └ lib/content.ts         ④ 화면에 보이는 글과 목록
```

- 글만 고칠 때는 ④만 고친다.
- 모양을 고칠 때는 ③을 고친다.
- 새 주소를 만들 때는 ①부터 ④까지 한 벌을 만든다(7절).
- 여러 기능이 같이 쓰는 것(큰 제목 틀, 사이트 이름, 색)은 `src/common/`에 있다.

폴더 이름이 곧 주소다. `src/app/archive/page.tsx`는 `/archive`, `src/app/curriculum/[slug]/page.tsx`는 `/curriculum/c`, `/curriculum/python`처럼 뒤가 바뀌는 주소다.

## 4. 낱말 풀이

| 낱말 | 뜻 |
| --- | --- |
| 컴포넌트 | 화면 조각을 만드는 함수. `<FaqList />`처럼 꺾쇠로 쓴다. 파일 이름이 대문자로 시작한다 |
| props | 컴포넌트에 넘기는 값. `<PageFrame title="공지">`의 `title` |
| `.tsx` / `.ts` | 화면 조각이 들어 있는 파일 / 값과 함수만 있는 파일 |
| `export` / `import` | 다른 파일에서 쓸 수 있게 내놓기 / 가져다 쓰기 |
| `@/` | `src/` 폴더를 가리키는 줄임. `@/common/lib/site` = `src/common/lib/site.ts` |
| 서버 컴포넌트 | 미리 그려서 보내는 화면 조각. 이 사이트의 기본이다 |
| `'use client'` | 파일 맨 위에 적는 표시. 누르기·스크롤·캔버스처럼 브라우저에서 움직여야 하는 조각에만 붙인다 |
| Tailwind 클래스 | `className="mt-4 text-dim"`처럼 모양을 정하는 짧은 낱말들(8절) |
| 판(plate) | 메인 페이지에서 화면 하나를 채우는 구역. 아홉 장이 있다 |
| slug | 주소에 쓰는 짧은 영문 이름. `/curriculum/python`의 `python` |
| 타입 | 값의 모양을 적은 약속. 어기면 `npm run typecheck`가 알려 준다 |
| lint | 규칙을 어긴 코드를 찾아 주는 검사 |
| 브랜치 | 원본(main)을 건드리지 않고 따로 작업하는 가지 |
| 커밋 | 고친 내용을 한 덩어리로 기록한 것 |
| PR | "이 브랜치를 main에 합쳐 주세요"라는 요청. 다른 사람이 보고 합친다 |
| CI | PR을 올리면 GitHub이 자동으로 돌리는 검사 |

## 5. 따라 하기 1: 글 고치기

자주 묻는 질문에 질문 하나를 더해 본다.

1. `src/features/question/lib/content.ts`를 연다.
2. `FAQ_GROUPS` 안에서 넣을 묶음(`label: '지원 자격'` 등)을 찾는다.
3. 그 묶음의 `items` 안에 아래 모양으로 하나를 더한다. 쉼표와 따옴표를 빠뜨리지 않는다.

```ts
      {
        question: '휴학 중에도 활동할 수 있나요?',
        answer: ['첫 문단이에요.', '둘째 문단이 있으면 이렇게 한 줄 더 적어요.'],
      },
```

4. 저장하고 `http://localhost:3000/question`에서 확인한다.

답 아래에 링크를 붙이려면 `link: { label: '커리큘럼 보기', href: '/curriculum' }`을 더한다.

다른 글도 같은 방식이다. 어느 파일인지는 [frontend/README.md](../frontend/README.md)의 "학기 초에 하는 일"과 "그 밖에 고칠 일이 있는 파일" 표에 있다.

지킬 것: 확인된 사실만 적는다. 개인 전화번호나 개인 인스타그램은 적지 않는다.

## 6. 따라 하기 2: 반 하나 더하기

1. `src/features/curriculum/lib/classes.ts`를 열고 `CLASSES` 목록에서 비슷한 반 하나를 통째로 복사해 붙인다.
2. 값을 바꾼다.

| 칸 | 넣는 값 |
| --- | --- |
| `slug` | 주소에 쓰는 영문 소문자와 하이픈. 다른 반과 겹치면 안 된다 |
| `name` | 화면에 보이는 반 이름 |
| `group` | `'junior'`(주니어반), `'senior-dev'`(시니어 스터디 개발), `'senior-etc'`(시니어 스터디 ETC) 중 하나 |
| `format` | `'멘토멘티제'`, `'스터디제'`, 정해지지 않았으면 `null` |
| `summary` | 한 줄 소개들. 첫 줄이 목록 카드와 공유 미리보기에 쓰인다 |
| `process`, `reasons` | 문단들 |
| `steps` | 진행 순서. 없으면 `[]` |
| `weeks` | 주차별 내용 `{ week: '1주차', title: '...' }`. 없으면 `[]` |
| `recommended` | 추천 대상 `{ lead: '앞말', text: '설명' }` |
| `reviews`, `photos` | 후기와 사진. 없으면 `[]` |

3. 비워 둔 칸(`[]`)은 상세 화면에서 그 구역이 통째로 숨는다. 채우지 못한 칸을 지어내지 말고 비워 둔다.
4. `http://localhost:3000/curriculum`과 `/curriculum/<slug>`에서 확인한다.
5. `npm test`를 돌린다. 반의 수를 적어 둔 테스트 여러 개가 실패한다. `tests/features/curriculum/` 아래 `classes.test.ts`, `Curriculum.test.tsx`, `ClassView.test.tsx`에 전체 반 수(11)와 묶음별 수(주니어 4, 시니어 7)가 적혀 있다. 반을 일부러 더한 것이니 실패 메시지가 가리키는 숫자를 새 반 수로 고친다.

새 반의 점 그림은 없다(자리가 비어 보인다). 그림은 `src/features/dot-field/lib/emblems.ts`에서 선분·호·원 같은 부품을 조립해 만드는데, 처음에는 그림 없이 두어도 된다.

## 7. 따라 하기 3: 새 페이지 만들기

`/notice`(공지) 페이지를 만든다고 하자. 파일 다섯 개를 만들고 두 곳에 주소를 더한다. 아래 코드는 그대로 붙이면 검사를 통과한다.

### ① 글: `src/features/notice/lib/content.ts`

```ts
export interface Notice {
  /** 다른 공지와 겹치지 않는 이름 */
  id: string;
  /** 화면에 그대로 보이는 날짜 */
  date: string;
  title: string;
  /** 문단마다 한 줄 */
  body: readonly string[];
}

export const NOTICE_TITLE = '공지';
export const NOTICE_LEDE = '아롬의 새 소식을 모았어요.';

/** 새 공지를 맨 위에 더한다. */
export const NOTICES: readonly Notice[] = [
  {
    id: 'example',
    date: '2027. 3. 2.',
    title: '예시 공지 제목',
    body: ['예시 공지의 첫 문단이에요.', '둘째 문단이에요.'],
  },
];
```

### ② 화면 조각: `src/features/notice/ui/NoticeList.tsx`

```tsx
import { NOTICE_LEDE, NOTICES } from '../lib/content';

/** 공지 목록. content.ts에 적힌 순서대로 그린다. */
export function NoticeList() {
  return (
    <div>
      <p className="text-[18px] leading-[1.6] font-medium wide:text-[22px]">{NOTICE_LEDE}</p>
      <ul className="mt-[6svh] border-t border-rule">
        {NOTICES.map((notice) => (
          <li key={notice.id} className="border-b border-rule py-6">
            <p className="text-[13px] text-dim">{notice.date}</p>
            <h2 className="mt-1 text-[19px] font-semibold wide:text-[22px]">{notice.title}</h2>
            {notice.body.map((line) => (
              <p key={line} className="mt-2 text-[15px] leading-[1.7] wide:text-[17px]">
                {line}
              </p>
            ))}
          </li>
        ))}
      </ul>
    </div>
  );
}
```

`NOTICES.map(...)`은 목록의 항목마다 화면 조각을 하나씩 만든다. `key`는 항목을 구별하는 값이라 겹치면 안 된다.

### ③ 페이지 조립: `src/views/NoticeView.tsx`

```tsx
import { PageFrame } from '@/common/ui/PageFrame';
import { NOTICE_TITLE } from '@/features/notice/lib/content';
import { NoticeList } from '@/features/notice/ui/NoticeList';
import { SiteFooter } from '@/features/site-footer/ui/SiteFooter';

export function NoticeView() {
  return (
    <>
      <PageFrame title={NOTICE_TITLE}>
        <NoticeList />
      </PageFrame>
      <SiteFooter />
    </>
  );
}
```

`PageFrame`이 큰 제목을 그리고, `SiteFooter`가 푸터를 붙인다. 하위 페이지는 모두 이 모양이다.

### ④ 주소: `src/app/notice/page.tsx`

```tsx
import { pageMetadata } from '@/common/lib/metadata';
import { PageTransition } from '@/common/ui/PageTransition';
import { NOTICE_LEDE, NOTICE_TITLE } from '@/features/notice/lib/content';
import { NoticeView } from '@/views/NoticeView';

export const metadata = pageMetadata({ title: NOTICE_TITLE, description: NOTICE_LEDE, path: '/notice' });

export default function Page() {
  return (
    <PageTransition>
      <NoticeView />
    </PageTransition>
  );
}
```

`pageMetadata`가 탭 제목과 검색·공유에 쓰이는 설명을 만든다. `PageTransition`은 페이지를 옮길 때의 움직임을 붙인다.
이 파일까지 만들면 `http://localhost:3000/notice`가 열린다.

### ⑤ 테스트: `tests/features/notice/NoticeView.test.tsx`

```tsx
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { NOTICES } from '@/features/notice/lib/content';
import { NoticeView } from '@/views/NoticeView';

describe('NoticeView', () => {
  it('제목(h1)이 하나이고 공지마다 제목(h2)이 보인다', () => {
    render(<NoticeView />);

    expect(screen.getByRole('heading', { level: 1, name: '공지' })).toBeInTheDocument();
    NOTICES.forEach((notice) =>
      expect(screen.getByRole('heading', { level: 2, name: notice.title })).toBeInTheDocument(),
    );
  });
});
```

테스트는 "이 화면에 이것이 있어야 한다"를 적어 두는 것이다. 나중에 누가 실수로 지우면 `npm test`가 알려 준다.

### ⑥ 주소를 알리는 두 곳

- 검색 엔진: `src/app/sitemap.ts`의 `paths` 목록에 `'/notice',`를 더한다.
- 메뉴에 넣으려면: `src/features/site-nav/lib/links.ts`의 `NAV_LINKS`에 `{ href: '/notice', label: '공지' },`를 더한다. 상단 메뉴와 푸터의 둘러보기에 함께 나온다. 메뉴 항목을 확인하는 테스트(`tests/features/site-nav/SiteNav.test.tsx`)의 목록도 같이 고친다.

## 8. 모양(스타일) 읽는 법

모양은 `className`에 짧은 낱말을 나열해 정한다(Tailwind).

| 낱말 | 뜻 |
| --- | --- |
| `mt-4`, `mb-2`, `py-6`, `px-4` | 바깥 위 여백, 바깥 아래 여백, 안쪽 위아래 여백, 안쪽 좌우 여백. 숫자 1이 4px |
| `text-[15px]`, `text-sm` | 글자 크기 |
| `font-medium`, `font-semibold` | 글자 굵기 |
| `leading-[1.6]` | 줄 간격 |
| `text-ink`, `text-dim` | 글자색: 기본 / 옅게 |
| `bg-accent text-paper` | 별색 바탕에 검은 글자(버튼). 별색이 없는 페이지에서는 흰 바탕 |
| `border-t border-rule` | 위쪽에 가는 줄 |
| `flex`, `grid`, `gap-x-6` | 옆으로 나란히 놓기와 그 사이 간격 |
| `wide:...` | 넓은 화면(900px 이상)에서만 적용. `text-[15px] wide:text-[17px]` = 폰에서 15, 넓은 화면에서 17 |
| `mt-[6svh]`, `px-[5cqw]` | 화면 높이의 6%, 본문 폭의 5% |
| `hidden wide:block` | 폰에서는 숨기고 넓은 화면에서만 보인다 |

- 색은 `paper`(바탕), `ink`(글자), `dim`(옅은 글자), `rule`(가는 줄) 넷과 별색 `accent`만 쓴다. 새 색을 만들지 않는다.
- 별색은 판이나 페이지마다 다르다. 어느 판·페이지에 어느 색을 쓸지는 `src/common/lib/ink.ts`에서 바꾼다. 색 값 자체는 `globals.css`의 `--color-spot-*`에 있다.
- 클래스의 순서는 맞추지 않아도 된다. `npm run format`이 정렬한다.
- 폰 화면부터 만들고 `wide:`로 넓은 화면을 덧붙인다. 브라우저의 개발자 도구(F12)에서 폰 크기로 바꿔 가며 본다.

## 9. 검사하고 올리기

### 검사

```bash
npm run format        # 줄 맞춤을 자동으로 고친다
npx eslint --fix      # import 순서 같은 것을 자동으로 고친다
npm run lint          # 규칙 검사
npm run typecheck     # 타입 검사
npm test              # 테스트
```

아무 오류 없이 끝나면 된다. PR을 올리면 CI가 같은 검사와 빌드를 다시 돈다.
화면을 고쳤으면 폰 폭(360~390px)과 넓은 화면 둘 다에서 직접 본다.

### 올리기

```bash
git checkout main
git pull                              # 최신 상태를 받는다
git checkout -b feat/notice-page      # 새 브랜치를 만든다
# ... 파일을 고친다 ...
git status                            # 무엇이 바뀌었는지 본다
git add -A
git commit -m "feat: add notice page"
git push -u origin feat/notice-page
```

GitHub 저장소 페이지에 뜨는 "Compare & pull request" 버튼으로 PR을 만든다. 무엇을 왜 바꿨는지, 어떻게 확인했는지 적는다.
커밋 메시지 앞에 붙이는 종류(`feat`, `fix`, `docs` 등)는 저장소 첫 화면의 README에 있다.

`main`에 바로 올리지 않는다. 비밀 값이 든 `.env` 파일은 올리지 않는다.

## 10. 자주 만나는 오류

| 보이는 말 | 까닭과 고치는 법 |
| --- | --- |
| `Code style issues found` | 줄 맞춤이 다르다. `npm run format` |
| `simple-import-sort/imports` | import 순서. `npx eslint --fix` |
| `의존 방향은 common → features → views → app 한쪽이다` | 아래층이 위층을 불러왔다. `common`에서 `features`를 불러오면 안 된다. 같이 쓰는 코드를 `common`으로 옮기거나, 부르는 쪽을 위층으로 옮긴다 |
| `ExportDefaultDeclaration` | `export default`를 썼다. `export function 이름`으로 바꾼다. `app/` 폴더의 `page.tsx` 같은 파일만 `export default`를 쓴다 |
| `is declared but its value is never read` / `unused-imports` | 쓰지 않는 import나 변수가 있다. 지운다 |
| `Object is possibly 'undefined'` | 목록에서 꺼낸 값이 없을 수도 있다. `값?.이름`으로 쓰거나 `if (!값) return`으로 먼저 거른다 |
| `Property '...' is missing in type` | 목록의 항목에 빠진 칸이 있다. 오류가 말하는 칸을 채운다(없으면 `[]`나 `null`) |
| `Module not found` | import 경로가 틀렸다. 파일 이름의 대소문자까지 확인한다 |
| 화면이 하얗거나 빨간 오류 창 | 터미널과 브라우저 개발자 도구(F12)의 Console에 원인이 적혀 있다. 마지막으로 고친 파일의 괄호·쉼표부터 본다 |
| 테스트 실패 `expected ... to be ...` | 기대한 값과 실제 값이 다르다. 화면을 일부러 바꿨다면 테스트의 기대 값도 고친다. 실수로 깨뜨렸다면 코드를 되돌린다. 통과시키려고 테스트를 지우지 않는다 |
| `.next/dev/types/...` 에서 타입 오류 | 개발 서버가 만든 파일이다. `npm run typecheck`를 쓰면 이 파일은 검사하지 않는다 |

오류 메시지에는 파일 이름과 줄 번호가 있다(`src/features/notice/ui/NoticeList.tsx:12`). 그 줄부터 본다.

## 11. 손대기 어려운 곳

아래는 계산과 타이밍이 얽혀 있어 조금만 바꿔도 다른 곳이 어긋난다. 고치기 전에 그 폴더의 주석과 `tests/`의 같은 이름 테스트를 먼저 읽고, 고친 뒤에는 폰과 넓은 화면에서 직접 본다.

| 곳 | 하는 일 |
| --- | --- |
| `src/features/dot-field/` | 메인의 점 그림(WebGL). 형상, 자리, 스크롤에 따른 흐름 |
| `src/features/plate-scroll/` | 메인에서 판을 한 장씩 넘기는 스크롤(휠, 터치, 키보드) |
| `src/common/ui/StarGather.tsx`, `PageTransition.tsx` | 페이지를 옮길 때 화면이 별로 흩날리는 전환 |
| `src/common/styles/globals.css` | 색·크기 토큰과 글자가 찍히는 효과 |

글과 목록, 새 페이지는 이 폴더들을 건드리지 않고 만들 수 있다.

메인의 점 그림이 글자와 겹칠 때: 그 판 안에 `<div data-dot-room aria-hidden="true" className="..." />`로 그림이 들어갈 자리를 잡아 주면 그림이 그 자리 가운데에 맞춰 놓인다(`features/hero/ui/Hero.tsx`에 쓰인 예가 있다).

## 12. 서버에 저장하는 기능을 더할 때

지금 사이트의 글은 모두 파일에 있다. 운영진이 화면에서 입력하고 저장하는 기능(콘솔과 노션에서 하던 일)을 옮겨 오려면 서버가 필요하다. 큰 흐름은 이렇다.

1. **백엔드에 API를 만든다.** `backend/routes/`에 파일을 더하고 `backend/main.py`에 `app.include_router(..., prefix="/api")`로 잇는다. 로그인이 필요한 API는 `request.session.get("manager_info")`가 비어 있으면 거절한다(`backend/routes/alom_login.py`가 세션을 만드는 곳이다). 프론트의 로그인 화면은 2026-12에 뺐다. 다시 필요하면 git 기록의 `src/features/login`을 되살린다.
2. **프론트에서 부른다.** 브라우저에서 `/api/...`로 보낸 요청은 `next.config.ts`가 백엔드로 넘긴다. 부르는 함수는 `src/common/lib/api.ts`에 있다(지금은 `apiPost` 하나이고, 로그인 화면을 뺀 뒤로 쓰는 곳이 없다. 조회가 필요하면 같은 모양으로 `apiGet`을 더한다).
3. **입력을 받는 화면 조각에는 `'use client'`를 붙인다.** 폼의 상태와 버튼 누르기는 브라우저에서 돌아야 한다. 메뉴를 열고 닫는 `site-nav/ui/MenuDialog.tsx`처럼 눌러서 바뀌는 조각만 떼어 붙인다.
4. **운영진만 쓰는 화면은 검색에 올리지 않는다.** 페이지의 `metadata`에 `robots: { index: false }`를 주고 `sitemap.ts`에 넣지 않는다.
5. **개인정보를 받기 시작하면** 코드보다 먼저 `src/features/legal/lib/content.ts`의 개인정보 처리방침(수집 항목, 보유 기간)을 고친다.

로컬에서 백엔드를 켜는 법은 저장소 첫 화면의 README에 있다.
