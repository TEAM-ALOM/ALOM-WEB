import Link from 'next/link';

import { APPLY_ID } from '@/common/lib/recruit';

import type { ClassInfo } from '../lib/classes';
import { neighborsOf } from '../lib/classes';
import { classHref } from '../lib/content';
import { ClassName } from './ClassName';

// Apply 판의 버튼과 같은 모양
const BUTTON = 'inline-block bg-accent px-5 py-3 text-[15px] font-semibold text-paper wide:text-base';

function Neighbor({ info, label, align }: { info: ClassInfo | null; label: string; align: 'left' | 'right' }) {
  if (!info) {
    return <div />;
  }
  return (
    <Link
      href={classHref(info.slug)}
      className={`block py-1 underline decoration-transparent underline-offset-[0.12em] hover:decoration-ink focus-visible:decoration-ink ${
        align === 'right' ? 'wide:text-right' : ''
      }`}
    >
      <span className="mb-2 block text-sm text-dim wide:text-base">{label}</span>
      <ClassName as="span" name={info.name} className="text-[8.5cqw] wide:text-[3.2cqw]" />
    </Link>
  );
}

/** 꼬리: 11개 순서대로의 앞뒤 반과 지원 안내. */
export function ClassPager({ slug }: { slug: string }) {
  const { prev, next } = neighborsOf(slug);

  return (
    <footer className="mt-auto pt-[8svh]">
      <nav
        aria-label="다른 반"
        className="grid gap-10 border-t border-rule pt-[5svh] wide:grid-cols-2 wide:gap-[2.5cqw]"
      >
        <Neighbor info={prev} label="이전 반" align="left" />
        <Neighbor info={next} label="다음 반" align="right" />
      </nav>
      <p className="mt-[6svh]">
        <Link href={`/#${APPLY_ID}`} className={BUTTON}>
          지원 안내
        </Link>
      </p>
    </footer>
  );
}
