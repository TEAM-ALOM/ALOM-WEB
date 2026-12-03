import '@testing-library/jest-dom/vitest';

import { cleanup } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, vi } from 'vitest';

afterEach(() => {
  cleanup();
});

// jsdom에는 matchMedia가 없다. 어떤 질의에도 맞지 않는 것으로 답한다(움직임 줄이기 꺼짐).
vi.stubGlobal('matchMedia', (query: string) => ({
  matches: false,
  media: query,
  addEventListener: () => undefined,
  removeEventListener: () => undefined,
}));

// ViewTransition은 Next가 싣는 React(canary)에만 있다. 테스트가 쓰는 react 패키지에는 없어서 자식만 그리는 것으로 대신한다.
vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react')>();
  return { ...actual, ViewTransition: ({ children }: { children: ReactNode }) => children };
});
