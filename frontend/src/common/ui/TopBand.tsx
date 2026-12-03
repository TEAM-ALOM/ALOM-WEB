/**
 * 길게 스크롤되는 하위 페이지의 맨 위에 고정되는 검정 띠.
 * 고정 내비에는 바탕이 없어서, 띠가 없으면 올라오는 본문 글자가 내비 글자와 겹친다.
 * z-20: 본문 위, 워드마크와 내비(z-30) 아래.
 * 화면 위쪽 밖으로 200px 더 올려 둔다. iOS Safari와 앱 안 브라우저(슬랙 등)는 반투명한 위쪽 띠 아래에도 문서를 그려서,
 * 띠가 화면 맨 위에서 시작하면 그 위로 올라간 본문 글자가 비친다.
 */
export function TopBand() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 -top-[200px] z-20 h-[260px] bg-paper wide:h-[268px]"
    />
  );
}
