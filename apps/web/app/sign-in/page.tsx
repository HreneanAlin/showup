import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { getSignedInMember } from '../../lib/member-session';

import { SignInForm } from './sign-in-form';

export const metadata: Metadata = { title: 'Sign in' };

export default async function SignInPage() {
  if (await getSignedInMember()) redirect('/profile');
  return (
    <main className="page">
      <SignInForm />
    </main>
  );
}
