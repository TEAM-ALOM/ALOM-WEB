import Image from 'next/image';
import Link from 'next/link';

/**
 * 왼쪽 위에 고정된 워드마크. 어느 화면에서나 눌러서 홈의 맨 위로 간다.
 * main이 container라 그 안의 fixed는 화면이 아니라 main 기준이 된다. 그래서 레이아웃에서 main 밖에 한 번만 둔다.
 */
export function Wordmark() {
  return (
    <Link
      href="/"
      className="site-chrome print-fade-load fixed top-[18px] left-[5vw] z-30 -m-3 p-3 [--print-delay:100ms] [view-transition-name:site-wordmark] wide:top-[22px] wide:left-[2.5vw]"
    >
      <Image
        src="/images/alom-wordmark.png"
        alt="ALOM 홈"
        // 화면에서는 폭 74px쯤이다. 원본 크기(700)를 적으면 750px, 1920px짜리를 받는다.
        width={74}
        height={24}
        preload
        className="block h-5 w-auto wide:h-6"
      />
    </Link>
  );
}
