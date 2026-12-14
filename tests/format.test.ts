import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

describe.each(['UTC', 'America/Los_Angeles', 'Asia/Tokyo'])('formatDate in %s', (zone) => {
  beforeEach(() => {
    vi.stubEnv('TZ', zone);
    vi.resetModules();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it.each([
    ['2026-12-02', '2 Dec 2026'],
    ['2026-01-01', '1 Jan 2026'],
    ['2024-02-29', '29 Feb 2024']
  ])('keeps the calendar date of %s', async (iso, expected) => {
    const { formatDate } = await import('#lib/format.ts');
    expect(formatDate(iso)).toBe(expected);
  });

  it.each([
    ['2026-12-01', 'Dec 2026'],
    ['2026-01-01', 'Jan 2026']
  ])('keeps the calendar month of %s in short form', async (iso, expected) => {
    const { formatDate } = await import('#lib/format.ts');
    expect(formatDate(iso, true)).toBe(expected);
  });
});

describe('formatValue', () => {
  it.each([
    [50, '50 GB'],
    ['unlimited', 'Unlimited']
  ])('gives a limit of %s its unit', async (value, expected) => {
    const { formatValue } = await import('#lib/format.ts');
    const cap = { type: 'limit', unit: 'GB' } as Parameters<typeof formatValue>[0];
    expect(formatValue(cap, value)).toBe(expected);
  });
});
