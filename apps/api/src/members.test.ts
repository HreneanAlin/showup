import { eq } from 'drizzle-orm';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { listSupportedCommunitiesResponseSchema } from '@repo/contracts/communities';
import {
  challengeResponseSchema,
  ownMemberResponseSchema,
  type RegisterRequest,
} from '@repo/contracts/members';
import { closeDatabase, type DatabaseClient } from '@repo/database';
import {
  communities,
  emailChallenges,
  memberCommunityHistory,
  members,
  memberSessions,
  passwordAttempts,
} from '@repo/database/schema';
import { createTestDatabaseFactory } from '@repo/database/testing';

import { buildApp } from './app.js';
import { isAdult } from './auth/adult.js';
import {
  CHALLENGE_TTL_MS,
  CHALLENGE_WINDOW_MS,
  MAX_CHALLENGES_PER_WINDOW,
  MAX_CODE_ATTEMPTS,
} from './auth/email-challenge.js';
import type { EmailMessage } from './auth/mailer.js';
import {
  MAX_PASSWORD_ATTEMPTS,
  PASSWORD_ATTEMPT_WINDOW_MS,
} from './auth/member-password.js';
import { SESSION_TTL_MS } from './auth/session.js';

const openTestDatabase = await createTestDatabaseFactory();
const cleanups: (() => Promise<unknown>)[] = [];

afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});

const ADMIN = { email: 'admin@example.com', password: 'admin-secret-1234' };

/** An app with two communities whose verification messages land in `outbox`. */
async function createApp(nodeEnv: 'test' | 'production' = 'test') {
  const db: DatabaseClient = openTestDatabase();
  cleanups.push(() => closeDatabase(db));
  const now = new Date();
  await db.insert(communities).values([
    {
      id: 'cluj',
      name: 'Cluj',
      timeZone: 'Europe/Bucharest',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'austin',
      name: 'Austin',
      timeZone: 'America/Chicago',
      createdAt: now,
      updatedAt: now,
    },
  ]);
  const outbox: EmailMessage[] = [];
  const app = buildApp(
    {
      NODE_ENV: nodeEnv,
      PORT: 3001,
      CORS_ORIGIN: 'https://web.example',
      DATABASE_URL: 'postgres://unused.invalid/test',
      ADMIN_EMAIL: ADMIN.email,
      ADMIN_PASSWORD: ADMIN.password,
    },
    db,
    // In production, use whatever the environment really provides.
    nodeEnv === 'production'
      ? undefined
      : { send: async (message) => void outbox.push(message) },
  );
  cleanups.push(() => app.close());
  return { app, db, outbox };
}

type TestContext = Awaited<ReturnType<typeof createApp>>;

const PASSWORD = 'correct horse battery';

const ADA: RegisterRequest = {
  email: 'ada@example.com',
  dateOfBirth: '1990-12-10',
  displayName: 'Ada',
  communityId: 'cluj',
  method: 'code',
};

function post({ app }: TestContext, path: string, body: object) {
  return app.inject({ method: 'POST', url: `/api/v1/members/${path}`, body });
}

function codeIn(message: EmailMessage | undefined) {
  const code = message?.text.match(/\b\d{6}\b/)?.[0];
  if (!code) throw new Error('no code was sent');
  return code;
}

