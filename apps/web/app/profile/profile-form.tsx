'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';

import type { SupportedCommunity } from '@repo/contracts/communities';
import {
  BIO_MAX_LENGTH,
  DISPLAY_NAME_MAX_LENGTH,
  type OwnMember,
} from '@repo/contracts/members';

import { Button } from '../../components/button';
import {
  ErrorText,
  Field,
  Form,
  Hint,
  Input,
  Select,
  SuccessText,
  Textarea,
} from '../../components/form';
import { dataOrMessage, updateOwnMember } from '../../lib/member-api';

export function ProfileForm({
  member,
  communities,
}: Readonly<{ member: OwnMember; communities: SupportedCommunity[] }>) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState(member.displayName);
  const [bio, setBio] = useState(member.bio);
  const [homeCommunityId, setHomeCommunityId] = useState(
    member.homeCommunity.id,
  );
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setSaved(false);
    setSaving(true);
    const result = await dataOrMessage(
      updateOwnMember({ displayName, bio, homeCommunityId }),
    );
    setSaving(false);
    if ('data' in result) {
      // Show the values as stored, e.g. with extra spaces removed.
      setDisplayName(result.data.member.displayName);
      setBio(result.data.member.bio);
      setSaved(true);
      router.refresh();
    } else if (result.status === 401) {
      router.replace('/sign-in');
    } else {
      setError(result.message);
    }
  }

  return (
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
      <Field label="Short bio" htmlFor="bio">
        <Textarea
          id="bio"
          name="bio"
          rows={4}
          maxLength={BIO_MAX_LENGTH}
          value={bio}
          onChange={(event) => setBio(event.target.value)}
        />
      </Field>
      <Field label="Home community" htmlFor="community">
        <Select
          id="community"
          name="community"
          aria-describedby="community-hint"
          value={homeCommunityId}
          onChange={(event) => setHomeCommunityId(event.target.value)}
        >
          {communities.map((community) => (
            <option key={community.id} value={community.id}>
              {community.name}
            </option>
          ))}
        </Select>
        <Hint id="community-hint">
          Members of your home community can see your name, bio and community.
        </Hint>
      </Field>
      {error && <ErrorText role="alert">{error}</ErrorText>}
      {saved && <SuccessText role="status">Profile saved.</SuccessText>}
      <Button type="submit" disabled={saving}>
        {saving ? 'Saving…' : 'Save profile'}
      </Button>
    </Form>
  );
}
