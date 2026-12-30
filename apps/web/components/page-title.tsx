import type { ReactNode } from 'react';

export function PageTitle({ children }: Readonly<{ children: ReactNode }>) {
  return <h1 className="mb-3 text-title headline">{children}</h1>;
}