function tokenIn(message: EmailMessage | undefined) {
  const token = message?.text.match(/#token=([\w-]+)/)?.[1];
  if (!token) throw new Error('no link was sent');
  return token;
}

function wrongCodeFor(code: string) {
  return code === '000000' ? '111111' : '000000';
}

/** Requests a code and returns what is needed to verify it. */
async function requestCode(
  context: TestContext,
  path: 'register' | 'sign-in',
  body: object,
) {
  const response = await post(context, path, body);
  expect(response.statusCode).toBe(202);
  const { challengeId } = challengeResponseSchema.parse(response.json());
  return {
    challengeId,
    code: codeIn(context.outbox.at(-1)),
    password: PASSWORD,
  };
}

function sessionCookies(response: Awaited<ReturnType<typeof post>>) {
  const cookie = response.cookies.find((c) => c.name === 'member_session');
  if (!cookie) throw new Error('no member session cookie was set');
  return { member_session: cookie.value };
}

/** Registers a member and returns their id and session cookie. */
async function join(context: TestContext, details: Partial<RegisterRequest>) {
  const credentials = await requestCode(context, 'register', {
    ...ADA,
    ...details,
  });
  const response = await post(context, 'verify-code', credentials);
  expect(response.statusCode).toBe(200);
  const { member } = ownMemberResponseSchema.parse(response.json());
  return { id: member.id, cookies: sessionCookies(response) };
}

function passwordSignIn(
  context: TestContext,
  password: string,
  email: string = ADA.email,
) {
  return post(context, 'password-sign-in', { email, password });
}

function me(
  { app }: TestContext,
  cookies: Record<string, string>,
  method: 'GET' | 'PATCH' | 'DELETE' = 'GET',
  body?: object,
) {
  return app.inject({ method, url: '/api/v1/members/me', cookies, body });
}

describe('isAdult', () => {
  const now = new Date('2026-06-15T23:30:00Z');

  it('accepts an 18th birthday and rejects the day before it', () => {
    expect(isAdult('2008-06-15', 'UTC', now)).toBe(true);
    expect(isAdult('2008-06-16', 'UTC', now)).toBe(false);
  });

  it("uses the community's local date", () => {
    // Already 16 June in Bucharest, still 15 June in Chicago.
    expect(isAdult('2008-06-16', 'Europe/Bucharest', now)).toBe(true);
    expect(isAdult('2008-06-16', 'America/Chicago', now)).toBe(false);
  });

  it('counts a leap-day birthday from 1 March', () => {
    expect(isAdult('2008-02-29', 'UTC', new Date('2026-02-28T12:00:00Z'))).toBe(
      false,
    );
    expect(isAdult('2008-02-29', 'UTC', new Date('2026-03-01T12:00:00Z'))).toBe(
      true,
    );
  });
});

describe('supported communities', () => {
  it('lists communities without a session or administrative fields', async () => {
    const { app } = await createApp();
    const response = await app.inject({ url: '/api/v1/communities' });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      communities: [
        { id: 'austin', name: 'Austin', timeZone: 'America/Chicago' },
        { id: 'cluj', name: 'Cluj', timeZone: 'Europe/Bucharest' },
      ],
    });
    listSupportedCommunitiesResponseSchema.parse(response.json());
  });
});

