'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Button } from '../../components/button';
import { ErrorText } from '../../components/form';
import { dataOrMessage, deleteOwnAccount } from '../../lib/member-api';

export function DeleteAccount() {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  async function handleDelete() {
    setError('');
    setDeleting(true);
    const result = await dataOrMessage(deleteOwnAccount());
    if ('data' in result) {
      router.replace('/');
      router.refresh();
    } else if (result.status === 401) {
      router.replace('/sign-in');
    } else {
      setError(result.message);
      setDeleting(false);
    }
  }

  return (
    <section
      className="mt-12 border-t-2 border-ink pt-8"
      aria-labelledby="delete-account"
    >
      <h2
        id="delete-account"
        className="mb-2 text-2xl font-extrabold font-stretch-condensed"
      >
        Delete account
      </h2>
      <p className="mb-5">
        This removes your email, name and bio and signs you out everywhere. It
        can’t be undone.
      </p>
      {error && <ErrorText role="alert">{error}</ErrorText>}
      {confirming ? (
        <div className="flex flex-wrap gap-3">
          <Button
            type="button"
            variant="danger"
            onClick={handleDelete}
            disabled={deleting}
          >
            {deleting ? 'Deleting…' : 'Yes, delete my account'}
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => setConfirming(false)}
            disabled={deleting}
          >
            Keep my account
          </Button>
        </div>
      ) : (
        <Button
          type="button"
          variant="secondary"
          onClick={() => setConfirming(true)}
        >
          Delete account…
        </Button>
      )}
    </section>
  );
}
