import { RELOAD_TOP_SCRIPT } from '../lib/reloadTop';

/**
 * 홈을 새로고침으로 열면 맨 위에서 시작하게 하는 스크립트. 레이아웃의 body 맨 앞에 한 번 둔다.
 * 브라우저가 HTML을 읽는 도중에 바로 돌아야 해서(자리를 되살리기 전) 컴포넌트의 effect가 아니라 인라인 스크립트로 넣는다.
 * 페이지 컴포넌트에 두면 페이지를 오갈 때 브라우저에서 다시 그려지며 React가 경고한다(그때는 스크립트가 돌지도 않는다).
 */
export function ReloadTop() {
  return <script dangerouslySetInnerHTML={{ __html: RELOAD_TOP_SCRIPT }} />;
}
