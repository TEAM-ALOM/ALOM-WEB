# ALOM 프론트엔드

동아리 "아롬" 소개 사이트. Next.js 16 · React 19 · Tailwind 4 · npm.
백엔드(FastAPI)는 `../backend`에 따로 있다.

## 시작하기

```bash
npm install
npm run dev      # http://localhost:3000
```

`/api/*` 요청은 `next.config.ts`가 백엔드로 넘긴다. 주소는 환경변수 `BACKEND_URL`로 정한다(`.env.example` 참고, 기본값 `http://127.0.0.1:8081`).

## 명령

| 명령 | 하는 일 |
| --- | --- |
| `npm run dev` / `build` / `start` | 개발 서버 / 빌드 / 빌드한 것 실행 |
| `npm run format` / `format:check` | Prettier로 고치기 / 검사만 |
| `npm run lint` | ESLint (경고도 실패로 본다) |
| `npm run typecheck` | TypeScript 검사 |
| `npm test` | Vitest |

PR을 올리면 CI(`.github/workflows/frontend-ci.yml`)가 `format:check → lint → typecheck → test → build`를 순서대로 돈다.

## 폴더 구조

```
src/
├── app/        라우트 파일. 화면 컴포넌트를 부르기만 한다
├── views/      페이지 하나를 조립한다 (HomeView, ArchiveView ...)
├── features/   기능별 코드: hero, curriculum, activities, reviews, site-footer, site-nav, archive, member, question, login
│   └── <기능>/ui, lib   ui는 컴포넌트, lib은 문구·타입·함수
└── common/     어디서나 쓰는 코드: ui, lib(API 호출 등), styles(디자인 토큰)
tests/          src 구조를 따라간다
public/         정적 파일(워드마크 등)
images/         원본 이미지
```

- 의존 방향은 `common → features → views → app` 한쪽이다. 거꾸로 import하면 lint가 막는다.
- 문구와 목록은 컴포넌트가 아니라 `features/<기능>/lib/content.ts`에 둔다.
- `export default`는 쓰지 않는다. Next가 요구하는 파일(`page`, `layout` 등)만 예외다.
- 서버 컴포넌트가 기본이고, `'use client'`는 메뉴 dialog와 API를 부르는 목록·로그인 폼에만 쓴다.
- 색·글자 크기·간격은 `src/common/styles/globals.css`의 `@theme`에 정의한 토큰만 쓴다.

## 판(plate)

메인 페이지는 `<section data-plate="...">` 아홉 장이다: `hero`, `curriculum`, `activity-1`~`activity-5`, `reviews`, `end`.
앵커 id는 `curriculum`, `activities`, 활동별 id(`arom-darom` 등), `reviews`.