describe('member registration', () => {
  it('creates the member and session only after the code is verified', async () => {
    const context = await createApp();
    const credentials = await requestCode(context, 'register', {
      ...ADA,
      email: ' Ada@Example.com ',
      displayName: '  Ada   Lovelace ',
    });
    expect(await context.db.select().from(members)).toHaveLength(0);

    const response = await post(context, 'verify-code', credentials);

    expect(response.statusCode).toBe(200);
    expect(response.json().member).toMatchObject({
      email: 'ada@example.com',
      displayName: 'Ada Lovelace',
      bio: '',
      homeCommunity: { id: 'cluj' },
    });
    expect(response.cookies[0]).toMatchObject({
      name: 'member_session',
      httpOnly: true,
      sameSite: 'Lax',
    });
    expect(response.body).not.toContain(response.cookies[0].value);
    expect((await me(context, sessionCookies(response))).statusCode).toBe(200);
  });

  it('registers through a magic link that works once', async () => {
    const context = await createApp();
    const request = await post(context, 'register', { ...ADA, method: 'link' });
    expect(request.statusCode).toBe(202);
    expect(context.outbox[0].text).toContain(
      'https://web.example/sign-in/verify#token=',
    );
    const token = tokenIn(context.outbox[0]);

    const first = await post(context, 'verify-link', {
      token,
      password: PASSWORD,
    });
    const second = await post(context, 'verify-link', {
      token,
      password: PASSWORD,
    });

    expect(first.statusCode).toBe(200);
    expect((await me(context, sessionCookies(first))).statusCode).toBe(200);
    expect(second.statusCode).toBe(401);
    expect(second.cookies).toHaveLength(0);
  });

  it('rejects an underage registrant without storing anything', async () => {
    const context = await createApp();
    const response = await post(context, 'register', {
      ...ADA,
      dateOfBirth: `${new Date().getFullYear() - 17}-01-01`,
    });

    expect(response.statusCode).toBe(400);
    expect(response.json().error).toEqual({
      code: 'VALIDATION_ERROR',
      message: 'You must be at least 18 years old to join.',
    });
    expect(context.outbox).toHaveLength(0);
    expect(await context.db.select().from(emailChallenges)).toHaveLength(0);
  });

  it.each([
    ['an unknown community', { communityId: 'atlantis' }],
    ['a blank display name', { displayName: '   ' }],
    ['a long display name', { displayName: 'a'.repeat(51) }],
    ['an invalid email', { email: 'nope' }],
    ['an impossible date', { dateOfBirth: '1990-02-30' }],
    ['an unknown method', { method: 'password' }],
  ])('rejects %s', async (_name, change) => {
    const context = await createApp();
    const response = await post(context, 'register', { ...ADA, ...change });
    expect(response.statusCode).toBe(400);
    expect(response.json().error.code).toBe('VALIDATION_ERROR');
    expect(context.outbox).toHaveLength(0);
  });

  it('signs an existing member in instead of registering them twice', async () => {
    const context = await createApp();
    const { id } = await join(context, {});
    const again = await requestCode(context, 'register', {
      ...ADA,
      displayName: 'Impostor',
    });
    const response = await post(context, 'verify-code', again);

    expect(response.json().member).toMatchObject({ id, displayName: 'Ada' });
    expect(await context.db.select().from(members)).toHaveLength(1);
  });

  it('creates one member when two pending registrations are both verified', async () => {
    const context = await createApp();
    const first = await requestCode(context, 'register', ADA);
    const second = await requestCode(context, 'register', ADA);

    const a = await post(context, 'verify-code', first);
    const b = await post(context, 'verify-code', second);

    expect(a.json().member.id).toBe(b.json().member.id);
    expect(await context.db.select().from(memberCommunityHistory)).toHaveLength(
      1,
    );
  });
});

