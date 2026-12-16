import Link from 'next/link';

import { archiveHref, neighborsOf } from '../lib/content';
import type { ArchiveEntry } from '../lib/types';

function Neighbor({ entry, label, align }: { entry: ArchiveEntry | null; label: string; align: 'left' | 'right' }) {
  if (!entry) {
    return <div />;
  }
  return (
    <Link
      href={archiveHref(entry.slug)}
      className={`block py-1 underline decoration-transparent underline-offset-[0.12em] hover:decoration-ink focus-visible:decoration-ink ${
        align === 'right' ? 'wide:text-right' : ''
      }`}
    >
      <span className="mb-2 block text-sm text-dim wide:text-base">{label}</span>
      <span className="text-[7cqw] leading-[1.15] font-extrabold tracking-display-ko wide:text-[2.6cqw]">
        {entry.title}
      </span>
    </Link>
  );
}

/** 꼬리: 같은 묶음 안의 앞뒤 기록과 목록으로 돌아가기. */
export function RecordPager({ slug }: { slug: string }) {
  const { prev, next } = neighborsOf(slug);
  return (
    <footer className="mt-auto pt-[8svh]">
      <nav
        aria-label="다른 기록"
        className="grid gap-10 border-t border-rule pt-[5svh] wide:grid-cols-2 wide:gap-[2.5cqw]"
      >
        <Neighbor entry={prev} label="이전 기록" align="left" />
        <Neighbor entry={next} label="다음 기록" align="right" />
      </nav>
      <p className="mt-[6svh]">
        <Link
          href="/archive"
          className="inline-block bg-accent px-5 py-3 text-[15px] font-semibold text-paper wide:text-base"
        >
          아카이브 전체 보기
        </Link>
      </p>
    </footer>
  );
}
