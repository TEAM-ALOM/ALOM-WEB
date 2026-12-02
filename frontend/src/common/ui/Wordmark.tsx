import Image from 'next/image';
import Link from 'next/link';

/** 왼쪽 위 워드마크. 눌러서 홈으로 간다. 가장 가까운 position: relative 조상 기준으로 놓인다. */
export function Wordmark() {
  return (
    <Link href="/" className="absolute top-[18px] left-[5vw] wide:top-[22px] wide:left-[2.5vw]">
      <Image
        src="/images/alom-wordmark.png"
        alt="ALOM 홈"
        width={700}
        height={228}
        priority
        className="block h-5 w-auto wide:h-6"
      />
    </Link>
  );
}