describe('member sign-in', () => {
  it('signs in with a code and with a link', async () => {
    const context = await createApp();
    const { id } = await join(context, {});

    const byCode = await post(
      context,
      'verify-code',
      await requestCode(context, 'sign-in', {
        email: 'ADA@example.com',
        method: 'code',
      }),
    );
    expect(byCode.json().member.id).toBe(id);

    await post(context, 'sign-in', { email: ADA.email, method: 'link' });
    const byLink = await post(context, 'verify-link', {
      token: tokenIn(context.outbox.at(-1)),
    });
    expect(byLink.json().member.id).toBe(id);
  });

  it('answers an unknown email like a known one, but sends nothing', async () => {
    const context = await createApp();
    await join(context, {});
    context.outbox.length = 0;

    const unknown = await post(context, 'sign-in', {
      email: 'nobody@example.com',
      method: 'code',
    });
    expect(context.outbox).toHaveLength(0);
    const known = await post(context, 'sign-in', {
      email: ADA.email,
      method: 'code',
    });

    expect(unknown.statusCode).toBe(known.statusCode);
    expect(Object.keys(unknown.json())).toEqual(Object.keys(known.json()));
  });

  it('rejects a used code', async () => {
    const context = await createApp();
    const credentials = await requestCode(context, 'register', ADA);
    await post(context, 'verify-code', credentials);
    const replay = await post(context, 'verify-code', credentials);
    expect(replay.statusCode).toBe(401);
  });

  it('rejects expired codes and links', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const context = await createApp();
    const credentials = await requestCode(context, 'register', ADA);
    await post(context, 'register', { ...ADA, method: 'link' });
    const token = tokenIn(context.outbox.at(-1));

    vi.setSystemTime(Date.now() + CHALLENGE_TTL_MS);

    expect((await post(context, 'verify-code', credentials)).statusCode).toBe(
      401,
    );
    expect((await post(context, 'verify-link', { token })).statusCode).toBe(
      401,
    );
    expect(await context.db.select().from(members)).toHaveLength(0);
  });

  it('rejects even the right code after too many wrong guesses', async () => {
    const context = await createApp();
    const { challengeId, code, password } = await requestCode(
      context,
      'register',
      ADA,
    );
    for (let i = 0; i < MAX_CODE_ATTEMPTS; i++) {
      const wrong = await post(context, 'verify-code', {
        challengeId,
        code: wrongCodeFor(code),
      });
      expect(wrong.statusCode).toBe(401);
    }
    const right = await post(context, 'verify-code', {
      challengeId,
      code,
      password,
    });
    expect(right.statusCode).toBe(401);
  });

  it('accepts the right code on the last allowed guess', async () => {
    const context = await createApp();
    const { challengeId, code, password } = await requestCode(
      context,
      'register',
      ADA,
    );
    for (let i = 1; i < MAX_CODE_ATTEMPTS; i++) {
      await post(context, 'verify-code', {
        challengeId,
        code: wrongCodeFor(code),
      });
    }
    const right = await post(context, 'verify-code', {
      challengeId,
      code,
      password,
    });
    expect(right.statusCode).toBe(200);
  });

  it('limits requests per email, known or not, until the window passes', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const context = await createApp();
    const request = () =>
      post(context, 'sign-in', { email: 'nobody@example.com', method: 'code' });
    for (let i = 0; i < MAX_CHALLENGES_PER_WINDOW; i++) {
      expect((await request()).statusCode).toBe(202);
    }

    const limited = await request();
    expect(limited.statusCode).toBe(429);
    expect(limited.json().error.code).toBe('RATE_LIMITED');
    const other = await post(context, 'sign-in', {
      email: 'other@example.com',
      method: 'code',
    });
    expect(other.statusCode).toBe(202);

    vi.setSystemTime(Date.now() + CHALLENGE_WINDOW_MS);
    expect((await request()).statusCode).toBe(202);
    // Older challenges, and any pending personal details in them, are purged.
    expect(await context.db.select().from(emailChallenges)).toHaveLength(1);
  });

  it('stores only hashes of codes, links and session tokens', async () => {
    const context = await createApp();
    const { code } = await requestCode(context, 'register', ADA);
    await post(context, 'register', { ...ADA, method: 'link' });
    const token = tokenIn(context.outbox.at(-1));
    const verified = await post(context, 'verify-link', {
      token,
      password: PASSWORD,
    });
    const { member_session } = sessionCookies(verified);

    const challenges = await context.db.select().from(emailChallenges);
    expect(challenges.map((c) => c.secretHash)).not.toContain(code);
    expect(JSON.stringify(challenges)).not.toContain(token);
    expect(
      JSON.stringify(await context.db.select().from(memberSessions)),
    ).not.toContain(member_session);
  });

  it('refuses sign-in in production, where no email can be sent, and logs no credential', async () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => {});
    const context = await createApp('production');

    for (const [path, body] of [
      ['register', ADA],
      ['sign-in', { email: ADA.email, method: 'link' }],
    ] as const) {
      const response = await post(context, path, body);
      expect(response.statusCode).toBe(503);
      expect(response.json().error.code).toBe('SERVICE_UNAVAILABLE');
    }
    expect(info).not.toHaveBeenCalled();
    expect(await context.db.select().from(emailChallenges)).toHaveLength(0);
  });
});

