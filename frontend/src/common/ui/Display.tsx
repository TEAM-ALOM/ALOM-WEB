import type { ElementType, ReactNode } from 'react';

interface DisplayProps {
  as?: ElementType;
  /** 한글 큰 글자(Pretendard 800). 아니면 큰 영문(Inter Tight 300). */
  korean?: boolean;
  id?: string;
  className?: string;
  children: ReactNode;
}

const LATIN = 'font-latin font-light tracking-display leading-display';
const KOREAN = 'font-sans font-extrabold tracking-display-ko leading-display-ko';

/** 포스터의 큰 글자. 크기와 자리는 쓰는 쪽이 className으로 정한다. */
export function Display({ as: Tag = 'span', korean = false, id, className = '', children }: DisplayProps) {
  return (
    <Tag id={id} className={`${korean ? KOREAN : LATIN} text-ink ${className}`}>
      {children}
    </Tag>
  );
}
