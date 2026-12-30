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
import { Button } from '../../components/button';
import { ErrorText, Field, Form, Hint, Input } from '../../components/form';
import { PageTitle } from '../../components/page-title';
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
      <PageTitle>Sign in</PageTitle>
      <Form onSubmit={handleSubmit}>
        <Field label="Email" htmlFor="email">
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </Field>
        {method === 'password' && (
          <>
            <Field label="Password" htmlFor="password">
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                maxLength={PASSWORD_MAX_LENGTH}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </Field>
          </>
        )}
        <MethodPicker
          legend="How do you want to sign in?"
          methods={['password', 'code', 'link']}
          value={method}
          onChange={setMethod}
        />
        {error && <ErrorText role="alert">{error}</ErrorText>}
        <Button type="submit" disabled={submitting}>
          {submitting ? 'One moment…' : 'Continue'}
        </Button>
      </Form>
      <Hint>Forgot your password? Choose a code or link instead.</Hint>
      <Hint>
        New here? <Link href="/join">Join showup</Link>
      </Hint>
    </>
  );
}