describe('member passwords', () => {
  it('stores an Argon2id hash and never returns it', async () => {
    const context = await createApp();
    const credentials = await requestCode(context, 'register', ADA);
    const response = await post(context, 'verify-code', credentials);

    const [row] = await context.db.select().from(members);
    expect(row.passwordHash).toMatch(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/);
    expect(row.passwordHash).not.toContain(PASSWORD);
    expect(response.body).not.toContain('argon2');
    expect(Object.keys(response.json().member)).not.toContain('passwordHash');
  });

  it.each(['code', 'link'] as const)(
    'needs a password to finish joining by %s, and lets the member retry',
    async (method) => {
      const context = await createApp();
      const request = await post(context, 'register', { ...ADA, method });
      const message = context.outbox[0];
      const [path, secret] =
        method === 'code'
          ? ([
              'verify-code',
              {
                challengeId: request.json().challengeId,
                code: codeIn(message),
              },
            ] as const)
          : (['verify-link', { token: tokenIn(message) }] as const);

      for (const body of [secret, { ...secret, password: 'short' }]) {
        const refused = await post(context, path, body);
        expect(refused.statusCode).toBe(400);
        expect(refused.json().error.message).toContain('password');
        expect(refused.cookies).toHaveLength(0);
      }
      expect(await context.db.select().from(members)).toHaveLength(0);

      const accepted = await post(context, path, {
        ...secret,
        password: PASSWORD,
      });
      expect(accepted.statusCode).toBe(200);
      expect((await passwordSignIn(context, PASSWORD)).statusCode).toBe(200);
    },
  );

  it('marks only registration links as needing a password', async () => {
    const context = await createApp();
    await post(context, 'register', { ...ADA, method: 'link' });
    expect(context.outbox.at(-1)?.text).toMatch(/#token=[\w-]+&join=1\n/);
    await join(context, {});
    await post(context, 'sign-in', { email: ADA.email, method: 'link' });
    expect(context.outbox.at(-1)?.text).toMatch(/#token=[\w-]+\n/);
  });

  it('signs in with the password', async () => {
    const context = await createApp();
    const { id } = await join(context, {});
    const response = await passwordSignIn(
      context,
      PASSWORD,
      ' ADA@example.com ',
    );
    expect(response.statusCode).toBe(200);
    expect(response.json().member.id).toBe(id);
    expect((await me(context, sessionCookies(response))).statusCode).toBe(200);
  });

  it('accepts the same password typed with different code points', async () => {
    const context = await createApp();
    const credentials = await requestCode(context, 'register', ADA);
    await post(context, 'verify-code', {
      ...credentials,
      password: 'caf\u00e9 au lait',
    });
    const response = await passwordSignIn(context, 'cafe\u0301 au lait');
    expect(response.statusCode).toBe(200);
  });

  it('rejects a wrong password, an unknown email and a passwordless member alike', async () => {
    const context = await createApp();
    await join(context, {});
    await join(context, { email: 'old@example.com' });
    await context.db
      .update(members)
      .set({ passwordHash: null })
      .where(eq(members.email, 'old@example.com'));

    const responses = [
      await passwordSignIn(context, 'wrong password'),
      await passwordSignIn(context, PASSWORD, 'nobody@example.com'),
      await passwordSignIn(context, PASSWORD, 'old@example.com'),
    ];
    for (const response of responses) {
      expect(response.statusCode).toBe(401);
      expect(response.json()).toEqual(responses[0].json());
      expect(response.cookies).toHaveLength(0);
    }
  });

  it('limits failed attempts per email until the window passes, but not email sign-in', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const context = await createApp();
    await join(context, {});
    await join(context, { email: 'bob@example.com' });
    for (let i = 0; i < MAX_PASSWORD_ATTEMPTS; i++) {
      expect((await passwordSignIn(context, 'wrong')).statusCode).toBe(401);
    }

    expect((await passwordSignIn(context, PASSWORD)).statusCode).toBe(429);
    expect(
      (await passwordSignIn(context, PASSWORD, 'bob@example.com')).statusCode,
    ).toBe(200);
    const byCode = await requestCode(context, 'sign-in', {
      email: ADA.email,
      method: 'code',
    });
    expect((await post(context, 'verify-code', byCode)).statusCode).toBe(200);

    vi.setSystemTime(Date.now() + PASSWORD_ATTEMPT_WINDOW_MS);
    expect((await passwordSignIn(context, PASSWORD)).statusCode).toBe(200);
    // A successful sign-in starts the count again.
    expect(await context.db.select().from(passwordAttempts)).toHaveLength(0);
  });

  it('adds a password to an older account that registers again, but never replaces one', async () => {
    const context = await createApp();
    const { id } = await join(context, {});
    await context.db.update(members).set({ passwordHash: null });

    const again = await join(context, {});
    expect(again.id).toBe(id);
    expect((await passwordSignIn(context, PASSWORD)).statusCode).toBe(200);

    const third = await requestCode(context, 'register', ADA);
    await post(context, 'verify-code', { ...third, password: 'another one!' });
    expect((await passwordSignIn(context, 'another one!')).statusCode).toBe(
      401,
    );
    expect((await passwordSignIn(context, PASSWORD)).statusCode).toBe(200);
  });

  it('stops working once the account is deleted', async () => {
    const context = await createApp();
    const { cookies } = await join(context, {});
    await me(context, cookies, 'DELETE');
    expect((await passwordSignIn(context, PASSWORD)).statusCode).toBe(401);
  });
});

describe('member sessions', () => {
  it('requires a live session', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const context = await createApp();
    expect((await me(context, {})).statusCode).toBe(401);
    expect((await me(context, { member_session: 'unknown' })).statusCode).toBe(
      401,
    );

    const { cookies } = await join(context, {});
    vi.setSystemTime(Date.now() + SESSION_TTL_MS);
    expect((await me(context, cookies)).statusCode).toBe(401);
  });

  it('signs out', async () => {
    const context = await createApp();
    const { cookies } = await join(context, {});
    const response = await context.app.inject({
      method: 'POST',
      url: '/api/v1/members/sign-out',
      cookies,
    });
    expect(response.statusCode).toBe(200);
    expect(response.cookies[0]).toMatchObject({
      name: 'member_session',
      value: '',
    });
    expect((await me(context, cookies)).statusCode).toBe(401);
  });

  it('keeps member and administrator sessions apart', async () => {
    const context = await createApp();
    const { cookies } = await join(context, {});
    const login = await context.app.inject({
      method: 'POST',
      url: '/api/v1/admin/login',
      body: ADMIN,
    });
    const adminToken = login.cookies[0].value;
    const memberToken = cookies.member_session;

    // As issued, and with each token presented under the other's cookie name.
    for (const cookieName of ['member_session', 'admin_session']) {
      for (const method of ['GET', 'POST'] as const) {
        const response = await context.app.inject({
          method,
          url: '/api/v1/admin/communities',
          cookies: { [cookieName]: memberToken },
          body:
            method === 'POST' ? { name: 'Oradea', timeZone: 'UTC' } : undefined,
        });
        expect(response.statusCode).toBe(401);
        expect(response.json()).not.toHaveProperty('communities');
      }
    }
    expect((await me(context, { admin_session: adminToken })).statusCode).toBe(
      401,
    );
    expect((await me(context, { member_session: adminToken })).statusCode).toBe(
      401,
    );
  });
});

