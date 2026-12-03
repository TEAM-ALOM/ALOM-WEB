import Link from 'next/link';

import type { LegalDocument } from '../lib/content';
import { LEGAL_CONTACT, LEGAL_DOCUMENTS, LEGAL_EFFECTIVE } from '../lib/content';

const HEADING = 'text-[19px] leading-[1.3] font-semibold wide:text-[22px]';
const LINK = 'underline decoration-dim underline-offset-4 hover:decoration-ink';

/** 약관·방침의 본문. 머리말, 조항(제목과 문단·번호 목록), 문의처, 시행일, 다른 글로 가는 링크 순서다. */
export function LegalText({ document }: { document: LegalDocument }) {
  const others = LEGAL_DOCUMENTS.filter((other) => other.path !== document.path);
  return (
    <div className="max-w-[40em] text-[15px] leading-[1.7] wide:text-[17px]">
      <p className="text-[17px] leading-[1.6] wide:text-xl">{document.lede}</p>
      {document.sections.map((section) => (
        <section key={section.heading} aria-label={section.heading} className="mt-10 border-t border-rule pt-6">
          <h2 className={HEADING}>{section.heading}</h2>
          {section.body.map((block) =>
            typeof block === 'string' ? (
              <p key={block} className="mt-3">
                {block}
              </p>
            ) : (
              <ol key={block.join()} className="mt-3 list-decimal space-y-1.5 pl-5 marker:text-dim">
                {block.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ol>
            ),
          )}
        </section>
      ))}
      <section aria-label={LEGAL_CONTACT.title} className="mt-10 border-t border-rule pt-6">
        <h2 className={HEADING}>{LEGAL_CONTACT.title}</h2>
        <p className="mt-3">{LEGAL_CONTACT.text}</p>
        <p className="mt-2">
          <a href={LEGAL_CONTACT.href} target="_blank" rel="noreferrer" className={`font-medium ${LINK}`}>
            {LEGAL_CONTACT.label}
          </a>
        </p>
      </section>
      <p className="mt-10 border-t border-rule pt-6 text-[13px] text-dim wide:text-sm">
        시행일 {LEGAL_EFFECTIVE}
        {others.map((other) => (
          <Link key={other.path} href={other.path} className={`ml-3 inline-block py-1 ${LINK}`}>
            {other.title}
          </Link>
        ))}
      </p>
    </div>
  );
}
