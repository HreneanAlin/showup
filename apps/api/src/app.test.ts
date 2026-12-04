import { randomUUID } from 'crypto';
import { eq, sql } from 'drizzle-orm';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { closeDatabase, type DatabaseClient } from '@repo/database';
import {
  administrators,
  adminSessions,
  communities,
} from '@repo/database/schema';
import {
  createTestDatabaseFactory,
  openEmptyTestDatabase,
} from '@repo/database/testing';

import {
  adminLoginResponseSchema,
  adminMeResponseSchema,
} from '@repo/contracts/admin-auth';
import {
  createCommunityResponseSchema,
  listCommunitiesResponseSchema,
} from '@repo/contracts/communities';
import { apiErrorSchema } from '@repo/contracts/errors';
import { greetingResponseSchema } from '@repo/contracts/greeting';

import { buildApp } from './app.js';
import { LOCAL_DATABASE_URL, loadConfig } from './config.js';
import { hashPassword, hashToken, SESSION_TTL_MS } from './auth/session.js';
import { isUniqueViolation } from './routes/communities.js';

/** Opens a fresh, migrated in-memory database (a copy of one migrated once per file). */
const openTestDatabase = await createTestDatabaseFactory();

const apps: ReturnType<typeof buildApp>[] = [];
/** Every in-memory test database, closed after the apps that use it. */
const databases: DatabaseClient[] = [];

afterEach(async () => {
  vi.useRealTimers();
  await Promise.all(apps.splice(0).map((app) => app.close()));
  await Promise.all(databases.splice(0).map((db) => closeDatabase(db)));
});

const ADMIN = { email: 'admin@example.com', password: 'admin-secret-1234' };
const SESSION_COOKIE = 'admin_session';

/** An app on its own in-memory database, or on one the test has already seeded. */
function createApp(
  nodeEnv: 'test' | 'production' = 'test',
  db: DatabaseClient = track(openTestDatabase()),
) {
  const app = buildApp(
    {
      NODE_ENV: nodeEnv,
      PORT: 3001,
      CORS_ORIGIN: 'http://localhost:3000',
      // Unused: every test app gets an in-memory database injected.
      DATABASE_URL: 'postgres://unused.invalid/test',
      ADMIN_EMAIL: ADMIN.email,
      ADMIN_PASSWORD: ADMIN.password,
    },
    db,
  );
  apps.push(app);
  return app;
}

type TestApp = ReturnType<typeof createApp>;

function login(app: TestApp) {
  return app.inject({
    method: 'POST',
    url: '/api/v1/admin/login',
    body: ADMIN,
  });
}

/** Logs in and returns the `cookies` option for authenticated `inject()` calls. */
async function loginCookies(app: TestApp) {
  const response = await login(app);
  const cookie = response.cookies.find((c) => c.name === SESSION_COOKIE);
  if (!cookie) throw new Error('login did not set the session cookie');
  return { [SESSION_COOKIE]: cookie.value };
}

describe('application routes', () => {
  it('returns health without listening on a network port', async () => {
    const response = await createApp().inject({
      method: 'GET',
      url: '/health',
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: 'ok' });
  });

  it('returns a versioned greeting', async () => {
    const response = await createApp().inject({
      method: 'GET',
      url: '/api/v1/greeting?name=Ada',
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ message: 'Hello, Ada.' });
  });

  it('returns the standard validation error envelope', async () => {
    const response = await createApp().inject({
      method: 'GET',
      url: '/api/v1/greeting?name=',
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'The greeting query is invalid.',
      },
    });
  });
});

