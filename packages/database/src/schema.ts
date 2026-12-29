import { sql } from 'drizzle-orm';
import {
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

/** Every timestamp is an absolute instant, stored with time zone and read as a `Date`. */
function instant(name: string) {
  return timestamp(name, { withTimezone: true, mode: 'date' });
}

export const applicationMetadata = pgTable('application_metadata', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  createdAt: instant('created_at').notNull(),
});

export const communities = pgTable(
  'communities',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull().unique(),
    timeZone: text('time_zone').notNull(),
    createdAt: instant('created_at').notNull(),
    updatedAt: instant('updated_at').notNull(),
  },
  (table) => [
    // Case-insensitive uniqueness backstop. The API compares Unicode-lowercased names in JS
    // first, so behavior doesn't depend on the database collation.
    uniqueIndex('communities_name_lower_unique').on(sql`lower(${table.name})`),
  ],
);

export const administrators = pgTable('administrators', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  createdAt: instant('created_at').notNull(),
});

export const adminSessions = pgTable('admin_sessions', {
  id: text('id').primaryKey(),
  administratorId: text('administrator_id')
    .notNull()
    .references(() => administrators.id),
  tokenHash: text('token_hash').notNull().unique(),
  expiresAt: instant('expires_at').notNull(),
  createdAt: instant('created_at').notNull(),
});

/**
 * A verified adult member and their text-only profile. Rows are created only once the email
 * address is verified. Account deletion anonymizes the row (`email` becomes null) instead of
 * removing it, so event history can keep referring to it. The date of birth is never stored.
 */
export const members = pgTable('members', {
  id: text('id').primaryKey(),
  /** Lowercased. Null once the account is anonymized, which frees the address for reuse. */
  email: text('email').unique(),
  /** Argon2id. Null for members who joined before passwords existed, and once anonymized. */
  passwordHash: text('password_hash'),
  displayName: text('display_name').notNull(),
  bio: text('bio').notNull().default(''),
  homeCommunityId: text('home_community_id')
    .notNull()
    .references(() => communities.id),
  adultConfirmedAt: instant('adult_confirmed_at').notNull(),
  createdAt: instant('created_at').notNull(),
  updatedAt: instant('updated_at').notNull(),
  anonymizedAt: instant('anonymized_at'),
});

/** Every home community a member has had; the current one has no `leftAt`. */
export const memberCommunityHistory = pgTable(
  'member_community_history',
  {
    id: text('id').primaryKey(),
    memberId: text('member_id')
      .notNull()
      .references(() => members.id),
    communityId: text('community_id')
      .notNull()
      .references(() => communities.id),
    joinedAt: instant('joined_at').notNull(),
    leftAt: instant('left_at'),
  },
  (table) => [
    // A member has one home local community at a time.
    uniqueIndex('member_community_history_current_unique')
      .on(table.memberId)
      .where(sql`${table.leftAt} is null`),
  ],
);

/**
 * A pending email verification: a one-time code or magic link, for registration or sign-in.
 * Only the secret's hash is stored. Rows are purged shortly after they expire.
 */
export const emailChallenges = pgTable(
  'email_challenges',
  {
    id: text('id').primaryKey(),
    email: text('email').notNull(),
    purpose: text('purpose', { enum: ['register', 'sign_in'] }).notNull(),
    method: text('method', { enum: ['code', 'link'] }).notNull(),
    secretHash: text('secret_hash').notNull(),
    /** Guesses made so far; a challenge stops working once they are used up. */
    attempts: integer('attempts').notNull().default(0),
    /** The member to create on verification. Set only when `purpose` is `register`. */
    displayName: text('display_name'),
    communityId: text('community_id').references(() => communities.id),
    expiresAt: instant('expires_at').notNull(),
    consumedAt: instant('consumed_at'),
    createdAt: instant('created_at').notNull(),
  },
  (table) => [
    index('email_challenges_email_created_at').on(table.email, table.createdAt),
    index('email_challenges_secret_hash').on(table.secretHash),
  ],
);

/** Recent password sign-in attempts per email, kept only to limit guessing. */
export const passwordAttempts = pgTable(
  'password_attempts',
  {
    id: text('id').primaryKey(),
    email: text('email').notNull(),
    createdAt: instant('created_at').notNull(),
  },
  (table) => [
    index('password_attempts_email_created_at').on(
      table.email,
      table.createdAt,
    ),
  ],
);

export const memberSessions = pgTable(
  'member_sessions',
  {
    id: text('id').primaryKey(),
    memberId: text('member_id')
      .notNull()
      .references(() => members.id),
    tokenHash: text('token_hash').notNull().unique(),
    expiresAt: instant('expires_at').notNull(),
    createdAt: instant('created_at').notNull(),
  },
  (table) => [index('member_sessions_member_id').on(table.memberId)],
);
