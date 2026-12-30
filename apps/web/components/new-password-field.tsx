'use client';

import { useEffect, useRef, useState } from 'react';

import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from '@repo/contracts/members';

import { ErrorText, Field, Hint, Input } from './form';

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
      <Field label="Choose a password" htmlFor="new-password">
        <Input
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
        <Hint id="new-password-hint">
          At least {PASSWORD_MIN_LENGTH} characters.
        </Hint>
      </Field>
      <Field label="Repeat the password" htmlFor="repeat-password">
        <Input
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
      </Field>
      <ErrorText id="repeat-password-status" aria-live="polite">
        {repeated && !matches ? MISMATCH : ''}
      </ErrorText>
    </>
  );
}
