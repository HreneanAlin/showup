import type { VerificationMethod } from '@repo/contracts/members';

const LABELS: Record<VerificationMethod | 'password', string> = {
  password: 'Use my password',
  code: 'Email me a 6-digit code',
  link: 'Email me a sign-in link',
};

export function MethodPicker<Method extends keyof typeof LABELS>({
  legend,
  methods,
  value,
  onChange,
}: Readonly<{
  legend: string;
  methods: readonly Method[];
  value: Method;
  onChange: (method: Method) => void;
}>) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1.5 font-semibold">{legend}</legend>
      {methods.map((method) => (
        <label
          key={method}
          className="flex min-h-12 cursor-pointer items-center gap-3 border-2 border-ink px-3 font-semibold has-checked:bg-ink has-checked:text-white"
        >
          <input
            type="radio"
            className="size-5 shrink-0 accent-ink checked:accent-white"
            name="method"
            value={method}
            checked={value === method}
            onChange={() => onChange(method)}
          />
          {LABELS[method]}
        </label>
      ))}
    </fieldset>
  );
}