describe('member profiles', () => {
  it('updates the display name and bio', async () => {
    const context = await createApp();
    const { cookies } = await join(context, {});
    const response = await me(context, cookies, 'PATCH', {
      displayName: 'Countess Ada',
      bio: ' Likes engines.\nAnd maths. ',
    });
    expect(response.statusCode).toBe(200);
    expect((await me(context, cookies)).json().member).toMatchObject({
      displayName: 'Countess Ada',
      bio: 'Likes engines.\nAnd maths.',
    });
  });

  it.each([
    ['a long bio', { bio: 'a'.repeat(501) }],
    ['a blank display name', { displayName: ' ' }],
    ['an unknown community', { homeCommunityId: 'atlantis' }],
  ])('rejects %s and changes nothing', async (_name, change) => {
    const context = await createApp();
    const { cookies } = await join(context, {});
    const before = (await me(context, cookies)).json();
    const response = await me(context, cookies, 'PATCH', change);
    expect(response.statusCode).toBe(400);
    expect((await me(context, cookies)).json()).toEqual(before);
  });

  it('shows only public fields, and only within the home community', async () => {
    const context = await createApp();
    const ada = await join(context, {});
    const bob = await join(context, { email: 'bob@example.com' });
    const view = (cookies?: Record<string, string>) =>
      context.app.inject({ url: `/api/v1/members/${ada.id}`, cookies });

    expect((await view()).statusCode).toBe(401);
    const visible = await view(bob.cookies);
    expect(visible.json()).toEqual({
      member: {
        id: ada.id,
        displayName: 'Ada',
        bio: '',
        homeCommunity: {
          id: 'cluj',
          name: 'Cluj',
          timeZone: 'Europe/Bucharest',
        },
      },
    });

    await me(context, bob.cookies, 'PATCH', { homeCommunityId: 'austin' });
    expect((await view(bob.cookies)).statusCode).toBe(404);
  });

  it('moves home community and records the former affiliation', async () => {
    const context = await createApp();
    const { id, cookies } = await join(context, {});
    const response = await me(context, cookies, 'PATCH', {
      homeCommunityId: 'austin',
    });
    expect(response.json().member.homeCommunity.id).toBe('austin');
    // Saving the same community again is not a move.
    await me(context, cookies, 'PATCH', { homeCommunityId: 'austin' });

    const history = await context.db
      .select()
      .from(memberCommunityHistory)
      .where(eq(memberCommunityHistory.memberId, id));
    expect(history).toHaveLength(2);
    expect(
      history.find((h) => h.communityId === 'cluj')?.leftAt,
    ).toBeInstanceOf(Date);
    expect(history.find((h) => h.communityId === 'austin')?.leftAt).toBeNull();
  });
});

