import { afterEach, describe, expect, it } from 'vitest';

import { buildApp } from './app.js';

const apps: ReturnType<typeof buildApp>[] = [];

afterEach(async () => {
  await Promise.all(apps.splice(0).map((app) => app.close()));
});

function createApp() {
  const app = buildApp({
    NODE_ENV: 'test',
    PORT: 3001,
    CORS_ORIGIN: 'http://localhost:3000',
    DATABASE_URL: ':memory:',
    ADMIN_EMAIL: 'admin@example.com',
    ADMIN_PASSWORD: 'admin-secret-1234',
  });
  apps.push(app);
  return app;
}

describe('application routes', () => {
  it('returns health without listening on a network port', async () => {
    const response = await createApp().inject({ method: 'GET', url: '/health' });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: 'ok' });
  });

  it('returns a versioned greeting', async () => {
    const response = await createApp().inject({ method: 'GET', url: '/api/v1/greeting?name=Ada' });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ message: 'Hello, Ada.' });
  });

  it('returns the standard validation error envelope', async () => {
    const response = await createApp().inject({ method: 'GET', url: '/api/v1/greeting?name=' });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      error: { code: 'VALIDATION_ERROR', message: 'The greeting query is invalid.' },
    });
  });
});

describe('administrator authentication', () => {
  it('logs in with valid credentials and returns a session token', async () => {
    const app = createApp();
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/login',
      body: { email: 'admin@example.com', password: 'admin-secret-1234' },
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(typeof body.token).toBe('string');
    expect(body.token.length).toBeGreaterThan(0);
    expect(new Date(body.expiresAt).getTime()).toBeGreaterThan(Date.now());
  });

  it('rejects login with invalid password', async () => {
    const app = createApp();
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/login',
      body: { email: 'admin@example.com', password: 'wrong-password' },
    });

    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({
      error: { code: 'UNAUTHORIZED', message: 'Invalid email or password.' },
    });
  });

  it('rejects login with unknown email', async () => {
    const app = createApp();
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/login',
      body: { email: 'unknown@example.com', password: 'anything' },
    });

    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({
      error: { code: 'UNAUTHORIZED', message: 'Invalid email or password.' },
    });
  });

  it('requires authentication for community routes', async () => {
    const app = createApp();

    const listResponse = await app.inject({ method: 'GET', url: '/api/v1/admin/communities' });
    expect(listResponse.statusCode).toBe(401);

    const createResponse = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/communities',
      body: { name: 'Test City', timeZone: 'America/New_York' },
    });
    expect(createResponse.statusCode).toBe(401);
  });

  it('creates and lists communities with a valid admin session', async () => {
    const app = createApp();

    const loginResponse = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/login',
      body: { email: 'admin@example.com', password: 'admin-secret-1234' },
    });
    const token = loginResponse.json().token;

    const createResponse = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/communities',
      headers: { authorization: `Bearer ${token}` },
      body: { name: 'Springfield', timeZone: 'America/Chicago' },
    });
    expect(createResponse.statusCode).toBe(201);
    expect(createResponse.json().community.name).toBe('Springfield');
    expect(createResponse.json().community.timeZone).toBe('America/Chicago');

    const listResponse = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/communities',
      headers: { authorization: `Bearer ${token}` },
    });
    expect(listResponse.statusCode).toBe(200);
    expect(listResponse.json().communities).toHaveLength(1);
    expect(listResponse.json().communities[0].name).toBe('Springfield');
  });

  it('rejects invalid time zone on community create', async () => {
    const app = createApp();

    const loginResponse = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/login',
      body: { email: 'admin@example.com', password: 'admin-secret-1234' },
    });
    const token = loginResponse.json().token;

    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/communities',
      headers: { authorization: `Bearer ${token}` },
      body: { name: 'Test City', timeZone: 'Not/AZone' },
    });
    expect(response.statusCode).toBe(400);
    expect(response.json().error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects duplicate community names', async () => {
    const app = createApp();

    const loginResponse = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/login',
      body: { email: 'admin@example.com', password: 'admin-secret-1234' },
    });
    const token = loginResponse.json().token;

    await app.inject({
      method: 'POST',
      url: '/api/v1/admin/communities',
      headers: { authorization: `Bearer ${token}` },
      body: { name: 'Shelbyville', timeZone: 'America/Chicago' },
    });

    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/communities',
      headers: { authorization: `Bearer ${token}` },
      body: { name: 'Shelbyville', timeZone: 'America/Chicago' },
    });
    expect(response.statusCode).toBe(409);
    expect(response.json().error.code).toBe('CONFLICT');
  });

  it('logs out and invalidates the session', async () => {
    const app = createApp();

    const loginResponse = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/login',
      body: { email: 'admin@example.com', password: 'admin-secret-1234' },
    });
    const token = loginResponse.json().token;

    const listBefore = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/communities',
      headers: { authorization: `Bearer ${token}` },
    });
    expect(listBefore.statusCode).toBe(200);

    await app.inject({
      method: 'POST',
      url: '/api/v1/admin/logout',
      headers: { authorization: `Bearer ${token}` },
    });

    const listAfter = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/communities',
      headers: { authorization: `Bearer ${token}` },
    });
    expect(listAfter.statusCode).toBe(401);
  });
});
