import { useEffect, useState } from 'react';

import { ApiError, apiGet } from './api';

export type ResourceState<T> =
  { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; data: T };

const FALLBACK_ERROR = '불러오지 못했습니다.';

/** 화면이 열릴 때 GET 요청을 한 번 보내고 불러오는 중·오류·완료 상태를 돌려준다. */
export function useApiResource<T>(path: string): ResourceState<T> {
  const [state, setState] = useState<ResourceState<T>>({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;
    apiGet<T>(path)
      .then((data) => {
        if (!cancelled) {
          setState({ status: 'ready', data });
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setState({ status: 'error', message: err instanceof ApiError ? err.message : FALLBACK_ERROR });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [path]);

  return state;
}
