'use client';

import { useState, useEffect } from 'react';

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

interface Community {
  id: string;
  name: string;
  timeZone: string;
  createdAt: string;
  updatedAt: string;
}

export default function CommunityManagement() {
  const [token, setToken] = useState<string>('');
  const [communities, setCommunities] = useState<Community[]>([]);
  const [name, setName] = useState('');
  const [timeZone, setTimeZone] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (token) {
      loadCommunities();
    }
  }, [token]);

  async function loadCommunities() {
    try {
      const response = await fetch(`${apiUrl}/api/v1/admin/communities`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const data = await response.json();
        setCommunities(data.communities);
      } else {
        setError('Failed to load communities.');
      }
    } catch {
      setError('Failed to load communities.');
    }
  }

  async function handleCreate(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    setSuccess('');
    try {
      const response = await fetch(`${apiUrl}/api/v1/admin/communities`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name, timeZone }),
      });
      if (response.ok) {
        const data = await response.json();
        setCommunities([...communities, data.community]);
        setName('');
        setTimeZone('');
        setSuccess('Community created.');
      } else if (response.status === 409) {
        setError('A community with this name already exists.');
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
          <label style={styles.label}>Community Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Springfield"
            required
            style={styles.input}
          />
          <label style={styles.label}>Time Zone (IANA)</label>
          <input
            type="text"
            value={timeZone}
            onChange={(e) => setTimeZone(e.target.value)}
            placeholder="e.g. America/Chicago"
            required
            style={styles.input}
          />
          <button type="submit" style={styles.button} disabled={!token}>
            Add Community
          </button>
        </form>
        {!token && (
          <p style={styles.hint}>
            Please sign in as administrator on the <a href="/admin/login" style={styles.link}>login page</a> first.
          </p>
        )}
      </div>

      <div style={styles.card} styleMarginTop="1rem">
        <h2 style={styles.cardHeading}>Supported Communities</h2>
        <ul style={styles.list}>
          {communities.map((c) => (
            <li key={c.id} style={styles.listItem}>
              <strong>{c.name}</strong> - {c.timeZone}
            </li>
          ))}
          {communities.length === 0 && <p style={styles.empty}>No communities yet.</p>}
        </ul>
      </div>
    </main>
  );
}

const styles = {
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
  hint: {
    fontSize: '0.875rem',
    color: '#94a3b8',
    marginTop: '0.5rem',
  },
  link: {
    color: '#67e8f9',
    textDecoration: 'underline',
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