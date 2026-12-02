
'use client'

import { useState } from 'react';




const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

export default function AdminLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [token, setToken] = useState<string | null>(null);

  async function handleLogin(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    const response = await fetch(`${apiUrl}/api/v1/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (!response.ok) {
      setError('Invalid email or password.');
      return;
    }
    const data = await response.json();
    setToken(data.token);
  }

  return (
    <main style={styles.container}>
      <h1 style={styles.heading}>Administrator Login</h1>
      {token ? (
        <div style={styles.success}>
          <p>Login successful. Token received.</p>
          <pre style={styles.token}>{token}</pre>
          <p>
            Use this token in the <code>Authorization: Bearer &lt;token&gt;</code> header for admin API calls.
          </p>
        </div>
      ) : (
        <>
          {error && <p style={styles.error}>{error}</p>}
          <form onSubmit={handleLogin} style={styles.form}>
            <label style={styles.label}>Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              style={styles.input}
            />
            <label style={styles.label}>Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              style={styles.input}
            />
            <button type="submit" style={styles.button}>
              Sign in
            </button>
          </form>
          <p style={styles.hint}>
            Demo credentials: admin@example.com / admin-secret-1234
          </p>
        </>
      )}
    </main>
  );
}

const styles = {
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
  success: {
    background: '#14532d',
    padding: '1rem',
    borderRadius: '4px',
    color: '#dcfce7',
  },
  token: {
    background: '#0f172a',
    padding: '0.75rem',
    borderRadius: '4px',
    fontSize: '0.75rem',
    overflowWrap: 'break-word',
    marginBottom: '0.5rem',
  },
  hint: {
    fontSize: '0.75rem',
    color: '#94a3b8',
    marginTop: '1rem',
  },
};