import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';

import { ADMIN_SESSION_COOKIE, type Admin } from '@repo/contracts/admin-auth';

import { getMe } from '../../../lib/admin-api';

import { LogoutButton } from './logout-button';

const apiOrigin = process.env.API_ORIGIN ?? 'http://localhost:3001';

/** Asks the API who owns the request's session cookie; `null` when it answers 401. */
async function getSignedInAdmin(): Promise<Admin | null> {
  const session = (await cookies()).get(ADMIN_SESSION_COOKIE);
  if (!session) return null;

  const result = await getMe({
    baseUrl: apiOrigin,
    headers: { cookie: `${ADMIN_SESSION_COOKIE}=${session.value}` },
    cache: 'no-store',
  });
  if (result.ok) return result.data.admin;
  if (result.status === 401) return null;
  throw new Error(`Admin session check failed with status ${result.status}.`);
}

/** Guards every /admin/* page except /admin/login, which lives outside this group. */
export default async function ProtectedAdminLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  const admin = await getSignedInAdmin();
  if (!admin) redirect('/admin/login');

  return (
    <>
      <header
        style={{
          maxWidth: '720px',
          margin: '1.5rem auto 0',
          padding: '0 1rem',
          display: 'flex',
          justifyContent: 'flex-end',
          alignItems: 'center',
          gap: '1rem',
          fontFamily: 'system-ui, sans-serif',
          fontSize: '0.875rem',
          color: '#cbd5e1',
        }}
      >
        <span>Signed in as {admin.email}</span>
        <LogoutButton />
      </header>
      {children}
    </>
  );
}
