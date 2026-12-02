'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, type CSSProperties, type FormEvent } from 'react';

interface Community {
  id: string;
  name: string;
  timeZone: string;
  createdAt: string;
  updatedAt: string;
}

const COMMUNITIES_URL = '/api/v1/admin/communities';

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
        const response = await fetch(COMMUNITIES_URL, {
          credentials: 'include',
        });
        if (cancelled) return;
        if (response.status === 401) {
          router.replace('/admin/login');
          return;
        }
        if (!response.ok) {
          setError('Failed to load communities.');
          return;
        }
        const data = (await response.json()) as { communities: Community[] };
        if (!cancelled) setCommunities(data.communities);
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
      const response = await fetch(COMMUNITIES_URL, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, timeZone }),
      });
      if (response.ok) {
        const data = (await response.json()) as { community: Community };
        setCommunities((current) => [...current, data.community]);
        setName('');
        setTimeZone('');
        setSuccess('Community created.');
      } else if (response.status === 401) {
        router.replace('/admin/login');
      } else if (response.status === 409) {
        setError('A community with this name already exists.');
      } else if (response.status === 400) {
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
    <main style={styles.container}>
      <h1 style={styles.heading}>Community Administration</h1>

      <div style={styles.card}>
        <h2 style={styles.cardHeading}>Add Community</h2>
        {error && <p style={styles.error}>{error}</p>}
        {success && <p style={styles.success}>{success}</p>}
        <form onSubmit={handleCreate} style={styles.form}>
          <label style={styles.label} htmlFor="community-name">
            Community Name
          </label>
          <input
            id="community-name"
            name="community-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Springfield"
            required
            style={styles.input}
          />
          <label style={styles.label} htmlFor="community-time-zone">
            Time Zone (IANA)
          </label>
          <input
            id="community-time-zone"
            name="community-time-zone"
            type="text"
            value={timeZone}
            onChange={(e) => setTimeZone(e.target.value)}
            placeholder="e.g. America/Chicago"
            required
            style={styles.input}
          />
          <button type="submit" style={styles.button}>
            Add Community
          </button>
        </form>
      </div>

      <div style={styles.card}>
        <h2 style={styles.cardHeading}>Supported Communities</h2>
        <ul style={styles.list}>
          {communities.map((c) => (
            <li key={c.id} style={styles.listItem}>
              <strong>{c.name}</strong> - {c.timeZone}
            </li>
          ))}
          {communities.length === 0 && (
            <p style={styles.empty}>No communities yet.</p>
          )}
        </ul>
      </div>
    </main>
  );
}

const styles: Record<string, CSSProperties> = {
  container: {
    maxWidth: '720px',
    margin: '2rem auto',
    padding: '0 1rem',
    fontFamily: 'system-ui, sans-serif',
    color: '#f8fafc',
  },
  heading: {
    fontSize: '1.75rem',
    marginBottom: '1.5rem',
  },
  card: {
    background: '#1e293b',
    padding: '1.5rem',
    borderRadius: '8px',
    border: '1px solid #475569',
    marginBottom: '1.5rem',
  },
  cardHeading: {
    fontSize: '1.25rem',
    marginTop: 0,
    marginBottom: '1rem',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  },
  label: {
    fontSize: '0.875rem',
    color: '#cbd5e1',
    marginBottom: '0.25rem',
    display: 'block',
  },
  input: {
    padding: '0.5rem',
    fontSize: '1rem',
    background: '#0f172a',
    border: '1px solid #475569',
    color: '#f8fafc',
    borderRadius: '4px',
  },
  button: {
    padding: '0.6rem 1rem',
    fontSize: '1rem',
    background: '#67e8f9',
    color: '#0f172a',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontWeight: '600',
  },
  error: {
    color: '#f87171',
    fontSize: '0.875rem',
    margin: 0,
  },
  success: {
    color: '#4ade80',
    fontSize: '0.875rem',
    margin: 0,
  },
  list: {
    listStyle: 'none',
    padding: 0,
    margin: 0,
  },
  listItem: {
    padding: '0.75rem 0',
    borderBottom: '1px solid #334155',
  },
  empty: {
    color: '#94a3b8',
    fontStyle: 'italic',
  },
};
