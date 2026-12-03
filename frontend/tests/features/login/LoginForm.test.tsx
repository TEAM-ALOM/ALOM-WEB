import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { LoginForm } from '@/features/login/ui/LoginForm';

const push = vi.fn();
const refresh = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push, refresh }) }));

function stubFetch(response: { ok: boolean; status: number; body: unknown }) {
  const fetchMock = vi.fn(() =>
    Promise.resolve({
      ok: response.ok,
      status: response.status,
      statusText: 'x',
      json: () => Promise.resolve(response.body),
    }),
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function submit() {
  fireEvent.change(screen.getByLabelText('아이디'), { target: { value: 'admin1' } });
  fireEvent.change(screen.getByLabelText('비밀번호'), { target: { value: 'secret1' } });
  fireEvent.click(screen.getByRole('button', { name: '로그인' }));
}

describe('LoginForm', () => {
  it('성공하면 /login으로 id와 password를 보내고 홈으로 간다', async () => {
    const fetchMock = stubFetch({ ok: true, status: 200, body: { id: 'admin1', email: 'a@b.c' } });
    render(<LoginForm />);
    submit();

    await vi.waitFor(() => expect(push).toHaveBeenCalledWith('/'));
    expect(refresh).toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/login',
      expect.objectContaining({ method: 'POST', body: JSON.stringify({ id: 'admin1', password: 'secret1' }) }),
    );
  });

  it('실패하면 서버 메시지를 알리고 이동하지 않는다', async () => {
    push.mockClear();
    stubFetch({ ok: false, status: 401, body: { detail: '아이디 또는 비밀번호가 틀렸습니다.' } });
    render(<LoginForm />);
    submit();

    expect(await screen.findByRole('alert')).toHaveTextContent('아이디 또는 비밀번호가 틀렸습니다.');
    expect(push).not.toHaveBeenCalled();
  });
});
