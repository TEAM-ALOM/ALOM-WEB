# ALOM-WEB

세종대학교 중앙학술동아리 **아롬**의 소개 사이트.

## 이 저장소를 맡은 사람에게

처음이라면 이 순서로 읽는다.

1. 이 문서: 저장소가 어떻게 나뉘어 있고 지금 어떤 상태인지
2. [frontend/README.md](./frontend/README.md): 실행 방법, 페이지 목록, 학기마다 고치는 파일
3. [docs/guide.md](./docs/guide.md): 코딩이 처음인 사람도 따라 할 수 있는 단계별 안내(글 고치기, 새 페이지 만들기, PR 올리기)
4. [docs/conventions.md](./docs/conventions.md): 무엇을 어디에 두는지(폴더, 문구, 새 페이지, 테스트, PR)
5. [docs/code-style.md](./docs/code-style.md): 코드를 어떤 모양으로 쓰는지(이름, TypeScript, 컴포넌트, Tailwind, 주석)
6. [docs/design-patterns.md](./docs/design-patterns.md): 이 코드에서 되풀이해 쓰는 짜임새

문서는 모두 [docs](./docs/README.md) 폴더에 모여 있다.

모집 기간이나 반 목록처럼 학기마다 바뀌는 내용은 코드를 몰라도 고칠 수 있다. `frontend/README.md`의 "학기 초에 하는 일"을 따라 하면 된다.

## 구성

| 위치 | 내용 |
| --- | --- |
| `frontend/` | 사이트 화면 전부. Next.js 16 · React 19 · Tailwind 4 |
| `backend/` | FastAPI 서버. 운영진 로그인 API(`/api/login`)가 있지만, 지금 프론트에는 로그인 화면이 없다 |
| `.github/workflows/frontend-ci.yml` | PR마다 프론트의 형식·lint·타입·테스트·빌드를 검사한다 |
| `docs/` | 문서 모음: 단계별 안내, 컨벤션, 코드 스타일, 디자인 패턴 |
| `compose.yml` | 백엔드를 Docker로 띄운다 |

## 지금 상태 (2026년 12월)

- 사이트에 보이는 글과 사진은 `frontend/` 안의 파일이 원본이다. 노션에 있던 지난 활동·프로젝트 기록과 반 소개를 옮겨 적었다. 내용을 고치려면 노션이 아니라 이 저장소의 파일을 고친다.
- 방문자에게 받는 정보는 없다. 회원 가입도, 방문 분석 도구도 없다. 지원서는 모집 기간에 사이트 밖의 구글 폼으로 받는다.
- 백엔드에는 메인·질문·아카이브·멤버 API(`backend/routes/`)가 남아 있지만 지금의 프론트는 부르지 않는다. 프론트가 부르는 것은 로그인 하나다. 로그인하면 세션 쿠키로 1시간 동안 유지된다.
- 로그인한 운영진만 쓰는 화면은 아직 없다.

## 실행

프론트:

```bash
cd frontend
npm install
npm run dev      # http://localhost:3000
```

백엔드(로그인을 써 볼 때만 필요하다):

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port=8081
```

또는 `docker compose up`.

- `uvicorn`은 `backend` 폴더 안에서 실행한다. `templates` 같은 폴더를 상대 경로로 읽기 때문이다.
- 백엔드가 뜨면 `http://localhost:8081/docs`에서 API 목록을 볼 수 있다.
- 프론트가 로컬 백엔드를 보게 하려면 `frontend/.env.local`에 `BACKEND_URL=http://127.0.0.1:8081`을 적는다(적지 않아도 기본값이 이 주소다).

백엔드는 `backend/.env`에서 아래 값을 읽는다. `.env` 파일은 커밋하지 않는다.

| 변수 | 내용 |
| --- | --- |
| `SECRET_KEY` | 세션 쿠키를 서명하는 값 |
| `FRONTEND_ORIGINS` | API를 부를 수 있는 프론트 주소(쉼표로 여러 개). 없으면 `http://localhost:3000` |
| `id`, `password`, `email` | 운영진 계정. `password`는 bcrypt로 해시한 값이다 |

## 배포할 때 정하는 값

배포 설정은 이 저장소에 들어 있지 않다. 어디에 올리든 아래 값은 정해야 한다.

- 프론트 `NEXT_PUBLIC_SITE_URL`: 사이트가 열리는 주소. 공유 미리보기 그림과 `sitemap.xml`의 주소가 이것으로 만들어진다.
- 프론트 `BACKEND_URL`: `/api/*` 요청을 넘길 백엔드 주소.
- 백엔드 `FRONTEND_ORIGINS`: 프론트의 주소.

## 앞으로: 콘솔과 노션에서 하던 일을 이곳으로

동아리 운영에 쓰던 콘솔과 노션의 일을 이 사이트를 바탕으로 옮겨 올 예정이다. 아직 시작하지 않았다. 옮길 때는 아래를 따른다.

- **화면**은 `frontend/src/features/`에 기능 폴더를 더해 만든다(`docs/conventions.md`의 "새 페이지를 만들 때"). 운영진만 쓰는 화면은 로그인 뒤에 두고 검색에 올리지 않는다(`docs/guide.md`).
- **저장해야 하는 데이터**가 생기면 `backend/`에 API를 더하고, 프론트는 `/api/...`로 부른다. 프론트의 호출 함수는 `frontend/src/common/lib/api.ts`에 있고, `next.config.ts`가 `/api/*`를 백엔드로 넘긴다.
- **지금 파일에 있는 내용**(반, 기록, 자주 묻는 질문, 모집 안내)을 운영진이 화면에서 고치게 하려면, 그 파일을 읽는 자리를 API 호출로 바꾼다. 읽는 자리는 `features/<기능>/lib/`에 모여 있다(`findClass`, `findRecord`, `recordsOf` 등).
- **개인정보**(이름, 학번, 연락처 등)를 사이트에서 받기 시작하면 코드보다 먼저 개인정보 처리방침(`frontend/src/features/legal/lib/content.ts`)을 고친다. 부원 명단이나 개인 연락처는 공개 페이지에 싣지 않는다.
- **노션의 기록을 더 옮길 때**는 `frontend/README.md`의 "기록을 더할 때"를 따른다.

## 브랜치와 커밋

- `main`에 바로 올리지 않는다. 브랜치를 만들어 PR로 올리고, CI가 통과한 뒤 합친다.
- 커밋 메시지는 아래 종류를 앞에 붙인다.

```
feat: 새로운 기능 추가
fix: 버그 수정
docs: 문서 수정
style: 코드 스타일 변경 (코드 포매팅, 세미콜론 누락 등)
design: 사용자 UI 디자인 변경 (CSS 등)
test: 테스트 코드, 리팩토링 (Test Code)
refactor: 리팩토링 (Production Code)
build: 빌드 파일 수정
ci: CI 설정 파일 수정
perf: 성능 개선
chore: 자잘한 수정이나 빌드 업데이트
rename: 파일 혹은 폴더명을 수정만 한 경우
remove: 파일을 삭제만 한 경우
```
