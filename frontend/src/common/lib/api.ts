/**
 * 백엔드(`/api/...`)를 부르는 공용 함수. 지금은 쓰는 곳이 없다(로그인 화면을 2026-12에 뺐다).
 * 운영진 기능을 다시 붙일 때 쓰려고 남겨 둔다(docs/guide.md의 "백엔드와 이을 때").
 */
export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, detail: string) {
    super(detail);
    this.status = status;
  }
}

/** FastAPI는 오류 본문을 `{ "detail": "..." }`로 준다. 문자열이 아니면 쓰지 않는다. */
function readDetail(body: unknown): string | undefined {
  if (typeof body === 'object' && body !== null && 'detail' in body && typeof body.detail === 'string') {
    return body.detail;
  }
  return undefined;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  });

  if (!res.ok) {
    const body: unknown = await res.json().catch(() => null);
    throw new ApiError(res.status, readDetail(body) ?? res.statusText);
  }

  if (res.status === 204) {
    return undefined as T;
  }
  return (await res.json()) as T;
}

export function apiPost<T>(path: string, body?: unknown): Promise<T> {
  return request<T>(path, {
    method: 'POST',
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}
