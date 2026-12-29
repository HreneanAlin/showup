'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';

import {
  PASSWORD_MAX_LENGTH,
  type VerificationMethod,
} from '@repo/contracts/members';

import {
  CheckEmail,
  type PendingVerification,
} from '../../components/check-email';
import { MethodPicker } from '../../components/method-picker';
import {
  dataOrMessage,
  requestSignIn,
  signInWithPassword,
} from '../../lib/member-api';

export function SignInForm() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [method, setMethod] = useState<VerificationMethod | 'password'>(
    'password',
  );
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [pending, setPending] = useState<PendingVerification | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    if (method === 'password') {
      const result = await dataOrMessage(
        signInWithPassword({ email, password }),
      );
      if ('data' in result) {
        router.replace('/profile');
        router.refresh();
        return;
      }
      setSubmitting(false);
      setError(result.message);
      return;
    }
    const result = await dataOrMessage(requestSignIn({ email, method }));
    setSubmitting(false);
    if ('data' in result) {
      setPending({
        email,
        method,
        challengeId: result.data.challengeId,
        registering: false,
      });
    } else {
      setError(result.message);
    }
  }

  if (pending) {
    return <CheckEmail pending={pending} onRestart={() => setPending(null)} />;
  }

  return (
    <>
      <h1>Sign in</h1>
      <form className="form" onSubmit={handleSubmit}>
        <label htmlFor="email">Email</label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        {method === 'password' && (
          <>
            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              maxLength={PASSWORD_MAX_LENGTH}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </>
        )}
        <MethodPicker
          legend="How do you want to sign in?"
          methods={['password', 'code', 'link']}
          value={method}
          onChange={setMethod}
        />
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" disabled={submitting}>
          {submitting ? 'One moment…' : 'Continue'}
        </button>
      </form>
      <p className="hint">
        Forgot your password? Choose a code or link instead.
      </p>
      <p className="hint">
        New here? <Link href="/join">Join showup</Link>
      </p>
    </>
  );
}
