import type { ReactNode } from 'react';

/** 목록 자리에 한 줄로 상태를 알린다. 오류는 화면읽기에 바로 알려진다. */
export function Notice({ tone = 'quiet', children }: { tone?: 'quiet' | 'error'; children: ReactNode }) {
  return tone === 'error' ? (
    <p role="alert" className="border-t border-rule py-3 text-ink">
      {children}
    </p>
  ) : (
    <p role="status" className="border-t border-rule py-3 text-dim">
      {children}
    </p>
  );
}
