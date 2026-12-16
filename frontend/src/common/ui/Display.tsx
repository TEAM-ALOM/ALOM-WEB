import type { ElementType, ReactNode } from 'react';

import { Halftone } from './Halftone';

interface DisplayProps {
  as?: ElementType;
  /** 한글 큰 글자(Pretendard 800). 아니면 큰 영문(Inter Tight 300). */
  korean?: boolean;
  id?: string;
  /** 망점 그림자를 찍을지. 페이지 제목 아래의 구역 제목처럼, 한 화면에 그림자가 둘 이상 겹쳐 보이는 곳에서는 끈다. */
  halftone?: boolean;
  className?: string;
  children: ReactNode;
}

const LATIN = 'font-latin font-light tracking-display leading-display';
const KOREAN = 'font-sans font-extrabold tracking-display-ko leading-display-ko';

/** 자리를 absolute로 정한 글자는 그대로 두고, 아니면 relative를 붙여 그림자(Halftone)의 기준이 되게 한다. */
const PLACED = /(^|\s)(absolute|fixed)(\s|$)/;

/**
 * 포스터의 큰 글자. 크기와 자리는 쓰는 쪽이 className으로 정한다.
 * 별색이 걸린 곳([data-ink]) 안에서는 뒤에 망점 그림자가 찍힌다(Halftone).
 */
export function Display({
  as: Tag = 'span',
  korean = false,
  id,
  halftone = true,
  className = '',
  children,
}: DisplayProps) {
  const position = PLACED.test(className) ? '' : 'relative';
  return (
    <Tag id={id} className={`${korean ? KOREAN : LATIN} isolate text-ink ${position} ${className}`}>
      {children}
      {halftone && <Halftone>{children}</Halftone>}
    </Tag>
  );
}
