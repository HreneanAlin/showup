import { ADULT_AGE } from '@repo/contracts/members';

/**
 * Whether someone born on `dateOfBirth` (`YYYY-MM-DD`) is an adult on today's date in
 * `timeZone`. Someone born on 29 February comes of age on 1 March in non-leap years.
 */
export function isAdult(
  dateOfBirth: string,
  timeZone: string,
  now: Date = new Date(),
) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    calendar: 'gregory',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const part = (type: 'year' | 'month' | 'day') =>
    parts.find((p) => p.type === type)?.value ?? '';
  const latestAdultBirthDate = `${Number(part('year')) - ADULT_AGE}-${part('month')}-${part('day')}`;
  // ISO dates sort chronologically as text.
  return dateOfBirth <= latestAdultBirthDate;
}
