'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react';

import { Button } from '../../../components/button';
import { ErrorText, Form } from '../../../components/form';
import { PageTitle } from '../../../components/page-title';
import { NewPasswordField } from '../../../components/new-password-field';
import { dataOrMessage, verifyLink } from '../../../lib/member-api';

/**
 * Where magic links land. The token is in the URL fragment, which servers never see. Sign-in
 * links work straight away; registration links (`join=1`) ask for a password first.
 */
export function VerifyLink() {
  const router = useRouter();
  const [joinToken, setJoinToken] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  /** The link itself is no good, so there is nothing to retry. */
  const [failed, setFailed] = useState(false);
  // The token works once, so read it once even when React re-runs the effect.
  const started = useRef(false);

  const verify = useCallback(
    async (token: string, newPassword?: string) => {
      const result = await dataOrMessage(
        verifyLink({ token, password: newPassword }),
      );
      if ('data' in result) {
        router.replace('/profile');
        router.refresh();
        return;
      }
      setError(result.message);
      setSubmitting(false);
      // Keep the password form for anything but a dead link.
      if (!newPassword || result.status === 401) setFailed(true);
    },
    [router],
  );

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    async function start() {
      const fragment = new URLSearchParams(window.location.hash.slice(1));
      const token = fragment.get('token');
      if (!token) {
        setError('This sign-in link is incomplete.');
        setFailed(true);
      } else if (fragment.get('join') === '1') {
        setJoinToken(token);
      } else {
        await verify(token);
      }
    }
    void start();
  }, [verify]);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    void verify(joinToken, password);
  }

  if (failed) {
    return (
      <>
        <PageTitle>Could not sign you in</PageTitle>
        <ErrorText role="alert">{error}</ErrorText>
        <p>
          {joinToken ? (
            <Link href="/join">Join again</Link>
          ) : (
            <Link href="/sign-in">Get a new link or code</Link>
          )}
        </p>
      </>
    );
  }

  if (!joinToken) {
    return <PageTitle>Signing you in…</PageTitle>;
  }

  return (
    <>
      <PageTitle>Finish joining</PageTitle>
      <p>Your email is confirmed once you choose a password.</p>
      <Form onSubmit={handleSubmit}>
        <NewPasswordField value={password} onChange={setPassword} />
        {error && <ErrorText role="alert">{error}</ErrorText>}
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Joining…' : 'Join'}
        </Button>
      </Form>
    </>
  );
}
