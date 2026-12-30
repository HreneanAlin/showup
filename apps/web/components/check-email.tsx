'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';

import {
  VERIFICATION_CODE_LENGTH,
  type VerificationMethod,
} from '@repo/contracts/members';

import { dataOrMessage, verifyCode } from '../lib/member-api';

import { Button } from './button';
import { ErrorText, Field, Form, Input } from './form';
import { PageTitle } from './page-title';
import { NewPasswordField } from './new-password-field';

export interface PendingVerification {
  email: string;
  method: VerificationMethod;
  challengeId: string;
  /** Registration always sends a message; sign-in only does if there is an account. */
  registering: boolean;
}

/** The step after requesting a code or link. Never says whether the email has an account. */
export function CheckEmail({
  pending: { email, method, challengeId, registering },
  onRestart,
}: Readonly<{ pending: PendingVerification; onRestart: () => void }>) {
  const router = useRouter();
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    const result = await dataOrMessage(
      verifyCode({
        challengeId,
        code,
        password: registering ? password : undefined,
      }),
    );
    if ('data' in result) {
      router.replace('/profile');
      router.refresh();
      return;
    }
    setError(result.message);
    setSubmitting(false);
  }

  return (
    <>
      <PageTitle>Check your email</PageTitle>
      <p>
        {registering ? (
          <>
            We sent a {method} to <strong>{email}</strong>.
          </>
        ) : (
          <>
            If <strong>{email}</strong> has an account, we sent it a {method}.
          </>
        )}{' '}
        It works once and expires in 10 minutes.
        {registering &&
          method === 'link' &&
          ' It asks you to choose a password.'}
      </p>
      {method === 'code' && (
        <Form onSubmit={handleSubmit}>
          <Field label="Code" htmlFor="code">
            <Input
              id="code"
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern={`[0-9]{${VERIFICATION_CODE_LENGTH}}`}
              maxLength={VERIFICATION_CODE_LENGTH}
              title={`${VERIFICATION_CODE_LENGTH} digits`}
              value={code}
              onChange={(event) => setCode(event.target.value)}
              required
              autoFocus
            />
          </Field>
          {registering && (
            <NewPasswordField value={password} onChange={setPassword} />
          )}
          {error && <ErrorText role="alert">{error}</ErrorText>}
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Checking…' : 'Continue'}
          </Button>
        </Form>
      )}
      <button
        type="button"
        className="min-h-11 underline underline-offset-2 hover:text-link-hover"
        onClick={onRestart}
      >
        Start again
      </button>
    </>
  );
}
