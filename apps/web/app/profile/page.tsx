import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import { SignOutButton } from '../../components/sign-out-button';
import {
  getSignedInMember,
  getSupportedCommunities,
} from '../../lib/member-session';

import { DeleteAccount } from './delete-account';
import { ProfileForm } from './profile-form';

export const metadata: Metadata = { title: 'Your profile' };

export default async function ProfilePage() {
  const member = await getSignedInMember();
  if (!member) redirect('/sign-in');
  const communities = await getSupportedCommunities();

  return (
    <main className="page">
      <nav className="actions">
        <Link href="/">Home</Link>
        <SignOutButton />
      </nav>
      <h1>Your profile</h1>
      <p className="hint">
        Signed in as {member.email}. Only you see this address.
      </p>
      <ProfileForm member={member} communities={communities} />
      <DeleteAccount />
    </main>
  );
}
