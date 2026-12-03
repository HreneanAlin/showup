import { sql } from 'drizzle-orm';
import { pgTable, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core';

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
