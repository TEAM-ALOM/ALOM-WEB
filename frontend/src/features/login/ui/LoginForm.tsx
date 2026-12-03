'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { ApiError } from '@/common/lib/api';

import { CREDENTIAL_LENGTH, LOGIN_FALLBACK_ERROR } from '../lib/content';
import { login } from '../lib/login';

const FIELD = 'mt-2 block w-full border-b border-dim bg-transparent py-2 text-ink';

export function LoginForm() {
  const router = useRouter();
  const [id, setId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await login(id, password);
      router.push('/');
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : LOGIN_FALLBACK_ERROR);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="flex max-w-sm flex-col gap-6">
      <div>
        <label htmlFor="id">아이디</label>
        <input
          id="id"
          name="id"
          autoComplete="username"
          value={id}
          onChange={(e) => setId(e.target.value)}
          minLength={CREDENTIAL_LENGTH.min}
          maxLength={CREDENTIAL_LENGTH.max}
          required
          className={FIELD}
        />
      </div>
      <div>
        <label htmlFor="password">비밀번호</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={CREDENTIAL_LENGTH.min}
          maxLength={CREDENTIAL_LENGTH.max}
          required
          className={FIELD}
        />
      </div>
      {error && <p role="alert">{error}</p>}
      <button
        type="submit"
        disabled={submitting}
        className="self-start border border-ink px-5 py-2 font-semibold disabled:border-dim disabled:text-dim"
      >
        {submitting ? '로그인 중...' : '로그인'}
      </button>
    </form>
  );
}
