import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';

import { LogoutButton } from './logout-button';

const apiOrigin = process.env.API_ORIGIN ?? 'http://localhost:3001';
const SESSION_COOKIE = 'admin_session';

interface SignedInAdmin {
  id: string;
  email: string;
}

/** Asks the API who owns the request's session cookie; `null` when it answers 401. */
async function getSignedInAdmin(): Promise<SignedInAdmin | null> {
  const session = (await cookies()).get(SESSION_COOKIE);
  if (!session) return null;

  const response = await fetch(`${apiOrigin}/api/v1/admin/me`, {
    headers: { cookie: `${SESSION_COOKIE}=${session.value}` },
    cache: 'no-store',
  });
  if (response.status === 401) return null;
  if (!response.ok) {
    throw new Error(
      `Admin session check failed with status ${response.status}.`,
    );
  }
  const body = (await response.json()) as { admin: SignedInAdmin };
  return body.admin;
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
