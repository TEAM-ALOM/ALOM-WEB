'use client';

import { useApiResource } from '@/common/lib/useApiResource';
import { ResourceBoundary } from '@/common/ui/ResourceBoundary';

import type { QuestionPageData } from '../lib/content';
import { QUESTION_EMPTY, QUESTION_PATH } from '../lib/content';

export function FaqList() {
  const state = useApiResource<QuestionPageData>(QUESTION_PATH);

  return (
    <ResourceBoundary state={state} isEmpty={(data) => data.faqs.length === 0} emptyMessage={QUESTION_EMPTY}>
      {(data) => (
        <dl className="rule-list">
          {data.faqs.map((faq) => (
            <div key={faq.question} className="rule-row">
              <dt className="font-semibold">{faq.question}</dt>
              <dd className="mt-1 leading-[1.6] text-dim">{faq.answer}</dd>
            </div>
          ))}
        </dl>
      )}
    </ResourceBoundary>
  );
}
