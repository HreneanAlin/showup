'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';

import type { Community } from '@repo/contracts/communities';

import { Button } from '../../../../components/button';
import {
  ErrorText,
  Field,
  Form,
  Hint,
  Input,
  SuccessText,
} from '../../../../components/form';
import { PageTitle } from '../../../../components/page-title';
import { createCommunity, listCommunities } from '../../../../lib/admin-api';

export default function CommunityManagement() {
  const router = useRouter();
  const [communities, setCommunities] = useState<Community[]>([]);
  const [name, setName] = useState('');
  const [timeZone, setTimeZone] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function loadCommunities() {
      try {
        const result = await listCommunities();
        if (cancelled) return;
        if (result.ok) {
          setCommunities(result.data.communities);
        } else if (result.status === 401) {
          router.replace('/admin/login');
        } else {
          setError('Failed to load communities.');
        }
      } catch {
        if (!cancelled) setError('Failed to load communities.');
      }
    }
    void loadCommunities();
    return () => {
      cancelled = true;
    };
  }, [router]);

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    setError('');
    setSuccess('');
    try {
      const result = await createCommunity({ name, timeZone });
      if (result.ok) {
        const { community } = result.data;
        setCommunities((current) => [...current, community]);
        setName('');
        setTimeZone('');
        setSuccess('Community created.');
      } else if (result.status === 401) {
        router.replace('/admin/login');
      } else if (result.status === 409) {
        setError('A community with this name already exists.');
      } else if (result.status === 400) {
        setError(
          'Check the name and use a valid IANA time zone, e.g. Europe/Bucharest.',
        );
      } else {
        setError('Failed to create community.');
      }
    } catch {
      setError('Failed to create community.');
    }
  }

  return (
    <main className="mx-auto max-w-3xl px-gutter pt-8 pb-16">
      <PageTitle>Community Administration</PageTitle>

      <section className="mt-8 border-2 border-ink p-5">
        <h2 className="text-2xl font-extrabold font-stretch-condensed">
          Add Community
        </h2>
        {error && <ErrorText role="alert">{error}</ErrorText>}
        {success && <SuccessText role="status">{success}</SuccessText>}
        <Form onSubmit={handleCreate}>
          <Field label="Community Name" htmlFor="community-name">
            <Input
              id="community-name"
              name="community-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Springfield"
              required
            />
          </Field>
          <Field label="Time Zone (IANA)" htmlFor="community-time-zone">
            <Input
              id="community-time-zone"
              name="community-time-zone"
              type="text"
              value={timeZone}
              onChange={(e) => setTimeZone(e.target.value)}
              placeholder="e.g. America/Chicago"
              required
            />
          </Field>
          <Button type="submit">Add Community</Button>
        </Form>
      </section>

      <section className="mt-8 border-2 border-ink p-5">
        <h2 className="text-2xl font-extrabold font-stretch-condensed">
          Supported Communities
        </h2>
        <ul className="mt-3">
          {communities.map((c) => (
            <li key={c.id} className="border-b border-ink py-3 last:border-0">
              <strong>{c.name}</strong> - {c.timeZone}
            </li>
          ))}
          {communities.length === 0 && <Hint>No communities yet.</Hint>}
        </ul>
      </section>
    </main>
  );
}
