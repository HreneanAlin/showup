'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Button } from '../../../components/button';
import { logout } from '../../../lib/admin-api';

export function LogoutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function handleLogout() {
    setPending(true);
    setFailed(false);
    try {
      const result = await logout();
      if (!result.ok)
        throw new Error(`Logout failed with status ${result.status}.`);
      router.replace('/admin/login');
      router.refresh();
    } catch {
      setFailed(true);
      setPending(false);
    }
  }

  return (
    <>
      {failed && (
        <span role="alert" className="font-semibold text-danger">
          Could not sign out. Try again.
        </span>
      )}
      <Button
        type="button"
        onClick={handleLogout}
        disabled={pending}
        variant="secondary"
      >
        {pending ? 'Signing out…' : 'Sign out'}
      </Button>
    </>
  );
}
