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
import { Button } from '../../components/button';
import {
  ErrorText,
  Field,
  Form,
  Hint,
  Input,
  Select,
} from '../../components/form';
import { NameTag } from '../../components/name-tag';
import { PageTitle } from '../../components/page-title';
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

  return (
    <div className="flex flex-wrap md:min-h-[calc(100svh-4.75rem)]">
      <div className="flex min-w-0 flex-[1_1_21rem] flex-col justify-center gap-9 bg-category-games px-gutter py-10">
        <NameTag name={displayName} />
        <p className="max-w-[34ch] text-lg">
          Your display name is what other members see when you host or go to an
          event.
        </p>
      </div>
      <div className="min-w-0 flex-[1.2_1_22rem] px-gutter py-12">
        <div className="max-w-md">
          {pending ? (
            <CheckEmail pending={pending} onRestart={() => setPending(null)} />
          ) : (
            <>
              <PageTitle>Join showup</PageTitle>
              <p>Find, host and join events in your local community.</p>
              <Form onSubmit={handleSubmit}>
                <Field label="Display name" htmlFor="display-name">
                  <Input
                    id="display-name"
                    name="display-name"
                    autoComplete="nickname"
                    maxLength={DISPLAY_NAME_MAX_LENGTH}
                    value={displayName}
                    onChange={(event) => setDisplayName(event.target.value)}
                    required
                  />
                </Field>
                <Field label="Email" htmlFor="email">
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    required
                  />
                </Field>
                <Field label="Date of birth" htmlFor="date-of-birth">
                  <Input
                    id="date-of-birth"
                    name="date-of-birth"
                    type="date"
                    autoComplete="bday"
                    aria-describedby="date-of-birth-hint"
                    value={dateOfBirth}
                    onChange={(event) => setDateOfBirth(event.target.value)}
                    required
                  />
                  <Hint id="date-of-birth-hint">
                    You must be at least {ADULT_AGE}. We check this once and
                    don’t store the date.
                  </Hint>
                </Field>
                <Field label="Home community" htmlFor="community">
                  <Select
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
                  </Select>
                </Field>
                <MethodPicker
                  legend="How should we verify your email?"
                  methods={['code', 'link']}
                  value={method}
                  onChange={setMethod}
                />
                {error && <ErrorText role="alert">{error}</ErrorText>}
                <Button type="submit" disabled={submitting}>
                  {submitting ? 'Sending…' : 'Join'}
                </Button>
              </Form>
              <Hint>
                Already a member? <Link href="/sign-in">Sign in</Link>
              </Hint>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
