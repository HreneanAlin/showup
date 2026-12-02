import { z } from 'zod';

/**
 * A timestamp: an ISO-8601 string on the wire, a `Date` in code. The API encodes the
 * `Date`s it reads from the database; clients decode them back with `schema.parse()`.
 */
export const isoDateTime = z.codec(z.iso.datetime(), z.date(), {
  decode: (value) => new Date(value),
  encode: (date) => date.toISOString(),
});
