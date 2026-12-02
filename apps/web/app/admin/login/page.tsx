'use client';

import { useRouter } from 'next/navigation';
import { useState, type CSSProperties, type FormEvent } from 'react';

export default function AdminLogin() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function handleLogin(event: FormEvent) {
    event.preventDefault();
    setError('');
    setPending(true);
    let response: Response;
    try {
      // The API answers with an httpOnly session cookie; the page never sees the token.
      response = await fetch('/api/v1/admin/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
    } catch {
      setError(
        'Could not reach the server. Check your connection and try again.',
      );
      setPending(false);
      return;
    }
    if (response.ok) {
      router.replace('/admin/communities');
      return;
    }
    setPending(false);
    // 400 means the form was malformed and 401 means wrong credentials; anything else (such
    // as the proxy's 5xx when the API is down) is a server problem, not the user's mistake.
    if (response.status === 400 || response.status === 401) {
      setError('Invalid email or password.');
    } else {
      setError(
        'The server could not sign you in right now. Try again in a moment.',
      );
    }
  }

  return (
    <main style={styles.container}>
      <h1 style={styles.heading}>Administrator Login</h1>
      {error && <p style={styles.error}>{error}</p>}
      <form onSubmit={handleLogin} style={styles.form}>
        <label style={styles.label} htmlFor="admin-email">
          Email
        </label>
        <input
          id="admin-email"
          name="email"
          type="email"
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          style={styles.input}
        />
        <label style={styles.label} htmlFor="admin-password">
          Password
        </label>
        <input
          id="admin-password"
          name="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          style={styles.input}
        />
        <button type="submit" style={styles.button} disabled={pending}>
          {pending ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
      <p style={styles.hint}>
        Use the administrator email and password configured for the API.
      </p>
    </main>
  );
}

const styles: Record<string, CSSProperties> = {
  container: {
    maxWidth: '400px',
    margin: '4rem auto',
    padding: '0 1rem',
    fontFamily: 'system-ui, sans-serif',
  },
  heading: {
    fontSize: '1.5rem',
    marginBottom: '1.5rem',
    color: '#f8fafc',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  },
  label: {
    fontSize: '0.875rem',
    color: '#cbd5e1',
  },
  input: {
    padding: '0.5rem',
    fontSize: '1rem',
    background: '#1e293b',
    border: '1px solid #475569',
    color: '#f8fafc',
    borderRadius: '4px',
  },
  button: {
    padding: '0.6rem',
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
  hint: {
    fontSize: '0.75rem',
    color: '#94a3b8',
    marginTop: '1rem',
  },
};
