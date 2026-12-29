'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';

import type { SupportedCommunity } from '@repo/contracts/communities';
import {
  ADULT_AGE,
  DISPLAY_NAME_MAX_LENGTH,
  type VerificationMethod,
} from '@repo/contracts/members';

import {
  CheckEmail,
  type PendingVerification,
} from '../../components/check-email';
import { MethodPicker } from '../../components/method-picker';
import { dataOrMessage, register } from '../../lib/member-api';

export function JoinForm({
  communities,
}: Readonly<{ communities: SupportedCommunity[] }>) {
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [communityId, setCommunityId] = useState('');
  const [method, setMethod] = useState<VerificationMethod>('code');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [pending, setPending] = useState<PendingVerification | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    const result = await dataOrMessage(
      register({ email, displayName, dateOfBirth, communityId, method }),
    );
    setSubmitting(false);
    if ('data' in result) {
      setPending({
        email,
        method,
        challengeId: result.data.challengeId,
        registering: true,
      });
    } else {
      setError(result.message);
    }
  }

  if (pending) {
    return <CheckEmail pending={pending} onRestart={() => setPending(null)} />;
  }

  return (
    <>
      <h1>Join showup</h1>
      <p>Find, host and join events in your local community.</p>
      <form className="form" onSubmit={handleSubmit}>
        <label htmlFor="email">Email</label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        <label htmlFor="display-name">Display name</label>
        <input
          id="display-name"
          name="display-name"
          autoComplete="nickname"
          maxLength={DISPLAY_NAME_MAX_LENGTH}
          value={displayName}
          onChange={(event) => setDisplayName(event.target.value)}
          required
        />
        <label htmlFor="date-of-birth">Date of birth</label>
        <input
          id="date-of-birth"
          name="date-of-birth"
          type="date"
          autoComplete="bday"
          aria-describedby="date-of-birth-hint"
          value={dateOfBirth}
          onChange={(event) => setDateOfBirth(event.target.value)}
          required
        />
        <p id="date-of-birth-hint" className="hint">
          You must be at least {ADULT_AGE}. We check this once and don’t store
          the date.
        </p>
        <label htmlFor="community">Home community</label>
        <select
          id="community"
          name="community"
          value={communityId}
          onChange={(event) => setCommunityId(event.target.value)}
          required
        >
          <option value="" disabled>
            Choose a community
          </option>
          {communities.map((community) => (
            <option key={community.id} value={community.id}>
              {community.name}
            </option>
          ))}
        </select>
        <MethodPicker
          legend="How should we verify your email?"
          methods={['code', 'link']}
          value={method}
          onChange={setMethod}
        />
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" disabled={submitting}>
          {submitting ? 'Sending…' : 'Join'}
        </button>
      </form>
      <p className="hint">
        Already a member? <Link href="/sign-in">Sign in</Link>
      </p>
    </>
  );
}
