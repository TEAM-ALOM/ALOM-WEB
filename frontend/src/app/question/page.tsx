import type { Metadata } from 'next';

import { QuestionView } from '@/views/QuestionView';

export const metadata: Metadata = { title: '자주 묻는 질문' };

export default function Page() {
  return <QuestionView />;
}
