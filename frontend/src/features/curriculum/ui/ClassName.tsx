import { Display } from '@/common/ui/Display';

const HANGUL = /[가-힣]/;

// 이름이 길수록 작게 쓴다. 가장 긴 이름도 화면 밖으로 나가지 않게 한다.
const HERO_SIZE = [
  { max: 6, className: 'text-page wide:text-page-wide' },
  { max: 12, className: 'text-[11cqw] wide:text-[5.5cqw]' },
  { max: Infinity, className: 'text-[8.5cqw] wide:text-[4.2cqw]' },
] as const;

/** 반 이름. 한글이 들어 있으면 큰 한글(Pretendard 800), 아니면 큰 영문(Inter Tight 300). */
export function ClassName({ name, as, className = '' }: { name: string; as: 'h1' | 'span'; className?: string }) {
  return (
    <Display as={as} korean={HANGUL.test(name)} className={`block [overflow-wrap:anywhere] ${className}`}>
      {name}
    </Display>
  );
}

/** 상세 머리의 이름 크기 */
export const heroSize = (name: string): string =>
  (HERO_SIZE.find((item) => name.length <= item.max) ?? HERO_SIZE[0]).className;
