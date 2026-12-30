'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { dataOrMessage, signOut } from '../lib/member-api';

import { Button } from './button';
import { ErrorText } from './form';

export function SignOutButton() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function handleSignOut() {
    setPending(true);
    setError('');
    const result = await dataOrMessage(signOut());
    setPending(false);
    if ('data' in result) {
      router.replace('/');
      router.refresh();
    } else {
      setError('Could not sign out. Try again.');
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="secondary"
        onClick={handleSignOut}
        disabled={pending}
      >
        {pending ? 'Signing out…' : 'Sign out'}
      </Button>
      {error && <ErrorText role="alert">{error}</ErrorText>}
    </>
  );
}
