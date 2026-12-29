import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import {
  getSignedInMember,
  getSupportedCommunities,
} from '../../lib/member-session';

import { JoinForm } from './join-form';

export const metadata: Metadata = { title: 'Join' };

export default async function JoinPage() {
  if (await getSignedInMember()) redirect('/profile');
  const communities = await getSupportedCommunities();

  return (
    <main className="page">
      {communities.length > 0 ? (
        <JoinForm communities={communities} />
      ) : (
        <>
          <h1>Join showup</h1>
          <p>No local communities are open yet. Check back soon.</p>
        </>
      )}
    </main>
  );
}
