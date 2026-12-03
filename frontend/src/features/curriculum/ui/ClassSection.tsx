import type { ReactNode } from 'react';

/**
 * 본문의 한 구역. 위에 가는 줄, 데스크톱은 왼쪽에 따라다니는 구역 이름과 오른쪽 내용의 2열.
 * 모바일에서도 구역 이름이 위쪽 띠(TopBand) 바로 아래에 붙어서, 긴 구역을 읽는 동안 어디를 읽는지 보인다.
 * 구역 이름은 훑어 읽을 때의 길잡이라 또렷하게, 본문은 한 줄이 40자 안팎이 되게 폭을 잡는다.
 */
export function ClassSection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  const headingId = `class-${id}`;
  return (
    <section
      aria-labelledby={headingId}
      className="border-t border-rule py-[5svh] wide:grid wide:grid-cols-[18cqw_minmax(0,1fr)] wide:gap-x-[2.5cqw] wide:py-[7svh]"
    >
      <h2
        id={headingId}
        className="sticky top-[60px] z-10 -mx-[5cqw] mb-3 bg-paper px-[5cqw] py-2.5 text-lg font-semibold wide:top-[12svh] wide:mx-0 wide:mb-0 wide:self-start wide:bg-transparent wide:p-0 wide:text-[22px]"
      >
        {title}
      </h2>
      <div className="max-w-[42rem] min-w-0">{children}</div>
    </section>
  );
}