describe('administrator authentication', () => {
  it('sets an httpOnly session cookie and keeps the token out of the body', async () => {
    const response = await login(createApp());

    expect(response.statusCode).toBe(200);
    const cookie = response.cookies.find((c) => c.name === SESSION_COOKIE);
    expect(cookie).toBeDefined();
    expect(cookie?.value.length).toBeGreaterThanOrEqual(32);
    expect(cookie).toMatchObject({
      httpOnly: true,
      sameSite: 'Lax',
      path: '/',
    });
    expect(cookie?.secure).toBeFalsy();

    const body = response.json();
    expect(Object.keys(body).sort()).toEqual(['expiresAt', 'ok']);
    expect(body.ok).toBe(true);
    expect(new Date(body.expiresAt).getTime()).toBeGreaterThan(Date.now());
    expect(cookie?.expires?.getTime()).toBe(
      Math.floor(new Date(body.expiresAt).getTime() / 1000) * 1000,
    );
    expect(response.body).not.toContain(cookie?.value);
  });

  it('marks the session cookie Secure in production', async () => {
    const response = await login(createApp('production'));
    const cookie = response.cookies.find((c) => c.name === SESSION_COOKIE);
    expect(cookie?.secure).toBe(true);
  });

  it('rejects login with invalid password', async () => {
    const app = createApp();
    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/login',
      body: { email: ADMIN.email, password: 'wrong-password' },
    });

    expect(response.statusCode).toBe(401);
    expect(response.cookies).toHaveLength(0);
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

  it('returns the signed-in administrator from /me', async () => {
    const app = createApp();
    const cookies = await loginCookies(app);

    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/me',
      cookies,
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body).toEqual({
      admin: { id: expect.any(String), email: ADMIN.email },
    });
  });

  it('returns 401 from /me without a session cookie', async () => {
    const response = await createApp().inject({
      method: 'GET',
      url: '/api/v1/admin/me',
    });

    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({
      error: { code: 'UNAUTHORIZED', message: 'Authentication required.' },
    });
  });

  it('returns 401 for an unknown session cookie', async () => {
    const response = await createApp().inject({
      method: 'GET',
      url: '/api/v1/admin/me',
      cookies: { [SESSION_COOKIE]: 'not-a-real-session' },
    });

    expect(response.statusCode).toBe(401);
    expect(response.json().error.code).toBe('UNAUTHORIZED');
  });

  it('returns 401 once the session has expired', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const app = createApp();
    const cookies = await loginCookies(app);
    const valid = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/me',
      cookies,
    });
    expect(valid.statusCode).toBe(200);

    vi.setSystemTime(Date.now() + SESSION_TTL_MS + 1000);

    const me = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/me',
      cookies,
    });
    expect(me.statusCode).toBe(401);
    expect(me.json()).toEqual({
      error: { code: 'UNAUTHORIZED', message: 'Invalid or expired session.' },
    });
  });

  it('ignores a Bearer header: only the session cookie authenticates', async () => {
    const app = createApp();
    const cookies = await loginCookies(app);

    const response = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/me',
      headers: { authorization: `Bearer ${cookies[SESSION_COOKIE]}` },
    });
    expect(response.statusCode).toBe(401);
  });

  it('logs out: deletes the session and clears the cookie', async () => {
    const app = createApp();
    const cookies = await loginCookies(app);

    const before = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/me',
      cookies,
    });
    expect(before.statusCode).toBe(200);

    const logout = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/logout',
      cookies,
    });
    expect(logout.statusCode).toBe(200);
    expect(logout.json()).toEqual({ ok: true });
    const cleared = logout.cookies.find((c) => c.name === SESSION_COOKIE);
    expect(cleared?.value).toBe('');
    expect(cleared?.expires?.getTime()).toBeLessThanOrEqual(Date.now());

    // Replaying the old cookie must fail: the session row is gone, not just the cookie.
    const me = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/me',
      cookies,
    });
    expect(me.statusCode).toBe(401);
    const list = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/communities',
      cookies,
    });
    expect(list.statusCode).toBe(401);
  });
});

