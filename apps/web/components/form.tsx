import type { ComponentProps, ReactNode } from 'react';

const CONTROL =
  'w-full border-2 border-ink bg-white px-3 text-ink placeholder:text-muted';

export function Form(props: Omit<ComponentProps<'form'>, 'className'>) {
  return <form {...props} className="my-6 flex flex-col gap-5" />;
}

/** One label with its control and any hint, kept close together. */
export function Field({
  label,
  htmlFor,
  children,
}: Readonly<{ label: string; htmlFor: string; children: ReactNode }>) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="font-semibold">
        {label}
      </label>
      {children}
    </div>
  );
}

export function Input(props: Omit<ComponentProps<'input'>, 'className'>) {
  return <input {...props} className={`${CONTROL} h-12`} />;
}

export function Select(props: Omit<ComponentProps<'select'>, 'className'>) {
  return <select {...props} className={`${CONTROL} h-12`} />;
}

export function Textarea(props: Omit<ComponentProps<'textarea'>, 'className'>) {
  return <textarea {...props} className={`${CONTROL} py-2`} />;
}

export function Hint(props: Omit<ComponentProps<'p'>, 'className'>) {
  return <p {...props} className="text-sm text-muted" />;
}

export function ErrorText(props: Omit<ComponentProps<'p'>, 'className'>) {
  return <p {...props} className="text-sm font-semibold text-danger" />;
}

export function SuccessText(props: Omit<ComponentProps<'p'>, 'className'>) {
  return <p {...props} className="text-sm font-semibold text-success" />;
}
