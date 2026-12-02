import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { FaqList } from '@/features/question/ui/FaqList';

function stubFetch(body: unknown) {
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.resolve({ ok: true, status: 200, statusText: 'OK', json: () => Promise.resolve(body) })),
  );
}

describe('FaqList', () => {
  it('빈 목록이면 한 줄로 말한다', async () => {
    stubFetch({ faqs: [] });
    render(<FaqList />);

    expect(await screen.findByText('등록된 질문이 없습니다.')).toBeInTheDocument();
  });

  it('질문과 답을 짝지어 그린다', async () => {
    stubFetch({ faqs: [{ question: '가입은 언제 하나요?', answer: '매 학기 초에 모집해요.' }] });
    render(<FaqList />);

    expect(await screen.findByText('가입은 언제 하나요?')).toBeInTheDocument();
    expect(screen.getByText('매 학기 초에 모집해요.')).toBeInTheDocument();
  });
});
