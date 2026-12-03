# ALOM 프론트엔드

세종대학교 중앙학술동아리 "아롬" 소개 사이트. Next.js 16 · React 19 · Tailwind 4 · npm.
백엔드(FastAPI)는 `../backend`에 따로 있다.

| 문서 | 내용 |
| --- | --- |
| 이 문서 | 실행 방법, 페이지와 폴더 지도, 학기마다 고치는 파일 |
| [guide.md](../docs/guide.md) | 처음 고치는 사람을 위한 단계별 안내: 준비물, 글 고치기, 새 페이지 만들기, 올리기, 자주 만나는 오류 |
| [conventions.md](../docs/conventions.md) | 무엇을 어디에 두는지: 폴더, 문구, 새 페이지, 테스트, PR |
| [code-style.md](../docs/code-style.md) | 코드를 어떤 모양으로 쓰는지: 이름, TypeScript, 컴포넌트, Tailwind, 주석 |
| [design-patterns.md](../docs/design-patterns.md) | 이 코드에서 되풀이해 쓰는 짜임새 |

저장소 전체의 구성과 앞으로의 계획은 [../README.md](../README.md)에 있다.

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

## 학기 초에 하는 일

코드를 몰라도 아래 파일의 값만 바꾸면 된다. 바꾼 뒤 `npm run dev`로 화면을 확인하고 PR을 올린다.

1. **모집 안내**: `src/common/lib/recruit.ts`
   - `generation`(기수), `period`(화면에 그대로 보이는 모집 기간), `target`(지원 대상)을 고친다.
   - 모집을 열 때는 `status`를 `'open'`으로, `formUrl`을 지원서 주소로 바꾼다. 둘 다 채워야 지원 버튼이 나온다.
   - 모집이 끝나면 `status`를 `'closed'`로 되돌린다.
2. **반 목록과 반 상세**: `src/features/curriculum/lib/classes.ts`
   - 반을 더하거나 빼면 메인의 커리큘럼 판, `/curriculum`, 반 상세 페이지, `sitemap.xml`이 함께 바뀐다.
   - 비어 있는 배열(주차, 후기, 사진)은 상세 화면에서 그 구역째 숨는다.
   - 반마다의 점 그림은 `src/features/dot-field/lib/config.ts`의 `EMBLEM_NAMES`에 있는 slug에만 있다. 새 slug는 그림 자리가 비어 보인다.
3. **학기 문구**: `src/features/curriculum/lib/content.ts`의 `CURRICULUM_TITLE`과 `curriculumLede`에 "2026학년도 2학기"가 적혀 있다.
4. **자주 묻는 질문**: `src/features/question/lib/content.ts`
5. **메인의 후기**: `src/features/reviews/lib/content.ts`의 `PICKS`가 어느 반의 누구 후기를 쓸지 정한다. 후기 원문은 `classes.ts`에 있다.
6. **해가 바뀌면**: 푸터의 저작권 연도(`src/features/site-footer/lib/content.ts`).

## 기록을 더할 때

지난 활동과 프로젝트는 `src/features/archive/lib/records.ts`에 한 건씩 들어 있다.

1. `records.ts`의 `RECORDS`에 항목을 더한다. `slug`는 주소에 쓰이므로 다른 기록과 겹치지 않는 영문·숫자로 정한다. `kind`는 `'activity'`(지난 활동) 또는 `'project'`(프로젝트)다.
2. 사진은 `public/archive/<slug>/`에 넣고, `blocks`에 `{ type: 'image', src, width, height }`로 적는다. `width`와 `height`는 사진 파일의 실제 크기다.
3. `src/features/archive/lib/notes.ts`의 `NOTES`에 한두 줄 소개(`summary`)와, 활동이면 묶음(`group`)을 적는다.
4. 메인의 활동 판에서 그 기록으로 가는 링크를 달려면 `src/features/activities/lib/content.ts`에 더한다.

사진에 찍힌 사람이 내려 달라고 하면 그 사진 파일과 `blocks`의 항목을 지운다. 개인 연락처는 옮기지 않는다.

## 그 밖에 고칠 일이 있는 파일

| 바꿀 것 | 파일 |
| --- | --- |
| 사이트 이름·소개·공식 계정 주소 | `src/common/lib/site.ts` |
| 상단 메뉴(푸터의 둘러보기도 같은 목록) | `src/features/site-nav/lib/links.ts` |
| 푸터의 동아리방, 연락처 | `src/features/site-footer/lib/content.ts` |
| 메인의 활동 판 문구 | `src/features/activities/lib/content.ts` |
| 약관·개인정보 처리방침 | `src/features/legal/lib/content.ts` (고치면 시행일도 바꾼다) |
| 404 화면 문구 | `src/features/not-found/lib/content.ts` |

## 판(plate)

메인 페이지는 `<section data-plate="...">` 아홉 장이다: `hero`, `curriculum`, `activity-1`~`activity-4`, `reviews`, `apply`, `end`.
앵커 id는 `curriculum`, `activities`, 활동별 id(`arom-darom`, `demo-day`, `mt`, `small-groups`), `reviews`, `apply`.
