import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { Hint } from '../../components/form';
import { Column, MemberPage } from '../../components/page';
import { PageTitle } from '../../components/page-title';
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
    <MemberPage>
      <Column>
        <PageTitle>Your profile</PageTitle>
        <Hint>Signed in as {member.email}. Only you see this address.</Hint>
        <ProfileForm member={member} communities={communities} />
        <DeleteAccount />
      </Column>
    </MemberPage>
  );
}
