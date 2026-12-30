import Link from 'next/link';

import { getHeaderSession } from '../lib/member-session';

import { ButtonLink } from './button';
import { SignOutButton } from './sign-out-button';

const NAV_LINK = 'inline-flex min-h-11 items-center font-semibold';

export async function SiteHeader() {
  const session = await getHeaderSession();

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 px-gutter py-4">
      <Link href="/" className="text-3xl no-underline headline">
        showup
      </Link>
      {session !== 'unknown' && (
        <nav
          aria-label="Main"
          className="flex flex-wrap items-center gap-x-5 gap-y-2"
        >
          {session === 'signed-in' ? (
            <>
              <Link href="/profile" className={NAV_LINK}>
                Your profile
              </Link>
              <SignOutButton />
            </>
          ) : (
            <>
              <Link href="/sign-in" className={NAV_LINK}>
                Sign in
              </Link>
              <ButtonLink href="/join">Join</ButtonLink>
            </>
          )}
        </nav>
      )}
    </header>
  );
}
