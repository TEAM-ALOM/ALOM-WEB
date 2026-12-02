import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { MemberList } from '@/features/member/ui/MemberList';

function stubFetch(body: unknown) {
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.resolve({ ok: true, status: 200, statusText: 'OK', json: () => Promise.resolve(body) })),
  );
}

describe('MemberList', () => {
  it('빈 목록이면 한 줄로 말한다', async () => {
    stubFetch({ members: [] });
    render(<MemberList />);

    expect(await screen.findByText('등록된 멤버가 없습니다.')).toBeInTheDocument();
  });

  it('이름과 역할을 한 줄씩 그린다', async () => {
    stubFetch({
      members: [
        { name: '홍길동', role: '회장' },
        { name: '김철수', role: '부회장' },
      ],
    });
    render(<MemberList />);

    expect(await screen.findAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByText('홍길동')).toBeInTheDocument();
    expect(screen.getByText('부회장')).toBeInTheDocument();
  });
});
