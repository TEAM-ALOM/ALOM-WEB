import type { ReactNode } from 'react';

import type { ResourceState } from '../lib/useApiResource';
import { Notice } from './Notice';

interface ResourceBoundaryProps<T> {
  state: ResourceState<T>;
  isEmpty: (data: T) => boolean;
  emptyMessage: string;
  children: (data: T) => ReactNode;
}

/** 불러오는 중, 오류, 빈 목록을 한 줄로 말하고 데이터가 있을 때만 children을 그린다. */
export function ResourceBoundary<T>({ state, isEmpty, emptyMessage, children }: ResourceBoundaryProps<T>) {
  if (state.status === 'loading') {
    return <Notice>불러오는 중...</Notice>;
  }
  if (state.status === 'error') {
    return <Notice tone="error">에러: {state.message}</Notice>;
  }
  if (isEmpty(state.data)) {
    return <Notice>{emptyMessage}</Notice>;
  }
  return children(state.data);
}
