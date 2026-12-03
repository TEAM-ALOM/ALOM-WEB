# ALOM 프론트엔드

세종대학교 중앙학술동아리 "아롬" 소개 사이트. Next.js 16 · React 19 · Tailwind 4 · npm.
백엔드(FastAPI)는 `../backend`에 따로 있다.

코드를 고치기 전에 [CONVENTIONS.md](./CONVENTIONS.md)를 읽는다. 폴더를 나누는 기준, 문구를 두는 자리, 테스트와 PR 규칙이 거기에 있다.

## 시작하기

```bash
npm install
npm run dev      # http://localhost:3000
```

Node 24를 쓴다(CI와 같다).

## 환경변수

`.env.example`을 `.env.local`로 복사해 쓴다. 둘 다 없어도 개발 서버는 뜬다.

| 변수 | 쓰는 곳 | 없을 때 |
| --- | --- | --- |
| `BACKEND_URL` | `next.config.ts`가 `/api/*` 요청을 넘길 백엔드 주소 | `http://127.0.0.1:8081` |
| `NEXT_PUBLIC_SITE_URL` | 공유 미리보기 그림, `sitemap.xml`, 대표 주소의 절대 주소 | Vercel의 운영 주소, 그것도 없으면 `http://localhost:3000` |

운영 배포에서는 `NEXT_PUBLIC_SITE_URL`을 실제 주소로 정한다. 정하지 않으면 공유 미리보기와 sitemap의 주소가 틀리게 나갈 수 있다.

## 명령

| 명령 | 하는 일 |
| --- | --- |
| `npm run dev` / `build` / `start` | 개발 서버 / 빌드 / 빌드한 것 실행 |
| `npm run format` / `format:check` | Prettier로 고치기 / 검사만 |
| `npm run lint` | ESLint (경고도 실패로 본다) |
| `npm run typecheck` | TypeScript 검사(`tsconfig.typecheck.json`) |
| `npm test` | Vitest |
| `npm run dots:build` | 점 그림이 쓰는 밀도 지도를 원본 이미지에서 다시 만든다(`public/dots/`) |
| `npm run icons:build` | 파비콘과 앱 아이콘을 다시 만든다 |

PR을 올리면 CI(`.github/workflows/frontend-ci.yml`)가 `format:check → lint → typecheck → test → build`를 순서대로 돈다.

## 페이지

| 주소 | 내용 | 조립하는 곳 |
| --- | --- | --- |
| `/` | 판 아홉 장으로 된 메인 | `views/HomeView` |
| `/curriculum`, `/curriculum/[slug]` | 반 모음과 반 상세 | `CurriculumView`, `ClassView` |
| `/archive`, `/archive/[slug]` | 지난 활동·프로젝트 모음과 기록 상세 | `ArchiveView`, `RecordView` |
| `/question` | 자주 묻는 질문 | `QuestionView` |
| `/terms`, `/privacy` | 이용약관, 개인정보 처리방침 | `LegalView` |
| `/login` | 운영진 로그인(검색에 올리지 않는다) | `LoginView` |
| 없는 주소 | 404 | `NotFoundView` |

`sitemap.xml`, `robots.txt`, `manifest.webmanifest`와 공유 미리보기 그림(`opengraph-image`)은 `src/app`의 같은 이름 파일이 만든다.

## 폴더 구조

```
src/
├── app/        라우트 파일. 화면 컴포넌트를 부르고 제목·설명(metadata)을 정한다
├── views/      페이지 하나를 조립한다 (HomeView, ArchiveView ...)
├── features/   기능별 코드
│   └── <기능>/ui, lib   ui는 컴포넌트, lib은 문구·타입·함수
└── common/     어디서나 쓰는 코드: ui, lib, styles(디자인 토큰)
tests/          src 구조를 따라간다
scripts/        이미지에서 밀도 지도와 아이콘을 만드는 스크립트
public/         정적 파일: archive(기록 사진), dots(밀도 지도), images
images/         원본 이미지
```

기능 폴더: `hero`, `curriculum`, `activities`, `reviews`, `apply`, `site-footer`, `site-nav`(메뉴), `archive`, `question`, `login`, `legal`(약관·방침), `not-found`, `dot-field`(점 그림), `plate-scroll`(판 넘기기), `share-image`(공유 미리보기 그림).

## 학기마다 고치는 파일

| 바꿀 것 | 파일 |
| --- | --- |
| 모집 기수·기간·지원서 주소 | `src/common/lib/recruit.ts` |
| 반 목록과 반 상세 | `src/features/curriculum/lib/classes.ts` |
| 자주 묻는 질문 | `src/features/question/lib/content.ts` |
| 지난 활동·프로젝트 기록 | `src/features/archive/lib/records.ts` (사진은 `public/archive/<slug>/`) |
| 약관·처리방침 | `src/features/legal/lib/content.ts` (고치면 시행일도 바꾼다) |

## 판(plate)

메인 페이지는 `<section data-plate="...">` 아홉 장이다: `hero`, `curriculum`, `activity-1`~`activity-4`, `reviews`, `apply`, `end`.
앵커 id는 `curriculum`, `activities`, 활동별 id(`arom-darom`, `demo-day`, `mt`, `small-groups`), `reviews`, `apply`.
