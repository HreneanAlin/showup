'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function LogoutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function handleLogout() {
    setPending(true);
    setFailed(false);
    try {
      const response = await fetch('/api/v1/admin/logout', {
        method: 'POST',
        credentials: 'include',
      });
      if (!response.ok)
        throw new Error(`Logout failed with status ${response.status}.`);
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
        <span style={{ color: '#f87171' }}>Could not sign out. Try again.</span>
      )}
      <button
        type="button"
        onClick={handleLogout}
        disabled={pending}
        style={{
          padding: '0.35rem 0.75rem',
          fontSize: '0.875rem',
          background: 'transparent',
          color: '#67e8f9',
          border: '1px solid #67e8f9',
          borderRadius: '4px',
          cursor: 'pointer',
        }}
      >
        {pending ? 'Signing out…' : 'Sign out'}
      </button>
    </>
  );
}