describe('community administration', () => {
  it('requires authentication for community routes', async () => {
    const app = createApp();

    const listResponse = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/communities',
    });
    expect(listResponse.statusCode).toBe(401);

    const createResponse = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/communities',
      body: { name: 'Test City', timeZone: 'America/New_York' },
    });
    expect(createResponse.statusCode).toBe(401);

    const updateResponse = await app.inject({
      method: 'PUT',
      url: '/api/v1/admin/communities/some-id',
      body: { name: 'Renamed' },
    });
    expect(updateResponse.statusCode).toBe(401);
  });

  it('creates and lists communities with a valid admin session', async () => {
    const app = createApp();
    const cookies = await loginCookies(app);

    const createResponse = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/communities',
      cookies,
      body: { name: 'Springfield', timeZone: 'America/Chicago' },
    });
    expect(createResponse.statusCode).toBe(201);
    expect(createResponse.json().community.name).toBe('Springfield');
    expect(createResponse.json().community.timeZone).toBe('America/Chicago');

    const listResponse = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/communities',
      cookies,
    });
    expect(listResponse.statusCode).toBe(200);
    expect(listResponse.json().communities).toHaveLength(1);
    expect(listResponse.json().communities[0].name).toBe('Springfield');
  });

  it('rejects invalid time zone on community create', async () => {
    const app = createApp();
    const cookies = await loginCookies(app);

    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/communities',
      cookies,
      body: { name: 'Test City', timeZone: 'Not/AZone' },
    });
    expect(response.statusCode).toBe(400);
    expect(response.json().error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects duplicate community names', async () => {
    const app = createApp();
    const cookies = await loginCookies(app);

    await app.inject({
      method: 'POST',
      url: '/api/v1/admin/communities',
      cookies,
      body: { name: 'Shelbyville', timeZone: 'America/Chicago' },
    });

    const response = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/communities',
      cookies,
      body: { name: 'Shelbyville', timeZone: 'America/Chicago' },
    });
    expect(response.statusCode).toBe(409);
    expect(response.json().error.code).toBe('CONFLICT');
  });
});

function track(db: DatabaseClient) {
  databases.push(db);
  return db;
}

/** A migrated in-memory database the test can seed before the app starts. */
function createMigratedDatabase() {
  return track(openTestDatabase());
}

async function insertSession(
  db: DatabaseClient,
  administratorId: string,
  expiresAt: Date,
) {
  const token = randomUUID();
  await db.insert(adminSessions).values({
    id: randomUUID(),
    administratorId,
    tokenHash: hashToken(token),
    expiresAt,
    createdAt: new Date(),
  });
  return token;
}

describe('database migrations', () => {
  it('refuses to start on a database with pending migrations, without migrating it', async () => {
    const db = track(openEmptyTestDatabase());

    await expect(createApp('test', db).ready()).rejects.toThrow(
      /missing \d+ migration\(s\).*pnpm db:migrate/,
    );

    const tables = await db.execute(
      sql`select table_name from information_schema.tables where table_schema in ('public', 'drizzle')`,
    );
    expect((tables as unknown as { rows: unknown[] }).rows).toEqual([]);
    const schemas = await db.execute(
      sql`select schema_name from information_schema.schemata where schema_name = 'drizzle'`,
    );
    expect((schemas as unknown as { rows: unknown[] }).rows).toEqual([]);
  });

  it('starts on a fully migrated database', async () => {
    await expect(createApp().ready()).resolves.toBeDefined();
  });
});

describe('expired session cleanup', () => {
  it('deletes expired sessions on API startup and keeps live ones', async () => {
    const db = createMigratedDatabase();
    const administratorId = randomUUID();
    await db.insert(administrators).values({
      id: administratorId,
      email: 'other-admin@example.com',
      passwordHash: await hashPassword('another-password-1'),
      createdAt: new Date(),
    });
    await insertSession(db, administratorId, new Date(Date.now() - 1000));
    const liveToken = await insertSession(
      db,
      administratorId,
      new Date(Date.now() + SESSION_TTL_MS),
    );

    await createApp('test', db).ready();

    const remaining = await db.select().from(adminSessions);
    expect(remaining.map((s) => s.tokenHash)).toEqual([hashToken(liveToken)]);
  });

  it('deletes expired sessions when an administrator logs in', async () => {
    const db = createMigratedDatabase();
    const app = createApp('test', db);
    await app.ready();
    const [admin] = await db
      .select()
      .from(administrators)
      .where(eq(administrators.email, ADMIN.email));
    await insertSession(db, admin.id, new Date(Date.now() - 1000));
    expect(await db.select().from(adminSessions)).toHaveLength(1);

    const response = await login(app);
    expect(response.statusCode).toBe(200);

    const remaining = await db.select().from(adminSessions);
    expect(remaining).toHaveLength(1);
    expect(remaining[0].expiresAt.getTime()).toBeGreaterThan(Date.now());
  });
});