describe('account deletion', () => {
  it('anonymizes the member, ends every session and voids pending sign-ins', async () => {
    const context = await createApp();
    const ada = await join(context, {});
    const bob = await join(context, { email: 'bob@example.com' });
    await me(context, ada.cookies, 'PATCH', { bio: 'Private things' });
    const otherDevice = sessionCookies(
      await post(
        context,
        'verify-code',
        await requestCode(context, 'sign-in', {
          email: ADA.email,
          method: 'code',
        }),
      ),
    );
    const pending = await requestCode(context, 'sign-in', {
      email: ADA.email,
      method: 'code',
    });

    const response = await me(context, ada.cookies, 'DELETE');

    expect(response.statusCode).toBe(200);
    expect((await me(context, ada.cookies)).statusCode).toBe(401);
    expect((await me(context, otherDevice)).statusCode).toBe(401);
    expect((await post(context, 'verify-code', pending)).statusCode).toBe(401);
    expect((await me(context, bob.cookies)).statusCode).toBe(200);
    const profile = await context.app.inject({
      url: `/api/v1/members/${ada.id}`,
      cookies: bob.cookies,
    });
    expect(profile.statusCode).toBe(404);

    const [row] = await context.db
      .select()
      .from(members)
      .where(eq(members.id, ada.id));
    expect(row).toMatchObject({
      email: null,
      displayName: 'Former member',
      bio: '',
      passwordHash: null,
    });
    expect(row.anonymizedAt).toBeInstanceOf(Date);
  });

  it('lets the same email register as a new member', async () => {
    const context = await createApp();
    const first = await join(context, {});
    await me(context, first.cookies, 'DELETE');
    const second = await join(context, {});
    expect(second.id).not.toBe(first.id);
  });
});
