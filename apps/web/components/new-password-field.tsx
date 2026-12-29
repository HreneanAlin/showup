'use client';

import { useEffect, useRef, useState } from 'react';

import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from '@repo/contracts/members';

const MISMATCH = 'The passwords don’t match.';

/** A new password typed twice. The surrounding form can't be submitted until both match. */
export function NewPasswordField({
  value,
  onChange,
}: Readonly<{ value: string; onChange: (password: string) => void }>) {
  const [repeated, setRepeated] = useState('');
  const repeatedInput = useRef<HTMLInputElement>(null);
  const matches = repeated === value;

  // Native validation: the browser blocks the form while this message is set.
  useEffect(() => {
    repeatedInput.current?.setCustomValidity(matches ? '' : MISMATCH);
  }, [matches]);

  return (
    <>
      <label htmlFor="new-password">Choose a password</label>
      <input
        id="new-password"
        name="new-password"
        type="password"
        autoComplete="new-password"
        minLength={PASSWORD_MIN_LENGTH}
        maxLength={PASSWORD_MAX_LENGTH}
        aria-describedby="new-password-hint"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        required
      />
      <p id="new-password-hint" className="hint">
        At least {PASSWORD_MIN_LENGTH} characters.
      </p>
      <label htmlFor="repeat-password">Repeat the password</label>
      <input
        ref={repeatedInput}
        id="repeat-password"
        name="repeat-password"
        type="password"
        autoComplete="new-password"
        maxLength={PASSWORD_MAX_LENGTH}
        aria-describedby="repeat-password-status"
        value={repeated}
        onChange={(event) => setRepeated(event.target.value)}
        required
      />
      <p id="repeat-password-status" className="error" aria-live="polite">
        {repeated && !matches ? MISMATCH : ''}
      </p>
    </>
  );
}
