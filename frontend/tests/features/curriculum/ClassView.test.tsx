import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { CLASSES, findClass } from '@/features/curriculum/lib/classes';
import { ClassView } from '@/views/ClassView';

const view = (slug: string) => {
  const info = findClass(slug);
  if (!info) {
    throw new Error(`없는 반: ${slug}`);
  }
  return render(<ClassView info={info} />);
};

describe('ClassView', () => {
  it('반 이름이 h1 하나이고 구역 제목은 h2다', () => {
    view('spring');

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1, name: 'Spring' })).toBeInTheDocument();
    screen.getAllByRole('heading', { level: 2 }).forEach((heading) => expect(heading).toHaveAccessibleName());
  });

  it('경로, 묶음, 진행 방식, 기수를 보여 준다', () => {
    view('algorithm');

    // 같은 이름의 링크가 푸터에도 있다. 본문(article) 안의 경로 링크만 본다.
    expect(within(screen.getByRole('article')).getByRole('link', { name: '커리큘럼' })).toHaveAttribute(
      'href',
      '/curriculum',
    );
    const meta = screen.getAllByRole('term').map((term) => term.nextElementSibling?.textContent);
    expect(meta).toEqual(['주니어반', '스터디제', '18기']);
  });

  it('진행 순서(steps)가 있으면 번호 붙은 목록으로 그린다', () => {
    view('algorithm');

    const steps = screen.getByRole('list', { name: '진행 순서' });
    expect(
      within(steps)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['01개념 학습', '02발표', '03문제 풀이', '04코드 공유', '05피드백']);
  });

  it('데이터가 없는 구역은 제목째 숨는다', () => {
    view('project');

    expect(screen.getByRole('heading', { level: 2, name: '무엇을 배우나' })).toBeInTheDocument();
    ['어떻게 진행되나', '주차별 커리큘럼', '왜 들어야 하나', '이런 분께 추천', '수강 후기', '활동 사진'].forEach(
      (title) => expect(screen.queryByRole('heading', { level: 2, name: title })).toBeNull(),
    );
  });

  it('주차가 있는 반은 주차별 커리큘럼 구역을 그린다', () => {
    view('react');

    const section = screen.getByRole('region', { name: '주차별 커리큘럼' });
    expect(within(section).getAllByRole('listitem')).toHaveLength(findClass('react')?.weeks.length ?? -1);
  });

  it('후기가 있으면 인용으로, 사진은 비어 있어 구역이 없다', () => {
    const { container } = view('spring');

    expect(container.querySelectorAll('blockquote')).toHaveLength(3);
    expect(screen.queryByRole('heading', { name: '활동 사진' })).toBeNull();
  });

  it('이전 반과 다음 반 링크가 11개 순서대로 이어진다', () => {
    view('spring');

    const pager = screen.getByRole('navigation', { name: '다른 반' });
    expect(within(pager).getByRole('link', { name: /이전 반\s*Java/ })).toHaveAttribute('href', '/curriculum/java');
    expect(within(pager).getByRole('link', { name: /다음 반\s*프론트 기초/ })).toHaveAttribute(
      'href',
      '/curriculum/frontend-basics',
    );
  });

  it('첫 반에는 이전 링크가, 마지막 반에는 다음 링크가 없다', () => {
    const first = view(CLASSES[0]?.slug ?? '');
    expect(within(screen.getByRole('navigation', { name: '다른 반' })).queryByText('이전 반')).toBeNull();
    first.unmount();

    view(CLASSES[CLASSES.length - 1]?.slug ?? '');
    expect(within(screen.getByRole('navigation', { name: '다른 반' })).queryByText('다음 반')).toBeNull();
  });

  it('지원 안내 링크가 홈의 지원 판으로 간다', () => {
    view('c');

    expect(screen.getByRole('link', { name: '지원 안내' })).toHaveAttribute('href', '/#apply');
  });
});
