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
    <fieldset className="choices">
      <legend>{legend}</legend>
      {methods.map((method) => (
        <label key={method}>
          <input
            type="radio"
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
