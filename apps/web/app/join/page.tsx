import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { Column, MemberPage } from '../../components/page';
import { PageTitle } from '../../components/page-title';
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
    <MemberPage>
      {communities.length > 0 ? (
        <JoinForm communities={communities} />
      ) : (
        <Column>
          <PageTitle>Join showup</PageTitle>
          <p>No local communities are open yet. Check back soon.</p>
        </Column>
      )}
    </MemberPage>
  );
}
