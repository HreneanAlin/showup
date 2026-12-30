import type { Metadata } from 'next';

import { Column, MemberPage } from '../../../components/page';

import { VerifyLink } from './verify-link';

export const metadata: Metadata = { title: 'Sign in' };

export default function VerifyLinkPage() {
  return (
    <MemberPage>
      <Column>
        <VerifyLink />
      </Column>
    </MemberPage>
  );
}
