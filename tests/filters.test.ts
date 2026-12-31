import { describe, expect, it } from 'vitest';
import { unify } from '#lib/data/build.ts';
import { loadCriteria, readProvider } from '#lib/data/load.ts';
import { applyFilters, matchesName, type Filters } from '#lib/filters.ts';
import { byId, summarise } from '#lib/summary.ts';

const categories = loadCriteria();
const criteria = byId(categories);
const { raw } = readProvider('tests/fixtures/good.yml');
const provider = unify(categories, 'good', raw as never, new Date('2026-10-18'));
const summary = (name: string, flags: string[] = [], complete = 100) => ({
  ...summarise({ ...provider, id: name, name, flags }, criteria),
  complete
});

const none: Filters = { q: '', must: [], sort: 'flags', incomplete: false };
const names = (list: ReturnType<typeof summary>[], filters: Partial<Filters> = {}) =>
  applyFilters(list, { ...none, ...filters }).map(({ name }) => name);

describe('finding by name', () => {
  it.each([
    ['protonvpn', 'Proton VPN'],
    ['Express VPN', 'ExpressVPN'],
    ['Surfshark VPN', 'Surfshark'],
    ['surfshark v', 'Surfshark'],
    ['protonvp', 'Proton VPN'],
    ['hideme', 'hide.me VPN'],
    ['xvpn', 'X-VPN']
  ])('takes %s for %s', (typed, name) => expect(matchesName(name, typed)).toBe(true));

  it("doesn't take X-VPN for everything with an x in it", () => {
    expect(matchesName('Xeovo', 'x-vpn')).toBe(false);
    expect(matchesName('Hoxx VPN', 'xvpn')).toBe(false);
  });
});

describe('homepage filters', () => {
  it('puts fewest red flags first, then fewest serious ones', () => {
    const list = [
      summary('Two, one serious', ['jurisdiction.eyes', 'account.email']),
      summary('Two, minor', ['account.email', 'account.payment']),
      summary('One, serious', ['jurisdiction.eyes']),
      summary('None')
    ];
    expect(names(list)).toEqual(['None', 'One, serious', 'Two, minor', 'Two, one serious']);
  });

  it('keeps providers with no price at the end when cheapest first', () => {
    const priced = summary('Priced');
    const list = [{ ...priced, name: 'Unpriced', usd: undefined }, priced];
    expect(names(list, { sort: 'price' })).toEqual(['Priced', 'Unpriced']);
  });

  it('finds by name and keeps only providers with every must-have', () => {
    const list = [summary('Alpha VPN'), summary('Beta VPN')];
    expect(names(list, { q: ' beta ' })).toEqual(['Beta VPN']);
    const passed = list[0].checks.find((check) => check.grade === 'good')!.id;
    const failed = list[0].checks.find((check) => check.grade !== 'good')!.id;
    expect(names(list, { must: [passed] })).toEqual(['Alpha VPN', 'Beta VPN']);
    expect(names(list, { must: [passed, failed] })).toEqual([]);
  });

  it('hides patchy providers unless asked for or searched by name', () => {
    const list = [summary('Known VPN', [], 75), summary('Patchy VPN', [], 74)];
    expect(names(list)).toEqual(['Known VPN']);
    expect(names(list, { incomplete: true })).toEqual(['Known VPN', 'Patchy VPN']);
    expect(names(list, { q: 'patchy' })).toEqual(['Patchy VPN']);
  });
});
