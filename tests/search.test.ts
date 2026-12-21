import { describe, expect, it } from 'vitest';
import { dataset } from '#lib/data/build.ts';
import {
  buildIndex,
  highlight,
  parse,
  readFilters,
  score,
  search,
  suggestions,
  writeFilters
} from '#lib/search.ts';

const { providers, categories } = dataset(new Date('2026-10-18'));
const index = buildIndex(providers, categories);

describe('search', () => {
  it("skips extras nobody's filled in, but not the rest", () => {
    const provider = structuredClone(providers.find(({ id }) => id === 'mullvad')!);
    delete provider.criteria['infra.hosting'];
    delete provider.criteria['logging.dns'];
    const facts = buildIndex([provider], categories).docs[0].facts.map(({ id }) => id);
    expect(facts).not.toContain('infra.hosting');
    expect(facts).toContain('logging.dns');
  });

  it('finds providers through typos and nicknames', () => {
    expect(search(index, 'mulvad')[0].provider.name).toBe('Mullvad VPN');
    expect(search(index, 'expresvpn')[0].provider.name).toBe('ExpressVPN');
    expect(search(index, 'pia')[0].provider.name).toBe('Private Internet Access');
  });

  it("doesn't read every VPN as a typo of IVPN", () => {
    const found = search(index, 'ivpn');
    expect(found[0].provider.name).toBe('IVPN');
    expect(found.length).toBeLessThan(50);
  });

  it("doesn't find providers by the ids of the sources they cite", () => {
    expect(search(index, 'crx').map(({ provider }) => provider.name)).toEqual([]);
  });

  it("shows a provider's summary when it's what was searched for", () => {
    expect(search(index, 'mullvad')[0].matches).toEqual([]);
  });

  it('leaves out words that match nothing, rather than finding nothing', () => {
    expect(score(index, 'monero xyzzy').live).toEqual([true, false]);
    const ids = (q: string) => search(index, q).map(({ provider }) => provider.id);
    expect(ids('monero xyzzy')).toEqual(ids('monero'));
  });

  it('only keeps providers that pass every must-have', () => {
    const kept = search(index, 'wireguard', ['audited', 'open']);
    expect(kept.length).toBeGreaterThan(0);
    for (const { summary } of kept) {
      const passed = summary.checks.filter((check) => check.grade === 'good');
      expect(passed.map(({ id }) => id)).toEqual(expect.arrayContaining(['audited', 'open']));
    }
  });

  it('finds something for every suggestion', () => {
    for (const suggestion of suggestions)
      expect(search(index, suggestion).length).toBeGreaterThan(0);
  });

  it('marks the word being typed, and whole phrases as one', () => {
    expect(highlight('Port forwarding', parse('port forw').terms)).toEqual([
      { text: 'Port forw', hit: true },
      { text: 'arding', hit: false }
    ]);
  });

  it('keeps only known filters in the address', () => {
    const params = new URLSearchParams('q=+kill+switch&sort=nope&must=open&must=junk');
    expect(writeFilters(readFilters(params))).toBe('?q=kill+switch&must=open');
  });
});
