import Link from 'next/link';

import { SignOutButton } from '../components/sign-out-button';
import { getSignedInMember } from '../lib/member-session';

export default async function Home() {
  const member = await getSignedInMember();

  return (
    <main className="page">
      <p className="eyebrow">showup</p>
      {member ? (
        <>
          <h1>Hi, {member.displayName}</h1>
          <p>
            Your home community is <strong>{member.homeCommunity.name}</strong>.
            Events are coming soon.
          </p>
          <div className="actions">
            <Link className="button" href="/profile">
              Your profile
            </Link>
            <SignOutButton />
          </div>
        </>
      ) : (
        <>
          <h1>Meet people at local events</h1>
          <p>Join your local community to host and attend events near you.</p>
          <div className="actions">
            <Link className="button" href="/join">
              Join
            </Link>
            <Link className="button secondary" href="/sign-in">
              Sign in
            </Link>
          </div>
        </>
      )}
    </main>
  );
}
