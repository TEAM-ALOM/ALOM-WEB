import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { LEGAL_DOCUMENTS, LEGAL_EFFECTIVE, PRIVACY, TERMS } from '@/features/legal/lib/content';
import { LegalView } from '@/views/LegalView';

describe('LegalView', () => {
  it.each(LEGAL_DOCUMENTS)('$title: 제목이 h1 하나이고 구역마다 h2가 있다', (document) => {
    render(<LegalView document={document} />);

    expect(screen.getByRole('heading', { level: 1, name: document.title })).toBeInTheDocument();
    document.sections.forEach((section) =>
      expect(screen.getByRole('heading', { level: 2, name: section.heading })).toBeInTheDocument(),
    );
    expect(screen.getByText(new RegExp(`시행일 ${LEGAL_EFFECTIVE}`))).toBeInTheDocument();
  });

  it('처리방침은 보호책임자, 구제 기관, 처리 위탁과 국외 이전을 빠뜨리지 않는다', () => {
    render(<LegalView document={PRIVACY} />);

    ['개인정보 보호책임자', '권익침해 구제방법', '개인정보 처리의 위탁', '정보주체의 권리'].forEach((word) =>
      expect(screen.getByRole('heading', { level: 2, name: new RegExp(word) })).toBeInTheDocument(),
    );
    expect(screen.getByText(/개인정보분쟁조정위원회/)).toBeInTheDocument();
    expect(screen.getByText(/이전받는 자: Google LLC/)).toBeInTheDocument();
  });

  it('문의처는 동아리 인스타그램 하나뿐이다(개인 연락처를 싣지 않는다)', () => {
    render(<LegalView document={PRIVACY} />);
    const contact = screen.getByRole('region', { name: '문의' });

    const links = within(contact).getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['https://www.instagram.com/alomsejong/']);
    expect(contact.textContent).not.toMatch(/\d{2,3}-\d{3,4}-\d{4}|@(?!alomsejong)\w+\.\w+/);
  });

  it('두 글은 서로를 가리키고, 푸터에서 둘 다 갈 수 있다', () => {
    render(<LegalView document={TERMS} />);

    // 본문 범위만 본다. 푸터에도 같은 이름의 링크가 있어서, 범위를 넓게 잡으면 본문의 링크가 없어도 통과한다.
    const footer = screen.getByRole('contentinfo');
    const article = screen.getByRole('heading', { level: 1 }).closest('section') as HTMLElement;
    expect(article).not.toContainElement(footer);
    expect(within(article).getByRole('link', { name: PRIVACY.title })).toHaveAttribute('href', '/privacy');
    expect(within(footer).getAllByRole('link', { name: TERMS.title })[0]).toHaveAttribute('href', '/terms');
    expect(within(footer).getAllByRole('link', { name: PRIVACY.title })[0]).toHaveAttribute('href', '/privacy');
  });
});