describe('community names', () => {
  async function create(
    app: TestApp,
    cookies: Record<string, string>,
    name: string,
  ) {
    return app.inject({
      method: 'POST',
      url: '/api/v1/admin/communities',
      cookies,
      body: { name, timeZone: 'Europe/Bucharest' },
    });
  }

  it('stores names trimmed with inner whitespace collapsed', async () => {
    const app = createApp();
    const cookies = await loginCookies(app);

    const response = await create(app, cookies, '  Cluj \t  Napoca  ');

    expect(response.statusCode).toBe(201);
    expect(response.json().community.name).toBe('Cluj Napoca');
  });

  it('rejects a name that is only whitespace', async () => {
    const app = createApp();
    const cookies = await loginCookies(app);

    const response = await create(app, cookies, '   \t ');

    expect(response.statusCode).toBe(400);
    expect(response.json().error.code).toBe('VALIDATION_ERROR');
  });

  it.each([
    ['different case', 'Iasi', 'IASI'],
    ['extra whitespace', 'Baia Mare', '  baia   MARE '],
    ['non-ASCII letters', 'Brașov', 'BRAȘOV'],
    ['NFD vs NFC accents', 'Brașov', 'Brașov'],
  ])(
    'rejects a duplicate that differs only by %s',
    async (_label, first, second) => {
      const app = createApp();
      const cookies = await loginCookies(app);

      expect((await create(app, cookies, first)).statusCode).toBe(201);
      const duplicate = await create(app, cookies, second);

      expect(duplicate.statusCode).toBe(409);
      expect(duplicate.json()).toEqual({
        error: {
          code: 'CONFLICT',
          message: 'A community with this name already exists.',
        },
      });
    },
  );

  it('returns 409 when an update renames onto another community', async () => {
    const app = createApp();
    const cookies = await loginCookies(app);
    await create(app, cookies, 'Timisoara');
    const oradea = (await create(app, cookies, 'Oradea')).json().community;

    for (const name of ['Timisoara', 'timisoara ']) {
      const response = await app.inject({
        method: 'PUT',
        url: `/api/v1/admin/communities/${oradea.id}`,
        cookies,
        body: { name },
      });
      expect(response.statusCode).toBe(409);
      expect(response.json().error.code).toBe('CONFLICT');
    }

    const list = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/communities',
      cookies,
    });
    const names = list
      .json()
      .communities.map((c: { name: string }) => c.name)
      .sort();
    expect(names).toEqual(['Oradea', 'Timisoara']);
  });

  it('lets an update change the case of its own name', async () => {
    const app = createApp();
    const cookies = await loginCookies(app);
    const created = (await create(app, cookies, 'sibiu')).json().community;

    const response = await app.inject({
      method: 'PUT',
      url: `/api/v1/admin/communities/${created.id}`,
      cookies,
      body: { name: '  Sibiu ' },
    });

    expect(response.statusCode).toBe(200);
    const list = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/communities',
      cookies,
    });
    expect(list.json().communities[0].name).toBe('Sibiu');
  });

  it('enforces case-insensitive uniqueness in the database as a backstop', async () => {
    const db = createMigratedDatabase();
    const row = (name: string) => ({
      id: randomUUID(),
      name,
      timeZone: 'Europe/Bucharest',
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    await db.insert(communities).values(row('Constanta'));

    let caught: unknown;
    try {
      await db.insert(communities).values(row('CONSTANTA'));
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeDefined();
    expect(isUniqueViolation(caught)).toBe(true);
  });
});

describe('contracts', () => {
  it('serves responses that decode with the shared @repo/contracts schemas', async () => {
    const app = createApp();

    const greeting = await app.inject({
      method: 'GET',
      url: '/api/v1/greeting?name=Ada',
    });
    expect(greetingResponseSchema.parse(greeting.json())).toEqual({
      message: 'Hello, Ada.',
    });

    const loginResponse = await login(app);
    const loginBody = adminLoginResponseSchema.parse(loginResponse.json());
    expect(loginBody.expiresAt).toBeInstanceOf(Date);

    const cookies = await loginCookies(app);
    const me = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/me',
      cookies,
    });
    expect(adminMeResponseSchema.parse(me.json()).admin.email).toBe(
      ADMIN.email,
    );

    const created = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/communities',
      cookies,
      body: { name: 'Arad', timeZone: 'Europe/Bucharest' },
    });
    // Timestamps travel as ISO-8601 strings and decode back to Dates.
    expect(created.json().community.createdAt).toMatch(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/,
    );
    const { community } = createCommunityResponseSchema.parse(created.json());
    expect(community.createdAt).toBeInstanceOf(Date);

    const list = await app.inject({
      method: 'GET',
      url: '/api/v1/admin/communities',
      cookies,
    });
    expect(
      listCommunitiesResponseSchema.parse(list.json()).communities,
    ).toEqual([community]);
  });

  it('prefers a refinement message, and falls back to the route message for mixed problems', async () => {
    const app = createApp();
    const cookies = await loginCookies(app);
    const post = (body: object) =>
      app.inject({
        method: 'POST',
        url: '/api/v1/admin/communities',
        cookies,
        body,
      });

    const badZone = await post({ name: 'Deva', timeZone: 'Not/AZone' });
    expect(badZone.json()).toEqual({
      error: { code: 'VALIDATION_ERROR', message: 'Invalid time zone.' },
    });

    const mixed = await post({ name: '  ', timeZone: 'Not/AZone' });
    expect(mixed.json()).toEqual({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid community request.',
      },
    });

    const invalidLogin = await app.inject({
      method: 'POST',
      url: '/api/v1/admin/login',
      body: { email: 'not-an-email', password: 'x' },
    });
    expect(invalidLogin.statusCode).toBe(400);
    expect(invalidLogin.json()).toEqual({
      error: { code: 'VALIDATION_ERROR', message: 'Invalid login request.' },
    });
  });

  it('answers a malformed JSON body with the standard envelope', async () => {
    const response = await createApp().inject({
      method: 'POST',
      url: '/api/v1/admin/login',
      headers: { 'content-type': 'application/json' },
      payload: '{"email": ',
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      error: { code: 'VALIDATION_ERROR', message: 'Invalid request.' },
    });
  });

  it('answers an unknown route with the standard envelope', async () => {
    const response = await createApp().inject({
      method: 'GET',
      url: '/api/v1/nope',
    });

    expect(response.statusCode).toBe(404);
    expect(apiErrorSchema.parse(response.json())).toEqual({
      error: { code: 'NOT_FOUND', message: 'Route not found.' },
    });
  });

  it('hides internal details of unexpected errors and bad responses', async () => {
    const app = createApp();
    app.get('/test/throws', async () => {
      throw new Error(
        'connect failed: postgres://admin:secret@db.example.com/app',
      );
    });
    app.get(
      '/test/bad-response',
      { schema: { response: { 200: greetingResponseSchema } } },
      async () => ({ unexpected: 'shape' }) as unknown as { message: string },
    );

    for (const url of ['/test/throws', '/test/bad-response']) {
      const response = await app.inject({ method: 'GET', url });
      expect(response.statusCode).toBe(500);
      expect(response.json()).toEqual({
        error: { code: 'INTERNAL_ERROR', message: 'Something went wrong.' },
      });
      expect(response.body).not.toContain('secret');
      expect(response.body).not.toContain('postgres://');
      expect(response.body).not.toContain('schema');
    }
  });
});

describe('configuration', () => {
  const NEON_URL =
    'postgresql://app:s3cr3t-pw@ep-example.eu-central-1.aws.neon.tech/app?sslmode=require';
  const production = {
    NODE_ENV: 'production',
    CORS_ORIGIN: 'https://example.com',
  };

  it('uses the local Docker database outside production', () => {
    expect(loadConfig({ NODE_ENV: 'development' }).DATABASE_URL).toBe(
      LOCAL_DATABASE_URL,
    );
  });

  it('accepts a Postgres connection string in production', () => {
    expect(
      loadConfig({ ...production, DATABASE_URL: NEON_URL }).DATABASE_URL,
    ).toBe(NEON_URL);
  });

  it('refuses to start in production without DATABASE_URL', () => {
    expect(() => loadConfig(production)).toThrow(
      'DATABASE_URL is required outside development',
    );
  });

  it('rejects a non-Postgres DATABASE_URL without echoing it', () => {
    const sqlitePath = './data/s3cr3t-pw.db';
    let message = '';
    try {
      loadConfig({ ...production, DATABASE_URL: sqlitePath });
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).toMatch(/^Invalid API configuration/);
    expect(message).not.toContain('s3cr3t-pw');
  });
});
