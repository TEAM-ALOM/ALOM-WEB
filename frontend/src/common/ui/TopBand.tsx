/**
 * 길게 스크롤되는 하위 페이지의 맨 위에 고정되는 검정 띠.
 * 고정 내비에는 바탕이 없어서, 띠가 없으면 올라오는 본문 글자가 내비 글자와 겹친다.
 * z-20: 본문 위, 워드마크와 내비(z-30) 아래.
 */
export function TopBand() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-20 h-[60px] bg-paper wide:h-[68px]"
    />
  );
}
