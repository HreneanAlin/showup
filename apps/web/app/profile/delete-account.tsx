'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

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
    <section className="danger-zone" aria-labelledby="delete-account">
      <h2 id="delete-account">Delete account</h2>
      <p>
        This removes your email, name and bio and signs you out everywhere. It
        can’t be undone.
      </p>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {confirming ? (
        <div className="actions">
          <button
            type="button"
            className="danger"
            onClick={handleDelete}
            disabled={deleting}
          >
            {deleting ? 'Deleting…' : 'Yes, delete my account'}
          </button>
          <button
            type="button"
            className="secondary"
            onClick={() => setConfirming(false)}
            disabled={deleting}
          >
            Keep my account
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="secondary"
          onClick={() => setConfirming(true)}
        >
          Delete account…
        </button>
      )}
    </section>
  );
}
