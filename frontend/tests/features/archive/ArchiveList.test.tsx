import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ArchiveList } from '@/features/archive/ui/ArchiveList';

function stubFetch(body: unknown, init: { ok?: boolean; status?: number } = {}) {
  const fetchMock = vi.fn(() =>
    Promise.resolve({
      ok: init.ok ?? true,
      status: init.status ?? 200,
      statusText: 'x',
      json: () => Promise.resolve(body),
    }),
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('ArchiveList', () => {
  it('빈 목록이면 무엇이 비었는지 한 줄로 말한다', async () => {
    const fetchMock = stubFetch({ items: [] });
    render(<ArchiveList />);

    expect(await screen.findByText('등록된 아카이브가 없습니다.')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/archive',
      expect.objectContaining({ method: 'GET', credentials: 'include' }),
    );
  });

  it('채워진 목록은 제목 링크를 한 줄씩 그린다', async () => {
    stubFetch({ items: [{ title: '2025 해커톤', url: 'https://example.com/a' }] });
    render(<ArchiveList />);

    expect(await screen.findByRole('link', { name: '2025 해커톤' })).toHaveAttribute('href', 'https://example.com/a');
  });

  it('요청이 실패하면 서버가 준 detail을 알린다', async () => {
    stubFetch({ detail: '권한이 없습니다.' }, { ok: false, status: 403 });
    render(<ArchiveList />);

    expect(await screen.findByRole('alert')).toHaveTextContent('에러: 권한이 없습니다.');
  });
});
