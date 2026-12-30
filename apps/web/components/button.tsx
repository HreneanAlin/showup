import Link from 'next/link';
import type { ComponentProps } from 'react';

const VARIANTS = {
  primary: 'border-ink bg-ink text-white hover:text-white',
  secondary: 'border-ink bg-white text-ink hover:text-ink',
  danger: 'border-danger bg-danger text-white hover:text-white',
};

function buttonClass(variant: keyof typeof VARIANTS) {
  return `inline-flex min-h-11 items-center justify-center border-2 px-5 py-2 text-center font-bold no-underline disabled:opacity-60 ${VARIANTS[variant]}`;
}

type Variant = { variant?: keyof typeof VARIANTS };

export function Button({
  variant = 'primary',
  ...props
}: Omit<ComponentProps<'button'>, 'className'> & Variant) {
  return <button {...props} className={buttonClass(variant)} />;
}

export function ButtonLink({
  variant = 'primary',
  ...props
}: Omit<ComponentProps<typeof Link>, 'className'> & Variant) {
  return <Link {...props} className={buttonClass(variant)} />;
}
