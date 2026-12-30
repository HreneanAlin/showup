'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';

import { Button } from '../../../components/button';
import { ErrorText, Field, Form, Hint, Input } from '../../../components/form';
import { PageTitle } from '../../../components/page-title';
import { login } from '../../../lib/admin-api';

export default function AdminLogin() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function handleLogin(event: FormEvent) {
    event.preventDefault();
    setError('');
    setPending(true);
    let result: Awaited<ReturnType<typeof login>>;
    try {
      // The API answers with an httpOnly session cookie; the page never sees the token.
      result = await login({ email, password });
    } catch {
      setError(
        'Could not reach the server. Check your connection and try again.',
      );
      setPending(false);
      return;
    }
    if (result.ok) {
      router.replace('/admin/communities');
      return;
    }
    setPending(false);
    // 400 means the form was malformed and 401 means wrong credentials; anything else (such
    // as the proxy's 5xx when the API is down) is a server problem, not the user's mistake.
    if (result.status === 400 || result.status === 401) {
      setError('Invalid email or password.');
    } else {
      setError(
        'The server could not sign you in right now. Try again in a moment.',
      );
    }
  }

  return (
    <main className="mx-auto max-w-md px-gutter pt-8 pb-16">
      <PageTitle>Administrator Login</PageTitle>
      {error && <ErrorText role="alert">{error}</ErrorText>}
      <Form onSubmit={handleLogin}>
        <Field label="Email" htmlFor="admin-email">
          <Input
            id="admin-email"
            name="email"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </Field>
        <Field label="Password" htmlFor="admin-password">
          <Input
            id="admin-password"
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </Field>
        <Button type="submit" disabled={pending}>
          {pending ? 'Signing in…' : 'Sign in'}
        </Button>
      </Form>
      <Hint>
        Use the administrator email and password configured for the API.
      </Hint>
    </main>
  );
}
