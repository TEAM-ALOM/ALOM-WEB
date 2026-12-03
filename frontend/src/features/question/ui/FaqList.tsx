import { FAQ_GROUPS, QUESTION_LEDE, QUESTION_MORE } from '../lib/content';
import { FaqItem } from './FaqItem';

/** 자주 묻는 질문: 묶음 이름은 왼쪽에 붙어 있고, 질문은 오른쪽에 큰 글자로 선다. */
export function FaqList() {
  return (
    <div>
      <p className="max-w-[30rem] text-[18px] leading-[1.6] font-medium wide:max-w-none wide:text-[22px]">
        {QUESTION_LEDE}
      </p>
      {FAQ_GROUPS.map((group) => (
        <section
          key={group.id}
          aria-labelledby={`faq-${group.id}`}
          className="mt-[8svh] wide:grid wide:grid-cols-[18cqw_minmax(0,1fr)] wide:gap-x-[2.5cqw]"
        >
          <h2
            id={`faq-${group.id}`}
            className="mb-3 text-[15px] font-semibold text-dim wide:sticky wide:top-[12svh] wide:mb-0 wide:self-start wide:pt-7 wide:text-lg wide:text-ink"
          >
            {group.label}
          </h2>
          <ul className="border-b border-rule">
            {group.items.map((faq) => (
              <FaqItem key={faq.question} faq={faq} />
            ))}
          </ul>
        </section>
      ))}
      <p className="mt-[10svh] text-[17px] leading-[1.6] wide:ml-[20.5cqw] wide:text-[20px]">
        {QUESTION_MORE.text}{' '}
        <a
          href={QUESTION_MORE.href}
          target="_blank"
          rel="noreferrer"
          className="border-b border-ink font-semibold whitespace-nowrap"
        >
          {QUESTION_MORE.label}
        </a>
      </p>
    </div>
  );
}
