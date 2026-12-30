import type { ReactNode } from 'react';

import { SiteHeader } from './site-header';

/**
 * A Member page with the shared header. Pages render this themselves instead of sharing a
 * layout: layouts are kept across navigation, so the header could outlive the session.
 */
export function MemberPage({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <>
      <SiteHeader />
      <main>{children}</main>
    </>
  );
}

/** The single narrow column used by form pages. */
export function Column({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div className="mx-auto max-w-lg px-gutter pt-8 pb-16">{children}</div>
  );
}
