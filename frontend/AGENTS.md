# 아롬 사이트 프런트엔드: 코딩 도구가 읽는 안내

이 파일은 AI 코딩 도구가 작업을 시작할 때 읽는다(`CLAUDE.md`는 이 파일을 불러오기만 한다). 사람이 읽을 문서는 저장소의 `docs/` 폴더에 있다.

## 먼저 읽을 것

| 할 일 | 문서 |
| --- | --- |
| 파일이 어디에 있는지 찾기 | `README.md`(이 폴더): 페이지와 폴더 지도, 학기마다 고치는 파일 |
| 무엇을 어디에 둘지 정하기 | `../docs/conventions.md` |
| 코드를 쓰는 모양 맞추기 | `../docs/code-style.md` |
| 새 기능의 짜임새 정하기 | `../docs/design-patterns.md` |
| 처음 고치는 사람에게 설명하기 | `../docs/guide.md` |

## 어기면 안 되는 것

- 불러오는 방향은 `common → features → views → app` 한쪽이다. 거꾸로 불러오면 lint가 막는다.
- 화면에 보이는 글은 컴포넌트에 쓰지 않고 `src/features/<기능>/lib/content.ts`에 둔다.
- `export default`는 Next가 요구하는 파일(`page.tsx`, `layout.tsx` 등)에서만 쓴다.
- 확인되지 않은 사실, 숫자, 일정을 지어내 적지 않는다. 사진 수·후기 수·인원 수는 적지 않는다.
- 개인 연락처(전화번호, 개인 계정)를 싣지 않는다. 연락처는 동아리 공식 계정만 쓴다(`src/common/lib/site.ts`).
- 사이트가 받는 정보가 달라지면 `src/features/legal/lib/content.ts`의 약관·처리방침을 먼저 고친다.
- 주석과 문서는 한국어로, 커밋 메시지는 `종류: 요약` 꼴로 쓴다. `main`에 바로 올리지 않고 PR로 올린다.
- 코드를 바꾸면 그것을 설명하는 `docs/`의 문서도 같은 PR에서 고친다.

## 끝내기 전에 돌릴 것

```bash
npm run format:check && npm run lint && npm run typecheck && npm test && npm run build
```

CI가 같은 순서로 돈다. 개발 서버(`npm run dev`)가 켜져 있는 동안에는 `npm run build`를 같은 폴더에서 돌리지 않는다(둘 다 `.next`를 쓴다). 화면을 바꿨으면 폰 폭(360~390px)과 넓은 화면에서 직접 확인한다.

## Next.js가 관리하는 부분

아래 두 구역은 `next dev`가 켜질 때마다 써넣는다. 손으로 고치지 않는다. 구역 밖의 내용은 그대로 둔다.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
