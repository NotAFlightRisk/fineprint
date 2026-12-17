import { describe, expect, it } from 'vitest';
import { loadCriteria } from '#lib/data/load.ts';
import type { Entry } from '#lib/data/types.ts';
import { cellText, compare, toCsv, visibleSort } from '#lib/table.ts';

const criteria = new Map(loadCriteria().flatMap((c) => c.criteria.map((x) => [x.id, x])));
const entry = (value: Entry['value'], grade: Entry['grade']): Entry => ({
  value,
  grade,
  sources: []
});

describe('table sorting', () => {
  const best = criteria.get('pricing.best')!;
  const cheap = entry({ amount: 3, currency: 'USD' }, 'info');
  const dear = entry({ amount: 5, currency: 'EUR' }, 'info');
  const roubles = entry({ amount: 83.25, currency: 'RUB' }, 'info');

  it('keeps the selected direction while the column is visible', () => {
    for (const id of ['name', 'flags', best.id]) {
      const selected = { id, direction: -1 } as const;
      expect(visibleSort(selected, 'flags', [best])).toEqual(selected);
    }
  });

  it('returns to the chosen order when an extra or category is hidden', () => {
    const extra = { id: 'logging.shared', direction: -1 } as const;
    expect(visibleSort(extra, best.id, [best])).toEqual({ id: best.id, direction: 1 });
    expect(visibleSort(extra, 'name', [])).toEqual({ id: 'name', direction: 1 });
  });

  it('uses red flags when the chosen price order is also hidden', () => {
    expect(visibleSort({ id: best.id, direction: 1 }, best.id, [])).toEqual({
      id: 'flags',
      direction: 1
    });
  });

  it('keeps unknowns at the bottom whichever way it sorts', () => {
    for (const direction of [1, -1] as const) {
      expect(compare(best, undefined, cheap, direction)).toBeGreaterThan(0);
      expect(compare(best, entry(null, null), cheap, direction)).toBeGreaterThan(0);
    }
  });

  it('treats two unknowns as equal', () => {
    expect(compare(best, undefined, entry(null, null), 1)).toBe(0);
    expect(compare(best, entry(null, null), undefined, -1)).toBe(0);
  });

  it('compares prices across currencies', () => {
    expect(compare(best, cheap, dear, 1)).toBeLessThan(0);
    expect(compare(best, cheap, dear, -1)).toBeGreaterThan(0);
    expect(compare(best, roubles, cheap, 1)).toBeLessThan(0);
  });

  it('puts better grades first', () => {
    const dns = criteria.get('logging.dns')!;
    expect(compare(dns, entry('none', 'good'), entry('yes', 'bad'), 1)).toBeLessThan(0);
  });
});

describe('csv export', () => {
  it('quotes cells with commas and quotes in them', () => {
    const provider = {
      id: 'x',
      name: 'Odd, "Name"',
      icon: 'x.svg',
      checked: '2026-10-18',
      stale: false,
      refs: {},
      flags: [],
      criteria: { 'account.payment': entry(['card', 'cash'], 'good') }
    };
    expect(toCsv([provider], [criteria.get('account.payment')!])).toBe(
      'Provider,Payment methods\n"Odd, ""Name""","Card, Cash by post"'
    );
  });

  it('leaves an extra blank when nobody has filled it in', () => {
    expect(cellText(criteria.get('identity.owner')!, undefined)).toBe('');
    expect(cellText(criteria.get('logging.dns')!, undefined)).toBe('Not checked');
  });
});
