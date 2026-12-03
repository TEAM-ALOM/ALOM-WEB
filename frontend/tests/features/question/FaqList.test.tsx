import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { FAQ_COUNT, FAQ_GROUPS } from '@/features/question/lib/content';
import { QuestionView } from '@/views/QuestionView';

describe('자주 묻는 질문', () => {
  it('제목 h1 하나와 세 묶음을 그린다', () => {
    render(<QuestionView />);

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1, name: '자주 묻는 질문' })).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual([
      '지원 자격',
      '공부와 활동',
      '지원과 회비',
    ]);
  });

  it('질문마다 답이 한 문단 이상 있고, 질문은 서로 겹치지 않는다', () => {
    const questions = FAQ_GROUPS.flatMap((group) => group.items);
    expect(questions).toHaveLength(FAQ_COUNT);
    expect(new Set(questions.map((faq) => faq.question)).size).toBe(FAQ_COUNT);
    questions.forEach((faq) => expect(faq.answer.length, faq.question).toBeGreaterThan(0));
  });

  it('질문은 접힌 버튼이고, 누르면 답이 열리고 다시 누르면 닫힌다', () => {
    render(<QuestionView />);

    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(FAQ_COUNT);
    buttons.forEach((button) => expect(button).toHaveAttribute('aria-expanded', 'false'));

    const first = screen.getByRole('button', { name: '전공이 달라도 지원할 수 있나요?' });
    const panel = document.getElementById(first.getAttribute('aria-controls') ?? '');
    if (!panel) throw new Error('답 영역이 없다');
    expect(panel).toHaveAttribute('inert');
    expect(within(panel).getByText(/재학생, 복학생, 휴학생이면 누구나/)).toBeInTheDocument();

    fireEvent.click(first);
    expect(first).toHaveAttribute('aria-expanded', 'true');
    expect(panel).not.toHaveAttribute('inert');

    fireEvent.click(first);
    expect(first).toHaveAttribute('aria-expanded', 'false');
    expect(panel).toHaveAttribute('inert');
  });

  it('없는 질문은 동아리 인스타그램으로 안내한다', () => {
    render(<QuestionView />);

    expect(screen.getByRole('link', { name: '@alomsejong' })).toHaveAttribute(
      'href',
      'https://www.instagram.com/alomsejong/',
    );
  });
});
