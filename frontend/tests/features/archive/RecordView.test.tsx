import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeAll, describe, expect, it } from 'vitest';

import { findRecord } from '@/features/archive/lib/content';
import { RecordView } from '@/views/RecordView';

const entry = (slug: string) => {
  const found = findRecord(slug);
  if (!found) throw new Error(`기록이 없다: ${slug}`);
  return found;
};

beforeAll(() => {
  // jsdom의 dialog에는 showModal과 close가 없다.
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.open = false;
  };
});

describe('RecordView', () => {
  it('프로젝트는 이름, 소개, 묶음·기술, 본문 글을 그린다. 사진 수는 적지 않는다', () => {
    render(<RecordView entry={entry('f3454851')} />);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('PASSTIME');
    expect(screen.getByText(/행사 입장권 앱\.$/)).toBeInTheDocument();
    expect(screen.getByText('iOS · Android · Node')).toBeInTheDocument();
    expect(screen.queryByText(/^\d+장$/)).toBeNull();
    expect(screen.getByText(/학번과 비밀번호만으로 1초 만에/)).toBeInTheDocument();
  });

  it('글이 없던 활동에도 소개와 묶음이 보인다', () => {
    render(<RecordView entry={entry('a561185d')} />);

    expect(screen.getByText(/SW·AI 해커톤에 아롬 팀들이 나가 대상과 은상/)).toBeInTheDocument();
    expect(screen.getByText('대회와 수상')).toBeInTheDocument();
    expect(screen.getByText('2024. 04. 26')).toBeInTheDocument();
  });

  it('사진을 누르면 크게 열리고, 화살표 키와 버튼으로 넘긴다', () => {
    render(<RecordView entry={entry('a561185d')} />);

    const thumbs = screen.getAllByRole('button', { name: /크게 보기/ });
    expect(thumbs).toHaveLength(9);
    fireEvent.click(thumbs[2] as HTMLElement);

    const dialog = document.querySelector('dialog');
    if (!dialog) throw new Error('dialog가 없다');
    expect(dialog.open).toBe(true);
    expect(within(dialog).getByText('3 / 9')).toBeInTheDocument();

    fireEvent.keyDown(dialog, { key: 'ArrowRight' });
    expect(within(dialog).getByText('4 / 9')).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: '이전 사진', hidden: true }));
    expect(within(dialog).getByText('3 / 9')).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: '닫기', hidden: true }));
    expect(dialog.open).toBe(false);
  });

  it('크게 본 사진을 옆으로 밀면 넘어가고, 조금 밀거나 위아래로 밀면 그대로다', () => {
    render(<RecordView entry={entry('a561185d')} />);
    fireEvent.click(screen.getAllByRole('button', { name: /크게 보기/ })[2] as HTMLElement);
    const dialog = document.querySelector('dialog');
    const figure = dialog?.querySelector('figure');
    if (!dialog || !figure) throw new Error('사진 틀이 없다');
    const swipe = (dx: number, dy: number) => {
      fireEvent.touchStart(figure, { touches: [{ clientX: 200, clientY: 300 }] });
      fireEvent.touchMove(figure, { touches: [{ clientX: 200 + dx, clientY: 300 + dy }] });
      fireEvent.touchEnd(figure, { changedTouches: [{ clientX: 200 + dx, clientY: 300 + dy }] });
    };

    swipe(-120, 4);
    expect(within(dialog).getByText('4 / 9')).toBeInTheDocument();
    swipe(120, -6);
    expect(within(dialog).getByText('3 / 9')).toBeInTheDocument();
    swipe(-20, 0);
    swipe(-10, 160);
    expect(within(dialog).getByText('3 / 9')).toBeInTheDocument();
  });

  it('첫 사진에서는 이전, 마지막 사진에서는 다음 화살표가 꺼진다', () => {
    render(<RecordView entry={entry('a561185d')} />);
    fireEvent.click(screen.getAllByRole('button', { name: /크게 보기/ })[0] as HTMLElement);
    const dialog = document.querySelector('dialog');
    if (!dialog) throw new Error('dialog가 없다');

    const previous = within(dialog).getByRole('button', { name: '이전 사진', hidden: true });
    expect(previous).toHaveAttribute('aria-disabled', 'true');
    expect(within(dialog).getByRole('button', { name: '다음 사진', hidden: true })).toHaveAttribute(
      'aria-disabled',
      'false',
    );
    // 꺼진 화살표도 초점은 받는다. disabled로 끄면 누르던 버튼에서 초점이 빠져 방향키가 dialog에 닿지 않는다.
    previous.focus();
    expect(document.activeElement).toBe(previous);
    fireEvent.keyDown(previous, { key: 'ArrowRight' });
    expect(within(dialog).getByText(/^2 \//)).toBeInTheDocument();
  });

  it('경로는 아카이브와 묶음 목록으로 돌아가고, 꼬리는 같은 묶음의 다음 기록으로 간다', () => {
    render(<RecordView entry={entry('f3454851')} />);

    const crumbs = screen.getByRole('navigation', { name: '현재 위치' });
    expect(within(crumbs).getByRole('link', { name: '아롬 프로젝트' })).toHaveAttribute('href', '/archive#projects');
    const pager = screen.getByRole('navigation', { name: '다른 기록' });
    expect(within(pager).getByRole('link', { name: /다음 기록/ })).toHaveAttribute('href', '/archive/45380681');
  });
});
